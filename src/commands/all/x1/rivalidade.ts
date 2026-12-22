/**
 * @author Hiudy · github.com/hiudyy
 * @project Misa Bot
 */
import { extractMentionedUserJids } from "../../../helpers/targetUser.js";
import { toLID } from "../../../helpers/toLID.js";
import { formatX1Mention, getX1Rivalry } from "../../../helpers/x1.js";
import { replyX1, resolveOptionalTargetLid } from "../../../helpers/x1Messages.js";
import { Command } from "../../../types/Command.js";

const rivalidadeCommand: Command = {
  name: "rivalidade",
  aliases: ["h2h", "confronto"],
  description: "Shows head-to-head X1 match history between two players",
  category: "grupo",
  groupOnly: true,
  async execute({ misa, message, from, sender, prefix, t }) {
    const mentioned = extractMentionedUserJids(message);
    let playerA = sender;
    let playerB: string | null = null;

    if (mentioned.length >= 2) {
      const [lidA, lidB] = await Promise.all([toLID(mentioned[0]!, misa), toLID(mentioned[1]!, misa)]);
      if (!lidA || !lidB) {
        await replyX1(misa, message, from, t("commands.x1.lidFailed"));
        return;
      }
      playerA = lidA;
      playerB = lidB;
    } else {
      const resolved = await resolveOptionalTargetLid(message, misa);
      if (resolved.status === "none") {
        await replyX1(misa, message, from, t("commands.rivalidade.usage", { prefix }));
        return;
      }
      if (resolved.status === "lid_failed") {
        await replyX1(misa, message, from, t("commands.x1.lidFailed"));
        return;
      }
      playerB = resolved.lid;
    }

    if (playerA === playerB) {
      await replyX1(misa, message, from, t("commands.rivalidade.samePlayer"));
      return;
    }

    const rivalry = await getX1Rivalry(from, playerA, playerB);
    if (rivalry.totalMatches === 0) {
      await replyX1(
        misa,
        message,
        from,
        t("commands.rivalidade.empty", {
          playerA: formatX1Mention(playerA),
          playerB: formatX1Mention(playerB),
        }),
        [playerA, playerB],
      );
      return;
    }

    const recentLines = rivalry.recentMatches
      .map((match) =>
        t("commands.rivalidade.recentItem", {
          playerA: formatX1Mention(playerA),
          playerB: formatX1Mention(playerB),
          goalsA: String(match.goalsA),
          goalsB: String(match.goalsB),
        }),
      )
      .join("\n");

    await replyX1(
      misa,
      message,
      from,
      t("commands.rivalidade.text", {
        playerA: formatX1Mention(playerA),
        playerB: formatX1Mention(playerB),
        total: String(rivalry.totalMatches),
        winsA: String(rivalry.winsA),
        draws: String(rivalry.draws),
        winsB: String(rivalry.winsB),
        goalsA: String(rivalry.goalsA),
        goalsB: String(rivalry.goalsB),
        recent: recentLines,
      }),
      [playerA, playerB],
    );
  },
};

export default rivalidadeCommand;
