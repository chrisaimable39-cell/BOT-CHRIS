import {
  cancelTournament,
  confirmTournamentMatchResult,
  createTournament,
  joinTournament,
  leaveTournament,
  readTournamentData,
  reportTournamentMatch,
  startTournament,
  submitTournamentMatchResult,
} from "../../../helpers/torneio.js";
import { formatX1Mention, parseX1Score } from "../../../helpers/x1.js";
import { replyX1, resolveOptionalTargetLid } from "../../../helpers/x1Messages.js";
import { Command } from "../../../types/Command.js";

const torneioCommand: Command = {
  name: "torneio",
  aliases: ["copa", "campeonato"],
  description: "Manages group knockout tournaments",
  category: "grupo",
  groupOnly: true,
  async execute({ misa, message, from, sender, args, rawArgs, prefix, isAdmin, isOwner }) {
    const sub = (args[0] ?? "").toLowerCase();

    if (!sub) {
      const tData = await readTournamentData(from);
      if (!tData) {
        await replyX1(
          misa,
          message,
          from,
          [
            "╭─「 *🏆 TORNEIO MATA-MATA* 」",
            "│",
            "│ Nenhum torneio criado neste grupo.",
            `│ • *${prefix}torneio criar <Nome>* _(admin)_`,
            `│ • *${prefix}torneio entrar*`,
            `│ • *${prefix}torneio sair*`,
            `│ • *${prefix}torneio placar 3-1* — enviar seu placar`,
            `│ • *${prefix}torneio confirmar* — adversário confirma`,
            `│ • *${prefix}torneio iniciar* _(admin)_`,
            `│ • *${prefix}torneio forcar @jogador 3-1* _(admin)_`,
            `│ • *${prefix}torneio cancelar* _(admin)_`,
            "│",
            "╰─",
          ].join("\n"),
        );
        return;
      }

      const mentions: string[] = [];
      const lines = [
        `╭─「 *🏆 ${tData.name.toUpperCase()}* 」`,
        "│",
      ];

      if (tData.status === "registration") {
        mentions.push(...tData.participants);
        lines.push(`│ 📝 Status: *Inscrições abertas* (${tData.participants.length} inscritos)`);
        if (tData.participants.length > 0) {
          lines.push(`│ 👥 Inscritos: ${tData.participants.map(formatX1Mention).join(", ")}`);
        }
        lines.push("│", `╰─ Entre com *${prefix}torneio entrar*!`);
      } else if (tData.status === "in_progress") {
        const roundMatches = tData.matches.filter((m) => m.round === tData.currentRound);
        lines.push(`│ ⚔️ *Ronda ${tData.currentRound}:*`);
        for (const m of roundMatches) {
          if (m.playerA) mentions.push(m.playerA);
          if (m.playerB) mentions.push(m.playerB);
          if (!m.playerB) {
            lines.push(`│ • ${formatX1Mention(m.playerA ?? "")} _(avança direto - folga)_`);
          } else if (m.status === "finished") {
            lines.push(`│ • ✅ ${formatX1Mention(m.playerA ?? "")} *${m.goalsA}x${m.goalsB}* ${formatX1Mention(m.playerB)}`);
          } else if (m.status === "pending_confirm") {
            lines.push(`│ • 📝 ${formatX1Mention(m.playerA ?? "")} *${m.goalsA}x${m.goalsB}* ${formatX1Mention(m.playerB)} _(aguarda confirmar)_`);
          } else {
            lines.push(`│ • ⏳ ${formatX1Mention(m.playerA ?? "")} 🆚 ${formatX1Mention(m.playerB)}`);
          }
        }
        lines.push("│", `╰─ Jogadores enviam *${prefix}torneio placar 3-1* e *${prefix}torneio confirmar*`);
      } else {
        if (tData.championId) mentions.push(tData.championId);
        lines.push(`│ 👑 *Campeão:* ${tData.championId ? formatX1Mention(tData.championId) : "—"}`);
        lines.push("│", `╰─ Admin pode criar outro com *${prefix}torneio criar <Nome>*`);
      }

      await replyX1(misa, message, from, lines.join("\n"), mentions);
      return;
    }

    if (sub === "criar") {
      if (!((await isAdmin()) || (await isOwner()))) {
        await replyX1(misa, message, from, "❌ Apenas administradores podem criar torneios.");
        return;
      }
      const name = args.slice(1).join(" ");
      const res = await createTournament(from, name, sender);
      if (!res.ok) {
        if (res.reason === "invalid_name") {
          await replyX1(misa, message, from, `⚠️ Informe um nome válido (2 a 40 caracteres).\nEx: *${prefix}torneio criar Copa Chris*`);
          return;
        }
        await replyX1(misa, message, from, "⚠️ Já existe um torneio ativo neste grupo.");
        return;
      }
      await replyX1(
        misa,
        message,
        from,
        `🏆 *TORNEIO CRIADO: ${res.tournament.name}*\n\nInscrições abertas! Use *${prefix}torneio entrar* para participar.`,
      );
      return;
    }

    if (sub === "entrar") {
      const res = await joinTournament(from, sender);
      if (!res.ok) {
        if (res.reason === "already_joined") {
          await replyX1(misa, message, from, "⚠️ Já estás inscrito no torneio!");
          return;
        }
        if (res.reason === "not_open") {
          await replyX1(misa, message, from, "❌ As inscrições já encerraram.");
          return;
        }
        await replyX1(misa, message, from, "❌ Nenhum torneio aberto no momento.");
        return;
      }
      await replyX1(
        misa,
        message,
        from,
        `✅ ${formatX1Mention(sender)} entrou no torneio *${res.tournament.name}* (${res.tournament.participants.length} inscritos)!`,
        [sender],
      );
      return;
    }

    if (sub === "sair") {
      const res = await leaveTournament(from, sender);
      if (!res.ok) {
        await replyX1(misa, message, from, "❌ Não foi possível sair (inscrições fechadas ou não estás inscrito).");
        return;
      }
      await replyX1(misa, message, from, `🚪 ${formatX1Mention(sender)} saiu do torneio.`, [sender]);
      return;
    }

    if (sub === "iniciar") {
      if (!((await isAdmin()) || (await isOwner()))) {
        await replyX1(misa, message, from, "❌ Apenas administradores podem iniciar o torneio.");
        return;
      }
      const res = await startTournament(from);
      if (!res.ok) {
        if (res.reason === "not_enough_players") {
          await replyX1(misa, message, from, "⚠️ Precisa de pelo menos *2 inscritos* para iniciar.");
          return;
        }
        await replyX1(misa, message, from, "❌ Não há nenhum torneio com inscrições abertas.");
        return;
      }

      const mentions: string[] = [];
      const lines = [`🏆 *${res.tournament.name} INICIADO! — RONDA 1*`, ""];
      for (const m of res.tournament.matches) {
        if (m.playerA) mentions.push(m.playerA);
        if (m.playerB) mentions.push(m.playerB);
        lines.push(
          m.playerB
            ? `⚔️ ${formatX1Mention(m.playerA ?? "")} 🆚 ${formatX1Mention(m.playerB)}`
            : `🪑 ${formatX1Mention(m.playerA ?? "")} _(avança direto)_`,
        );
      }
      await replyX1(misa, message, from, lines.join("\n"), mentions);
      return;
    }

    if (sub === "placar" || sub === "resultado" || sub === "res" || sub === "forcar") {
      const target = await resolveOptionalTargetLid(message, misa);

      // Se marcou um jogador, funciona como comando de Admin (forçar/registar direto)
      if (target.status === "ok" || sub === "forcar") {
        if (!((await isAdmin()) || (await isOwner()))) {
          await replyX1(misa, message, from, `❌ Apenas administradores podem forçar placar de terceiros.\nPara enviar o seu próprio jogo, use: *${prefix}torneio placar 3-1*`);
          return;
        }
        if (target.status !== "ok") {
          await replyX1(misa, message, from, `⚠️ Mencione um jogador da partida.\nUso: *${prefix}torneio forcar @jogador 3-1*`);
          return;
        }
        const scoreToken = rawArgs.replace(/@\S+/g, "").replace(/^\S+\s*/, "").trim();
        const score = parseX1Score(scoreToken);
        if (!score) {
          await replyX1(misa, message, from, `⚠️ Placar inválido.\nUso: *${prefix}torneio forcar @jogador 3-1*`);
          return;
        }

        const res = await reportTournamentMatch(from, target.lid, score.myGoals, score.opponentGoals);
        if (!res.ok) {
          if (res.reason === "draw_not_allowed") {
            await replyX1(misa, message, from, "❌ Mata-mata não permite empate! Informe o placar com um vencedor.");
            return;
          }
          await replyX1(misa, message, from, "❌ Partida pendente não encontrada para esse jogador nesta ronda.");
          return;
        }

        const { tournament, match, roundAdvanced, finished } = res;
        const lines = [
          `✅ *Jogo do Torneio:* ${formatX1Mention(match.playerA ?? "")} *${match.goalsA}x${match.goalsB}* ${formatX1Mention(match.playerB ?? "")}`,
        ];
        const mentions = [match.playerA ?? "", match.playerB ?? ""].filter(Boolean);

        if (finished && tournament.championId) {
          mentions.push(tournament.championId);
          lines.push("", `🏆👑 *CAMPEÃO DO TORNEIO ${tournament.name}:* ${formatX1Mention(tournament.championId)}!`);
        } else if (roundAdvanced) {
          lines.push("", `🆕 *RONDA ${tournament.currentRound} SORTEADA:*`);
          for (const nm of tournament.matches.filter((m) => m.round === tournament.currentRound)) {
            if (nm.playerA) mentions.push(nm.playerA);
            if (nm.playerB) mentions.push(nm.playerB);
            lines.push(
              nm.playerB
                ? `⚔️ ${formatX1Mention(nm.playerA ?? "")} 🆚 ${formatX1Mention(nm.playerB)}`
                : `🪑 ${formatX1Mention(nm.playerA ?? "")} _(avança direto)_`,
            );
          }
        }

        await replyX1(misa, message, from, lines.join("\n"), mentions);
        return;
      }

      // Jogador enviando o próprio placar: !torneio placar 3-1
      const score = parseX1Score(args[1] ?? "");
      if (!score) {
        await replyX1(misa, message, from, `⚠️ Formato inválido.\nUso: *${prefix}torneio placar 3-1* _(seus golos - golos do adversário)_`);
        return;
      }

      const res = await submitTournamentMatchResult(from, sender, score.myGoals, score.opponentGoals);
      if (!res.ok) {
        if (res.reason === "draw_not_allowed") {
          await replyX1(misa, message, from, "❌ Mata-mata não permite empate! Informe o placar com um vencedor.");
          return;
        }
        await replyX1(misa, message, from, "❌ Você não tem nenhuma partida pendente nesta ronda do torneio.");
        return;
      }

      const { match } = res;
      const opp = match.playerA === sender ? (match.playerB ?? "") : (match.playerA ?? "");
      await replyX1(
        misa,
        message,
        from,
        [
          "📝 *PLACAR DO TORNEIO ENVIADO!*",
          "",
          `⚽ ${formatX1Mention(match.playerA ?? "")} *${match.goalsA}x${match.goalsB}* ${formatX1Mention(match.playerB ?? "")}`,
          "",
          `⏳ ${formatX1Mention(opp)}, confirme com *${prefix}torneio confirmar*!`,
        ].join("\n"),
        [match.playerA ?? "", match.playerB ?? ""].filter(Boolean),
      );
      return;
    }

    if (sub === "confirmar") {
      const res = await confirmTournamentMatchResult(from, sender);
      if (!res.ok) {
        if (res.reason === "cannot_confirm_own") {
          await replyX1(misa, message, from, "🚫 Você não pode confirmar o próprio placar. Aguarde o seu adversário.");
          return;
        }
        if (res.reason === "no_result_submitted") {
          await replyX1(misa, message, from, `⚠️ Nenhum placar foi enviado ainda. Use *${prefix}torneio placar 3-1*.`);
          return;
        }
        await replyX1(misa, message, from, "❌ Você não tem nenhuma partida do torneio pendente nesta ronda.");
        return;
      }

      const { tournament, match, roundAdvanced, finished } = res;
      const lines = [
        `✅ *Jogo do Torneio confirmado:* ${formatX1Mention(match.playerA ?? "")} *${match.goalsA}x${match.goalsB}* ${formatX1Mention(match.playerB ?? "")}`,
      ];
      const mentions = [match.playerA ?? "", match.playerB ?? ""].filter(Boolean);

      if (finished && tournament.championId) {
        mentions.push(tournament.championId);
        lines.push("", `🏆👑 *CAMPEÃO DO TORNEIO ${tournament.name}:* ${formatX1Mention(tournament.championId)}!`);
      } else if (roundAdvanced) {
        lines.push("", `🆕 *RONDA ${tournament.currentRound} SORTEADA:*`);
        for (const nm of tournament.matches.filter((m) => m.round === tournament.currentRound)) {
          if (nm.playerA) mentions.push(nm.playerA);
          if (nm.playerB) mentions.push(nm.playerB);
          lines.push(
            nm.playerB
              ? `⚔️ ${formatX1Mention(nm.playerA ?? "")} 🆚 ${formatX1Mention(nm.playerB)}`
              : `🪑 ${formatX1Mention(nm.playerA ?? "")} _(avança direto)_`,
          );
        }
      }

      await replyX1(misa, message, from, lines.join("\n"), mentions);
      return;
    }

    if (sub === "cancelar") {
      if (!((await isAdmin()) || (await isOwner()))) {
        await replyX1(misa, message, from, "❌ Apenas administradores podem cancelar o torneio.");
        return;
      }
      const res = await cancelTournament(from);
      await replyX1(
        misa,
        message,
        from,
        res.ok ? "🛑 Torneio cancelado pelo admin." : "❌ Não há nenhum torneio ativo.",
      );
      return;
    }

    await replyX1(misa, message, from, `❓ Subcomando inválido. Envie *${prefix}torneio* para ver as opções.`);
  },
};

export default torneioCommand;
