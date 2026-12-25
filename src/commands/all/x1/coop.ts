import {
  COOP_TEAM_SIZE,
  acceptCoopChallenge,
  adminCancelCoop,
  adminForceCoop,
  confirmCoopResult,
  createCoopChallenge,
  declineCoopChallenge,
  readClansData,
  submitCoopResult,
} from "../../../helpers/clans.js";
import { toLID } from "../../../helpers/toLID.js";
import { formatX1Mention, parseX1Score } from "../../../helpers/x1.js";
import { replyX1 } from "../../../helpers/x1Messages.js";
import { Command } from "../../../types/Command.js";

function extractMentionedJids(message: any): string[] {
  const msg = message?.message;
  if (!msg) return [];
  const contextInfo =
    msg.extendedTextMessage?.contextInfo
    ?? msg.imageMessage?.contextInfo
    ?? msg.videoMessage?.contextInfo
    ?? msg.documentMessage?.contextInfo
    ?? null;
  const list = contextInfo?.mentionedJid;
  return Array.isArray(list) ? list.filter((j): j is string => typeof j === "string") : [];
}

async function resolveMentionedLids(message: any, misa: any): Promise<string[]> {
  const jids = extractMentionedJids(message);
  const lids: string[] = [];
  for (const jid of jids) {
    const lid = await toLID(jid, misa);
    if (lid && !lids.includes(lid)) lids.push(lid);
  }
  return lids;
}

