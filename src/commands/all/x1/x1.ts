/**
 * @author Hiudy · github.com/hiudyy
 * @project Misa Bot
 */
import { toLID } from "../../../helpers/toLID.js";
import { createX1Challenge, formatX1Mention } from "../../../helpers/x1.js";
import { replyX1, resolveOptionalTargetLid } from "../../../helpers/x1Messages.js";
import { quickBtn } from "../../../helpers/interactiveButtons.js";
import { Command } from "../../../types/Command.js";

const x1Command: Command = {
  name: "x1",
  aliases: ["desafiar"],
  description: "Challenges another player to an X1 match",
  category: "grupo",
  groupOnly: true,
  async execute({ misa, message, from, sender, prefix, t }) {
    const target = await resolveOptionalTargetLid(message, misa);
    if (target.status === "none") {
      await replyX1(misa, message, from, t("commands.x1.usage", { prefix }));
      return;
    }
    if (target.status === "lid_failed") {
      await replyX1(misa, message, from, t("commands.x1.lidFailed"));
      return;
    }

    const botLID = misa.user?.id ? await toLID(misa.user.id, misa) : null;
    if (botLID && target.lid === botLID) {
      await replyX1(misa, message, from, t("commands.x1.cannotChallengeBot"));
      return;
    }

    const outcome = await createX1Challenge(from, sender, target.lid);
    if (!outcome.ok) {
      if (outcome.reason === "self_challenge") {
        await replyX1(misa, message, from, t("commands.x1.selfChallenge"));
        return;
      }
      if (outcome.reason === "challenger_in_match") {
        await replyX1(misa, message, from, t("commands.x1.challengerInMatch"));
        return;
      }
      if (outcome.reason === "challenger_has_pending") {
        const opp = outcome.match!.challenged;
        await replyX1(
          misa,
          message,
          from,
          t("commands.x1.challengerHasPending", { opponent: formatX1Mention(opp), prefix }),
          [opp],
        );
        return;
      }
      if (outcome.reason === "challenged_in_match") {
        await replyX1(
          misa,
          message,
          from,
          t("commands.x1.challengedInMatch", { opponent: formatX1Mention(target.lid) }),
          [target.lid],
        );
        return;
      }
      await replyX1(
        misa,
        message,
        from,
        t("commands.x1.alreadyChallenged", { opponent: formatX1Mention(target.lid) }),
        [target.lid],
      );
      return;
    }

    await replyX1(
      misa,
      message,
      from,
      t("commands.x1.challengeSent", {
        challenger: formatX1Mention(sender),
        challenged: formatX1Mention(target.lid),
        prefix,
      }),
      [sender, target.lid],
      [
        quickBtn("✅ Aceitar", `${prefix}aceitar`),
        quickBtn("❌ Recusar", `${prefix}recusar`),
      ],
    );
  },
};

export default x1Command;
