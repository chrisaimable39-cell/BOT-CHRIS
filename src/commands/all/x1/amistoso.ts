import {
  type ClanFriendly,
  type FriendlySummary,
  adminCancelFriendly,
  adminForceFriendlyDuel,
  confirmFriendlyResult,
  readClansData,
  sortClansByFriendlyWins,
  startClanFriendly,
  submitFriendlyResult,
} from "../../../helpers/clans.js";
import { formatX1Mention, parseX1Score } from "../../../helpers/x1.js";
import { replyX1 } from "../../../helpers/x1Messages.js";
import { Command } from "../../../types/Command.js";

function formatFriendlyBoard(friendly: ClanFriendly, prefix: string): { text: string; mentions: string[] } {
  const mentions: string[] = [];
  const lines = [
    `╭─「 *⚔️ AMISTOSO: [${friendly.clanATag}] vs [${friendly.clanBTag}]* 」`,
    "│",
  ];

  for (const d of friendly.duels) {
    mentions.push(d.playerA, d.playerB);
    let statusText = "⏳ Pendente";
    if (d.status === "pending_confirm") {
      statusText = `📝 *${d.goalsA} x ${d.goalsB}* _(aguarda confirmar)_`;
    } else if (d.status === "confirmed") {
      statusText = `✅ *${d.goalsA} x ${d.goalsB}*`;
    }
    lines.push(`│ *Duelo ${d.index}:* ${formatX1Mention(d.playerA)} 🆚 ${formatX1Mention(d.playerB)} — ${statusText}`);
  }

  if (friendly.benchedA.length > 0) {
    mentions.push(...friendly.benchedA);
    lines.push(`│ 🪑 Folga [${friendly.clanATag}]: ${friendly.benchedA.map(formatX1Mention).join(", ")}`);
  }
  if (friendly.benchedB.length > 0) {
    mentions.push(...friendly.benchedB);
    lines.push(`│ 🪑 Folga [${friendly.clanBTag}]: ${friendly.benchedB.map(formatX1Mention).join(", ")}`);
  }

  lines.push("│");
  lines.push(`╰─ _Cada par envia: ${prefix}amistoso res <nº> X-Y e ${prefix}amistoso confirmar <nº>_`);

  return { text: lines.join("\n"), mentions: [...new Set(mentions)] };
}

function formatCompletionMessage(friendly: ClanFriendly, summary: FriendlySummary): string {
  const header = [
    `🏁 *AMISTOSO ENCERRADO: [${friendly.clanATag}] vs [${friendly.clanBTag}]*`,
    "",
    `📊 *Placar final dos duelos:* [${summary.clanATag}] *${summary.winsA} x ${summary.winsB}* [${summary.clanBTag}]`
      + (summary.draws > 0 ? ` _(${summary.draws} empate(s))_` : ""),
    "",
  ];

  if (summary.winnerSide === "draw") {
    header.push("🤝 *EMPATE!* Cada clã ganhou *+2 pts* no ranking!");
  } else {
    header.push(`🏆 *CLÃ VENCEDOR:* *[${summary.winnerTag}] ${summary.winnerName}* (+5 pts no ranking)!`);
  }

  return header.join("\n");
}

