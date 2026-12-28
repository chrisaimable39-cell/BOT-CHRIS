import { readClansData, sortClans } from "../../../helpers/clans.js";
import {
  type X1PlayerStats,
  formatX1Mention,
  getX1DivisionKey,
  getX1Fregueses,
  rankX1Players,
  rankX1Streaks,
  rankX1TopGoals,
  readX1GroupData,
} from "../../../helpers/x1.js";
import { formatDivisionLabel, replyX1 } from "../../../helpers/x1Messages.js";
import { Command } from "../../../types/Command.js";

function pickMvp(players: X1PlayerStats[]): X1PlayerStats | null {
  const active = players.filter((p) => p.matches > 0);
  if (active.length === 0) return null;
  const eligible = active.filter((p) => p.matches >= 3);
  const pool = eligible.length > 0 ? eligible : active;

  return [...pool].sort((a, b) => {
    const winRateA = a.wins / a.matches;
    const winRateB = b.wins / b.matches;
    const diffA = a.goalsFor - a.goalsAgainst;
    const diffB = b.goalsFor - b.goalsAgainst;
    return b.points - a.points
      || winRateB - winRateA
      || diffB - diffA
      || b.goalsFor - a.goalsFor
      || a.userId.localeCompare(b.userId);
  })[0] ?? null;
}

function pickBestDefense(players: X1PlayerStats[]): X1PlayerStats | null {
  const active = players.filter((p) => p.matches > 0);
  if (active.length === 0) return null;
  const eligible = active.filter((p) => p.matches >= 3);
  const pool = eligible.length > 0 ? eligible : active;

  return [...pool].sort((a, b) => {
    const avgA = a.goalsAgainst / a.matches;
    const avgB = b.goalsAgainst / b.matches;
    return avgA - avgB
      || b.matches - a.matches
      || a.goalsAgainst - b.goalsAgainst
      || b.points - a.points
      || a.userId.localeCompare(b.userId);
  })[0] ?? null;
}

const bolaDeOuroCommand: Command = {
  name: "boladeouro",
  aliases: ["premios", "mvp", "awards"],
  description: "Shows the season awards (Ballon d'Or, Golden Boot, Golden Glove, and more)",
  category: "grupo",
  groupOnly: true,
  async execute({ misa, message, from, t }) {
    const [data, clansData] = await Promise.all([
      readX1GroupData(from),
      readClansData(from),
    ]);

    const players = Object.values(data.players);
    const ranked = rankX1Players(players);

    if (ranked.length === 0) {
      await replyX1(
        misa,
        message,
        from,
        `🏅 Ainda não há partidas confirmadas na *Temporada ${data.seasonNumber}* para entregar os prémios da Bola de Ouro.`,
      );
      return;
    }

    const mvp = pickMvp(players);
    const topScorer = rankX1TopGoals(players)[0] ?? null;
    const bestDefense = pickBestDefense(players);
    const topStreak = rankX1Streaks(players)[0] ?? null;
    const topFregues = getX1Fregueses(data)[0] ?? null;
    const topClan = sortClans(clansData.clans).find((c) => c.points > 0) ?? null;

    const mentions: string[] = [];
    const lines = [
      `╭─「 *🏅 BOLA DE OURO — TEMPORADA ${data.seasonNumber}* 」`,
      "│ _Prémios oficiais da temporada_",
      "│",
    ];

    if (mvp) {
      mentions.push(mvp.userId);
      const winRate = Math.round((mvp.wins / mvp.matches) * 100);
      const div = formatDivisionLabel(getX1DivisionKey(mvp.points), t);
      lines.push("│ 🏅 *BOLA DE OURO (MVP)*");
      lines.push(`│    ${formatX1Mention(mvp.userId)} — *${mvp.points} pts* (${div})`);
      lines.push(`│    _${mvp.wins}V ${mvp.draws}E ${mvp.losses}D · ${winRate}% de vitórias_`);
      lines.push("│");
    }

    if (topScorer) {
      mentions.push(topScorer.userId);
      const avgGoals = (topScorer.goalsFor / topScorer.matches).toFixed(2);
      lines.push("│ ⚽ *BOTA DE OURO (Artilheiro)*");
      lines.push(`│    ${formatX1Mention(topScorer.userId)} — *${topScorer.goalsFor} golos* _(${avgGoals}/jogo)_`);
      lines.push("│");
    }

    if (bestDefense) {
      mentions.push(bestDefense.userId);
      const avgConceded = (bestDefense.goalsAgainst / bestDefense.matches).toFixed(2);
      lines.push("│ 🧤 *LUVA DE OURO (Melhor Defesa)*");
      lines.push(`│    ${formatX1Mention(bestDefense.userId)} — *${avgConceded} GS/jogo* _(${bestDefense.goalsAgainst} em ${bestDefense.matches} jogos)_`);
      lines.push("│");
    }

    if (topStreak && topStreak.bestStreak > 0) {
      mentions.push(topStreak.userId);
      lines.push("│ 🔥 *MAIOR SEQUÊNCIA DE VITÓRIAS*");
      lines.push(`│    ${formatX1Mention(topStreak.userId)} — *${topStreak.bestStreak} vitória(s) seguida(s)*`);
      lines.push("│");
    }

    if (topFregues) {
      mentions.push(topFregues.boss, topFregues.fregues);
      lines.push("│ 👑 *MAIOR DOMÍNIO DA TEMPORADA*");
      lines.push(`│    ${formatX1Mention(topFregues.boss)} sobre ${formatX1Mention(topFregues.fregues)} _(${topFregues.bossWins}V ${topFregues.draws}E ${topFregues.freguesWins}D)_`);
      lines.push("│");
    }

    if (topClan) {
      mentions.push(...topClan.members);
      lines.push("│ 🛡️ *MELHOR CLÃ*");
      lines.push(`│    *[${topClan.tag}] ${topClan.name}* — *${topClan.points} pts* (${topClan.wins}V ${topClan.draws}E ${topClan.losses}D)`);
      lines.push("│");
    }

    lines.push(`╰─ 📊 Total de jogadores no ranking: *${ranked.length}*`);
    await replyX1(misa, message, from, lines.join("\n"), mentions);
  },
};

export default bolaDeOuroCommand;
