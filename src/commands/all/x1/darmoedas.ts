import { adminAdjustCoins, resetAllCoins } from "../../../helpers/economy.js";
import { formatX1Mention } from "../../../helpers/x1.js";
import { replyX1, resolveOptionalTargetLid } from "../../../helpers/x1Messages.js";
import { Command } from "../../../types/Command.js";

const darMoedasCommand: Command = {
  name: "darmoedas",
  aliases: ["adicionarmoedas", "banco"],
  description: "Owner-only bank command to adjust or reset player coins",
  category: "grupo",
  groupOnly: true,
  ownerOnly: true,
  async execute({ misa, message, from, args, rawArgs, prefix }) {
    if ((args[0] ?? "").toLowerCase() === "resetar") {
      const { resetCount } = await resetAllCoins(from);
      await replyX1(
        misa,
        message,
        from,
        `🏦 *ECONOMIA RESETADA PELO DONO*\n\nTodas as carteiras (*${resetCount} contas*) e apostas pendentes do grupo foram zeradas.`,
      );
      return;
    }

    const target = await resolveOptionalTargetLid(message, misa);
    if (target.status === "none") {
      await replyX1(
        misa,
        message,
        from,
        [
          "🏦 *BANCO DO DONO*",
          "",
          `• *${prefix}darmoedas @jogador 200* — adiciona 200 moedas`,
          `• *${prefix}darmoedas @jogador -100* — remove 100 moedas`,
          `• *${prefix}darmoedas resetar* — zera as moedas de todos`,
        ].join("\n"),
      );
      return;
    }
    if (target.status === "lid_failed") {
      await replyX1(misa, message, from, "❌ Não foi possível identificar o jogador mencionado.");
      return;
    }

    const deltaToken = rawArgs.replace(/@\S+/g, "").trim().split(/\s+/).find((t) => /^[+-]?\d+$/.test(t));
    const delta = deltaToken ? Number.parseInt(deltaToken, 10) : 0;
    if (!Number.isInteger(delta) || delta === 0) {
      await replyX1(misa, message, from, `⚠️ Informe um valor válido.\nEx: *${prefix}darmoedas @jogador 200* ou *${prefix}darmoedas @jogador -100*`);
      return;
    }

    const res = await adminAdjustCoins(from, target.lid, delta);
    if (!res.ok) {
      await replyX1(misa, message, from, "❌ Valor inválido.");
      return;
    }

    const sign = res.applied >= 0 ? `+${res.applied}` : String(res.applied);
    await replyX1(
      misa,
      message,
      from,
      `🏦 *BANCO DO BOT*\n\n👤 Jogador: ${formatX1Mention(target.lid)}\n🪙 Ajuste: *${sign} moedas*\n💰 Saldo atual: *${res.coins} moedas*`,
      [target.lid],
    );
  },
};

export default darMoedasCommand;
