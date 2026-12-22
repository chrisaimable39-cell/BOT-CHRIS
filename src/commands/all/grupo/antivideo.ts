/**
 * @author Hiudy · github.com/hiudyy
 * @project Misa Bot
 */
import { WAMessage } from "baileys";
import { getGroup, saveGroup } from "../../../database/groupDB.js";
import { quickBtn, sendInteractiveButtons } from "../../../helpers/interactiveButtons.js";
import { Command } from "../../../types/Command.js";

const antivideoCommand: Command = {
  name: "antivideo",
  aliases: ["antivid", "antivd"],
  i18nAliases: {
    en: ["antivideo"],
    es: ["antivideo"],
    id: ["antivideo"],
  },
  description: "Enables or disables video blocking",
  category: "grupo",
  groupOnly: true,
  adminOnly: true,
  botAdminRequired: true,
  async execute({ misa, message, from, prefix, t }) {
    const config = await getGroup(from);
    const next = !config.antimidia.video;
    await saveGroup(from, { antimidia: { ...config.antimidia, video: next } });
    const text = next ? t("commands.antivideo.enabled") : t("commands.antivideo.disabled");
    await sendInteractiveButtons(misa, from, {
      body: text,
      buttons: [
        quickBtn(next ? "🔴 Desativar" : "🟢 Ativar", `${prefix}antivideo`),
        quickBtn("🛡️ Menu Admin", `${prefix}menuadm`),
      ],
      quoted: message as WAMessage,
      fallbackText: text,
    });
  },
};

export default antivideoCommand;