const coopCommand: Command = {
  name: "coop",
  aliases: ["xcoop", "3x3"],
  description: "Coop 3v3 clan matches",
  category: "grupo",
  groupOnly: true,
  async execute({ misa, message, from, sender, args, prefix, isAdmin, isOwner }) {
    const sub = (args[0] ?? "").toLowerCase();

    if (!sub) {
      const data = await readClansData(from);
      const lines = [
        `╭─「 *🤝 MODO COOP ${COOP_TEAM_SIZE}x${COOP_TEAM_SIZE} DE CLÃS* 」`,
        "│",
        `│ • *${prefix}coop <TAG> @m1 @m2 @m3* — desafiar clã`,
        "│   _(se o clã só tiver 3 membros, não precisa marcar)_",
        `│ • *${prefix}coop aceitar [@m1 @m2 @m3]* — aceitar desafio`,
        `│ • *${prefix}coop recusar* — recusar desafio`,
        `│ • *${prefix}coop resultado 3-1* — enviar placar (seus golos - adv.)`,
        `│ • *${prefix}coop confirmar* — adversário confirma`,
        `│ • *${prefix}coop forcar <TAG> [3-1]* _(admin)_`,
        `│ • *${prefix}coop cancelar <TAG>* _(admin)_`,
        "│",
        `╰─ 📌 Partidas Coop ativas: *${data.activeCoopMatches.length}*`,
      ];
      await replyX1(misa, message, from, lines.join("\n"));
      return;
    }

    if (sub === "aceitar") {
      const lids = await resolveMentionedLids(message, misa);
      const res = await acceptCoopChallenge(from, sender, lids);
      if (!res.ok) {
        if (res.reason === "not_in_clan") {
          await replyX1(misa, message, from, "❌ Você não faz parte de nenhum clã.");
          return;
        }
        if (res.reason === "need_3_mentions") {
          await replyX1(misa, message, from, `⚠️ Como o seu clã tem mais de 3 membros, marque exatamente 3 titulares:\n*${prefix}coop aceitar @m1 @m2 @m3*`);
          return;
        }
        if (res.reason === "member_not_in_clan") {
          await replyX1(misa, message, from, "❌ Todos os 3 titulares marcados têm de pertencer ao seu clã.");
          return;
        }
        await replyX1(misa, message, from, "❌ O seu clã não tem nenhum desafio Coop pendente.");
        return;
      }

      const { match, challengerClan, challengedClan } = res;
      const cTeam = match.challengerLineup.map(formatX1Mention).join(", ");
      const dTeam = match.challengedLineup.map(formatX1Mention).join(", ");

      await replyX1(
        misa,
        message,
        from,
        [
          "🤝 *COOP 3x3 ACEITO!*",
          "",
          `🛡️ *[${challengerClan?.tag ?? "?"}]*: ${cTeam}`,
          "🆚",
          `🛡️ *[${challengedClan.tag}]*: ${dTeam}`,
          "",
          `⚽ Após jogarem, um titular envia *${prefix}coop resultado X-Y* (golos do seu clã - golos do adversário).`,
        ].join("\n"),
        [...match.challengerLineup, ...match.challengedLineup],
      );
      return;
    }

    if (sub === "recusar") {
      const res = await declineCoopChallenge(from, sender);
      if (!res.ok) {
        await replyX1(misa, message, from, "❌ Não há nenhum desafio Coop pendente para o seu clã.");
        return;
      }
      await replyX1(
        misa,
        message,
        from,
        `❌ O desafio Coop entre *[${res.challengerClan?.tag ?? "?"}]* e *[${res.challengedClan?.tag ?? "?"}]* foi cancelado/recusado.`,
      );
      return;
    }

    if (sub === "resultado" || sub === "res" || sub === "placar") {
      const score = parseX1Score(args[1] ?? "");
      if (!score) {
        await replyX1(misa, message, from, `⚠️ Formato inválido.\nUso: *${prefix}coop resultado 3-1* _(golos do seu clã - golos do adversário)_`);
        return;
      }
      const res = await submitCoopResult(from, sender, score.myGoals, score.opponentGoals);
      if (!res.ok) {
        await replyX1(misa, message, from, "❌ Você não está numa partida Coop 3x3 ativa como titular.");
        return;
      }
      const { match, challengerClan, challengedClan } = res;
      await replyX1(
        misa,
        message,
        from,
        [
          "📝 *PLACAR COOP ENVIADO*",
          "",
          `🛡️ *[${challengerClan?.tag ?? "?"}] ${match.challengerGoals} x ${match.challengedGoals} [${challengedClan?.tag ?? "?"}]*`,
          "",
          `⏳ Um titular do clã adversário deve confirmar com *${prefix}coop confirmar*!`,
        ].join("\n"),
      );
      return;
    }

    if (sub === "confirmar") {
      const res = await confirmCoopResult(from, sender);
      if (!res.ok) {
        if (res.reason === "cannot_confirm_own_clan") {
          await replyX1(misa, message, from, "🚫 Um titular do *clã adversário* é que deve confirmar o placar!");
          return;
        }
        if (res.reason === "no_result_submitted") {
          await replyX1(misa, message, from, `⚠️ Nenhum placar foi enviado ainda. Use *${prefix}coop resultado X-Y*.`);
          return;
        }
        await replyX1(misa, message, from, "❌ Você não tem nenhuma partida Coop pendente de confirmação.");
        return;
      }

      const { match, challengerClan, challengedClan, winnerClan } = res;
      await replyX1(
        misa,
        message,
        from,
        [
          "✅ *COOP 3x3 CONFIRMADO!*",
          "",
          `⚽ *[${challengerClan?.tag ?? "?"}] ${match.challengerGoals} x ${match.challengedGoals} [${challengedClan?.tag ?? "?"}]*`,
          winnerClan
            ? `🏆 Vitória para *[${winnerClan.tag}] ${winnerClan.name}* (+3 pts no ${prefix}topclas)!`
            : `🤝 Empate! (+1 pt para cada clã no ${prefix}topclas)`,
        ].join("\n"),
        [...match.challengerLineup, ...match.challengedLineup],
      );
      return;
    }

    if (sub === "forcar") {
      const admin = (await isAdmin()) || (await isOwner());
      if (!admin) {
        await replyX1(misa, message, from, "❌ Apenas administradores podem usar este comando.");
        return;
      }
      const tag = args[1] ?? "";
      if (!tag) {
        await replyX1(misa, message, from, `⚠️ Uso: *${prefix}coop forcar <TAG> [3-1]*`);
        return;
      }
      const score = args[2] ? parseX1Score(args[2]) : null;
      if (args[2] && !score) {
        await replyX1(misa, message, from, `❌ Placar inválido. Uso: *${prefix}coop forcar ${tag} 3-1*`);
        return;
      }
      const res = await adminForceCoop(from, tag, score);
      if (!res.ok) {
        if (res.reason === "no_result_submitted") {
          await replyX1(misa, message, from, `⚠️ Ainda não foi enviado placar. Use: *${prefix}coop forcar ${tag} 3-1*`);
          return;
        }
        await replyX1(misa, message, from, "❌ Não encontrei partida Coop em andamento para esse clã.");
        return;
      }
      const { match, challengerClan, challengedClan, winnerClan } = res;
      await replyX1(
        misa,
        message,
        from,
        [
          "✅ *COOP 3x3 CONFIRMADO PELO ADMIN!*",
          "",
          `⚽ *[${challengerClan?.tag ?? "?"}] ${match.challengerGoals} x ${match.challengedGoals} [${challengedClan?.tag ?? "?"}]*`,
          winnerClan
            ? `🏆 Vitória para *[${winnerClan.tag}] ${winnerClan.name}* (+3 pts)!`
            : "🤝 Empate! (+1 pt cada)",
        ].join("\n"),
      );
      return;
    }

    if (sub === "cancelar") {
      const admin = (await isAdmin()) || (await isOwner());
      if (!admin) {
        await replyX1(misa, message, from, "❌ Apenas administradores podem cancelar um Coop.");
        return;
      }
      const tag = args[1] ?? "";
      if (!tag) {
        await replyX1(misa, message, from, `⚠️ Uso: *${prefix}coop cancelar <TAG>*`);
        return;
      }
      const res = await adminCancelCoop(from, tag);
      if (!res.ok) {
        await replyX1(misa, message, from, "❌ Esse clã não tem nenhum Coop ativo.");
        return;
      }
      await replyX1(misa, message, from, `🛑 Partida Coop envolvendo *[${res.clan.tag}]* cancelada pelo admin.`);
      return;
    }

    const targetTag = args[0];
    const lids = await resolveMentionedLids(message, misa);
    const res = await createCoopChallenge(from, sender, targetTag, lids);

    if (!res.ok) {
      if (res.reason === "not_in_clan") {
        await replyX1(misa, message, from, "❌ Você precisa pertencer a um clã para desafiar no Coop.");
        return;
      }
      if (res.reason === "target_not_found") {
        await replyX1(misa, message, from, `❌ Clã adversário não encontrado. Confira a TAG no *${prefix}topclas*.`);
        return;
      }
      if (res.reason === "same_clan") {
        await replyX1(misa, message, from, "❌ Você não pode desafiar o próprio clã.");
        return;
      }
      if (res.reason === "not_enough_members") {
        await replyX1(misa, message, from, `❌ O seu clã precisa de pelo menos *${COOP_TEAM_SIZE} membros* para jogar Coop.`);
        return;
      }
      if (res.reason === "target_not_enough_members" && res.clan) {
        await replyX1(misa, message, from, `❌ O clã *[${res.clan.tag}]* ainda não tem *${COOP_TEAM_SIZE} membros*.`);
        return;
      }
      if (res.reason === "my_clan_busy" || res.reason === "target_clan_busy") {
        await replyX1(misa, message, from, "⚠️ Um dos clãs já tem um desafio Coop em andamento.");
        return;
      }
      if (res.reason === "need_3_mentions") {
        await replyX1(misa, message, from, `⚠️ Como o seu clã tem mais de 3 membros, marque exatamente 3 titulares:\n*${prefix}coop ${targetTag} @m1 @m2 @m3*`);
        return;
      }
      if (res.reason === "member_not_in_clan") {
        await replyX1(misa, message, from, "❌ Todos os 3 titulares marcados devem ser membros do seu clã.");
        return;
      }
      await replyX1(misa, message, from, "❌ Não foi possível criar o desafio Coop.");
      return;
    }

    const { match, challengerClan, challengedClan } = res;
    const cTeam = match.challengerLineup.map(formatX1Mention).join(", ");

    await replyX1(
      misa,
      message,
      from,
      [
        `⚔️ *DESAFIO COOP ${COOP_TEAM_SIZE}x${COOP_TEAM_SIZE}!*`,
        "",
        `🛡️ *[${challengerClan.tag}] ${challengerClan.name}* desafiou *[${challengedClan.tag}] ${challengedClan.name}*!`,
        `👥 Titulares [${challengerClan.tag}]: ${cTeam}`,
        "",
        challengedClan.members.length === COOP_TEAM_SIZE
          ? `👉 Um membro de *[${challengedClan.tag}]* deve aceitar com *${prefix}coop aceitar* ou recusar com *${prefix}coop recusar*.`
          : `👉 Um membro de *[${challengedClan.tag}]* deve escolher os 3 titulares com *${prefix}coop aceitar @m1 @m2 @m3* (ou *${prefix}coop recusar*).`,
      ].join("\n"),
      [...match.challengerLineup, ...challengedClan.members],
    );
  },
};

export default coopCommand;
