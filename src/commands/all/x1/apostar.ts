import { type BetSpec, MIN_BET, getBetOdd, getWinnerOdd, placeX1Bet } from "../../../helpers/economy.js";
import { formatX1Mention, parseX1Score, rankX1Players, readX1GroupData } from "../../../helpers/x1.js";
import { replyX1, resolveOptionalTargetLid } from "../../../helpers/x1Messages.js";
import { Command } from "../../../types/Command.js";

const apostarCommand: Command = {
  name: "apostar",
  aliases: ["bet", "aposta"],
  description: "Place sportsbook bets on active X1 matches",
  category: "grupo",
  groupOnly: true,
  async execute({ misa, message, from, sender, args, rawArgs, prefix }) {
    const data = await readX1GroupData(from);
    const activeMatches = data.activeMatches.filter((m) => m.status === "accepted" || m.status === "pending_confirm");

    if (args.length === 0) {
      const mentions: string[] = [];
      const lines = [
        "╭─「 *🎲 CASA DE APOSTAS X1* 」",
        "│",
        `│ *Vencedor (odd dinâmica):* *${prefix}apostar @jogador 50*`,
        `│ *Empate:* *${prefix}apostar @jogador empate 50* _(odd 3.40x)_`,
        `│ *Dupla Chance:* *${prefix}apostar @jogador duplachance 50* _(1.35x)_`,
        `│ *Handicap (-2 golos):* *${prefix}apostar @jogador handicap 50* _(2.75x)_`,
        `│ *Placar Exato:* *${prefix}apostar @jogador placar 3-1 50* _(5.5x–10x)_`,
        `│ *Over / Under Golos:* *${prefix}apostar @jogador over 2.5 50*`,
        `│ *Ambas Marcam:* *${prefix}apostar @jogador ambas sim 50* _(ou nao)_`,
        "│",
      ];

      if (activeMatches.length === 0) {
        lines.push("╰─ 📌 Nenhuma partida X1 em andamento para apostar agora.");
      } else {
        lines.push("│ *Partidas abertas para apostas:*");
        for (const m of activeMatches) {
          mentions.push(m.challenger, m.challenged);
          lines.push(`│ • ${formatX1Mention(m.challenger)} 🆚 ${formatX1Mention(m.challenged)}`);
        }
        lines.push("│", `╰─ Aposta mínima: *${MIN_BET} moedas*.`);
      }

      await replyX1(misa, message, from, lines.join("\n"), mentions);
      return;
    }

    const target = await resolveOptionalTargetLid(message, misa);
    if (target.status === "none") {
      await replyX1(misa, message, from, `⚠️ Mencione um jogador da partida.\nEx: *${prefix}apostar @jogador 50*`);
      return;
    }
    if (target.status === "lid_failed") {
      await replyX1(misa, message, from, "❌ Não foi possível identificar o jogador mencionado.");
      return;
    }

    const match = activeMatches.find((m) => m.challenger === target.lid || m.challenged === target.lid);
    if (!match) {
      await replyX1(misa, message, from, `❌ ${formatX1Mention(target.lid)} não está numa partida X1 aberta para apostas.`, [target.lid]);
      return;
    }

    const cleanTokens = rawArgs.replace(/@\S+/g, "").trim().split(/\s+/).filter(Boolean);
    const amountToken = cleanTokens[cleanTokens.length - 1] ?? "";
    const amount = /^\d+$/.test(amountToken) ? Number.parseInt(amountToken, 10) : 0;
    if (!Number.isInteger(amount) || amount < MIN_BET) {
      await replyX1(misa, message, from, `⚠️ A aposta mínima é de *${MIN_BET} moedas*.\nEx: *${prefix}apostar @jogador 50*`);
      return;
    }

    const marketTokens = cleanTokens.slice(0, -1).map((t) => t.toLowerCase());
    const market = marketTokens[0] ?? "";
    let spec: BetSpec;
    let label = "";

    const ranked = rankX1Players(Object.values(data.players));
    const rankOf = (id: string) => {
      const i = ranked.findIndex((p) => p.userId === id);
      return i === -1 ? null : i + 1;
    };

    if (!market) {
      const oppId = match.challenger === target.lid ? match.challenged : match.challenger;
      const odd = getWinnerOdd(rankOf(target.lid), rankOf(oppId), ranked.length);
      spec = { type: "winner", predictedWinnerId: target.lid, odd };
      label = `Vitória de ${formatX1Mention(target.lid)}`;
    } else if (market === "empate" || market === "draw") {
      spec = { type: "draw" };
      label = "Empate";
    } else if (market === "duplachance" || market === "dc") {
      spec = { type: "double_chance", predictedWinnerId: target.lid };
      label = `Dupla Chance (${formatX1Mention(target.lid)} ou Empate)`;
    } else if (market === "handicap" || market === "hc") {
      spec = { type: "handicap", predictedWinnerId: target.lid };
      label = `Handicap -2 (${formatX1Mention(target.lid)} vence por 2+ golos)`;
    } else if (market === "placar" || market === "exato") {
      const score = parseX1Score(marketTokens[1] ?? "");
      if (!score) {
        await replyX1(misa, message, from, `⚠️ Informe o placar exato.\nEx: *${prefix}apostar @jogador placar 3-1 50*`);
        return;
      }
      spec = { type: "exact_score", targetGoalsA: score.myGoals, targetGoalsB: score.opponentGoals };
      label = `Placar Exato (${score.myGoals}x${score.opponentGoals})`;
    } else if (market === "over" || market === "acima" || market === "under" || market === "abaixo") {
      const line = Number.parseFloat((marketTokens[1] ?? "").replace(",", "."));
      if (!Number.isFinite(line) || line <= 0 || line > 20) {
        await replyX1(misa, message, from, `⚠️ Informe a linha de golos.\nEx: *${prefix}apostar @jogador ${market} 2.5 50*`);
        return;
      }
      const isOver = market === "over" || market === "acima";
      spec = { type: isOver ? "over" : "under", line };
      label = `${isOver ? "Over" : "Under"} ${line} golos`;
    } else if (market === "ambas" || market === "btts") {
      const choice = marketTokens[1] ?? "";
      if (choice !== "sim" && choice !== "yes" && choice !== "nao" && choice !== "não" && choice !== "no") {
        await replyX1(misa, message, from, `⚠️ Informe *sim* ou *nao*.\nEx: *${prefix}apostar @jogador ambas sim 50*`);
        return;
      }
      const isYes = choice === "sim" || choice === "yes";
      spec = { type: isYes ? "btts_yes" : "btts_no" };
      label = isYes ? "Ambas Marcam: Sim" : "Ambas Marcam: Não";
    } else {
      await replyX1(misa, message, from, `❓ Mercado inválido. Envie *${prefix}apostar* para ver os exemplos.`);
      return;
    }

    const odd = getBetOdd(spec);
    const res = await placeX1Bet(from, sender, match.id, spec, amount);
    if (!res.ok) {
      if (res.reason === "already_bet") {
        await replyX1(misa, message, from, "🚫 Já fizeste uma aposta nesse mercado para esta partida.");
        return;
      }
      if (res.reason === "insufficient_funds") {
        await replyX1(misa, message, from, `❌ Saldo insuficiente! Tens *${res.coins ?? 0} moedas*.`);
        return;
      }
      await replyX1(misa, message, from, "❌ Não foi possível registar a aposta.");
      return;
    }

    const potentialReturn = Math.round(amount * odd);
    await replyX1(
      misa,
      message,
      from,
      [
        "🎟️ *APOSTA REGISTADA!*",
        "",
        `• Apostador: ${formatX1Mention(sender)}`,
        `• Jogo: ${formatX1Mention(match.challenger)} 🆚 ${formatX1Mention(match.challenged)}`,
        `• Mercado: *${label}*`,
        `• Valor: *${amount} moedas* · Odd: *${odd.toFixed(2)}x*`,
        `• Retorno possível: *${potentialReturn} moedas*`,
        `• Saldo restante: *${res.coins} moedas*`,
      ].join("\n"),
      [sender, match.challenger, match.challenged],
    );
  },
};

export default apostarCommand;
