/**
 * @author Hiudy · github.com/hiudyy
 * @project Misa Bot
 */
import { WAMessage } from "baileys";
import { Command } from "../../../types/Command.js";
import { getBotConfig } from "../../../config.js";
import { sendMenu } from "../../../helpers/sendMenu.js";
import { listBtn, quickBtn } from "../../../helpers/interactiveButtons.js";

const menuGrupoCommand: Command = {
  name: "menugrupo",
  aliases: ["mgrupo", "groupmenu"],
  description: "Shows available group commands",
  category: "geral",
  groupOnly: true,
  async execute({ misa, message, from, prefix, t }) {
    const config = await getBotConfig();

    await sendMenu(
      misa,
      from,
      [
        t("commands.menu.mainTitle", { botName: config.botName }),
        "│",
        `├ 〔 ${t("commands.menu.categories.grupo")} 〕`,
        `│  ♡ ${prefix}${t("commands.menu.cmds.admins")}`,
        `│  ♡ ${prefix}${t("commands.menu.cmds.rankativo")}`,
        `│  ♡ ${prefix}${t("commands.menu.cmds.rankinativo")}`,
        `│  ♡ ${prefix}${t("commands.menu.cmds.checkativo")}`,
        "│",
        `├ 〔 ${t("commands.menu.categories.x1")} 〕`,
        `│  ♡ ${prefix}${t("commands.menu.cmds.x1")}`,
        `│  ♡ ${prefix}${t("commands.menu.cmds.aceitar")}`,
        `│  ♡ ${prefix}${t("commands.menu.cmds.recusar")}`,
        `│  ♡ ${prefix}${t("commands.menu.cmds.resultado")}`,
        `│  ♡ ${prefix}${t("commands.menu.cmds.confirmar")}`,
        `│  ♡ ${prefix}${t("commands.menu.cmds.perfil")}`,
        `│  ♡ ${prefix}${t("commands.menu.cmds.ranking")}`,
        `│  ♡ ${prefix}${t("commands.menu.cmds.topgolos")}`,
        `│  ♡ ${prefix}${t("commands.menu.cmds.invictos")}`,
        `│  ♡ ${prefix}${t("commands.menu.cmds.sequencia")}`,
        `│  ♡ ${prefix}${t("commands.menu.cmds.rivalidade")}`,
        `│  ♡ ${prefix}${t("commands.menu.cmds.temporada")}`,
        `│  ♡ ${prefix}topderrotas`,
        `│  ♡ ${prefix}classico`,
        `│  ♡ ${prefix}fregues`,
        `│  ♡ ${prefix}boladeouro`,
        `│  ♡ ${prefix}recordes`,
        `│  ♡ ${prefix}peneira`,
        `│  ♡ ${prefix}goleadas`,
        `│  ♡ ${prefix}aproveitamento`,
        `│  ♡ ${prefix}potw`,
        `│  ♡ ${prefix}scout`,
        `│  ♡ ${prefix}inativosx1`,
        `│  ♡ ${prefix}jornal`,
        `│  ♡ ${prefix}md3`,
        `│  ♡ ${prefix}liga`,
        `│  ♡ ${prefix}regrasx1`,
        `│  ♡ ${prefix}historico`,
        `│  ♡ ${prefix}comparar`,
        `│  ♡ ${prefix}torneio`,
        `│  ♡ ${prefix}cla`,
        `│  ♡ ${prefix}topclas`,
        `│  ♡ ${prefix}coop`,
        `│  ♡ ${prefix}amistoso`,
        `│  ♡ ${prefix}saldo`,
        `│  ♡ ${prefix}diario`,
        `│  ♡ ${prefix}apostar`,
        `│  ♡ ${prefix}transferir`,
        `│  ♡ ${prefix}topmoedas`,
        "│",
        "‧₊˚ ────────────────˚₊‧",
      ].join("\n"),
      message as WAMessage,
      {
        buttons: [
          listBtn("⚔️ Grupo & X1", [
            {
              title: "Grupo",
              rows: [
                { title: "👮 Admins", description: "Listar admins do grupo", id: `${prefix}admins` },
                { title: "🔥 Rank Ativos", description: "Membros mais ativos", id: `${prefix}rankativo` },
                { title: "💤 Rank Inativos", description: "Membros menos ativos", id: `${prefix}rankinativo` },
                { title: "📊 Check Ativo", description: "Ver atividade de um membro", id: `${prefix}checkativo` },
              ],
            },
            {
              title: "Sistema X1",
              rows: [
                { title: "🏆 Ranking X1", description: "Classificação geral", id: `${prefix}ranking` },
                { title: "⚽ Top Golos", description: "Melhores marcadores", id: `${prefix}topgolos` },
                { title: "🛡️ Invictos", description: "Jogadores sem derrotas", id: `${prefix}invictos` },
                { title: "🔥 Sequência", description: "Maiores sequências", id: `${prefix}sequencia` },
                { title: "📅 Temporada", description: "Dados da temporada atual", id: `${prefix}temporada` },
                { title: "📜 Regras X1", description: "Ler regras do X1", id: `${prefix}regrasx1` },
              ],
            },
          ]),
          quickBtn("↩️ Menu", `${prefix}menu`),
          quickBtn("🏆 Ranking", `${prefix}ranking`),
        ],
      },
    );
  },
};

export default menuGrupoCommand;
