import { formatX1Mention, getX1WeeklyPotw, readX1GroupData } from "../../../helpers/x1.js";
import { replyX1 } from "../../../helpers/x1Messages.js";
import { Command } from "../../../types/Command.js";

const potwCommand: Command = {
  name: "potw",
  aliases: ["jogadordasemana", "semanal", "topsemana"],
  description: "Shows the Player of the Week (last 7 days X1 ranking)",
  category: "grupo",
  groupOnly: true,
  async execute({ misa, message, from }) {
    const data = await readX1GroupData(from);
    const ranked = getX1WeeklyPotw(data).slice(0, 10);

    if (ranked.length === 0) {
      await replyX1(
        misa,
        message,
        from,
        "🌟 Ainda não houve nenhuma partida X1 confirmada nos últimos *7 dias*.",
      );
      return;
    }

    const medals = ["🌟", "🥈", "🥉"];
    const lines = [
      "╭─「 *🌟 JOGADOR DA SEMANA (POTW)* 」",
      "│ _Desempenho dos últimos 7 dias_",
      "│",
    ];

    for (const [idx, p] of ranked.entries()) {
      const pos = medals[idx] ?? `#${idx + 1}`;
      const diff = p.goalsFor - p.goalsAgainst;
      const diffText = diff > 0 ? `+${diff}` : String(diff);
      lines.push(
        `│ ${pos} ${formatX1Mention(p.userId)} — *${p.points} pts* _(${p.wins}V ${p.draws}E ${p.losses}D · SG ${diffText})_`,
      );
    }

    lines.push("│", `╰─ 👑 Destaque da semana: ${formatX1Mention(ranked[0].userId)}!`);
    await replyX1(misa, message, from, lines.join("\n"), ranked.map((p) => p.userId));
  },
};

export default potwCommand;
