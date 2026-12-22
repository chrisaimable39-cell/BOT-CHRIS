/**
 * @author Hiudy · github.com/hiudyy
 * @project Misa Bot
 */
import { WAMessage } from "baileys";
import { getBotConfig, updateBotConfig } from "../../../config.js";
import { getLocalizedCommandWordVars, resolveLocalizedToken } from "../../../helpers/localizedTokens.js";
import { quickBtn, sendInteractiveButtons } from "../../../helpers/interactiveButtons.js";
import { Command } from "../../../types/Command.js";

const autoupdateCommand: Command = {
  name: "autoupdate",
  aliases: ["setautoupdate", "atualizacaoauto"],
  description: "Enables or disables bot auto update",
  category: "geral",
  ownerOnly: true,
  async execute({ misa, message, from, args, prefix, t, locale }) {
    const config = await getBotConfig();
    const words = getLocalizedCommandWordVars(locale);

    if (args.length === 0) {
      const text = t("commands.autoupdate.current", { ...words, value: config.autoUpdate ? t("common.enabled") : t("common.disabled") });
      await sendInteractiveButtons(misa, from, {
        body: text,
        buttons: [
          quickBtn("🟢 Ligar", `${prefix}autoupdate ${words.on}`),
          quickBtn("🔴 Desligar", `${prefix}autoupdate ${words.off}`),
          quickBtn("👑 Menu Dono", `${prefix}menudono`),
        ],
        quoted: message as WAMessage,
        fallbackText: text,
      });
      return;
    }

    const value = resolveLocalizedToken(locale, args[0], ["on", "off"]);
    if (value !== "on" && value !== "off") {
      await misa.sendMessage(from, { text: t("commands.autoupdate.invalid", words) }, { quoted: message as WAMessage });
      return;
    }

    const autoUpdate = value === "on";
    await updateBotConfig((current) => ({ ...current, autoUpdate }));

    await misa.sendMessage(
      from,
      { text: t("commands.autoupdate.updated", { value: autoUpdate ? t("common.enabled") : t("common.disabled") }) },
      { quoted: message as WAMessage },
    );
  },
};

export default autoupdateCommand;
