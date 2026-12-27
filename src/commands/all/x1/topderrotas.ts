import { formatX1Mention, rankX1TopLosses, readX1GroupData } from "../../../helpers/x1.js";
import { replyX1 } from "../../../helpers/x1Messages.js";
import { Command } from "../../../types/Command.js";

const topDerrotasCommand: Command = {
  name: "topderrotas",
  aliases: ["derrotas", "rankderrotas", "maisderrotas"],
  description: "Shows the players with the most X1 losses in the current season",
  category: "grupo",
  groupOnly: true,
  async execute({ misa, message, from }) {
    const data = await readX1GroupData(from);
    const ranked = rankX1TopLosses(Object.values(data.players)).slice(0, 15);

    if (ranked.length === 0) {
      await replyX1(
        misa,
        message,
        from,
        `📉 Ainda não há jogadores com derrotas registadas na *Temporada ${data.seasonNumber}*.`,
      );
      return;
    }

    const medals = ["💀", "😵", "🥉"];
    const lines = [
      `╭─「 *📉 TOP DERROTAS X1 — TEMPORADA ${data.seasonNumber}* 」`,
      "│",
    ];

    for (const [idx, p] of ranked.entries()) {
      const pos = medals[idx] ?? `#${idx + 1}`;
      lines.push(
        `│ ${pos} ${formatX1Mention(p.userId)} — *${p.losses} derrota(s)* _(${p.wins}V ${p.draws}E ${p.losses}D · ${p.goalsAgainst} GS)_`,
      );
    }

    lines.push("│", "╰─");
    await replyX1(
      misa,
      message,
      from,
      lines.join("\n"),
      ranked.map((p) => p.userId),
    );
  },
};

export default topDerrotasCommand;
