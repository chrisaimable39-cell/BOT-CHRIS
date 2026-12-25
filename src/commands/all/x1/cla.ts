import {
  type Clan,
  MAX_CLAN_MEMBERS,
  createClan,
  findClanByQuery,
  finishClanSeason,
  getPlayerClan,
  joinClan,
  kickClanMember,
  leaveClan,
  readClansData,
  sortClans,
} from "../../../helpers/clans.js";
import { formatX1Mention } from "../../../helpers/x1.js";
import { replyX1, resolveOptionalTargetLid } from "../../../helpers/x1Messages.js";
import { Command } from "../../../types/Command.js";

function formatClanCard(clan: Clan, rankPos: number, seasonNumber: number): { text: string; mentions: string[] } {
  const diff = clan.goalsFor - clan.goalsAgainst;
  const diffText = diff > 0 ? `+${diff}` : String(diff);
  const membersList = clan.members.map((m) => `${formatX1Mention(m)}${m === clan.leader ? " 👑" : ""}`).join(", ");
  return {
    text: [
      `╭─「 *🛡️ [${clan.tag}] ${clan.name} — T${seasonNumber}* 」`,
      "│",
      `│ 📍 Posição: *#${rankPos}*`,
      `│ ⭐ Pontos: *${clan.points}*`,
      `│ 📊 ${clan.wins}V · ${clan.draws}E · ${clan.losses}D`,
      `│ ⚽ Golos: ${clan.goalsFor} / ${clan.goalsAgainst} (SG: ${diffText})`,
      `│ 🤝 Coop: ${clan.coopWins}V · ⚔️ Amistosos: ${clan.friendlyWins}V`,
      `│ 👥 Membros (${clan.members.length}/${MAX_CLAN_MEMBERS}): ${membersList}`,
      "│",
      "╰─",
    ].join("\n"),
    mentions: clan.members,
  };
}

