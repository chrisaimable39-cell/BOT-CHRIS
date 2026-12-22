/**
 * @author Hiudy · github.com/hiudyy
 * @project Misa Bot
 */
import {
  formatX1Mention,
  getX1DivisionKey,
  rankX1Undefeated,
  readX1GroupData,
} from "../../../helpers/x1.js";
import { formatDivisionLabel, replyX1 } from "../../../helpers/x1Messages.js";
import { Command } from "../../../types/Command.js";

const invictosCommand: Command = {
  name: "invictos",
  aliases: ["unbeaten"],
  description: "Shows undefeated X1 players in the current season",
  category: "grupo",
  groupOnly: true,
  async execute({ misa, message, from, t }) {
    const data = await readX1GroupData(from);
    const undefeated = rankX1Undefeated(Object.values(data.players)).slice(0, 15);

    if (undefeated.length === 0) {
      await replyX1(misa, message, from, t("commands.invictos.empty", { season: String(data.seasonNumber) }));
      return;
    }

    const items = undefeated.map((player, index) =>
      t("commands.invictos.item", {
        pos: String(index + 1),
        user: formatX1Mention(player.userId),
        wins: String(player.wins),
        draws: String(player.draws),
        matches: String(player.matches),
        points: String(player.points),
        division: formatDivisionLabel(getX1DivisionKey(player.points), t),
      }),
    );

    await replyX1(
      misa,
      message,
      from,
      t("commands.invictos.text", {
        season: String(data.seasonNumber),
        items: items.join("\n"),
      }),
      undefeated.map((player) => player.userId),
    );
  },
};

export default invictosCommand;
