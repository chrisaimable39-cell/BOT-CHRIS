import { DAILY_REWARD, claimDailyCoins } from "../../../helpers/economy.js";
import { formatX1Mention } from "../../../helpers/x1.js";
import { replyX1 } from "../../../helpers/x1Messages.js";
import { Command } from "../../../types/Command.js";

function formatRemaining(ms: number): string {
  const totalMinutes = Math.max(1, Math.ceil(ms / 60000));
  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;
  return `${hours}h ${minutes}m`;
}

const diarioCommand: Command = {
  name: "diario",
  aliases: ["daily", "bonusdiario"],
  description: "Claim daily free coins",
  category: "grupo",
  groupOnly: true,
  async execute({ misa, message, from, sender }) {
    const res = await claimDailyCoins(from, sender);
    if (!res.ok) {
      await replyX1(
        misa,
        message,
        from,
        `⏳ ${formatX1Mention(sender)}, já resgataste o teu bónus diário!\nVolta daqui a *${formatRemaining(res.remainingMs)}*.\n\n🪙 Saldo atual: *${res.coins} moedas*`,
        [sender],
      );
      return;
    }

    await replyX1(
      misa,
      message,
      from,
      `🎁 *BÓNUS DIÁRIO RESGATADO!*\n\n${formatX1Mention(sender)} recebeu *+${DAILY_REWARD} moedas*!\n🪙 Novo saldo: *${res.coins} moedas*`,
      [sender],
    );
  },
};

export default diarioCommand;