const claCommand: Command = {
  name: "cla",
  aliases: ["clube"],
  description: "Manages clans for XClã, Coop, and Amistoso matches",
  category: "grupo",
  groupOnly: true,
  async execute({ misa, message, from, sender, args, prefix, isAdmin, isOwner }) {
    const sub = (args[0] ?? "").toLowerCase();

    if (!sub) {
      const data = await readClansData(from);
      const clan = data.clans.find((c) => c.members.includes(sender));
      if (!clan) {
        await replyX1(
          misa,
          message,
          from,
          [
            `╭─「 *🛡️ SISTEMA DE CLÃS (XCLÃ · MÁX ${MAX_CLAN_MEMBERS} MEMBROS)* 」`,
            "│",
            "│ Você ainda não faz parte de nenhum clã.",
            `│ • *${prefix}cla criar <TAG> <Nome>*`,
            `│ • *${prefix}cla entrar <TAG ou Nome>*`,
            `│ • *${prefix}cla sair*`,
            `│ • *${prefix}cla expulsar @jogador* _(líder)_`,
            `│ • *${prefix}cla info <TAG ou Nome>*`,
            `│ • *${prefix}topclas* — ranking dos clãs`,
            `│ • *${prefix}coop* — partidas 3x3 entre clãs`,
            `│ • *${prefix}amistoso* — sorteio de duelos entre clãs`,
            `│ • *${prefix}cla encerrar* _(admin — coroa o clã campeão)_`,
            "│",
            "╰─ ⚔️ Duelos X1 entre clãs diferentes valem pontos para o clã!",
          ].join("\n"),
        );
        return;
      }
      const ranked = sortClans(data.clans);
      const pos = ranked.findIndex((c) => c.id === clan.id) + 1;
      const card = formatClanCard(clan, pos, data.seasonNumber);
      await replyX1(misa, message, from, card.text, card.mentions);
      return;
    }

    if (sub === "criar") {
      const tag = args[1] ?? "";
      const name = args.slice(2).join(" ");
      if (!tag || !name) {
        await replyX1(misa, message, from, `🛡️ Uso: *${prefix}cla criar <TAG> <Nome do Clã>*\nExemplo: *${prefix}cla criar BR Os Brabo*`);
        return;
      }
      const res = await createClan(from, sender, tag, name);
      if (!res.ok) {
        if (res.reason === "already_in_clan") {
          await replyX1(misa, message, from, `❌ Você já pertence a um clã. Use *${prefix}cla sair* primeiro.`);
          return;
        }
        if (res.reason === "invalid_tag") {
          await replyX1(misa, message, from, "❌ A TAG deve ter entre 2 e 5 letras/números.");
          return;
        }
        if (res.reason === "invalid_name") {
          await replyX1(misa, message, from, "❌ O nome do clã deve ter entre 2 e 24 caracteres.");
          return;
        }
        if (res.reason === "tag_taken") {
          await replyX1(misa, message, from, "❌ Essa TAG já está sendo usada por outro clã.");
          return;
        }
        await replyX1(misa, message, from, "❌ Já existe um clã com esse nome.");
        return;
      }
      await replyX1(
        misa,
        message,
        from,
        `🛡️ *CLÃ CRIADO COM SUCESSO!*\n\n👑 Líder: ${formatX1Mention(sender)}\n🏷️ Clã: *[${res.clan.tag}] ${res.clan.name}* (1/${MAX_CLAN_MEMBERS})\n\nOutro jogador pode entrar com *${prefix}cla entrar ${res.clan.tag}*!`,
        [sender],
      );
      return;
    }

    if (sub === "entrar") {
      const query = args.slice(1).join(" ");
      if (!query) {
        await replyX1(misa, message, from, `🛡️ Uso: *${prefix}cla entrar <TAG ou Nome>*`);
        return;
      }
      const res = await joinClan(from, sender, query);
      if (!res.ok) {
        if (res.reason === "already_in_clan") {
          await replyX1(misa, message, from, `❌ Você já está em um clã. Use *${prefix}cla sair* primeiro.`);
          return;
        }
        if (res.reason === "clan_full") {
          await replyX1(misa, message, from, `❌ Este clã já está completo (máximo de *${MAX_CLAN_MEMBERS} membros*).`);
          return;
        }
        await replyX1(misa, message, from, `❌ Clã não encontrado. Confira a TAG ou o nome em *${prefix}topclas*.`);
        return;
      }
      await replyX1(
        misa,
        message,
        from,
        `✅ ${formatX1Mention(sender)} entrou no clã *[${res.clan.tag}] ${res.clan.name}* (${res.clan.members.length}/${MAX_CLAN_MEMBERS})! 🛡️`,
        [sender],
      );
      return;
    }

    if (sub === "sair") {
      const res = await leaveClan(from, sender);
      if (!res.ok) {
        await replyX1(misa, message, from, "❌ Você não pertence a nenhum clã.");
        return;
      }
      if (res.disbanded) {
        await replyX1(
          misa,
          message,
          from,
          `🚪 ${formatX1Mention(sender)} saiu e o clã *[${res.clan.tag}] ${res.clan.name}* foi encerrado por ficar sem membros.`,
          [sender],
        );
        return;
      }
      await replyX1(
        misa,
        message,
        from,
        `🚪 ${formatX1Mention(sender)} saiu do clã *[${res.clan.tag}] ${res.clan.name}*.`,
        [sender],
      );
      return;
    }

    if (sub === "expulsar") {
      const target = await resolveOptionalTargetLid(message, misa);
      if (target.status === "none") {
        await replyX1(misa, message, from, `⚠️ Mencione o membro.\n\nUso: *${prefix}cla expulsar @jogador*`);
        return;
      }
      if (target.status === "lid_failed") {
        await replyX1(misa, message, from, "❌ Não foi possível identificar o jogador mencionado.");
        return;
      }
      const res = await kickClanMember(from, sender, target.lid);
      if (!res.ok) {
        if (res.reason === "not_leader") {
          await replyX1(misa, message, from, "❌ Apenas o líder do clã pode expulsar membros.");
          return;
        }
        if (res.reason === "self_kick") {
          await replyX1(misa, message, from, `❌ Use *${prefix}cla sair* para sair do próprio clã.`);
          return;
        }
        await replyX1(misa, message, from, "❌ Esse jogador não faz parte do seu clã.");
        return;
      }
      await replyX1(
        misa,
        message,
        from,
        `🚫 ${formatX1Mention(target.lid)} foi expulso do clã *[${res.clan.tag}] ${res.clan.name}*.`,
        [target.lid],
      );
      return;
    }

    if (sub === "info") {
      const query = args.slice(1).join(" ");
      const data = await readClansData(from);
      const clan = query ? await findClanByQuery(from, query) : await getPlayerClan(from, sender);
      if (!clan) {
        await replyX1(misa, message, from, "❌ Clã não encontrado.");
        return;
      }
      const ranked = sortClans(data.clans);
      const pos = ranked.findIndex((c) => c.id === clan.id) + 1;
      const card = formatClanCard(clan, pos, data.seasonNumber);
      await replyX1(misa, message, from, card.text, card.mentions);
      return;
    }

    if (sub === "encerrar") {
      const admin = (await isAdmin()) || (await isOwner());
      if (!admin) {
        await replyX1(misa, message, from, "❌ Apenas administradores podem encerrar a temporada de clãs.");
        return;
      }
      const res = await finishClanSeason(from);
      if (res.champion) {
        await replyX1(
          misa,
          message,
          from,
          `🏆👑 *CLÃ CAMPEÃO DA TEMPORADA ${res.oldSeason}!*\n\n🛡️ *[${res.champion.tag}] ${res.champion.name}* conquistou o título com *${res.champion.points} pts* (${res.champion.wins}V ${res.champion.draws}E ${res.champion.losses}D)!\n\n🆕 A *Temporada ${res.newSeason}* de clãs começou (membros mantidos, pontos zerados)!`,
          res.champion.members,
        );
        return;
      }
      await replyX1(
        misa,
        message,
        from,
        `🔄 Temporada ${res.oldSeason} de clãs encerrada! A *Temporada ${res.newSeason}* começou.`,
      );
      return;
    }

    await replyX1(misa, message, from, `❓ Subcomando inválido. Envie *${prefix}cla* para ver as opções.`);
  },
};

export default claCommand;
