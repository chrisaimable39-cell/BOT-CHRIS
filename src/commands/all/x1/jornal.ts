import { getBotConfig } from "../../../config.js";
import { readClansData, sortClans } from "../../../helpers/clans.js";
import { readLeagueData } from "../../../helpers/liga.js";
import { readTournamentData } from "../../../helpers/torneio.js";
import {
  formatX1Mention,
  getX1Fregueses,
  getX1Goleadas,
  getX1WeeklyPotw,
  rankX1Players,
  rankX1TopGoals,
  rankX1WorstDefense,
  readX1GroupData,
} from "../../../helpers/x1.js";
import { replyX1 } from "../../../helpers/x1Messages.js";
import { Command } from "../../../types/Command.js";

const jornalCommand: Command = {
  name: "jornal",
  aliases: ["noticias", "manchetes", "resenha"],
  description: "Generates an automatic sports newspaper with group highlights",
  category: "grupo",
  groupOnly: true,
  async execute({ misa, message, from }) {
    const [config, x1Data, clansData, league, tournament] = await Promise.all([
      getBotConfig(),
      readX1GroupData(from),
      readClansData(from),
      readLeagueData(from),
      readTournamentData(from),
    ]);

    const players = Object.values(x1Data.players);
    const ranked = rankX1Players(players);

    if (ranked.length === 0 && clansData.clans.length === 0 && !league && !tournament) {
      await replyX1(
        misa,
        message,
        from,
        "📰 *EDIÇÃO DE HOJE:* Ainda não há partidas registadas para gerar manchetes!",
      );
      return;
    }

    const mentions: string[] = [];
    const lines = [
      `╭─「 *📰 JORNAL ${config.botName.toUpperCase()} — EDIÇÃO T${x1Data.seasonNumber}* 」`,
      "│",
    ];

    if (ranked.length > 0) {
      const leader = ranked[0];
      mentions.push(leader.userId);
      const streakMsg = leader.currentStreak >= 2
        ? ` e já soma *${leader.currentStreak} vitórias seguidas*!`
        : "!";
      lines.push("│ 🚨 *MANCHETE PRINCIPAL:*");
      lines.push(`│    ${formatX1Mention(leader.userId)} segue no topo com *${leader.points} pts*${streakMsg}`);
      lines.push("│");
    }

    const lastMatch = x1Data.confirmedMatches[x1Data.confirmedMatches.length - 1];
    if (lastMatch) {
      mentions.push(lastMatch.challenger, lastMatch.challenged);
      const cG = lastMatch.challengerGoals ?? 0;
      const dG = lastMatch.challengedGoals ?? 0;
      const diff = Math.abs(cG - dG);
      const headline = diff >= 3 ? "💥 *ATROPELO RECENTE:*" : "⚽ *ÚLTIMO RESULTADO:*";
      lines.push(`│ ${headline}`);
      lines.push(`│    ${formatX1Mention(lastMatch.challenger)} *${cG} x ${dG}* ${formatX1Mention(lastMatch.challenged)}`);
      lines.push("│");
    }

    const bigBlowout = getX1Goleadas(x1Data, 3)[0];
    if (bigBlowout && bigBlowout.id !== lastMatch?.id) {
      mentions.push(bigBlowout.challenger, bigBlowout.challenged);
      lines.push("│ 🔥 *MAIOR GOLEADA DA TEMPORADA:*");
      lines.push(`│    ${formatX1Mention(bigBlowout.challenger)} *${bigBlowout.challengerGoals} x ${bigBlowout.challengedGoals}* ${formatX1Mention(bigBlowout.challenged)}`);
      lines.push("│");
    }

    const topScorer = rankX1TopGoals(players)[0];
    const potw = getX1WeeklyPotw(x1Data)[0];
    if (topScorer || potw) {
      lines.push("│ 🌟 *DESTAQUES INDIVIDUAIS:*");
      if (topScorer) {
        mentions.push(topScorer.userId);
        lines.push(`│    • Artilheiro: ${formatX1Mention(topScorer.userId)} (*${topScorer.goalsFor} golos*)`);
      }
      if (potw) {
        mentions.push(potw.userId);
        lines.push(`│    • Craque da Semana: ${formatX1Mention(potw.userId)} (*${potw.points} pts* em 7 dias)`);
      }
      lines.push("│");
    }

    const topClan = sortClans(clansData.clans).find((c) => c.points > 0);
    if (topClan) {
      lines.push(`│ 🛡️ *CLÃ EM ALTA:* *[${topClan.tag}] ${topClan.name}* lidera com *${topClan.points} pts*!`);
      lines.push("│");
    }

    if (league && league.status === "in_progress") {
      const remaining = league.matches.filter((m) => m.status !== "confirmed").length;
      lines.push(`│ 🏟️ *LIGA (${league.name}):* faltam *${remaining} jogo(s)* para encerrar!`);
    }
    if (tournament && tournament.status === "in_progress") {
      lines.push(`│ 🏆 *TORNEIO (${tournament.name}):* está na *Ronda ${tournament.currentRound}*!`);
    }

    const topFregues = getX1Fregueses(x1Data)[0];
    const worstDef = rankX1WorstDefense(players)[0];
    if (topFregues || worstDef) {
      lines.push("│");
      lines.push("│ 😂 *COLUNA DA ZOEIRA:*");
      if (topFregues) {
        mentions.push(topFregues.boss, topFregues.fregues);
        lines.push(`│    • ${formatX1Mention(topFregues.fregues)} não vê a cor da bola contra ${formatX1Mention(topFregues.boss)} (${topFregues.bossWins}V-${topFregues.freguesWins}D).`);
      }
      if (worstDef) {
        mentions.push(worstDef.userId);
        lines.push(`│    • ${formatX1Mention(worstDef.userId)} lidera a peneira com *${worstDef.goalsAgainst} golos sofridos*!`);
      }
    }

    lines.push("│", "╰─ _Edição gerada automaticamente com os dados do grupo._");
    await replyX1(misa, message, from, lines.join("\n"), mentions);
  },
};

export default jornalCommand;
