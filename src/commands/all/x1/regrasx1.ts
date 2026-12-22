import { getBotConfig } from "../../../config.js";
import { replyX1 } from "../../../helpers/x1Messages.js";
import { Command } from "../../../types/Command.js";

const regrasX1Command: Command = {
  name: "regrasx1",
  aliases: ["regras", "x1regras"],
  description: "Shows the X1 rules, scoring, and divisions",
  category: "grupo",
  groupOnly: true,
  async execute({ misa, message, from, prefix }) {
    const config = await getBotConfig();
    const text = [
      `╭─「 *📜 REGRAS DO X1 — ${config.botName}* 」`,
      "│",
      "│ *1. Como jogar:*",
      `│ • Desafie alguém: *${prefix}x1 @jogador*`,
      `│ • O adversário aceita: *${prefix}aceitar* (ou *${prefix}recusar*)`,
      `│ • Após o jogo, um envia: *${prefix}resultado 3-1*`,
      `│ • O adversário valida: *${prefix}confirmar*`,
      "│",
      "│ *2. Pontuação:*",
      "│ • ✅ Vitória: *+3 pontos*",
      "│ • 🤝 Empate: *+1 ponto*",
      "│ • ❌ Derrota: *0 pontos*",
      "│",
      "│ *3. Divisões:*",
      "│ • 👑 Lenda: *80+ pontos*",
      "│ • 💎 Elite: *50–79 pontos*",
      "│ • 🥇 Ouro: *30–49 pontos*",
      "│ • 🥈 Prata: *15–29 pontos*",
      "│ • 🥉 Bronze: *0–14 pontos*",
      "│",
      "│ *4. Proteções e Regras:*",
      "│ • Somente resultados confirmados contam.",
      "│ • Ninguém pode confirmar o próprio resultado.",
      "│ • A mesma partida nunca conta duas vezes.",
      "│ • Desafios sem resposta expiram em 24h.",
      `│ • Em caso de má-fé, admins podem usar *${prefix}cancelarx1* ou *${prefix}forcarx1*.`,
      "│",
      "╰─",
    ].join("\n");

    await replyX1(misa, message, from, text);
  },
};

export default regrasX1Command;