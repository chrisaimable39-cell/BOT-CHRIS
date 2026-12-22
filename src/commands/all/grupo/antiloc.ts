/**
 * @author Hiudy · github.com/hiudyy
 * @project Misa Bot
 */
import { WAMessage } from "baileys";
import { getGroup, saveGroup } from "../../../database/groupDB.js";
import { quickBtn, sendInteractiveButtons } from "../../../helpers/interactiveButtons.js";
import { Command } from "../../../types/Command.js";

const antilocCommand: Command = {
  name: "antiloc",
  aliases: ["antilocalizacao", "antilocation"],
  i18nAliases: {
    en: ["antilocation"],
    es: ["antiubicacion"],
    id: ["antilokasi"],
  },
  description: "Enables or disables location blocking",
  category: "grupo",
  groupOnly: true,
  adminOnly: true,
  botAdminRequired: true,
  async execute({ misa, message, from, prefix, t }) {
    const config = await getGroup(from);
    const next = !config.antimidia.loc;
    await saveGroup(from, { antimidia: { ...config.antimidia, loc: next } });
    const text = next ? t("commands.antiloc.enabled") : t("commands.antiloc.disabled");
    await sendInteractiveButtons(misa, from, {
      body: text,
      buttons: [
        quickBtn(next ? "🔴 Desativar" : "🟢 Ativar", `${prefix}antiloc`),
        quickBtn("🛡️ Menu Admin", `${prefix}menuadm`),
      ],
      quoted: message as WAMessage,
      fallbackText: text,
    });
  },
};

export default antilocCommand;