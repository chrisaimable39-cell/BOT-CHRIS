import { transferCoins } from "../../../helpers/economy.js";
import { formatX1Mention } from "../../../helpers/x1.js";
import { replyX1, resolveOptionalTargetLid } from "../../../helpers/x1Messages.js";
import { Command } from "../../../types/Command.js";

const transferirCommand: Command = {
  name: "transferir",
  aliases: ["pix", "enviar", "pagar"],
  description: "Transfer coins to another player",
  category: "grupo",
  groupOnly: true,
  async execute({ misa, message, from, sender, rawArgs, prefix }) {
    const target = await resolveOptionalTargetLid(message, misa);
    if (target.status === "none") {
      await replyX1(misa, message, from, `💸 Uso: *${prefix}transferir @jogador 50*`);
      return;
    }
    if (target.status === "lid_failed") {
      await replyX1(misa, message, from, "❌ Não foi possível identificar o jogador mencionado.");
      return;
    }

    const numericToken = rawArgs.replace(/@\S+/g, "").trim().split(/\s+/).find((t) => /^\d+$/.test(t));
    const amount = numericToken ? Number.parseInt(numericToken, 10) : 0;
    if (!Number.isInteger(amount) || amount < 1) {
      await replyX1(misa, message, from, `⚠️ Informe um valor inteiro positivo.\nUso: *${prefix}transferir @jogador 50*`);
      return;
    }

    const res = await transferCoins(from, sender, target.lid, amount);
    if (!res.ok) {
      if (res.reason === "self_transfer") {
        await replyX1(misa, message, from, "❌ Não podes transferir moedas para ti mesmo.");
        return;
      }
      if (res.reason === "insufficient_funds") {
        await replyX1(
          misa,
          message,
          from,
          `❌ Saldo insuficiente! Tens *${res.coins ?? 0} moedas*.`,
        );
        return;
      }
      await replyX1(misa, message, from, `⚠️ Valor inválido.`);
      return;
    }

    await replyX1(
      misa,
      message,
      from,
      [
        "💸 *TRANSFERÊNCIA REALIZADA!*",
        "",
        `• De: ${formatX1Mention(sender)} _(saldo: ${res.fromCoins})_`,
        `• Para: ${formatX1Mention(target.lid)} _(saldo: ${res.toCoins})_`,
        `• Valor: *${amount} moedas*`,
      ].join("\n"),
      [sender, target.lid],
    );
  },
};

export default transferirCommand;
