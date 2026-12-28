import {
  formatX1Mention,
  getX1DivisionKey,
  getX1PlayerScout,
  readX1GroupData,
} from "../../../helpers/x1.js";
import { formatDivisionLabel, replyX1, resolveOptionalTargetLid } from "../../../helpers/x1Messages.js";
import { Command } from "../../../types/Command.js";

const FORM_ICONS = {
  W: "✅",
  D: "🤝",
  L: "❌",
};

const scoutCommand: Command = {
  name: "scout",
  aliases: ["estilo", "analise", "raiox"],
  description: "Shows detailed X1 scout report and play style for a player",
  category: "grupo",
  groupOnly: true,
  async execute({ misa, message, from, sender, t }) {
    const target = await resolveOptionalTargetLid(message, misa);
    if (target.status === "lid_failed") {
      await replyX1(misa, message, from, "❌ Não foi possível identificar o jogador mencionado.");
      return;
    }

    const playerId = target.status === "ok" ? target.lid : sender;
    const data = await readX1GroupData(from);
    const scout = getX1PlayerScout(data, playerId);

    if (!scout) {
      await replyX1(
        misa,
        message,
        from,
        `🔍 ${formatX1Mention(playerId)} ainda não tem partidas confirmadas para gerar o Scout.`,
        [playerId],
      );
      return;
    }

    const { stats, recentForm, biggestVictim, biggestNemesis, playStyle } = scout;
    const winRate = Math.round((stats.wins / stats.matches) * 100);
    const avgScored = (stats.goalsFor / stats.matches).toFixed(2);
    const avgConceded = (stats.goalsAgainst / stats.matches).toFixed(2);
    const div = formatDivisionLabel(getX1DivisionKey(stats.points), t);
    const formStr = recentForm.map((r) => FORM_ICONS[r]).join(" ");

    const mentions = [playerId];
    const lines = [
      `╭─「 *🔍 SCOUT DE ${formatX1Mention(playerId)}* 」`,
      "│",
      `│ 🏷️ Estilo: *${playStyle}*`,
      `│ 🏆 Divisão: ${div} · *${stats.points} pts*`,
      `│ 📊 Aproveitamento: *${winRate}%* (${stats.wins}V ${stats.draws}E ${stats.losses}D)`,
      `│ ⚽ Média de Golos: *${avgScored}* marcados · *${avgConceded}* sofridos`,
      `│ 🔥 Melhor sequência: *${stats.bestStreak}* seguida(s)`,
      `│ 📅 Últimos 5 jogos: ${formStr}`,
    ];

    if (biggestVictim) {
      mentions.push(biggestVictim.userId);
      lines.push(
        `│ 🎯 Maior vítima: ${formatX1Mention(biggestVictim.userId)} _(${biggestVictim.wins}V ${biggestVictim.draws}E ${biggestVictim.losses}D)_`,
      );
    }
    if (biggestNemesis) {
      mentions.push(biggestNemesis.userId);
      lines.push(
        `│ 😈 Maior carrasco: ${formatX1Mention(biggestNemesis.userId)} _(${biggestNemesis.wins}V ${biggestNemesis.draws}E ${biggestNemesis.losses}D)_`,
      );
    }

    lines.push("│", "╰─");
    await replyX1(misa, message, from, lines.join("\n"), mentions);
  },
};

export default scoutCommand;
