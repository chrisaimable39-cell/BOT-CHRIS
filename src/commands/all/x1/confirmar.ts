/**
 * @author Hiudy · github.com/hiudyy
 * @project Misa Bot
 */
import { getBotConfig } from "../../../config.js";
import { confirmX1Result, formatX1Mention, getX1DivisionKey } from "../../../helpers/x1.js";
import { formatDivisionLabel, replyX1 } from "../../../helpers/x1Messages.js";
import { Command } from "../../../types/Command.js";

const confirmarCommand: Command = {
  name: "confirmar",
  aliases: ["confirmarx1", "confirm"],
  description: "Confirms the submitted X1 match result",
  category: "grupo",
  groupOnly: true,
  async execute({ misa, message, from, sender, prefix, t }) {
    const outcome = await confirmX1Result(from, sender);
    if (!outcome.ok) {
      if (outcome.reason === "cannot_confirm_own_result") {
        const m = outcome.match!;
        const opponent = m.challenger === sender ? m.challenged : m.challenger;
        await replyX1(
          misa,
          message,
          from,
          t("commands.confirmar.cannotConfirmOwn", { opponent: formatX1Mention(opponent) }),
          [opponent],
        );
        return;
      }
      if (outcome.reason === "no_result_submitted") {
        await replyX1(misa, message, from, t("commands.confirmar.noResultSubmitted", { prefix }));
        return;
      }
      if (outcome.reason === "already_counted") {
        await replyX1(misa, message, from, t("commands.confirmar.alreadyCounted"));
        return;
      }
      await replyX1(misa, message, from, t("commands.confirmar.noActiveMatch", { prefix }));
      return;
    }

    const config = await getBotConfig();
    const { match, challengerStats, challengedStats } = outcome;
    const challengerDiv = formatDivisionLabel(getX1DivisionKey(challengerStats.points), t);
    const challengedDiv = formatDivisionLabel(getX1DivisionKey(challengedStats.points), t);

    const challengerGoals = match.challengerGoals ?? 0;
    const challengedGoals = match.challengedGoals ?? 0;
    const resultLine = challengerGoals === challengedGoals
      ? t("commands.confirmar.drawLine")
      : t("commands.confirmar.winnerLine", {
        winner: formatX1Mention(challengerGoals > challengedGoals ? match.challenger : match.challenged),
      });

    await replyX1(
      misa,
      message,
      from,
      t("commands.confirmar.confirmed", {
        botName: config.botName,
        challenger: formatX1Mention(match.challenger),
        challenged: formatX1Mention(match.challenged),
        challengerGoals: String(challengerGoals),
        challengedGoals: String(challengedGoals),
        resultLine,
        challengerPoints: String(challengerStats.points),
        challengedPoints: String(challengedStats.points),
        challengerDivision: challengerDiv,
        challengedDivision: challengedDiv,
      }),
      [match.challenger, match.challenged],
    );
  },
};

export default confirmarCommand;
