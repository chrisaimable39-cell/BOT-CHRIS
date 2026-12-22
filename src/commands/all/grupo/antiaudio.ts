/**
 * @author Hiudy · github.com/hiudyy
 * @project Misa Bot
 */
import { WAMessage } from "baileys";
import { getGroup, saveGroup } from "../../../database/groupDB.js";
import { quickBtn, sendInteractiveButtons } from "../../../helpers/interactiveButtons.js";
import { Command } from "../../../types/Command.js";

const antiaudioCommand: Command = {
  name: "antiaudio",
  aliases: ["antiaud"],
  i18nAliases: {
    en: ["antiaudio"],
    es: ["antiaudio"],
    id: ["antiaudio"],
  },
  description: "Enables or disables audio blocking",
  category: "grupo",
  groupOnly: true,
  adminOnly: true,
  botAdminRequired: true,
  async execute({ misa, message, from, prefix, t }) {
    const config = await getGroup(from);
    const next = !config.antimidia.audio;
    await saveGroup(from, { antimidia: { ...config.antimidia, audio: next } });
    const text = next ? t("commands.antiaudio.enabled") : t("commands.antiaudio.disabled");
    await sendInteractiveButtons(misa, from, {
      body: text,
      buttons: [
        quickBtn(next ? "🔴 Desativar" : "🟢 Ativar", `${prefix}antiaudio`),
        quickBtn("🛡️ Menu Admin", `${prefix}menuadm`),
      ],
      quoted: message as WAMessage,
      fallbackText: text,
    });
  },
};

export default antiaudioCommand;