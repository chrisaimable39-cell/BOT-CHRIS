import { formatX1Mention, getX1Goleadas, readX1GroupData } from "../../../helpers/x1.js";
import { replyX1 } from "../../../helpers/x1Messages.js";
import { Command } from "../../../types/Command.js";

const goleadasCommand: Command = {
  name: "goleadas",
  aliases: ["massacres", "placares"],
  description: "Shows the biggest X1 blowouts of the season (3+ goal difference)",
  category: "grupo",
  groupOnly: true,
  async execute({ misa, message, from }) {
    const data = await readX1GroupData(from);
    const list = getX1Goleadas(data, 3).slice(0, 12);

    if (list.length === 0) {
      await replyX1(
        misa,
        message,
        from,
        `💥 Ainda não houve nenhuma goleada (diferença de 3+ golos) na *Temporada ${data.seasonNumber}*.`,
      );
      return;
    }

    const mentions: string[] = [];
    const lines = [
      `╭─「 *💥 GOLEADAS DA TEMPORADA ${data.seasonNumber}* 」`,
      "│ _Vitórias por 3 ou mais golos de diferença_",
      "│",
    ];

    for (const [idx, m] of list.entries()) {
      mentions.push(m.challenger, m.challenged);
      const cG = m.challengerGoals ?? 0;
      const dG = m.challengedGoals ?? 0;
      const diff = Math.abs(cG - dG);
      lines.push(
        `│ *#${idx + 1}* ${formatX1Mention(m.challenger)} *${cG} x ${dG}* ${formatX1Mention(m.challenged)} _(diff: +${diff})_`,
      );
    }

    lines.push("│", "╰─");
    await replyX1(misa, message, from, lines.join("\n"), mentions);
  },
};

export default goleadasCommand;
