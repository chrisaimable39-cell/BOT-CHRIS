/**
 * @author Hiudy · github.com/hiudyy
 * @project Misa Bot
 */
import { declineX1Challenge, formatX1Mention } from "../../../helpers/x1.js";
import { replyX1, resolveOptionalTargetLid } from "../../../helpers/x1Messages.js";
import { Command } from "../../../types/Command.js";

const recusarCommand: Command = {
  name: "recusar",
  aliases: ["recusarx1", "decline"],
  description: "Declines a pending X1 challenge or rejects an unconfirmed score",
  category: "grupo",
  groupOnly: true,
  async execute({ misa, message, from, sender, prefix, t }) {
    const target = await resolveOptionalTargetLid(message, misa);
    if (target.status === "lid_failed") {
      await replyX1(misa, message, from, t("commands.x1.lidFailed"));
      return;
    }

    const filter = target.status === "ok" ? target.lid : undefined;
    const outcome = await declineX1Challenge(from, sender, filter);

    if (!outcome.ok) {
      if (outcome.reason === "match_already_accepted") {
        await replyX1(misa, message, from, t("commands.recusar.matchAlreadyAccepted", { prefix }));
        return;
      }
      await replyX1(misa, message, from, t("commands.recusar.noChallenge"));
      return;
    }

    const { match, action } = outcome;
    if (action === "declined_challenge") {
      await replyX1(
        misa,
        message,
        from,
        t("commands.recusar.declined", {
          challenged: formatX1Mention(match.challenged),
          challenger: formatX1Mention(match.challenger),
        }),
        [match.challenged, match.challenger],
      );
      return;
    }

    if (action === "cancelled_challenge") {
      await replyX1(
        misa,
        message,
        from,
        t("commands.recusar.cancelled", {
          challenger: formatX1Mention(match.challenger),
          challenged: formatX1Mention(match.challenged),
        }),
        [match.challenger, match.challenged],
      );
      return;
    }

    if (action === "withdrew_result") {
      await replyX1(
        misa,
        message,
        from,
        t("commands.recusar.withdrewResult", {
          player: formatX1Mention(sender),
          prefix,
        }),
        [sender],
      );
      return;
    }

    await replyX1(
      misa,
      message,
      from,
      t("commands.recusar.rejectedResult", {
        player: formatX1Mention(sender),
        challenger: formatX1Mention(match.challenger),
        challenged: formatX1Mention(match.challenged),
        prefix,
      }),
      [sender, match.challenger, match.challenged],
    );
  },
};

export default recusarCommand;
