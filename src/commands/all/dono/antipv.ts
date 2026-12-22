/**
 * @author Hiudy · github.com/hiudyy
 * @project Misa Bot
 */
import { WAMessage } from "baileys";
import { updateOwnerConfig } from "../../../ownerConfig.js";
import { quickBtn, sendInteractiveButtons } from "../../../helpers/interactiveButtons.js";
import { Command } from "../../../types/Command.js";

const antipvCommand: Command = {
  name: "antipv",
  aliases: ["antiprivado", "privateoff"],
  i18nAliases: {
    en: ["antiprivate", "privateoff"],
    es: ["antiprivado"],
    id: ["antipribadi"],
  },
  description: "Enables or disables the bot in private chats for non-owners",
  category: "geral",
  ownerOnly: true,
  async execute({ misa, message, from, prefix, t }) {
    let next = false;
    await updateOwnerConfig((config) => {
      next = !config.antiPrivate;
      return { ...config, antiPrivate: next };
    });
    const text = next ? t("commands.antipv.enabled") : t("commands.antipv.disabled");
    await sendInteractiveButtons(misa, from, {
      body: text,
      buttons: [
        quickBtn(next ? "🔴 Desligar" : "🟢 Ligar", `${prefix}antipv`),
        quickBtn("👑 Menu Dono", `${prefix}menudono`),
      ],
      quoted: message as WAMessage,
      fallbackText: text,
    });
  },
};

export default antipvCommand;
