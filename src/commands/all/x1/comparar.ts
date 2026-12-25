import { toLID } from "../../../helpers/toLID.js";
import { formatX1Mention, getX1DivisionKey, getX1Rivalry, rankX1Players, readX1GroupData } from "../../../helpers/x1.js";
import { formatDivisionLabel, replyX1 } from "../../../helpers/x1Messages.js";
import { Command } from "../../../types/Command.js";

function extractMentionedJids(message: any): string[] {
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

const compararCommand: Command = {
  name: "comparar",
  aliases: ["vs", "compararx1"],
  description: "Compares stats and head-to-head record of two X1 players",
  category: "grupo",
  groupOnly: true,
  async execute({ misa, message, from, sender, prefix, t }) {
    const jids = extractMentionedJids(message);
    const lids: string[] = [];
    for (const jid of jids) {
      const lid = await toLID(jid, misa);
      if (lid && !lids.includes(lid)) lids.push(lid);
    }

    let playerA = sender;
    let playerB = "";

    if (lids.length >= 2) {
      [playerA, playerB] = lids;
    } else if (lids.length === 1) {
      playerB = lids[0];
    } else {
      await replyX1(misa, message, from, `⚖️ Uso:\n• *${prefix}comparar @jogador* _(compara contigo)_\n• *${prefix}comparar @j1 @j2*`);
      return;
    }

    if (playerA === playerB) {
      await replyX1(misa, message, from, "❌ Escolha dois jogadores diferentes para comparar.");
      return;
    }

    const data = await readX1GroupData(from);
    const statsA = data.players[playerA];
    const statsB = data.players[playerB];
    if (!statsA && !statsB) {
      await replyX1(misa, message, from, "❌ Nenhum dos dois jogadores tem partidas confirmadas nesta temporada.");
      return;
    }

    const ranked = rankX1Players(Object.values(data.players));
    const rankA = ranked.findIndex((p) => p.userId === playerA) + 1;
    const rankB = ranked.findIndex((p) => p.userId === playerB) + 1;

    const pA = statsA ?? { points: 0, wins: 0, draws: 0, losses: 0, goalsFor: 0, goalsAgainst: 0, matches: 0, bestStreak: 0 };
    const pB = statsB ?? { points: 0, wins: 0, draws: 0, losses: 0, goalsFor: 0, goalsAgainst: 0, matches: 0, bestStreak: 0 };

    const winRateA = pA.matches > 0 ? Math.round((pA.wins / pA.matches) * 100) : 0;
    const winRateB = pB.matches > 0 ? Math.round((pB.wins / pB.matches) * 100) : 0;
    const divA = formatDivisionLabel(getX1DivisionKey(pA.points), t);
    const divB = formatDivisionLabel(getX1DivisionKey(pB.points), t);

    const h2h = await getX1Rivalry(from, playerA, playerB);

    const lines = [
      `╭─「 *⚖️ COMPARAÇÃO X1* 」`,
      "│",
      `│ 🔵 ${formatX1Mention(playerA)} ${rankA > 0 ? `(#${rankA})` : ""}`,
      `│    ${divA} · *${pA.points} pts*`,
      `│    ${pA.wins}V ${pA.draws}E ${pA.losses}D (${winRateA}% vit.) · ⚽ ${pA.goalsFor}:${pA.goalsAgainst}`,
      "│",
      `│ 🔴 ${formatX1Mention(playerB)} ${rankB > 0 ? `(#${rankB})` : ""}`,
      `│    ${divB} · *${pB.points} pts*`,
      `│    ${pB.wins}V ${pB.draws}E ${pB.losses}D (${winRateB}% vit.) · ⚽ ${pB.goalsFor}:${pB.goalsAgainst}`,
      "│",
      `│ ⚔️ *Confronto Direto (${h2h.totalMatches} jogos):*`,
      `│    ${formatX1Mention(playerA)} *${h2h.winsA}* x *${h2h.winsB}* ${formatX1Mention(playerB)} (${h2h.draws} emp.)`,
      "│",
      "╰─",
    ];

    await replyX1(misa, message, from, lines.join("\n"), [playerA, playerB]);
  },
};

export default compararCommand;
