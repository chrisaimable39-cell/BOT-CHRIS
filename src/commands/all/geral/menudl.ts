/**
 * @author Hiudy · github.com/hiudyy
 * @project Misa Bot
 */
import { WAMessage } from "baileys";
import { Command } from "../../../types/Command.js";
import { getBotConfig } from "../../../config.js";
import { sendMenu } from "../../../helpers/sendMenu.js";
import { quickBtn } from "../../../helpers/interactiveButtons.js";

const menuDlCommand: Command = {
  name: "menudl",
  aliases: ["menudownloads", "mdownloads", "dlmenu", "menudescargas"],
  description: "Shows download commands",
  category: "geral",
  async execute({ misa, message, from, prefix, t }) {
    const config = await getBotConfig();

    await sendMenu(
      misa,
      from,
      [
        t("commands.menu.mainTitle", { botName: config.botName }),
        "│",
        `├ 〔 ${t("commands.menu.categories.downloads")} 〕`,
        `│  ♡ ${prefix}${t("commands.menu.cmds.play")}`,
        `│  ♡ ${prefix}${t("commands.menu.cmds.ytmp3")}`,
        `│  ♡ ${prefix}${t("commands.menu.cmds.playvid")}`,
        `│  ♡ ${prefix}${t("commands.menu.cmds.ytmp4")}`,
        `│  ♡ ${prefix}${t("commands.menu.cmds.tiktok")}`,
        `│  ♡ ${prefix}${t("commands.menu.cmds.instagram")}`,
        `│  ♡ ${prefix}${t("commands.menu.cmds.facebook")}`,
        `│  ♡ ${prefix}${t("commands.menu.cmds.pinterest")}`,
        `│  ♡ ${prefix}${t("commands.menu.cmds.apk")}`,
        "│",
        "‧₊˚ ────────────────˚₊‧",
      ].join("\n"),
      message as WAMessage,
      {
        buttons: [
          quickBtn("↩️ Menu", `${prefix}menu`),
          quickBtn("🎨 Figurinhas", `${prefix}menufig`),
        ],
      },
    );
  },
};

export default menuDlCommand;
