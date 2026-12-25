import { recordXClanMatch } from "../../../helpers/clans.js";
import { settleMatchEconomy } from "../../../helpers/economy.js";
import { adminForceConfirmX1, formatX1Mention, getX1DivisionKey, parseX1Score } from "../../../helpers/x1.js";
import { formatDivisionLabel, replyX1, resolveOptionalTargetLid } from "../../../helpers/x1Messages.js";
import { Command } from "../../../types/Command.js";

const forcarX1Command: Command = {
  name: "forcarx1",
  aliases: ["admconfirmar", "forcarconfirmar"],
  description: "Forces confirmation of an X1 match result (group admins only)",
  category: "grupo",
  groupOnly: true,
  adminOnly: true,
  async execute({ misa, message, from, sender, rawArgs, prefix, t }) {
    const target = await resolveOptionalTargetLid(message, misa);
    if (target.status === "none") {
      await replyX1(
        misa,
        message,
        from,
        `⚠️ Mencione o jogador para confirmar o resultado.\n\n• ${prefix}forcarx1 @jogador (confirma o placar já enviado)\n• ${prefix}forcarx1 @jogador 3-1 (define o placar para @jogador e confirma)`,
      );
      return;
    }
    if (target.status === "lid_failed") {
      await replyX1(misa, message, from, "❌ Não foi possível identificar o jogador mencionado.");
      return;
    }

    const scoreToken = rawArgs.replace(/@\S+/g, "").trim();
    let overrideScore: { myGoals: number; opponentGoals: number } | null = null;
    if (scoreToken) {
      overrideScore = parseX1Score(scoreToken);
      if (!overrideScore) {
        await replyX1(misa, message, from, `❌ Placar inválido.\n\nUso: ${prefix}forcarx1 @jogador 3-1`);
        return;
      }
    }

    const outcome = await adminForceConfirmX1(from, target.lid, sender, overrideScore);
    if (!outcome.ok) {
      if (outcome.reason === "no_result_submitted") {
        await replyX1(
          misa,
          message,
          from,
          `⚠️ Nenhum placar foi enviado nessa partida ainda.\nInforme o placar junto: *${prefix}forcarx1 @jogador 3-1*`,
        );
        return;
      }
      if (outcome.reason === "already_counted") {
        await replyX1(misa, message, from, "🚫 Essa partida já foi contabilizada anteriormente.");
        return;
      }
      await replyX1(misa, message, from, `❌ ${formatX1Mention(target.lid)} não tem nenhuma partida X1 aceita em andamento.`, [target.lid]);
      return;
    }

    const { match, challengerStats, challengedStats } = outcome;
    const eco = await settleMatchEconomy(from, match);
    const xClan = await recordXClanMatch(from, match);
    const cDiv = formatDivisionLabel(getX1DivisionKey(challengerStats.points), t);
    const dDiv = formatDivisionLabel(getX1DivisionKey(challengedStats.points), t);

    const lines = [
      "✅ *PARTIDA CONFIRMADA PELO ADMIN*",
      "",
      `⚽ ${formatX1Mention(match.challenger)} *${match.challengerGoals} x ${match.challengedGoals}* ${formatX1Mention(match.challenged)}`,
      "",
      "📈 *Classificação atualizada:*",
      `• ${formatX1Mention(match.challenger)}: *${challengerStats.points} pts* (${cDiv})`,
      `• ${formatX1Mention(match.challenged)}: *${challengedStats.points} pts* (${dDiv})`,
    ];

    if (eco.challengerCoins > 0 || eco.challengedCoins > 0) {
      lines.push(
        "",
        "🪙 *Moedas ganhas:*",
        `• ${formatX1Mention(match.challenger)}: *+${eco.challengerCoins} moedas*`,
        `• ${formatX1Mention(match.challenged)}: *+${eco.challengedCoins} moedas*`,
      );
    }

    if (eco.payouts.length > 0) {
      lines.push("", `🎲 *Apostas pagas:* ${eco.payouts.length} apostador(es) vencedor(es)!`);
    } else if (eco.refunded.length > 0) {
      lines.push("", `🎲 *Apostas devolvidas:* ${eco.refunded.length} aposta(s).`);
    }

    if (xClan.isXClan) {
      lines.push(
        "",
        xClan.winnerClan
          ? `🛡️ *XClã:* *[${xClan.winnerClan.tag}] ${xClan.winnerClan.name}* (+3 pts para o clã!)`
          : `🛡️ *XClã:* *[${xClan.challengerClan.tag}]* e *[${xClan.challengedClan.tag}]* (+1 pt cada)`,
      );
    }

    await replyX1(
      misa,
      message,
      from,
      lines.join("\n"),
      [match.challenger, match.challenged],
    );
  },
};

export default forcarX1Command;