import { refundMatchBets } from "../../../helpers/economy.js";
import { adminCancelX1Match, formatX1Mention } from "../../../helpers/x1.js";
import { replyX1, resolveOptionalTargetLid } from "../../../helpers/x1Messages.js";
import { Command } from "../../../types/Command.js";

const cancelarX1Command: Command = {
  name: "cancelarx1",
  aliases: ["admcancelarx1", "anularx1"],
  description: "Cancels an active or pending X1 match (group admins only)",
  category: "grupo",
  groupOnly: true,
  adminOnly: true,
  async execute({ misa, message, from, prefix }) {
    const target = await resolveOptionalTargetLid(message, misa);
    if (target.status === "none") {
      await replyX1(misa, message, from, `⚠️ Mencione um jogador da partida.\n\nUso: ${prefix}cancelarx1 @jogador`);
      return;
    }
    if (target.status === "lid_failed") {
      await replyX1(misa, message, from, "❌ Não foi possível identificar o jogador mencionado.");
      return;
    }

    const outcome = await adminCancelX1Match(from, target.lid);
    if (!outcome.ok) {
      await replyX1(misa, message, from, `❌ ${formatX1Mention(target.lid)} não tem nenhuma partida ou desafio X1 em aberto.`, [target.lid]);
      return;
    }

    const { match } = outcome;
    const refundedBets = await refundMatchBets(from, match.id);
    const refundNote = refundedBets > 0 ? `\n🎲 ${refundedBets} aposta(s) devolvida(s).` : "";

    await replyX1(
      misa,
      message,
      from,
      `🛑 *PARTIDA X1 CANCELADA PELO ADMIN*\n\nO confronto entre ${formatX1Mention(match.challenger)} e ${formatX1Mention(match.challenged)} foi cancelado sem alteração no ranking.${refundNote}`,
      [match.challenger, match.challenged],
    );
  },
};

export default cancelarX1Command;