import { formatX1Mention, getX1GroupRecords, readX1GroupData } from "../../../helpers/x1.js";
import { replyX1 } from "../../../helpers/x1Messages.js";
import { Command } from "../../../types/Command.js";

const recordesCommand: Command = {
  name: "recordes",
  aliases: ["records", "marcas"],
  description: "Shows the X1 group records",
  category: "grupo",
  groupOnly: true,
  async execute({ misa, message, from }) {
    const data = await readX1GroupData(from);
    const rec = getX1GroupRecords(data);

    if (rec.totalMatches === 0 && !rec.bestHistoricalChampion) {
      await replyX1(
        misa,
        message,
        from,
        `🏅 Ainda não há partidas confirmadas para registar recordes na *Temporada ${data.seasonNumber}*.`,
      );
      return;
    }

    const mentions: string[] = [];
    const lines = [
      `╭─「 *🏅 RECORDES DO GRUPO — TEMPORADA ${data.seasonNumber}* 」`,
      "│",
    ];

    if (rec.biggestBlowout) {
      const m = rec.biggestBlowout;
      mentions.push(m.challenger, m.challenged);
      lines.push("│ 💥 *Maior Goleada:*");
      lines.push(`│    ${formatX1Mention(m.challenger)} *${m.challengerGoals} x ${m.challengedGoals}* ${formatX1Mention(m.challenged)}`);
      lines.push("│");
    }

    if (rec.highestScoring) {
      const m = rec.highestScoring;
      const tot = (m.challengerGoals ?? 0) + (m.challengedGoals ?? 0);
      mentions.push(m.challenger, m.challenged);
      lines.push("│ ⚽ *Jogo com Mais Golos:*");
      lines.push(`│    ${formatX1Mention(m.challenger)} *${m.challengerGoals} x ${m.challengedGoals}* ${formatX1Mention(m.challenged)} _(${tot} golos)_`);
      lines.push("│");
    }

    if (rec.bestStreakPlayer && rec.bestStreakPlayer.bestStreak > 0) {
      mentions.push(rec.bestStreakPlayer.userId);
      lines.push("│ 🔥 *Maior Sequência de Vitórias:*");
      lines.push(`│    ${formatX1Mention(rec.bestStreakPlayer.userId)} — *${rec.bestStreakPlayer.bestStreak} seguida(s)*`);
      lines.push("│");
    }

    if (rec.topPointsPlayer) {
      mentions.push(rec.topPointsPlayer.userId);
      lines.push("│ 👑 *Líder Atual:*");
      lines.push(`│    ${formatX1Mention(rec.topPointsPlayer.userId)} — *${rec.topPointsPlayer.points} pts*`);
      lines.push("│");
    }

    if (rec.bestHistoricalChampion) {
      mentions.push(rec.bestHistoricalChampion.userId);
      lines.push("│ 🏆 *Recorde Histórico de Campeão:*");
      lines.push(`│    ${formatX1Mention(rec.bestHistoricalChampion.userId)} — *${rec.bestHistoricalChampion.points} pts* _(T${rec.bestHistoricalChampion.seasonNumber})_`);
      lines.push("│");
    }

    lines.push(`╰─ 📊 Temporada atual: *${rec.totalMatches} jogos* · *${rec.totalGoals} golos*`);
    await replyX1(misa, message, from, lines.join("\n"), mentions);
  },
};

export default recordesCommand;
