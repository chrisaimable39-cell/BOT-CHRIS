/**
 * @author Hiudy · github.com/hiudyy
 * @project Misa Bot
 */
import { WAMessage } from "baileys";
import { getBotConfig, updateBotConfig } from "../../../config.js";
import { quickBtn, sendInteractiveButtons } from "../../../helpers/interactiveButtons.js";
import { Command } from "../../../types/Command.js";

const botoesCommand: Command = {
  name: "botoes",
  aliases: ["buttons", "btn", "interactive"],
  description: "Enables or disables interactive buttons globally",
  category: "geral",
  ownerOnly: true,
  async execute({ misa, message, from, args, prefix }) {
    const config = await getBotConfig();
    const action = (args[0] ?? "").toLowerCase();

    let next = config.buttonsEnabled !== false;
    if (action === "on" || action === "ativar" || action === "ligar") {
      next = true;
    } else if (action === "off" || action === "desativar" || action === "desligar") {
      next = false;
    } else if (action === "toggle") {
      next = !next;
    } else if (args.length > 0) {
      await misa.sendMessage(
        from,
        { text: `Uso: ${prefix}botoes on | off | toggle` },
        { quoted: message as WAMessage },
      );
      return;
    } else {
      const statusText = next ? "🟢 Ativados" : "🔴 Desativados";
      const body = `🔘 *Botões interativos:* ${statusText}\n\nUse os botões abaixo ou *${prefix}botoes on/off*.`;
      await sendInteractiveButtons(misa, from, {
        body,
        buttons: [
          quickBtn(next ? "🔴 Desativar" : "🟢 Ativar", `${prefix}botoes ${next ? "off" : "on"}`),
          quickBtn("👑 Menu Dono", `${prefix}menudono`),
        ],
        quoted: message as WAMessage,
        fallbackText: body,
      });
      return;
    }

    await updateBotConfig((current) => ({ ...current, buttonsEnabled: next }));
    const body = next
      ? "🟢 Botões interativos *ativados* em todo o bot."
      : "🔴 Botões interativos *desativados*. O bot passará a responder em texto/imagem simples.";

    await sendInteractiveButtons(misa, from, {
      body,
      buttons: [
        quickBtn(next ? "🔴 Desativar" : "🟢 Ativar", `${prefix}botoes ${next ? "off" : "on"}`),
        quickBtn("👑 Menu Dono", `${prefix}menudono`),
      ],
      quoted: message as WAMessage,
      fallbackText: body,
    });
  },
};

export default botoesCommand;
