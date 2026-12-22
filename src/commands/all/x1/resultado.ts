/**
 * @author Hiudy · github.com/hiudyy
 * @project Misa Bot
 */
import { formatX1Mention, parseX1Score, submitX1Result } from "../../../helpers/x1.js";
import { replyX1 } from "../../../helpers/x1Messages.js";
import { Command } from "../../../types/Command.js";

const resultadoCommand: Command = {
  name: "resultado",
  aliases: ["placar", "score"],
  description: "Submits the score of an active X1 match",
  category: "grupo",
  groupOnly: true,
  async execute({ misa, message, from, sender, rawArgs, prefix, t }) {
    const score = parseX1Score(rawArgs);
    if (!score) {
      await replyX1(misa, message, from, t("commands.resultado.usage", { prefix }));
      return;
    }

    const outcome = await submitX1Result(from, sender, score.myGoals, score.opponentGoals);
    if (!outcome.ok) {
      if (outcome.reason === "awaiting_your_confirmation") {
        const m = outcome.match!;
        await replyX1(
          misa,
          message,
          from,
          t("commands.resultado.awaitingYourConfirmation", {
            challenger: formatX1Mention(m.challenger),
            challenged: formatX1Mention(m.challenged),
            challengerGoals: String(m.challengerGoals ?? 0),
            challengedGoals: String(m.challengedGoals ?? 0),
            prefix,
          }),
          [m.challenger, m.challenged],
        );
        return;
      }

      await replyX1(misa, message, from, t("commands.resultado.noActiveMatch", { prefix }));
      return;
    }

    const m = outcome.match;
    const opponent = m.challenger === sender ? m.challenged : m.challenger;
    await replyX1(
      misa,
      message,
      from,
      t("commands.resultado.submitted", {
        submitter: formatX1Mention(sender),
        opponent: formatX1Mention(opponent),
        challenger: formatX1Mention(m.challenger),
        challenged: formatX1Mention(m.challenged),
        challengerGoals: String(m.challengerGoals ?? 0),
        challengedGoals: String(m.challengedGoals ?? 0),
        prefix,
      }),
      [sender, opponent, m.challenger, m.challenged],
    );
  },
};

export default resultadoCommand;
