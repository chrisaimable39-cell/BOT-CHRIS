/**
 * @author Hiudy · github.com/hiudyy
 * @project Misa Bot
 */
import { WAMessage } from "baileys";
import { Command } from "../../../types/Command.js";
import { getBotConfig } from "../../../config.js";
import { sendMenu } from "../../../helpers/sendMenu.js";
import { listBtn, quickBtn } from "../../../helpers/interactiveButtons.js";

const menuDonoCommand: Command = {
  name: "menudono",
  aliases: ["mdono", "ownermenu", "menudueño"],
  description: "Shows owner commands",
  category: "geral",
  ownerOnly: true,
  async execute({ misa, message, from, prefix, t }) {
    const config = await getBotConfig();

    await sendMenu(
      misa,
      from,
      [
        t("commands.menu.mainTitle", { botName: config.botName }),
        "│",
        `├ 〔 ${t("commands.menu.categories.owner")} 〕`,
        `│  ♡ ${prefix}${t("commands.menu.cmds.eval")}`,
        `│  ♡ ${prefix}${t("commands.menu.cmds.cmdnf")}`,
        `│  ♡ ${prefix}${t("commands.menu.cmds.nomebot")}`,
        `│  ♡ ${prefix}${t("commands.menu.cmds.nomedono")}`,
        `│  ♡ ${prefix}${t("commands.menu.cmds.numerodono")}`,
        `│  ♡ ${prefix}${t("commands.menu.cmds.prefixo")}`,
        `│  ♡ ${prefix}${t("commands.menu.cmds.autoupdate")}`,
        `│  ♡ ${prefix}${t("commands.menu.cmds.antipv")}`,
        `│  ♡ ${prefix}${t("commands.menu.cmds.statusbot")}`,
        `│  ♡ ${prefix}${t("commands.menu.cmds.debug")}`,
        `│  ♡ ${prefix}${t("commands.menu.cmds.restart")}`,
        `│  ♡ ${prefix}${t("commands.menu.cmds.join")}`,
        `│  ♡ ${prefix}${t("commands.menu.cmds.leavegp")}`,
        `│  ♡ ${prefix}${t("commands.menu.cmds.bangp")}`,
        `│  ♡ ${prefix}${t("commands.menu.cmds.unbangp")}`,
        `│  ♡ ${prefix}${t("commands.menu.cmds.listbangp")}`,
        `│  ♡ ${prefix}${t("commands.menu.cmds.blockuser")}`,
        `│  ♡ ${prefix}${t("commands.menu.cmds.unblockuser")}`,
        `│  ♡ ${prefix}${t("commands.menu.cmds.listblock")}`,
        `│  ♡ ${prefix}${t("commands.menu.cmds.blockcmd")}`,
        `│  ♡ ${prefix}${t("commands.menu.cmds.unblockcmd")}`,
        `│  ♡ ${prefix}${t("commands.menu.cmds.listblockcmd")}`,
        "│",
        "‧₊˚ ────────────────˚₊‧",
      ].join("\n"),
      message as WAMessage,
      {
        buttons: [
          listBtn("👑 Painel do Dono", [
            {
              title: "Sistema",
              rows: [
                { title: "📊 Status Bot", description: "Ver RAM, uptime e estado", id: `${prefix}statusbot` },
                { title: "🐛 Debug", description: "Estado técnico e logs", id: `${prefix}debug` },
                { title: "🔘 Botões", description: "Ver/alternar botões interativos", id: `${prefix}botoes` },
                { title: "🔐 Anti-PV", description: "Alternar bloqueio no privado", id: `${prefix}antipv` },
                { title: "♻️ Auto-Update", description: "Alternar atualização automática", id: `${prefix}autoupdate` },
                { title: "🔄 Reiniciar", description: "Reiniciar o bot", id: `${prefix}restart` },
              ],
            },
            {
              title: "Listas",
              rows: [
                { title: "🚫 Grupos Banidos", description: "Listar grupos banidos", id: `${prefix}listbangp` },
                { title: "⛔ Usuários Bloq.", description: "Listar usuários bloqueados", id: `${prefix}listblock` },
                { title: "🔒 Comandos Bloq.", description: "Listar comandos bloqueados", id: `${prefix}listblockcmd` },
              ],
            },
          ]),
          quickBtn("↩️ Menu", `${prefix}menu`),
          quickBtn("📊 Status", `${prefix}statusbot`),
        ],
      },
    );
  },
};

export default menuDonoCommand;
