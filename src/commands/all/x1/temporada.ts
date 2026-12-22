/**
 * @author Hiudy · github.com/hiudyy
 * @project Misa Bot
 */
import { getBotConfig } from "../../../config.js";
import { formatX1Mention, getX1DivisionKey, getX1SeasonSummary } from "../../../helpers/x1.js";
import { formatDivisionLabel, formatX1Date, replyX1 } from "../../../helpers/x1Messages.js";
import { Command } from "../../../types/Command.js";

const temporadaCommand: Command = {
  name: "temporada",
  aliases: ["season"],
  description: "Shows information about the current X1 season",
  category: "grupo",
  groupOnly: true,
  async execute({ misa, message, from, locale, t }) {
    const [config, summary] = await Promise.all([getBotConfig(), getX1SeasonSummary(from)]);
    const mentions: string[] = [];

    const leaderLine = summary.leader
      ? (mentions.push(summary.leader.userId), t("commands.temporada.leaderLine", {
        user: formatX1Mention(summary.leader.userId),
        points: String(summary.leader.points),
        division: formatDivisionLabel(getX1DivisionKey(summary.leader.points), t),
      }))
      : t("commands.temporada.none");

    const topScorerLine = summary.topScorer
      ? (mentions.push(summary.topScorer.userId), t("commands.temporada.topScorerLine", {
        user: formatX1Mention(summary.topScorer.userId),
        goals: String(summary.topScorer.goalsFor),
      }))
      : t("commands.temporada.none");

    await replyX1(
      misa,
      message,
      from,
      t("commands.temporada.text", {
        botName: config.botName,
        season: String(summary.seasonNumber),
        startedAt: formatX1Date(summary.startedAt, locale),
        matches: String(summary.totalMatches),
        goals: String(summary.totalGoals),
        players: String(summary.totalPlayers),
        leader: leaderLine,
        topScorer: topScorerLine,
      }),
      mentions,
    );
  },
};

export default temporadaCommand;
