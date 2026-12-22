/**
 * @author Hiudy · github.com/hiudyy
 * @project Misa Bot
 */
import { WAMessage } from "baileys";
import { Command } from "../../../types/Command.js";
import { downloadFacebook, isValidFacebookURL } from "../../../helpers/facebookDownload.js";
import { localizeError } from "../../../helpers/localizeError.js";
import { downloadToTemp } from "../../../media/downloadToTemp.js";
import { runMediaJob } from "../../../media/runMediaJob.js";
import type { TempMedia } from "../../../media/types.js";

async function downloadWithFallback(
  url: string,
  fallbackUrl: string | undefined,
  signal: AbortSignal,
): Promise<TempMedia> {
  try {
    return await downloadToTemp({ url, kind: "video", signal });
  } catch (error) {
    if (!fallbackUrl || signal.aborted) throw error;
    return await downloadToTemp({ url: fallbackUrl, kind: "video", signal });
  }
}

const facebookCommand: Command = {
  name: "facebook",
  aliases: [
    "fb",
    "fbdl",
    "facebookdl",
    "fbdownloader",
    "facebookdownloader",
    "fbdownloder",
    "facebookdownloder",
  ],
  description: "Downloads Facebook videos",
  category: "all",
  async execute({ misa, message, from, sender, args, t }) {
    if (args.length === 0) {
      await misa.sendMessage(from, {
        text: t("commands.facebook.usage"),
      });
      return;
    }

    const url = args[0].trim();

    if (!isValidFacebookURL(url)) {
      await misa.sendMessage(from, { text: t("commands.facebook.invalidUrl") }, { quoted: message as WAMessage });
      return;
    }

    await runMediaJob({ misa, from, sender, kind: "facebook", t }, async (signal) => {
      await misa.sendMessage(from, { text: t("commands.facebook.downloading") }, { quoted: message as WAMessage });
      try {
        const data = await downloadFacebook(url, { signal });
        const local = await downloadWithFallback(data.url, data.fallbackUrl, signal);
        const common = {
          mimetype: "video/mp4",
          fileName: "fb.mp4",
          caption: t("commands.facebook.done"),
        };

        try {
          await misa.sendMessage(
            from,
            local.size > 50 * 1024 * 1024
              ? { document: { url: local.path }, ...common }
              : { video: { url: local.path }, ...common },
            { quoted: message as WAMessage },
          );
        } finally {
          await local.cleanup();
        }
      } catch (error) {
        await misa.sendMessage(from, {
          text: t("commands.facebook.error", { message: localizeError(error, t, "commands.facebook.unknown") }),
        }, { quoted: message as WAMessage });
      }
    });
  },
};

export default facebookCommand;
