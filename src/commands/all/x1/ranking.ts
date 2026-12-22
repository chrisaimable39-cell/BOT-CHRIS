/**
 * @author Hiudy · github.com/hiudyy
 * @project Misa Bot
 */
import { getBotConfig } from "../../../config.js";
import {
  formatX1Mention,
  getX1DivisionKey,
  rankX1Players,
  readX1GroupData,
} from "../../../helpers/x1.js";
import { formatDivisionLabel, replyX1 } from "../../../helpers/x1Messages.js";
import { Command } from "../../../types/Command.js";

const rankingCommand: Command = {
  name: "ranking",
  aliases: ["rankx1", "x1ranking", "classificacao"],
  description: "Shows the general X1 leaderboard",
  category: "grupo",
  groupOnly: true,
  async execute({ misa, message, from, t }) {
    const [config, data] = await Promise.all([getBotConfig(), readX1GroupData(from)]);
    const ranked = rankX1Players(Object.values(data.players)).slice(0, 15);

    if (ranked.length === 0) {
      await replyX1(misa, message, from, t("commands.ranking.empty", { season: String(data.seasonNumber) }));
      return;
    }

    const items = ranked.map((player, index) => {
      const diff = player.goalsFor - player.goalsAgainst;
      return t("commands.ranking.item", {
        pos: String(index + 1),
        user: formatX1Mention(player.userId),
        division: formatDivisionLabel(getX1DivisionKey(player.points), t),
        points: String(player.points),
        matches: String(player.matches),
        wins: String(player.wins),
        draws: String(player.draws),
        losses: String(player.losses),
        goalDiff: diff > 0 ? `+${diff}` : String(diff),
      });
    });

    await replyX1(
      misa,
      message,
      from,
      t("commands.ranking.text", {
        botName: config.botName,
        season: String(data.seasonNumber),
        items: items.join("\n"),
      }),
      ranked.map((player) => player.userId),
    );
  },
};

export default rankingCommand;
