/**
 * @author Hiudy · github.com/hiudyy
 * @project Misa Bot
 */
import { acceptX1Challenge, formatX1Mention } from "../../../helpers/x1.js";
import { replyX1, resolveOptionalTargetLid } from "../../../helpers/x1Messages.js";
import { Command } from "../../../types/Command.js";

const aceitarCommand: Command = {
  name: "aceitar",
  aliases: ["aceitarx1", "accept"],
  description: "Accepts a pending X1 challenge",
  category: "grupo",
  groupOnly: true,
  async execute({ misa, message, from, sender, prefix, t }) {
    const target = await resolveOptionalTargetLid(message, misa);
    if (target.status === "lid_failed") {
      await replyX1(misa, message, from, t("commands.x1.lidFailed"));
      return;
    }

    const filter = target.status === "ok" ? target.lid : undefined;
    const outcome = await acceptX1Challenge(from, sender, filter);

    if (!outcome.ok) {
      if (outcome.reason === "already_in_match") {
        await replyX1(misa, message, from, t("commands.aceitar.alreadyInMatch"));
        return;
      }
      if (outcome.reason === "challenger_in_match") {
        const opp = outcome.match!.challenger;
        await replyX1(
          misa,
          message,
          from,
          t("commands.aceitar.challengerInMatch", { challenger: formatX1Mention(opp) }),
          [opp],
        );
        return;
      }
      await replyX1(misa, message, from, t("commands.aceitar.noChallenge"));
      return;
    }

    await replyX1(
      misa,
      message,
      from,
      t("commands.aceitar.accepted", {
        challenger: formatX1Mention(outcome.match.challenger),
        challenged: formatX1Mention(outcome.match.challenged),
        prefix,
      }),
      [outcome.match.challenger, outcome.match.challenged],
    );
  },
};

export default aceitarCommand;
