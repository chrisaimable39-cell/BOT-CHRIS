import {
  adminForceLeagueMatch,
  cancelLeague,
  computeLeagueStandings,
  confirmLeagueMatchResult,
  createLeague,
  joinLeague,
  leaveLeague,
  readLeagueData,
  startLeague,
  submitLeagueMatchResult,
} from "../../../helpers/liga.js";
import { formatX1Mention, parseX1Score } from "../../../helpers/x1.js";
import { replyX1 } from "../../../helpers/x1Messages.js";
import { Command } from "../../../types/Command.js";

const ligaCommand: Command = {
  name: "liga",
  aliases: ["campeonatoliga", "pontoscorridos"],
  description: "Round-robin league championship",
  category: "grupo",
  groupOnly: true,
  async execute({ misa, message, from, sender, args, prefix, isAdmin, isOwner }) {
    const sub = (args[0] ?? "").toLowerCase();

    if (!sub) {
      const league = await readLeagueData(from);
      if (!league) {
        await replyX1(
          misa,
          message,
          from,
          [
            "╭─「 *🏟️ LIGA DE PONTOS CORRIDOS* 」",
            "│",
            "│ Nenhuma liga ativa neste grupo.",
            `│ • *${prefix}liga criar <Nome>* _(admin)_`,
            `│ • *${prefix}liga entrar* / *${prefix}liga sair*`,
            `│ • *${prefix}liga iniciar [idavolta]* _(admin)_`,
            `│ • *${prefix}liga placar <nº> 3-1* — enviar placar`,
            `│ • *${prefix}liga confirmar <nº>* — confirmar jogo`,
            `│ • *${prefix}liga forcar <nº> 3-1* _(admin)_`,
            `│ • *${prefix}liga cancelar* _(admin)_`,
            "│",
            "╰─",
          ].join("\n"),
        );
        return;
      }

      const mentions: string[] = [];
      const lines = [`╭─「 *🏟️ ${league.name.toUpperCase()}* 」`, "│"];

      if (league.status === "registration") {
        mentions.push(...league.participants);
        lines.push(`│ 📝 *Inscrições abertas* (${league.participants.length} inscritos)`);
        if (league.participants.length > 0) {
          lines.push(`│ 👥 ${league.participants.map(formatX1Mention).join(", ")}`);
        }
        lines.push("│", `╰─ Entre com *${prefix}liga entrar*!`);
      } else {
        const standings = computeLeagueStandings(league);
        const medals = ["🥇", "🥈", "🥉"];
        lines.push("│ *📊 TABELA:*");
        for (const [idx, r] of standings.entries()) {
          mentions.push(r.userId);
          const pos = medals[idx] ?? `#${idx + 1}`;
          const diff = r.goalsFor - r.goalsAgainst;
          const diffStr = diff > 0 ? `+${diff}` : String(diff);
          lines.push(
            `│ ${pos} ${formatX1Mention(r.userId)} — *${r.points} pts* (${r.matches}J · ${r.wins}V ${r.draws}E ${r.losses}D · SG ${diffStr})`,
          );
        }

        if (league.status === "in_progress") {
          const pending = league.matches.filter((m) => m.status !== "confirmed");
          lines.push("│", `│ *⏳ Jogos pendentes (${pending.length}):*`);
          for (const m of pending.slice(0, 10)) {
            const st = m.status === "pending_confirm" ? `📝 *${m.goalsA}x${m.goalsB}*` : "⏳";
            lines.push(`│ • *#${m.index}* ${formatX1Mention(m.playerA)} 🆚 ${formatX1Mention(m.playerB)} ${st}`);
          }
          if (pending.length > 10) {
            lines.push(`│   _...e mais ${pending.length - 10} jogo(s)_`);
          }
          lines.push("│", `╰─ Envie *${prefix}liga placar <nº> 3-1* e *${prefix}liga confirmar <nº>*`);
        } else {
          lines.push("│", `╰─ 👑 *CAMPEÃO:* ${league.championId ? formatX1Mention(league.championId) : "—"}!`);
        }
      }

      await replyX1(misa, message, from, lines.join("\n"), mentions);
      return;
    }

    if (sub === "criar") {
      if (!((await isAdmin()) || (await isOwner()))) {
        await replyX1(misa, message, from, "❌ Apenas administradores podem criar uma liga.");
        return;
      }
      const name = args.slice(1).join(" ");
      const res = await createLeague(from, name, sender);
      if (!res.ok) {
        if (res.reason === "invalid_name") {
          await replyX1(misa, message, from, `⚠️ Informe um nome válido (2 a 40 caracteres).\nEx: *${prefix}liga criar Brasileirão X1*`);
          return;
        }
        await replyX1(misa, message, from, "⚠️ Já existe uma liga ativa neste grupo.");
        return;
      }
      await replyX1(
        misa,
        message,
        from,
        `🏟️ *LIGA CRIADA: ${res.league.name}*\n\nInscrições abertas! Use *${prefix}liga entrar* para participar.`,
      );
      return;
    }

    if (sub === "entrar") {
      const res = await joinLeague(from, sender);
      if (!res.ok) {
        if (res.reason === "already_joined") {
          await replyX1(misa, message, from, "⚠️ Já estás inscrito na liga!");
          return;
        }
        if (res.reason === "not_open") {
          await replyX1(misa, message, from, "❌ As inscrições já encerraram.");
          return;
        }
        await replyX1(misa, message, from, "❌ Nenhuma liga aberta no momento.");
        return;
      }
      await replyX1(
        misa,
        message,
        from,
        `✅ ${formatX1Mention(sender)} entrou na liga *${res.league.name}* (${res.league.participants.length} inscritos)!`,
        [sender],
      );
      return;
    }

    if (sub === "sair") {
      const res = await leaveLeague(from, sender);
      if (!res.ok) {
        await replyX1(misa, message, from, "❌ Não foi possível sair da liga.");
        return;
      }
      await replyX1(misa, message, from, `🚪 ${formatX1Mention(sender)} saiu da liga.`, [sender]);
      return;
    }

    if (sub === "iniciar") {
      if (!((await isAdmin()) || (await isOwner()))) {
        await replyX1(misa, message, from, "❌ Apenas administradores podem iniciar a liga.");
        return;
      }
      const doubleRound = (args[1] ?? "").toLowerCase() === "idavolta";
      const res = await startLeague(from, doubleRound);
      if (!res.ok) {
        if (res.reason === "not_enough_players") {
          await replyX1(misa, message, from, "⚠️ Precisa de pelo menos *3 inscritos* para iniciar a liga.");
          return;
        }
        await replyX1(misa, message, from, "❌ Nenhuma liga com inscrições abertas.");
        return;
      }

      const mentions = [...res.league.participants];
      const lines = [
        `🏟️ *LIGA ${res.league.name.toUpperCase()} INICIADA!*`,
        `📋 Total de jogos: *${res.league.matches.length}* (${doubleRound ? "Ida e Volta" : "Turno Único"})`,
        "",
      ];
      for (const m of res.league.matches.slice(0, 12)) {
        lines.push(`• *#${m.index}* ${formatX1Mention(m.playerA)} 🆚 ${formatX1Mention(m.playerB)}`);
      }
      if (res.league.matches.length > 12) {
        lines.push(`_...e mais ${res.league.matches.length - 12} jogos. Envie *${prefix}liga* para ver._`);
      }
      lines.push("", `👉 Enviem os placares com *${prefix}liga placar <nº> 3-1* e *${prefix}liga confirmar <nº>*!`);
      await replyX1(misa, message, from, lines.join("\n"), mentions);
      return;
    }

    if (sub === "placar" || sub === "res" || sub === "resultado") {
      const matchNum = Number.parseInt(args[1] ?? "", 10);
      const score = parseX1Score(args[2] ?? "");
      if (!Number.isInteger(matchNum) || matchNum < 1 || !score) {
        await replyX1(misa, message, from, `⚠️ Uso: *${prefix}liga placar <nº do jogo> 3-1* _(seus golos - golos do adversário)_`);
        return;
      }
      const res = await submitLeagueMatchResult(from, sender, matchNum, score.myGoals, score.opponentGoals);
      if (!res.ok) {
        if (res.reason === "already_confirmed") {
          await replyX1(misa, message, from, "🚫 Esse jogo já foi confirmado.");
          return;
        }
        await replyX1(misa, message, from, `❌ Não participas do jogo *#${matchNum}* da liga.`);
        return;
      }
      const { match } = res;
      const opp = match.playerA === sender ? match.playerB : match.playerA;
      await replyX1(
        misa,
        message,
        from,
        `📝 *Jogo #${match.index} da Liga:*\n${formatX1Mention(match.playerA)} *${match.goalsA} x ${match.goalsB}* ${formatX1Mention(match.playerB)}\n\n⏳ ${formatX1Mention(opp)}, confirme com *${prefix}liga confirmar ${match.index}*!`,
        [match.playerA, match.playerB],
      );
      return;
    }

    if (sub === "confirmar") {
      const matchNum = Number.parseInt(args[1] ?? "", 10);
      if (!Number.isInteger(matchNum) || matchNum < 1) {
        await replyX1(misa, message, from, `⚠️ Uso: *${prefix}liga confirmar <nº do jogo>*`);
        return;
      }
      const res = await confirmLeagueMatchResult(from, sender, matchNum);
      if (!res.ok) {
        if (res.reason === "cannot_confirm_own") {
          await replyX1(misa, message, from, "🚫 Não podes confirmar o próprio placar. Aguarda o adversário.");
          return;
        }
        if (res.reason === "no_result_submitted") {
          await replyX1(misa, message, from, `⚠️ Nenhum placar enviado para o jogo #${matchNum} ainda.`);
          return;
        }
        if (res.reason === "already_confirmed") {
          await replyX1(misa, message, from, "🚫 Esse jogo já foi confirmado.");
          return;
        }
        await replyX1(misa, message, from, `❌ Jogo #${matchNum} não encontrado para ti.`);
        return;
      }

      const { league, match, finished } = res;
      const lines = [
        `✅ *Liga — Jogo #${match.index} confirmado:* ${formatX1Mention(match.playerA)} *${match.goalsA} x ${match.goalsB}* ${formatX1Mention(match.playerB)}`,
      ];
      const mentions = [match.playerA, match.playerB];

      if (finished && league.championId) {
        mentions.push(league.championId);
        lines.push("", `🏆👑 *LIGA ${league.name.toUpperCase()} ENCERRADA!*`, `🎉 *CAMPEÃO:* ${formatX1Mention(league.championId)}!`);
      }
      await replyX1(misa, message, from, lines.join("\n"), mentions);
      return;
    }

    if (sub === "forcar") {
      if (!((await isAdmin()) || (await isOwner()))) {
        await replyX1(misa, message, from, "❌ Apenas administradores podem forçar placares.");
        return;
      }
      const matchNum = Number.parseInt(args[1] ?? "", 10);
      const score = parseX1Score(args[2] ?? "");
      if (!Number.isInteger(matchNum) || matchNum < 1 || !score) {
        await replyX1(misa, message, from, `⚠️ Uso: *${prefix}liga forcar <nº> 3-1* _(Jogador1-Jogador2)_`);
        return;
      }
      const res = await adminForceLeagueMatch(from, matchNum, score.myGoals, score.opponentGoals);
      if (!res.ok) {
        await replyX1(misa, message, from, "❌ Jogo não encontrado ou já confirmado.");
        return;
      }
      const { league, match, finished } = res;
      const lines = [
        `✅ *Liga (Admin) — Jogo #${match.index}:* ${formatX1Mention(match.playerA)} *${match.goalsA} x ${match.goalsB}* ${formatX1Mention(match.playerB)}`,
      ];
      const mentions = [match.playerA, match.playerB];
      if (finished && league.championId) {
        mentions.push(league.championId);
        lines.push("", `🏆👑 *CAMPEÃO DA LIGA ${league.name}:* ${formatX1Mention(league.championId)}!`);
      }
      await replyX1(misa, message, from, lines.join("\n"), mentions);
      return;
    }

    if (sub === "cancelar") {
      if (!((await isAdmin()) || (await isOwner()))) {
        await replyX1(misa, message, from, "❌ Apenas administradores podem cancelar a liga.");
        return;
      }
      const res = await cancelLeague(from);
      await replyX1(misa, message, from, res.ok ? "🛑 Liga cancelada pelo admin." : "❌ Nenhuma liga ativa.");
      return;
    }

    await replyX1(misa, message, from, `❓ Subcomando inválido. Envie *${prefix}liga* para ver as opções.`);
  },
};

export default ligaCommand;
