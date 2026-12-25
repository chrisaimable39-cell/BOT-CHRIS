import { readClansData, sortClans } from "../../../helpers/clans.js";
import { replyX1 } from "../../../helpers/x1Messages.js";
import { Command } from "../../../types/Command.js";

const topClasCommand: Command = {
  name: "topclas",
  aliases: ["rankingclas", "rankclas", "topclans"],
  description: "Shows the clan ranking",
  category: "grupo",
  groupOnly: true,
  async execute({ misa, message, from, prefix }) {
    const data = await readClansData(from);
    const ranked = sortClans(data.clans);

    if (ranked.length === 0) {
      await replyX1(
        misa,
        message,
        from,
        `🛡️ Ainda não existem clãs criados neste grupo.\n\nCrie o primeiro com *${prefix}cla criar <TAG> <Nome>*!`,
      );
      return;
    }

    const medals = ["🥇", "🥈", "🥉"];
    const lines = [
      `╭─「 *🏆 RANKING DE CLÃS — TEMPORADA ${data.seasonNumber}* 」`,
      "│",
    ];

    for (const [index, clan] of ranked.slice(0, 15).entries()) {
      const pos = medals[index] ?? `#${index + 1}`;
      const diff = clan.goalsFor - clan.goalsAgainst;
      const diffText = diff > 0 ? `+${diff}` : String(diff);
      lines.push(
        `│ ${pos} *[${clan.tag}] ${clan.name}* — *${clan.points} pts* (${clan.wins}V ${clan.draws}E ${clan.losses}D · SG ${diffText})`,
      );
      if (clan.coopWins > 0 || clan.friendlyWins > 0) {
        lines.push(`│     🤝 Coop: ${clan.coopWins}V · ⚔️ Amistosos: ${clan.friendlyWins}V`);
      }
    }

    lines.push("│");
    lines.push(`╰─ ℹ️ Use *${prefix}cla info <TAG>*, *${prefix}coop* ou *${prefix}amistoso*`);

    await replyX1(misa, message, from, lines.join("\n"));
  },
};

export default topClasCommand;
