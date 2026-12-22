/**
 * @author Hiudy · github.com/hiudyy
 * @project Misa Bot
 */
import { formatX1Mention, rankX1TopGoals, readX1GroupData } from "../../../helpers/x1.js";
import { replyX1 } from "../../../helpers/x1Messages.js";
import { Command } from "../../../types/Command.js";

const topgolosCommand: Command = {
  name: "topgolos",
  aliases: ["artilharia", "artilheiros", "golos"],
  description: "Shows the X1 top goalscorers ranking",
  category: "grupo",
  groupOnly: true,
  async execute({ misa, message, from, t }) {
    const data = await readX1GroupData(from);
    const ranked = rankX1TopGoals(Object.values(data.players)).slice(0, 15);

    if (ranked.length === 0) {
      await replyX1(misa, message, from, t("commands.topgolos.empty", { season: String(data.seasonNumber) }));
      return;
    }

    const items = ranked.map((player, index) => {
      const avg = player.matches > 0 ? (player.goalsFor / player.matches).toFixed(2) : "0.00";
      return t("commands.topgolos.item", {
        pos: String(index + 1),
        user: formatX1Mention(player.userId),
        goals: String(player.goalsFor),
        matches: String(player.matches),
        avg,
      });
    });

    await replyX1(
      misa,
      message,
      from,
      t("commands.topgolos.text", {
        season: String(data.seasonNumber),
        items: items.join("\n"),
      }),
      ranked.map((player) => player.userId),
    );
  },
};

export default topgolosCommand;
