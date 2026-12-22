/**
 * @author Hiudy · github.com/hiudyy
 * @project Misa Bot
 */
import { WAMessage } from "baileys";
import { Command } from "../../../types/Command.js";
import { getGroup, saveGroup } from "../../../database/groupDB.js";
import { quickBtn, sendInteractiveButtons } from "../../../helpers/interactiveButtons.js";

const bemvindoCommand: Command = {
  name: "bemvindo",
  aliases: ["bv", "welcome", "bienvenida"],
  description: "Enables or disables the group welcome message",
  category: "grupo",
  groupOnly: true,
  adminOnly: true,
  botAdminRequired: true,
  async execute({ misa, message, from, prefix, t }) {
    const config = await getGroup(from);
    const novoEstado = !config.bemvindo.ativo;
    await saveGroup(from, { bemvindo: { ...config.bemvindo, ativo: novoEstado } });

    const text = novoEstado ? t("commands.bemvindo.enabled") : t("commands.bemvindo.disabled");
    await sendInteractiveButtons(misa, from, {
      body: text,
      buttons: [
        quickBtn(novoEstado ? "🔴 Desativar" : "🟢 Ativar", `${prefix}bemvindo`),
        quickBtn("🛡️ Menu Admin", `${prefix}menuadm`),
      ],
      quoted: message as WAMessage,
      fallbackText: text,
    });
  },
};

export default bemvindoCommand;
