import { formatX1Mention, rankX1WorstDefense, readX1GroupData } from "../../../helpers/x1.js";
import { replyX1 } from "../../../helpers/x1Messages.js";
import { Command } from "../../../types/Command.js";

const peneiraCommand: Command = {
  name: "peneira",
  aliases: ["piordefesa", "maissofridos", "golossofridos"],
  description: "Shows the players who conceded the most goals in the current season",
  category: "grupo",
  groupOnly: true,
  async execute({ misa, message, from }) {
    const data = await readX1GroupData(from);
    const ranked = rankX1WorstDefense(Object.values(data.players)).slice(0, 15);

    if (ranked.length === 0) {
      await replyX1(
        misa,
        message,
        from,
        `🥅 Ainda não há golos sofridos registados na *Temporada ${data.seasonNumber}*.`,
      );
      return;
    }

    const icons = ["🥅", "🧀", "💀"];
    const lines = [
      `╭─「 *🥅 PENEIRA DA TEMPORADA ${data.seasonNumber}* 」`,
      "│ _Defesas mais vazadas do grupo_",
      "│",
    ];

    for (const [idx, p] of ranked.entries()) {
      const pos = icons[idx] ?? `#${idx + 1}`;
      const avg = (p.goalsAgainst / p.matches).toFixed(2);
      lines.push(
        `│ ${pos} ${formatX1Mention(p.userId)} — *${p.goalsAgainst} GS* _(${avg}/jogo · ${p.matches} jogos)_`,
      );
    }

    lines.push("│", "╰─");
    await replyX1(misa, message, from, lines.join("\n"), ranked.map((p) => p.userId));
  },
};

export default peneiraCommand;
