/**
 * @author Hiudy · github.com/hiudyy
 * @project Misa Bot
 */
import { WAMessage } from "baileys";
import { getGroup, saveGroup } from "../../../database/groupDB.js";
import { quickBtn, sendInteractiveButtons } from "../../../helpers/interactiveButtons.js";
import { Command } from "../../../types/Command.js";

const soadminCommand: Command = {
  name: "soadmin",
  aliases: ["somenteadmin", "adminonlygp"],
  i18nAliases: {
    en: ["adminonlygroup", "groupadminonly"],
    es: ["soloadmin", "adminsologrupo"],
    id: ["hanyaadmin", "adminsajagrup"],
  },
  description: "Allows only admins to use commands in the group",
  category: "grupo",
  groupOnly: true,
  adminOnly: true,
  async execute({ misa, message, from, prefix, t }) {
    const config = await getGroup(from);
    const next = !config.soadmin;
    await saveGroup(from, { soadmin: next });

    const text = next ? t("commands.soadmin.enabled") : t("commands.soadmin.disabled");
    await sendInteractiveButtons(misa, from, {
      body: text,
      buttons: [
        quickBtn(next ? "🔴 Desativar" : "🟢 Ativar", `${prefix}soadmin`),
        quickBtn("🛡️ Menu Admin", `${prefix}menuadm`),
      ],
      quoted: message as WAMessage,
      fallbackText: text,
    });
  },
};

export default soadminCommand;