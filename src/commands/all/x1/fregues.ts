import { formatX1Mention, getX1Fregueses, readX1GroupData } from "../../../helpers/x1.js";
import { replyX1, resolveOptionalTargetLid } from "../../../helpers/x1Messages.js";
import { Command } from "../../../types/Command.js";

const freguesCommand: Command = {
  name: "fregues",
  aliases: ["fregueses", "freguesia", "pato"],
  description: "Shows the biggest one-sided X1 rivalries (fregueses)",
  category: "grupo",
  groupOnly: true,
  async execute({ misa, message, from, prefix }) {
    const target = await resolveOptionalTargetLid(message, misa);
    if (target.status === "lid_failed") {
      await replyX1(misa, message, from, "❌ Não foi possível identificar o jogador mencionado.");
      return;
    }

    const data = await readX1GroupData(from);
    const targetId = target.status === "ok" ? target.lid : undefined;
    const list = getX1Fregueses(data, targetId).slice(0, 12);

    if (list.length === 0) {
      await replyX1(
        misa,
        message,
        from,
        targetId
          ? `👑 ${formatX1Mention(targetId)} ainda não tem nenhum freguês (mínimo de 2 jogos com vantagem de vitórias).`
          : `👑 Ainda não há freguesias registadas na *Temporada ${data.seasonNumber}* _(mínimo de 2 jogos entre os mesmos jogadores)_.`,
        targetId ? [targetId] : [],
      );
      return;
    }

    const mentions: string[] = [];
    const header = targetId
      ? `╭─「 *👑 FREGUESES DE ${formatX1Mention(targetId)}* 」`
      : `╭─「 *👑 MAIORES FREGUESES — TEMPORADA ${data.seasonNumber}* 」`;

    const lines = [header, "│"];

    for (const [idx, item] of list.entries()) {
      mentions.push(item.boss, item.fregues);
      const badge = item.freguesWins === 0 ? " 💯" : "";
      if (targetId) {
        lines.push(
          `│ *#${idx + 1}* ${formatX1Mention(item.fregues)} — *${item.bossWins}V ${item.draws}E ${item.freguesWins}D*${badge} _(Golos ${item.bossGoals}:${item.freguesGoals})_`,
        );
      } else {
        lines.push(
          `│ *#${idx + 1}* ${formatX1Mention(item.fregues)} é freguês de ${formatX1Mention(item.boss)} — *${item.bossWins}V ${item.draws}E ${item.freguesWins}D*${badge}`,
        );
      }
    }

    lines.push("│", `╰─ 💡 Use *${prefix}fregues @jogador* para ver os fregueses de alguém.`);
    await replyX1(misa, message, from, lines.join("\n"), mentions);
  },
};

export default freguesCommand;
