/**
 * @author Hiudy · github.com/hiudyy
 * @project Misa Bot
 */
import { WAMessage } from "baileys";
import { getGroup, saveGroup } from "../../../database/groupDB.js";
import { quickBtn, sendInteractiveButtons } from "../../../helpers/interactiveButtons.js";
import { Command } from "../../../types/Command.js";

const antifotoCommand: Command = {
  name: "antifoto",
  aliases: ["antiimg", "antiimagem"],
  i18nAliases: {
    en: ["antiimage", "antiphoto"],
    es: ["antifoto"],
    id: ["antifoto"],
  },
  description: "Enables or disables photo blocking",
  category: "grupo",
  groupOnly: true,
  adminOnly: true,
  botAdminRequired: true,
  async execute({ misa, message, from, prefix, t }) {
    const config = await getGroup(from);
    const next = !config.antimidia.foto;
    await saveGroup(from, { antimidia: { ...config.antimidia, foto: next } });
    const text = next ? t("commands.antifoto.enabled") : t("commands.antifoto.disabled");
    await sendInteractiveButtons(misa, from, {
      body: text,
      buttons: [
        quickBtn(next ? "🔴 Desativar" : "🟢 Ativar", `${prefix}antifoto`),
        quickBtn("🛡️ Menu Admin", `${prefix}menuadm`),
      ],
      quoted: message as WAMessage,
      fallbackText: text,
    });
  },
};

export default antifotoCommand;