/**
 * @author Hiudy · github.com/hiudyy
 * @project Misa Bot
 */
import { WAMessage } from "baileys";
import { getGroup, saveGroup } from "../../../database/groupDB.js";
import { quickBtn, sendInteractiveButtons } from "../../../helpers/interactiveButtons.js";
import { Command } from "../../../types/Command.js";

const antidocCommand: Command = {
  name: "antidoc",
  aliases: ["antidocumento", "antidocument"],
  i18nAliases: {
    en: ["antidoc", "antidocument"],
    es: ["antidoc", "antidocumento"],
    id: ["antidoc", "antidokumen"],
  },
  description: "Enables or disables document blocking",
  category: "grupo",
  groupOnly: true,
  adminOnly: true,
  botAdminRequired: true,
  async execute({ misa, message, from, prefix, t }) {
    const config = await getGroup(from);
    const next = !config.antimidia.doc;
    await saveGroup(from, { antimidia: { ...config.antimidia, doc: next } });
    const text = next ? t("commands.antidoc.enabled") : t("commands.antidoc.disabled");
    await sendInteractiveButtons(misa, from, {
      body: text,
      buttons: [
        quickBtn(next ? "🔴 Desativar" : "🟢 Ativar", `${prefix}antidoc`),
        quickBtn("🛡️ Menu Admin", `${prefix}menuadm`),
      ],
      quoted: message as WAMessage,
      fallbackText: text,
    });
  },
};

export default antidocCommand;