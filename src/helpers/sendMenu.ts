/**
 * @author Hiudy · github.com/hiudyy
 * @project Misa Bot
 */
import { promises as fs } from "node:fs";
import path from "node:path";
import { WAMessage, WASocket } from "baileys";
import { paths } from "../config/paths.js";
import { sendInteractiveButtons, type InteractiveButton } from "./interactiveButtons.js";

const MENU_IMAGE_PATH = path.join(paths.assets, "menu.jpeg");

export type SendMenuOptions = {
  buttons?: InteractiveButton[];
  footer?: string;
};

export async function sendMenu(
  misa: WASocket,
  from: string,
  caption: string,
  quoted: WAMessage,
  options?: SendMenuOptions,
): Promise<void> {
  const image = await fs.readFile(MENU_IMAGE_PATH);

  if (options?.buttons && options.buttons.length > 0) {
    await sendInteractiveButtons(misa, from, {
      body: caption,
      footer: options.footer,
      image,
      buttons: options.buttons,
      quoted,
      fallbackText: caption,
    });
    return;
  }

  await misa.sendMessage(
    from,
    {
      image,
      caption,
    },
    { quoted },
  );
}
