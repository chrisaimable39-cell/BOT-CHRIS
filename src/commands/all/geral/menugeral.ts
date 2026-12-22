/**
 * @author Hiudy · github.com/hiudyy
 * @project Misa Bot
 */
import { WAMessage } from "baileys";
import { Command } from "../../../types/Command.js";
import { getBotConfig } from "../../../config.js";
import { sendMenu } from "../../../helpers/sendMenu.js";
import { listBtn, quickBtn } from "../../../helpers/interactiveButtons.js";

const menuGeralCommand: Command = {
  name: "menugeral",
  aliases: ["mgeral", "generalmenu", "menugeneral"],
  description: "Shows general commands",
  category: "geral",
  async execute({ misa, message, from, prefix, t }) {
    const config = await getBotConfig();

    await sendMenu(
      misa,
      from,
      [
        t("commands.menu.mainTitle", { botName: config.botName }),
        "│",
        `├ 〔 ${t("commands.menu.categories.geral")} 〕`,
        `│  ♡ ${prefix}${t("commands.menu.cmds.ping")}`,
        `│  ♡ ${prefix}${t("commands.menu.cmds.dono")}`,
        `│  ♡ ${prefix}${t("commands.menu.cmds.infobot")}`,
        "│",
        "‧₊˚ ────────────────˚₊‧",
      ].join("\n"),
      message as WAMessage,
      {
        buttons: [
          listBtn("📌 Comandos Gerais", [
            {
              title: "Geral",
              rows: [
                { title: "🏓 Ping", description: "Ver latência e status", id: `${prefix}ping` },
                { title: "👑 Dono", description: "Contacto do dono do bot", id: `${prefix}dono` },
                { title: "ℹ️ Info do Bot", description: "Detalhes e estatísticas", id: `${prefix}infobot` },
              ],
            },
          ]),
          quickBtn("↩️ Menu", `${prefix}menu`),
        ],
      },
    );
  },
};

export default menuGeralCommand;
