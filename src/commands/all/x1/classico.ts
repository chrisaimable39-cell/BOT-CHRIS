import { formatX1Mention, getX1Classics, readX1GroupData } from "../../../helpers/x1.js";
import { replyX1 } from "../../../helpers/x1Messages.js";
import { Command } from "../../../types/Command.js";

const classicoCommand: Command = {
  name: "classico",
  aliases: ["classicos", "derbi", "derby"],
  description: "Shows the biggest classic X1 rivalries in the group",
  category: "grupo",
  groupOnly: true,
  async execute({ misa, message, from, prefix }) {
    const data = await readX1GroupData(from);
    const classics = getX1Classics(data).slice(0, 10);

    if (classics.length === 0) {
      await replyX1(
        misa,
        message,
        from,
        `🔥 Ainda não há clássicos na *Temporada ${data.seasonNumber}*.\n_(É preciso pelo menos 2 jogos confirmados entre dois jogadores para virar clássico!)_`,
      );
      return;
    }

    const mentions: string[] = [];
    const lines = [
      `╭─「 *🔥 CLÁSSICOS DA TEMPORADA ${data.seasonNumber}* 」`,
      "│ _Os maiores confrontos do grupo (estilo Barça vs Real)_",
      "│",
    ];

    for (const [idx, c] of classics.entries()) {
      mentions.push(c.playerA, c.playerB);
      const diff = Math.abs(c.winsA - c.winsB);
      const tag = diff <= 1 ? "⚖️ Equilibrado" : "🔥 Intenso";
      lines.push(
        `│ *#${idx + 1}* ${formatX1Mention(c.playerA)} *${c.winsA}* x *${c.winsB}* ${formatX1Mention(c.playerB)} _(${c.totalMatches} jogos · ${c.draws}E · ${tag})_`,
      );
    }

    lines.push("│", `╰─ Use *${prefix}rivalidade @j1 @j2* para ver detalhes de um clássico.`);
    await replyX1(misa, message, from, lines.join("\n"), mentions);
  },
};

export default classicoCommand;
