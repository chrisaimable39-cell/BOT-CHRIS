/**
 * @author Hiudy · github.com/hiudyy
 * @project Misa Bot
 */
import { formatX1Mention, rankX1Streaks, readX1GroupData } from "../../../helpers/x1.js";
import { replyX1 } from "../../../helpers/x1Messages.js";
import { Command } from "../../../types/Command.js";

const sequenciaCommand: Command = {
  name: "sequencia",
  aliases: ["sequencias", "streak"],
  description: "Shows X1 win streaks in the current season",
  category: "grupo",
  groupOnly: true,
  async execute({ misa, message, from, t }) {
    const data = await readX1GroupData(from);
    const streaks = rankX1Streaks(Object.values(data.players)).slice(0, 15);

    if (streaks.length === 0) {
      await replyX1(misa, message, from, t("commands.sequencia.empty", { season: String(data.seasonNumber) }));
      return;
    }

    const items = streaks.map((player, index) =>
      t("commands.sequencia.item", {
        pos: String(index + 1),
        user: formatX1Mention(player.userId),
        current: String(player.currentStreak),
        best: String(player.bestStreak),
        points: String(player.points),
      }),
    );

    await replyX1(
      misa,
      message,
      from,
      t("commands.sequencia.text", {
        season: String(data.seasonNumber),
        items: items.join("\n"),
      }),
      streaks.map((player) => player.userId),
    );
  },
};

export default sequenciaCommand;
