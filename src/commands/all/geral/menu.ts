/**
 * @author Hiudy · github.com/hiudyy
 * @project Misa Bot
 */
import { WAMessage } from "baileys";
import { Command } from "../../../types/Command.js";
import { getBotConfig } from "../../../config.js";
import { sendMenu } from "../../../helpers/sendMenu.js";
import { listBtn, quickBtn } from "../../../helpers/interactiveButtons.js";

const menuCommand: Command = {
  name: "menu",
  aliases: ["help", "ajuda", "comandos"],
  description: "Shows the main menu",
  category: "geral",
  async execute({ misa, message, from, prefix, t }) {
    const config = await getBotConfig();

    await sendMenu(
      misa,
      from,
      [
        t("commands.menu.mainTitle", { botName: config.botName }),
        "│",
        `│  ♡ ${prefix}${t("commands.menu.cmds.menugeral")}`,
        `│  ♡ ${prefix}${t("commands.menu.cmds.menufig")}`,
        `│  ♡ ${prefix}${t("commands.menu.cmds.menudl")}`,
        `│  ♡ ${prefix}${t("commands.menu.cmds.menubrincadeira")}`,
        `│  ♡ ${prefix}${t("commands.menu.cmds.menugrupo")}`,
        `│  ♡ ${prefix}${t("commands.menu.cmds.menuadm")}`,
        `│  ♡ ${prefix}${t("commands.menu.cmds.menudono")}`,
        "│",
        "‧₊˚ ────────────────˚₊‧",
      ].join("\n"),
      message as WAMessage,
      {
        buttons: [
          listBtn("📂 Abrir Menus", [
            {
              title: "Categorias do Bot",
              rows: [
                { title: "📌 Menu Geral", description: "Ping, info do bot e dono", id: `${prefix}menugeral` },
                { title: "🎨 Figurinhas", description: "Criar e editar figurinhas", id: `${prefix}menufig` },
                { title: "📥 Downloads", description: "YouTube, TikTok, IG, APK e mais", id: `${prefix}menudl` },
                { title: "🎲 Brincadeiras", description: "Jogos e rankings divertidos", id: `${prefix}menubrincadeira` },
                { title: "👥 Grupo & X1", description: "Atividades e sistema X1", id: `${prefix}menugrupo` },
                { title: "🛡️ Administração", description: "Anti-link, boas-vindas e moderação", id: `${prefix}menuadm` },
                { title: "👑 Dono", description: "Configurações avançadas do bot", id: `${prefix}menudono` },
              ],
            },
          ]),
          quickBtn("📌 Geral", `${prefix}menugeral`),
          quickBtn("🏓 Ping", `${prefix}ping`),
        ],
      },
    );
  },
};

export default menuCommand;
