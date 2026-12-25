/**
 * @author Hiudy · github.com/hiudyy
 * @project Misa Bot
 */
import { WAMessage } from "baileys";
import { Command } from "../../../types/Command.js";
import { getBotConfig } from "../../../config.js";
import { sendMenu } from "../../../helpers/sendMenu.js";
import { listBtn, quickBtn } from "../../../helpers/interactiveButtons.js";

const menuAdmCommand: Command = {
  name: "menuadm",
  aliases: ["madm", "menuadmin", "adminmenu"],
  description: "Shows administration commands",
  category: "geral",
  groupOnly: true,
  adminOnly: true,
  async execute({ misa, message, from, prefix, t }) {
    const config = await getBotConfig();

    await sendMenu(
      misa,
      from,
      [
        t("commands.menu.mainTitle", { botName: config.botName }),
        "│",
        `├ 〔 ${t("commands.menu.categories.grupo")} 〕`,
        `│  ♡ ${prefix}${t("commands.menu.cmds.gp")}`,
        `│  ♡ ${prefix}${t("commands.menu.cmds.kick")}`,
        `│  ♡ ${prefix}${t("commands.menu.cmds.promote")}`,
        `│  ♡ ${prefix}${t("commands.menu.cmds.demote")}`,
        `│  ♡ ${prefix}${t("commands.menu.cmds.nomegp")}`,
        `│  ♡ ${prefix}${t("commands.menu.cmds.descgp")}`,
        `│  ♡ ${prefix}${t("commands.menu.cmds.hidetag")}`,
        `│  ♡ ${prefix}${t("commands.menu.cmds.del")}`,
        `│  ♡ ${prefix}${t("commands.menu.cmds.soadmin")}`,
        `│  ♡ ${prefix}${t("commands.menu.cmds.modobn")}`,
        `│  ♡ ${prefix}${t("commands.menu.cmds.setprefixgp")}`,
        `│  ♡ ${prefix}${t("commands.menu.cmds.reset")}`,
        `│  ♡ ${prefix}cancelarx1`,
        `│  ♡ ${prefix}forcarx1`,
        `│  ♡ ${prefix}darmoedas`,
        `│  ♡ ${prefix}anularpartida`,
        "│",
        `├ 〔 ${t("commands.menu.categories.activations")} 〕`,
        `│  ♡ ${prefix}${t("commands.menu.cmds.antilink")}`,
        `│  ♡ ${prefix}${t("commands.menu.cmds.antilinkgp")}`,
        `│  ♡ ${prefix}${t("commands.menu.cmds.antilinkch")}`,
        `│  ♡ ${prefix}${t("commands.menu.cmds.antistealth")}`,
        `│  ♡ ${prefix}${t("commands.menu.cmds.antiloc")}`,
        `│  ♡ ${prefix}${t("commands.menu.cmds.antiaudio")}`,
        `│  ♡ ${prefix}${t("commands.menu.cmds.antifoto")}`,
        `│  ♡ ${prefix}${t("commands.menu.cmds.antivideo")}`,
        `│  ♡ ${prefix}${t("commands.menu.cmds.antidoc")}`,
        `│  ♡ ${prefix}${t("commands.menu.cmds.antilista")}`,
        `│  ♡ ${prefix}${t("commands.menu.cmds.bemvindo")}`,
        "│",
        `├ 〔 ${t("commands.menu.categories.welcome")} 〕`,
        `│  ♡ ${prefix}${t("commands.menu.cmds.legendabv")}`,
        `│  ♡ ${prefix}${t("commands.menu.cmds.midiabv")}`,
        "│",
        "‧₊˚ ────────────────˚₊‧",
      ].join("\n"),
      message as WAMessage,
      {
        buttons: [
          listBtn("🛡️ Atalhos Admin", [
            {
              title: "Proteções (Toggle)",
              rows: [
                { title: "🔗 Anti-Link", description: "Ligar/desligar anti-link", id: `${prefix}antilink` },
                { title: "👥 Anti-Link Grupo", description: "Ligar/desligar anti-link de grupos", id: `${prefix}antilinkgp` },
                { title: "📢 Anti-Link Canal", description: "Ligar/desligar anti-link de canais", id: `${prefix}antilinkch` },
                { title: "👻 Anti-Stealth", description: "Ligar/desligar anti-stealth", id: `${prefix}antistealth` },
                { title: "👋 Bem-vindo", description: "Ligar/desligar boas-vindas", id: `${prefix}bemvindo` },
                { title: "🔒 Só Admins", description: "Restringir comandos a admins", id: `${prefix}soadmin` },
                { title: "🎲 Modo Brincadeira", description: "Ligar/desligar brincadeiras", id: `${prefix}modobn` },
              ],
            },
            {
              title: "Mídias",
              rows: [
                { title: "🖼️ Anti-Foto", description: "Bloquear fotos", id: `${prefix}antifoto` },
                { title: "🎥 Anti-Vídeo", description: "Bloquear vídeos", id: `${prefix}antivideo` },
                { title: "🎧 Anti-Áudio", description: "Bloquear áudios", id: `${prefix}antiaudio` },
                { title: "📄 Anti-Doc", description: "Bloquear documentos", id: `${prefix}antidoc` },
                { title: "📍 Anti-Loc", description: "Bloquear localizações", id: `${prefix}antiloc` },
                { title: "📋 Anti-Lista", description: "Bloquear listas", id: `${prefix}antilista` },
              ],
            },
          ]),
          quickBtn("↩️ Menu", `${prefix}menu`),
          quickBtn("👥 Grupo", `${prefix}menugrupo`),
        ],
      },
    );
  },
};

export default menuAdmCommand;
