/**
 * @author Hiudy · github.com/hiudyy
 * @project Misa Bot
 */
import { WAMessage } from "baileys";
import { getBotConfig } from "../../../config.js";
import { quickBtn, sendInteractiveButtons, urlBtn } from "../../../helpers/interactiveButtons.js";
import { Command } from "../../../types/Command.js";

const donoCommand: Command = {
  name: "dono",
  aliases: ["owner", "infodono", "ownerinfo"],
  description: "Shows bot owner information",
  category: "geral",
  async execute({ misa, message, from, prefix, t }) {
    const config = await getBotConfig();
    const digits = (config.ownerNumber || "").replace(/\D/g, "");
    const text = t("commands.dono.text", {
      owner: config.ownerName,
      ownerNumber: config.ownerNumber || t("common.none"),
      bot: config.botName,
    });

    await sendInteractiveButtons(misa, from, {
      body: text,
      buttons: [
        ...(digits ? [urlBtn("💬 Falar com Dono", `https://wa.me/${digits}`)] : []),
        quickBtn("📜 Menu", `${prefix}menu`),
      ],
      quoted: message as WAMessage,
      fallbackText: text,
    });
  },
};

export default donoCommand;
