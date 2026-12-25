import { formatX1Mention, readX1GroupData } from "../../../helpers/x1.js";
import { formatX1Date, replyX1, resolveOptionalTargetLid } from "../../../helpers/x1Messages.js";
import { Command } from "../../../types/Command.js";

const historicoCommand: Command = {
  name: "historico",
  aliases: ["histx1", "partidas", "meushistorico"],
  description: "Shows confirmed X1 match history for a player",
  category: "grupo",
  groupOnly: true,
  async execute({ misa, message, from, sender, locale }) {
    const target = await resolveOptionalTargetLid(message, misa);
    if (target.status === "lid_failed") {
      await replyX1(misa, message, from, "❌ Não foi possível identificar o jogador mencionado.");
      return;
    }

    const playerId = target.status === "ok" ? target.lid : sender;
    const data = await readX1GroupData(from);
    const matches = data.confirmedMatches
      .filter((m) => m.challenger === playerId || m.challenged === playerId)
      .slice(-15)
      .reverse();

    if (matches.length === 0) {
      await replyX1(misa, message, from, `📜 ${formatX1Mention(playerId)} ainda não tem partidas X1 confirmadas nesta temporada.`, [playerId]);
      return;
    }

    const mentions = [playerId];
    const lines = [
      `╭─「 *📜 HISTÓRICO X1 DE ${formatX1Mention(playerId)}* 」`,
      "│",
    ];

    for (const m of matches) {
      const isChallenger = m.challenger === playerId;
      const opp = isChallenger ? m.challenged : m.challenger;
      const myGoals = (isChallenger ? m.challengerGoals : m.challengedGoals) ?? 0;
      const oppGoals = (isChallenger ? m.challengedGoals : m.challengerGoals) ?? 0;
      const icon = myGoals > oppGoals ? "✅" : myGoals < oppGoals ? "❌" : "🤝";
      const dateStr = formatX1Date(m.confirmedAt ?? m.createdAt, locale);
      mentions.push(opp);
      lines.push(`│ ${icon} *${myGoals} x ${oppGoals}* vs ${formatX1Mention(opp)} _(${dateStr})_`);
    }

    lines.push("│", `╰─ Mostrando as últimas *${matches.length}* partida(s).`);
    await replyX1(misa, message, from, lines.join("\n"), mentions);
  },
};

export default historicoCommand;