const amistosoCommand: Command = {
  name: "amistoso",
  aliases: ["guerra", "xcla"],
  description: "Clan friendly draw and match management",
  category: "grupo",
  groupOnly: true,
  async execute({ misa, message, from, sender, args, prefix, isAdmin, isOwner }) {
    const sub = (args[0] ?? "").toLowerCase();

    if (!sub) {
      const data = await readClansData(from);
      const lines = [
        "╭─「 *⚔️ AMISTOSO DE CLÃS (SORTEIO X1)* 」",
        "│",
        `│ • *${prefix}amistoso <TAG1> <TAG2>* _(admin — sorteia os X1)_`,
        `│ • *${prefix}amistoso res <nº> 3-1* — enviar placar do duelo`,
        `│ • *${prefix}amistoso confirmar <nº>* — confirmar duelo`,
        `│ • *${prefix}amistoso historico* — ver últimos amistosos`,
        `│ • *${prefix}amistoso top* — clãs com mais vitórias em amistosos`,
        `│ • *${prefix}amistoso forcar <nº> 3-1 [TAG]* _(admin)_`,
        `│ • *${prefix}amistoso cancelar [TAG]* _(admin)_`,
        "│",
      ];

      if (data.activeFriendlies.length === 0) {
        lines.push("╰─ 📌 Nenhum amistoso ativo no momento.");
        await replyX1(misa, message, from, lines.join("\n"));
        return;
      }

      lines.push(`╰─ 📌 Amistosos ativos: *${data.activeFriendlies.length}*`);
      await replyX1(misa, message, from, lines.join("\n"));

      for (const friendly of data.activeFriendlies) {
        const board = formatFriendlyBoard(friendly, prefix);
        await replyX1(misa, message, from, board.text, board.mentions);
      }
      return;
    }

    if (sub === "historico" || sub === "hist") {
      const data = await readClansData(from);
      if (data.friendlyHistory.length === 0) {
        await replyX1(misa, message, from, "📜 Ainda não há nenhum amistoso concluído neste grupo.");
        return;
      }

      const lines = [
        "╭─「 *📜 HISTÓRICO DE AMISTOSOS* 」",
        "│",
      ];
      for (const h of data.friendlyHistory.slice(0, 15)) {
        const resText = h.winnerTag ? `🏆 *[${h.winnerTag}]*` : "🤝 *Empate*";
        lines.push(`│ • *[${h.clanATag}]* ${h.winsA} x ${h.winsB} *[${h.clanBTag}]* → ${resText}`);
      }
      lines.push("│", "╰─");
      await replyX1(misa, message, from, lines.join("\n"));
      return;
    }

    if (sub === "top" || sub === "ranking") {
      const data = await readClansData(from);
      const ranked = sortClansByFriendlyWins(data.clans).filter(
        (c) => c.friendlyWins > 0 || c.friendlyDraws > 0 || c.friendlyLosses > 0,
      );
      if (ranked.length === 0) {
        await replyX1(misa, message, from, "🏆 Nenhum clã pontuou em amistosos ainda.");
        return;
      }
      const medals = ["🥇", "🥈", "🥉"];
      const lines = [
        "╭─「 *⚔️ TOP CLÃS EM AMISTOSOS* 」",
        "│",
      ];
      for (const [idx, c] of ranked.slice(0, 15).entries()) {
        const pos = medals[idx] ?? `#${idx + 1}`;
        lines.push(`│ ${pos} *[${c.tag}] ${c.name}* — *${c.friendlyWins}V* · ${c.friendlyDraws}E · ${c.friendlyLosses}D`);
      }
      lines.push("│", "╰─");
      await replyX1(misa, message, from, lines.join("\n"));
      return;
    }

    if (sub === "res" || sub === "resultado" || sub === "placar") {
      const duelNum = Number.parseInt(args[1] ?? "", 10);
      const score = parseX1Score(args[2] ?? "");
      if (!Number.isInteger(duelNum) || duelNum < 1 || !score) {
        await replyX1(misa, message, from, `⚠️ Uso: *${prefix}amistoso res <nº do duelo> 3-1*\nExemplo: *${prefix}amistoso res 1 3-1* _(seus golos - golos do adversário)_`);
        return;
      }
      const res = await submitFriendlyResult(from, sender, duelNum, score.myGoals, score.opponentGoals);
      if (!res.ok) {
        if (res.reason === "already_confirmed") {
          await replyX1(misa, message, from, "🚫 Esse duelo já foi confirmado.");
          return;
        }
        await replyX1(misa, message, from, `❌ Você não participa do *Duelo ${duelNum}* em nenhum amistoso ativo.`);
        return;
      }

      const { friendly, duel } = res;
      const opp = duel.playerA === sender ? duel.playerB : duel.playerA;
      await replyX1(
        misa,
        message,
        from,
        [
          `📝 *PLACAR DO DUELO ${duel.index} ([${friendly.clanATag}] vs [${friendly.clanBTag}])*`,
          "",
          `⚽ ${formatX1Mention(duel.playerA)} *${duel.goalsA} x ${duel.goalsB}* ${formatX1Mention(duel.playerB)}`,
          "",
          `⏳ ${formatX1Mention(opp)}, confirme com *${prefix}amistoso confirmar ${duel.index}*`,
        ].join("\n"),
        [duel.playerA, duel.playerB],
      );
      return;
    }

    if (sub === "confirmar") {
      const duelNum = Number.parseInt(args[1] ?? "", 10);
      if (!Number.isInteger(duelNum) || duelNum < 1) {
        await replyX1(misa, message, from, `⚠️ Uso: *${prefix}amistoso confirmar <nº do duelo>*`);
        return;
      }
      const res = await confirmFriendlyResult(from, sender, duelNum);
      if (!res.ok) {
        if (res.reason === "cannot_confirm_own") {
          await replyX1(misa, message, from, "🚫 Você não pode confirmar o próprio placar. Aguarde o seu adversário.");
          return;
        }
        if (res.reason === "no_result_submitted") {
          await replyX1(misa, message, from, `⚠️ Nenhum placar enviado para o Duelo ${duelNum} ainda.`);
          return;
        }
        if (res.reason === "already_confirmed") {
          await replyX1(misa, message, from, "🚫 Esse duelo já foi confirmado.");
          return;
        }
        await replyX1(misa, message, from, `❌ Você não participa do *Duelo ${duelNum}* em nenhum amistoso ativo.`);
        return;
      }

      const { friendly, duel, finished, summary } = res;
      await replyX1(
        misa,
        message,
        from,
        `✅ *Duelo ${duel.index} confirmado:* ${formatX1Mention(duel.playerA)} *${duel.goalsA} x ${duel.goalsB}* ${formatX1Mention(duel.playerB)}`,
        [duel.playerA, duel.playerB],
      );

      if (finished && summary) {
        await replyX1(misa, message, from, formatCompletionMessage(friendly, summary));
      }
      return;
    }

    if (sub === "forcar") {
      const admin = (await isAdmin()) || (await isOwner());
      if (!admin) {
        await replyX1(misa, message, from, "❌ Apenas administradores podem forçar duelos.");
        return;
      }
      const duelNum = Number.parseInt(args[1] ?? "", 10);
      const score = parseX1Score(args[2] ?? "");
      const clanTag = args[3] ?? "";
      if (!Number.isInteger(duelNum) || duelNum < 1 || !score) {
        await replyX1(misa, message, from, `⚠️ Uso: *${prefix}amistoso forcar <nº> 3-1 [TAG]*\n_(O placar segue a ordem do duelo: Jogador1-Jogador2)_`);
        return;
      }
      const res = await adminForceFriendlyDuel(from, duelNum, score.myGoals, score.opponentGoals, clanTag);
      if (!res.ok) {
        if (res.reason === "specify_clan") {
          await replyX1(misa, message, from, `⚠️ Há mais de um amistoso ativo. Informe a TAG no final: *${prefix}amistoso forcar ${duelNum} ${args[2]} <TAG>*`);
          return;
        }
        if (res.reason === "already_confirmed") {
          await replyX1(misa, message, from, "🚫 Esse duelo já foi confirmado.");
          return;
        }
        await replyX1(misa, message, from, "❌ Amistoso ou duelo não encontrado.");
        return;
      }

      const { friendly, duel, finished, summary } = res;
      await replyX1(
        misa,
        message,
        from,
        `✅ *Duelo ${duel.index} confirmado pelo admin:* ${formatX1Mention(duel.playerA)} *${duel.goalsA} x ${duel.goalsB}* ${formatX1Mention(duel.playerB)}`,
        [duel.playerA, duel.playerB],
      );
      if (finished && summary) {
        await replyX1(misa, message, from, formatCompletionMessage(friendly, summary));
      }
      return;
    }

    if (sub === "cancelar") {
      const admin = (await isAdmin()) || (await isOwner());
      if (!admin) {
        await replyX1(misa, message, from, "❌ Apenas administradores podem cancelar amistosos.");
        return;
      }
      const res = await adminCancelFriendly(from, args[1] ?? "");
      if (!res.ok) {
        if (res.reason === "specify_clan") {
          await replyX1(misa, message, from, `⚠️ Há mais de um amistoso ativo. Use: *${prefix}amistoso cancelar <TAG>*`);
          return;
        }
        await replyX1(misa, message, from, "❌ Nenhum amistoso ativo encontrado.");
        return;
      }
      await replyX1(misa, message, from, `🛑 Amistoso *[${res.friendly.clanATag}] vs [${res.friendly.clanBTag}]* cancelado pelo admin.`);
      return;
    }

    const admin = (await isAdmin()) || (await isOwner());
    if (!admin) {
      await replyX1(misa, message, from, `❌ Apenas administradores podem iniciar um amistoso.\nEnvie *${prefix}amistoso* para ver os comandos.`);
      return;
    }

    const tagA = args[0] ?? "";
    const tagB = args[1] ?? "";
    if (!tagA || !tagB) {
      await replyX1(misa, message, from, `⚠️ Uso: *${prefix}amistoso <TAG1> <TAG2>*`);
      return;
    }

    const res = await startClanFriendly(from, tagA, tagB, sender);
    if (!res.ok) {
      if (res.reason === "clan_not_found") {
        await replyX1(misa, message, from, `❌ Um dos clãs não foi encontrado. Confira as TAGs em *${prefix}topclas*.`);
        return;
      }
      if (res.reason === "same_clan") {
        await replyX1(misa, message, from, "❌ Escolha dois clãs diferentes.");
        return;
      }
      if (res.reason === "clan_busy") {
        await replyX1(misa, message, from, "⚠️ Um desses clãs já está num amistoso em andamento.");
        return;
      }
      await replyX1(misa, message, from, "❌ Não foi possível sortear o amistoso.");
      return;
    }

    const board = formatFriendlyBoard(res.friendly, prefix);
    await replyX1(misa, message, from, board.text, board.mentions);
  },
};

export default amistosoCommand;
