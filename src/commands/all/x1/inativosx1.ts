import { formatX1Mention, getX1InactivePlayers, readX1GroupData } from "../../../helpers/x1.js";
import { replyX1 } from "../../../helpers/x1Messages.js";
import { Command } from "../../../types/Command.js";

const inativosX1Command: Command = {
  name: "inativosx1",
  aliases: ["sumidosx1", "inatividade"],
  description: "Lists X1 players who have not played for a number of days",
  category: "grupo",
  groupOnly: true,
  async execute({ misa, message, from, args, prefix }) {
    const rawDays = args[0] ? Number.parseInt(args[0], 10) : 7;
    const minDays = Number.isInteger(rawDays) && rawDays >= 1 && rawDays <= 365 ? rawDays : 7;

    const data = await readX1GroupData(from);
    const list = getX1InactivePlayers(data, minDays).slice(0, 20);

    if (list.length === 0) {
      await replyX1(
        misa,
        message,
        from,
        `✅ Nenhum jogador do ranking está há *${minDays}+ dia(s)* sem jogar X1!`,
      );
      return;
    }

    const lines = [
      `╭─「 *💤 INATIVOS NO X1 (${minDays}+ DIAS)* 」`,
      "│",
    ];

    for (const [idx, item] of list.entries()) {
      lines.push(
        `│ *#${idx + 1}* ${formatX1Mention(item.stats.userId)} — *${item.daysInactive} dia(s)* sem jogar _(${item.stats.points} pts)_`,
      );
    }

    lines.push("│", `╰─ 💡 Use *${prefix}inativosx1 <dias>* para mudar o filtro.`);
    await replyX1(
      misa,
      message,
      from,
      lines.join("\n"),
      list.map((i) => i.stats.userId),
    );
  },
};

export default inativosX1Command;
