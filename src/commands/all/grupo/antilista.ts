/**
 * @author Hiudy · github.com/hiudyy
 * @project Misa Bot
 */
import { WAMessage } from "baileys";
import { getGroup, saveGroup } from "../../../database/groupDB.js";
import { quickBtn, sendInteractiveButtons } from "../../../helpers/interactiveButtons.js";
import { Command } from "../../../types/Command.js";

const antilistaCommand: Command = {
  name: "antilista",
  aliases: ["antilist", "antilistas"],
  i18nAliases: {
    en: ["antilist"],
    es: ["antilista"],
    id: ["antilista"],
  },
  description: "Enables or disables list/interactive message blocking",
  category: "grupo",
  groupOnly: true,
  adminOnly: true,
  botAdminRequired: true,
  async execute({ misa, message, from, prefix, t }) {
    const config = await getGroup(from);
    const next = !config.antimidia.lista;
    await saveGroup(from, { antimidia: { ...config.antimidia, lista: next } });
    const text = next ? t("commands.antilista.enabled") : t("commands.antilista.disabled");
    await sendInteractiveButtons(misa, from, {
      body: text,
      buttons: [
        quickBtn(next ? "🔴 Desativar" : "🟢 Ativar", `${prefix}antilista`),
        quickBtn("🛡️ Menu Admin", `${prefix}menuadm`),
      ],
      quoted: message as WAMessage,
      fallbackText: text,
    });
  },
};

export default antilistaCommand;