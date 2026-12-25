import { getEconomyAccount } from "../../../helpers/economy.js";
import { formatX1Mention } from "../../../helpers/x1.js";
import { replyX1, resolveOptionalTargetLid } from "../../../helpers/x1Messages.js";
import { Command } from "../../../types/Command.js";

const saldoCommand: Command = {
  name: "saldo",
  aliases: ["moedas", "carteira", "coins"],
  description: "Shows your coin balance or another player's balance",
  category: "grupo",
  groupOnly: true,
  async execute({ misa, message, from, sender, prefix }) {
    const target = await resolveOptionalTargetLid(message, misa);
    if (target.status === "lid_failed") {
      await replyX1(misa, message, from, "❌ Não foi possível identificar o jogador mencionado.");
      return;
    }

    const userId = target.status === "ok" ? target.lid : sender;
    const acc = await getEconomyAccount(from, userId);

    await replyX1(
      misa,
      message,
      from,
      [
        `╭─「 *🪙 CARTEIRA DE ${formatX1Mention(userId)}* 」`,
        "│",
        `│ 💰 Saldo atual: *${acc.coins} moedas*`,
        `│ 📈 Lucro em apostas: *+${acc.totalBetWon}*`,
        `│ 📉 Perdas em apostas: *-${acc.totalBetLost}*`,
        "│",
        `╰─ 🎁 Use *${prefix}diario* para resgatar moedas grátis!`,
      ].join("\n"),
      [userId],
    );
  },
};

export default saldoCommand;
