/**
 * @author Hiudy · github.com/hiudyy
 * @project Misa Bot
 */
import { WAMessage } from "baileys";
import { Command } from "../../../types/Command.js";
import { getBotConfig } from "../../../config.js";
import { sendMenu } from "../../../helpers/sendMenu.js";
import { quickBtn } from "../../../helpers/interactiveButtons.js";

const menuFigCommand: Command = {
  name: "menufig",
  aliases: ["mfig", "menusticker", "figmenu"],
  description: "Shows sticker commands",
  category: "geral",
  async execute({ misa, message, from, prefix, t }) {
    const config = await getBotConfig();

    await sendMenu(
      misa,
      from,
      [
        t("commands.menu.mainTitle", { botName: config.botName }),
        "│",
        `├ 〔 ${t("commands.menu.categories.fig")} 〕`,
        `│  ♡ ${prefix}${t("commands.menu.cmds.sticker")}`,
        `│  ♡ ${prefix}${t("commands.menu.cmds.sticker2")}`,
        "│",
        "‧₊˚ ────────────────˚₊‧",
      ].join("\n"),
      message as WAMessage,
      {
        buttons: [
          quickBtn("↩️ Menu", `${prefix}menu`),
          quickBtn("📥 Downloads", `${prefix}menudl`),
        ],
      },
    );
  },
};

export default menuFigCommand;
