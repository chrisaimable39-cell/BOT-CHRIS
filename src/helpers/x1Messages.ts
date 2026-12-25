/**
 * @author Hiudy · github.com/hiudyy
 * @project Misa Bot
 */
import type { proto, WAMessage, WASocket } from "baileys";
import type { Locale } from "../i18n/index.js";
import { extractTargetUserJid } from "./targetUser.js";
import { toLID } from "./toLID.js";
import { getX1DivisionEmoji, type X1DivisionKey } from "./x1.js";
import { sendInteractiveButtons, type InteractiveButton } from "./interactiveButtons.js";

export type TargetResolution =
  | { status: "none" }
  | { status: "lid_failed" }
  | { status: "ok"; lid: string };

export async function resolveOptionalTargetLid(
  message: proto.IWebMessageInfo,
  misa: WASocket,
): Promise<TargetResolution> {
  const jid = extractTargetUserJid(message);
  if (!jid) return { status: "none" };
  const lid = await toLID(jid, misa);
  if (!lid) return { status: "lid_failed" };
  return { status: "ok", lid };
}

const DIVISION_FALLBACKS: Record<string, string> = {
  supremo: "Supremo",
  imortal: "Imortal",
  graomestre: "Grão-Mestre",
  mestre: "Mestre",
  lenda: "Lenda",
  elite: "Elite",
  ouro: "Ouro",
  prata: "Prata",
  bronze: "Bronze",
};

export function formatDivisionLabel(
  division: X1DivisionKey,
  t: (key: string, vars?: Record<string, string>) => string,
): string {
  const key = `commands.x1.divisions.${division}`;
  const translated = t(key);
  const label = translated === key ? (DIVISION_FALLBACKS[division] ?? division) : translated;
  return `${getX1DivisionEmoji(division)} ${label}`;
}

export function formatX1Date(iso: string, locale: Locale): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  try {
    return new Intl.DateTimeFormat(locale, {
      day: "2-digit",
      month: "2-digit",
      year: "numeric",
    }).format(date);
  } catch {
    return iso.slice(0, 10);
  }
}

export async function replyX1(
  misa: WASocket,
  message: proto.IWebMessageInfo,
  from: string,
  text: string,
  mentions: string[] = [],
  buttons?: InteractiveButton[],
): Promise<void> {
  const uniqueMentions = mentions.length > 0 ? [...new Set(mentions)] : undefined;
  if (buttons && buttons.length > 0) {
    await sendInteractiveButtons(misa, from, {
      body: text,
      buttons,
      mentions: uniqueMentions,
      quoted: message as WAMessage,
      fallbackText: text,
    });
    return;
  }

  await misa.sendMessage(
    from,
    uniqueMentions ? { text, mentions: uniqueMentions } : { text },
    { quoted: message as WAMessage },
  );
}
