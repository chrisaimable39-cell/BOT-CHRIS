/**
 * @author Hiudy · github.com/hiudyy
 * @project Misa Bot
 */
import type { proto } from "baileys";

/**
 * Extracts text content or clicked interactive button/list ID from any Baileys message format.
 */
export function extractMessageBody(message: proto.IWebMessageInfo | null | undefined): string {
  const msg = message?.message;
  if (!msg) return "";

  const text =
    msg.conversation ||
    msg.extendedTextMessage?.text ||
    msg.imageMessage?.caption ||
    msg.videoMessage?.caption ||
    "";
  if (text) return text;

  const nativeParams = msg.interactiveResponseMessage?.nativeFlowResponseMessage?.paramsJson;
  if (nativeParams) {
    try {
      const parsed = JSON.parse(nativeParams) as { id?: unknown };
      if (typeof parsed.id === "string" && parsed.id.trim()) {
        return parsed.id;
      }
    } catch {
      // Ignore malformed JSON payloads from untrusted clients
    }
  }

  const buttonId = msg.buttonsResponseMessage?.selectedButtonId;
  if (buttonId) return buttonId;

  const listRowId = msg.listResponseMessage?.singleSelectReply?.selectedRowId;
  if (listRowId) return listRowId;

  const templateId = msg.templateButtonReplyMessage?.selectedId;
  if (templateId) return templateId;

  return "";
}
