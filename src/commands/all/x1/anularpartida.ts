import { toLID } from "../../../helpers/toLID.js";
import {
  formatX1Mention,
  readX1GroupData,
  removeConfirmedX1Match,
  removeRivalryX1Matches,
} from "../../../helpers/x1.js";
import { replyX1 } from "../../../helpers/x1Messages.js";
import { Command } from "../../../types/Command.js";

function extractMentionedJids(message: Parameters<typeof toLID>[0] extends never ? never : any): string[] {
  const msg = message?.message;
  if (!msg) return [];
  const contextInfo =
    msg.extendedTextMessage?.contextInfo
    ?? msg.imageMessage?.contextInfo
    ?? msg.videoMessage?.contextInfo
    ?? msg.documentMessage?.contextInfo
    ?? null;
  const list = contextInfo?.mentionedJid;
  return Array.isArray(list) ? list.filter((j): j is string => typeof j === "string") : [];
}

const anularPartidaCommand: Command = {
  name: "anularpartida",
  aliases: ["removerpartida", "apagarpartida"],
  description: "Owner-only command to remove confirmed X1 matches from the ranking",
  category: "grupo",
  groupOnly: true,
  ownerOnly: true,
  async execute({ misa, message, from, args, prefix }) {
    const sub = (args[0] ?? "").toLowerCase();

    if (!sub) {
      const data = await readX1GroupData(from);
      const recent = data.confirmedMatches.slice(-10).reverse();
      if (recent.length === 0) {
        await replyX1(misa, message, from, "📜 Não existem partidas confirmadas nesta temporada.");
        return;
      }

      const mentions: string[] = [];
      const lines = [
        "╭─「 *🗑️ ANULAR PARTIDAS (DONO)* 」",
        "│",
        `│ • *${prefix}anularpartida <nº ou ID>* — apaga uma partida`,
        `│ • *${prefix}anularpartida rivalidade @j1 @j2* — apaga todas entre 2`,
        "│",
        "│ *Últimas 10 partidas confirmadas:*",
      ];

      for (const [idx, m] of recent.entries()) {
        mentions.push(m.challenger, m.challenged);
        lines.push(
          `│ *#${idx + 1}* (${m.id.slice(0, 6)}) — ${formatX1Mention(m.challenger)} *${m.challengerGoals ?? 0}x${m.challengedGoals ?? 0}* ${formatX1Mention(m.challenged)}`,
        );
      }

      lines.push("│", "╰─ _O ranking e as divisões são recalculados automaticamente._");
      await replyX1(misa, message, from, lines.join("\n"), mentions);
      return;
    }

    if (sub === "rivalidade") {
      const jids = extractMentionedJids(message);
      const lids: string[] = [];
      for (const jid of jids) {
        const lid = await toLID(jid, misa);
        if (lid && !lids.includes(lid)) lids.push(lid);
      }
      if (lids.length < 2) {
        await replyX1(misa, message, from, `⚠️ Marque os 2 jogadores.\nUso: *${prefix}anularpartida rivalidade @j1 @j2*`);
        return;
      }

      const res = await removeRivalryX1Matches(from, lids[0], lids[1]);
      if (!res.ok) {
        await replyX1(misa, message, from, "❌ Não existem partidas confirmadas entre esses dois jogadores.");
        return;
      }

      await replyX1(
        misa,
        message,
        from,
        `🗑️ *${res.removedCount} partida(s)* entre ${formatX1Mention(lids[0])} e ${formatX1Mention(lids[1])} foram removidas e o ranking foi recalculado!`,
        [lids[0], lids[1]],
      );
      return;
    }

    const data = await readX1GroupData(from);
    const recent = data.confirmedMatches.slice(-10).reverse();
    let targetId = args[0];
    if (/^\d+$/.test(targetId)) {
      const index = Number.parseInt(targetId, 10) - 1;
      const selected = recent[index];
      if (!selected) {
        await replyX1(misa, message, from, `❌ Número inválido. Envie *${prefix}anularpartida* para ver a lista.`);
        return;
      }
      targetId = selected.id;
    }

    const res = await removeConfirmedX1Match(from, targetId);
    if (!res.ok) {
      await replyX1(misa, message, from, `❌ Partida não encontrada. Envie *${prefix}anularpartida* para ver os números/IDs.`);
      return;
    }

    const { match } = res;
    await replyX1(
      misa,
      message,
      from,
      `🗑️ *PARTIDA ANULADA PELO DONO*\n\n${formatX1Mention(match.challenger)} *${match.challengerGoals ?? 0}x${match.challengedGoals ?? 0}* ${formatX1Mention(match.challenged)} foi removida e o ranking recalculado!`,
      [match.challenger, match.challenged],
    );
  },
};

export default anularPartidaCommand;
