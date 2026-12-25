import { getTopCoins } from "../../../helpers/economy.js";
import { formatX1Mention } from "../../../helpers/x1.js";
import { replyX1 } from "../../../helpers/x1Messages.js";
import { Command } from "../../../types/Command.js";

const topMoedasCommand: Command = {
  name: "topmoedas",
  aliases: ["rankmoedas", "ricos", "topcoins"],
  description: "Shows the richest players in the group",
  category: "grupo",
  groupOnly: true,
  async execute({ misa, message, from, prefix }) {
    const top = await getTopCoins(from);
    if (top.length === 0) {
      await replyX1(
        misa,
        message,
        from,
        `🪙 Ainda ninguém tem moedas neste grupo.\nUse *${prefix}diario* ou jogue X1 para ganhar!`,
      );
      return;
    }

    const medals = ["🥇", "🥈", "🥉"];
    const shown = top.slice(0, 15);
    const lines = [
      "╭─「 *🪙 TOP MOEDAS DO GRUPO* 」",
      "│",
    ];
    for (const [idx, acc] of shown.entries()) {
      const pos = medals[idx] ?? `#${idx + 1}`;
      lines.push(`│ ${pos} ${formatX1Mention(acc.userId)} — *${acc.coins} moedas*`);
    }
    lines.push("│", "╰─");

    await replyX1(
      misa,
      message,
      from,
      lines.join("\n"),
      shown.map((a) => a.userId),
    );
  },
};

export default topMoedasCommand;
