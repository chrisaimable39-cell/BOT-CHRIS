/**
 * @author Hiudy · github.com/hiudyy
 * @project Misa Bot
 */
import { WAMessage } from "baileys";
import { getGroup, saveGroup } from "../../../database/groupDB.js";
import { quickBtn, sendInteractiveButtons } from "../../../helpers/interactiveButtons.js";
import { Command } from "../../../types/Command.js";

const modobnCommand: Command = {
  name: "modobn",
  aliases: ["modobrincadeira", "brincadeira"],
  i18nAliases: {
    en: ["funmode", "playmode"],
    es: ["mododiversion", "modobroma"],
    id: ["modeseru", "modocanda"],
  },
  description: "Enables or disables fun mode in the group",
  category: "grupo",
  groupOnly: true,
  adminOnly: true,
  async execute({ misa, message, from, prefix, t }) {
    const config = await getGroup(from);
    const next = !config.modobn;
    await saveGroup(from, { modobn: next });

    const text = next ? t("commands.modobn.enabled") : t("commands.modobn.disabled");
    await sendInteractiveButtons(misa, from, {
      body: text,
      buttons: [
        quickBtn(next ? "🔴 Desativar" : "🟢 Ativar", `${prefix}modobn`),
        quickBtn("🎲 Brincadeiras", `${prefix}menubrincadeira`),
      ],
      quoted: message as WAMessage,
      fallbackText: text,
    });
  },
};

export default modobnCommand;