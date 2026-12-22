/**
 * @author Hiudy · github.com/hiudyy
 * @project Misa Bot
 */
import { formatX1Mention, resetX1Season } from "../../../helpers/x1.js";
import { replyX1 } from "../../../helpers/x1Messages.js";
import { Command } from "../../../types/Command.js";

const resetCommand: Command = {
  name: "reset",
  aliases: ["resetx1", "resetartemporada"],
  description: "Resets the current X1 season (group admins only)",
  category: "grupo",
  groupOnly: true,
  adminOnly: true,
  async execute({ misa, message, from, t }) {
    const { previousSeason, newSeasonNumber } = await resetX1Season(from);

    if (previousSeason.champion) {
      await replyX1(
        misa,
        message,
        from,
        t("commands.reset.successWithChampion", {
          oldSeason: String(previousSeason.seasonNumber),
          newSeason: String(newSeasonNumber),
          champion: formatX1Mention(previousSeason.champion),
          points: String(previousSeason.championPoints),
          matches: String(previousSeason.totalMatches),
        }),
        [previousSeason.champion],
      );
      return;
    }

    await replyX1(
      misa,
      message,
      from,
      t("commands.reset.success", {
        oldSeason: String(previousSeason.seasonNumber),
        newSeason: String(newSeasonNumber),
      }),
    );
  },
};

export default resetCommand;
