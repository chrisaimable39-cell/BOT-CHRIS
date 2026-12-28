import {
  acceptMd3Challenge,
  cancelMd3Series,
  confirmMd3GameResult,
  createMd3Challenge,
  readMd3List,
  submitMd3GameResult,
} from "../../../helpers/md3.js";
import { formatX1Mention, parseX1Score } from "../../../helpers/x1.js";
import { replyX1, resolveOptionalTargetLid } from "../../../helpers/x1Messages.js";
import { Command } from "../../../types/Command.js";

const md3Command: Command = {
  name: "md3",
  aliases: ["melhorde3", "bo3"],
  description: "Best-of-3 X1 series between two players",
  category: "grupo",
  groupOnly: true,
  async execute({ misa, message, from, sender, args, prefix, isAdmin, isOwner }) {
    const sub = (args[0] ?? "").toLowerCase();

    if (!sub) {
      const list = await readMd3List(from);
      const mentions: string[] = [];
      const lines = [
        "╭─「 *⚔️ MELHOR DE 3 (MD3)* 」",
        "│ _Vence quem ganhar 2 jogos primeiro!_",
        "│",
        `│ • *${prefix}md3 @jogador* — desafiar para MD3`,
        `│ • *${prefix}md3 aceitar* — aceitar série`,
        `│ • *${prefix}md3 res 3-1* — enviar placar do jogo atual`,
        `│ • *${prefix}md3 confirmar* — adversário confirma o jogo`,
        `│ • *${prefix}md3 cancelar* — cancelar série`,
        "│",
      ];

      if (list.length === 0) {
        lines.push("╰─ 📌 Nenhuma série MD3 ativa no momento.");
      } else {
        lines.push("│ *Séries ativas:*");
        for (const s of list) {
          mentions.push(s.playerA, s.playerB);
          const gameNum = s.games.length;
          const st = s.status === "pending_accept" ? "aguarda aceitar" : `Jogo ${gameNum} (${s.winsA}x${s.winsB})`;
          lines.push(`│ • ${formatX1Mention(s.playerA)} 🆚 ${formatX1Mention(s.playerB)} — _${st}_`);
        }
        lines.push("│", "╰─");
      }

      await replyX1(misa, message, from, lines.join("\n"), mentions);
      return;
    }

    if (sub === "aceitar") {
      const res = await acceptMd3Challenge(from, sender);
      if (!res.ok) {
        await replyX1(misa, message, from, "❌ Não tens nenhum desafio MD3 pendente.");
        return;
      }
      await replyX1(
        misa,
        message,
        from,
        `⚔️ *SÉRIE MD3 INICIADA!*\n\n${formatX1Mention(res.series.playerA)} 🆚 ${formatX1Mention(res.series.playerB)}\nPlacar da série: *0 x 0*\n\n👉 Após o *Jogo 1*, enviem *${prefix}md3 res X-Y* e *${prefix}md3 confirmar*.`,
        [res.series.playerA, res.series.playerB],
      );
      return;
    }

    if (sub === "cancelar" || sub === "recusar") {
      const admin = (await isAdmin()) || (await isOwner());
      const target = await resolveOptionalTargetLid(message, misa);
      const actorId = admin && target.status === "ok" ? target.lid : sender;
      const res = await cancelMd3Series(from, actorId, admin);
      if (!res.ok) {
        if (res.reason === "already_started") {
          await replyX1(misa, message, from, "❌ A série já começou. Apenas um admin pode cancelar.");
          return;
        }
        await replyX1(misa, message, from, "❌ Nenhuma série MD3 encontrada.");
        return;
      }
      await replyX1(
        misa,
        message,
        from,
        `🛑 Série MD3 entre ${formatX1Mention(res.series.playerA)} e ${formatX1Mention(res.series.playerB)} cancelada.`,
        [res.series.playerA, res.series.playerB],
      );
      return;
    }

    if (sub === "res" || sub === "resultado" || sub === "placar") {
      const score = parseX1Score(args[1] ?? "");
      if (!score) {
        await replyX1(misa, message, from, `⚠️ Uso: *${prefix}md3 res 3-1* _(seus golos - golos do adversário)_`);
        return;
      }
      const res = await submitMd3GameResult(from, sender, score.myGoals, score.opponentGoals);
      if (!res.ok) {
        if (res.reason === "draw_not_allowed") {
          await replyX1(misa, message, from, "❌ No MD3 cada jogo precisa de um vencedor (sem empate).");
          return;
        }
        await replyX1(misa, message, from, "❌ Não estás numa série MD3 em andamento.");
        return;
      }

      const { series, game } = res;
      const opp = series.playerA === sender ? series.playerB : series.playerA;
      await replyX1(
        misa,
        message,
        from,
        [
          `📝 *MD3 — JOGO ${game.gameNumber} ENVIADO*`,
          "",
          `⚽ ${formatX1Mention(series.playerA)} *${game.goalsA} x ${game.goalsB}* ${formatX1Mention(series.playerB)}`,
          `📊 Série atual: *${series.winsA} x ${series.winsB}*`,
          "",
          `⏳ ${formatX1Mention(opp)}, confirme com *${prefix}md3 confirmar*!`,
        ].join("\n"),
        [series.playerA, series.playerB],
      );
      return;
    }

    if (sub === "confirmar") {
      const res = await confirmMd3GameResult(from, sender);
      if (!res.ok) {
        if (res.reason === "cannot_confirm_own") {
          await replyX1(misa, message, from, "🚫 Não podes confirmar o próprio placar. Aguarda o adversário.");
          return;
        }
        if (res.reason === "no_result_submitted") {
          await replyX1(misa, message, from, `⚠️ Nenhum placar enviado ainda. Use *${prefix}md3 res 3-1*.`);
          return;
        }
        await replyX1(misa, message, from, "❌ Não tens nenhum jogo MD3 pendente de confirmação.");
        return;
      }

      const { series, game, finished, winnerId } = res;
      if (finished && winnerId) {
        await replyX1(
          misa,
          message,
          from,
          [
            `🏆 *SÉRIE MD3 ENCERRADA!*`,
            "",
            `⚽ Jogo ${game.gameNumber}: ${formatX1Mention(series.playerA)} *${game.goalsA} x ${game.goalsB}* ${formatX1Mention(series.playerB)}`,
            `📊 Placar final da série: *${series.winsA} x ${series.winsB}*`,
            "",
            `👑 *VENCEDOR:* ${formatX1Mention(winnerId)}!`,
          ].join("\n"),
          [series.playerA, series.playerB],
        );
        return;
      }

      await replyX1(
        misa,
        message,
        from,
        [
          `✅ *MD3 — Jogo ${game.gameNumber} confirmado!*`,
          `⚽ ${formatX1Mention(series.playerA)} *${game.goalsA} x ${game.goalsB}* ${formatX1Mention(series.playerB)}`,
          `📊 Série empatada/em aberto: *${series.winsA} x ${series.winsB}*`,
          "",
          `🔥 Bora para o *Jogo ${game.gameNumber + 1}*!`,
        ].join("\n"),
        [series.playerA, series.playerB],
      );
      return;
    }

    const target = await resolveOptionalTargetLid(message, misa);
    if (target.status === "none") {
      await replyX1(misa, message, from, `⚠️ Uso: *${prefix}md3 @jogador*`);
      return;
    }
    if (target.status === "lid_failed") {
      await replyX1(misa, message, from, "❌ Não foi possível identificar o jogador mencionado.");
      return;
    }

    const res = await createMd3Challenge(from, sender, target.lid);
    if (!res.ok) {
      if (res.reason === "self_challenge") {
        await replyX1(misa, message, from, "❌ Não podes desafiar-te a ti mesmo.");
        return;
      }
      await replyX1(misa, message, from, "⚠️ Um dos dois já está numa série MD3 ativa.");
      return;
    }

    await replyX1(
      misa,
      message,
      from,
      `⚔️ *DESAFIO MD3 (MELHOR DE 3)!*\n\n${formatX1Mention(sender)} desafiou ${formatX1Mention(target.lid)}!\n👉 ${formatX1Mention(target.lid)}, responda com *${prefix}md3 aceitar* ou *${prefix}md3 recusar*.`,
      [sender, target.lid],
    );
  },
};

export default md3Command;
