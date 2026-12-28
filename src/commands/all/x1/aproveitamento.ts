import { formatX1Mention, rankX1WinRate, readX1GroupData } from "../../../helpers/x1.js";
import { replyX1 } from "../../../helpers/x1Messages.js";
import { Command } from "../../../types/Command.js";

const aproveitamentoCommand: Command = {
  name: "aproveitamento",
  aliases: ["winrate", "eficiencia"],
  description: "Ranks X1 players by points percentage",
  category: "grupo",
  groupOnly: true,
  async execute({ misa, message, from }) {
    const data = await readX1GroupData(from);
    const ranked = rankX1WinRate(Object.values(data.players), 3).slice(0, 15);

    if (ranked.length === 0) {
      await replyX1(
        misa,
        message,
        from,
        `📈 Ainda não há partidas confirmadas na *Temporada ${data.seasonNumber}*.`,
      );
      return;
    }

    const medals = ["🥇", "🥈", "🥉"];
    const lines = [
      `╭─「 *📈 RANKING DE APROVEITAMENTO — T${data.seasonNumber}* 」`,
      "│ _Pontos conquistados sobre pontos disputados_",
      "│",
    ];

    for (const [idx, entry] of ranked.entries()) {
      const pos = medals[idx] ?? `#${idx + 1}`;
      const p = entry.stats;
      lines.push(
        `│ ${pos} ${formatX1Mention(p.userId)} — *${entry.pct}%* _(${p.points} pts em ${p.matches} jogos · ${p.wins}V ${p.draws}E ${p.losses}D)_`,
      );
    }

    lines.push("│", "╰─");
    await replyX1(
      misa,
      message,
      from,
      lines.join("\n"),
      ranked.map((e) => e.stats.userId),
    );
  },
};

export default aproveitamentoCommand;
