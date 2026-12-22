/**
 * @author Hiudy · github.com/hiudyy
 * @project Misa Bot
 */
import { WAMessage } from "baileys";
import { Command } from "../../../types/Command.js";
import { getBotConfig, updateBotConfig } from "../../../config.js";
import {
  createTranslator,
  getGlobalLanguageAliases,
  getLocaleCommandOptions,
  getLocaleDisplayList,
  getLocaleLabel,
  isValidLocale,
  SUPPORTED_LOCALES,
} from "../../../i18n/index.js";
import { getLocalizedCommandWordVars } from "../../../helpers/localizedTokens.js";
import { listBtn, quickBtn, sendInteractiveButtons } from "../../../helpers/interactiveButtons.js";

const idiomaCommand: Command = {
  name: "idioma",
  aliases: ["setidioma"],
  i18nAliases: getGlobalLanguageAliases(),
  description: "Changes the bot's global language",
  category: "all",
  ownerOnly: true,
  async execute({ misa, message, from, args, prefix, t, locale }) {
    const config = await getBotConfig();
    const words = getLocalizedCommandWordVars(locale);

    if (args.length === 0) {
      const text = t("commands.idioma.current", { ...words, language: getLocaleLabel(config.language), options: getLocaleCommandOptions() });
      await sendInteractiveButtons(misa, from, {
        body: text,
        buttons: [
          listBtn("🌐 Escolher Idioma", [
            {
              title: "Idiomas disponíveis",
              rows: SUPPORTED_LOCALES.map((code) => ({
                title: getLocaleLabel(code).slice(0, 24),
                description: code,
                id: `${prefix}idioma ${code}`,
              })),
            },
          ]),
          quickBtn("👑 Menu Dono", `${prefix}menudono`),
        ],
        quoted: message as WAMessage,
        fallbackText: text,
      });
      return;
    }

    const newLang = args[0].toLowerCase();

    if (!isValidLocale(newLang)) {
      await misa.sendMessage(
        from,
        { text: t("commands.idioma.invalid", { ...words, optionsList: getLocaleDisplayList(), options: getLocaleCommandOptions() }) },
        { quoted: message as WAMessage },
      );
      return;
    }

    await updateBotConfig((current) => ({ ...current, language: newLang }));

    await misa.sendMessage(
      from,
      { text: createTranslator(newLang)("commands.idioma.updated", { language: getLocaleLabel(newLang) }) },
      { quoted: message as WAMessage },
    );
  },
};

export default idiomaCommand;
