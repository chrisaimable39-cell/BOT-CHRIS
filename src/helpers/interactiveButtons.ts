/**
 * @author Hiudy · github.com/hiudyy
 * @project Misa Bot
 */
import {
  generateWAMessageFromContent,
  prepareWAMessageMedia,
  proto,
  type WAMessage,
  type WASocket,
} from "baileys";
import { getBotConfig } from "../config.js";
import { log } from "../logger.js";

export type QuickReplyButton = {
  kind: "quick_reply";
  text: string;
  id: string;
};

export type ListRow = {
  header?: string;
  title: string;
  description?: string;
  id: string;
};

export type ListSection = {
  title: string;
  rows: ListRow[];
};

export type SingleSelectButton = {
  kind: "single_select";
  title: string;
  sections: ListSection[];
};

export type CtaUrlButton = {
  kind: "cta_url";
  text: string;
  url: string;
};

export type CtaCopyButton = {
  kind: "cta_copy";
  text: string;
  copyText: string;
  id?: string;
};

export type InteractiveButton =
  | QuickReplyButton
  | SingleSelectButton
  | CtaUrlButton
  | CtaCopyButton;

export type InteractiveMessageOptions = {
  title?: string;
  body: string;
  footer?: string;
  image?: Buffer;
  buttons: InteractiveButton[];
  mentions?: string[];
  quoted?: WAMessage;
  /** Optional custom fallback text when buttons are disabled or fail to send. */
  fallbackText?: string;
};

function toNativeFlowButton(button: InteractiveButton): proto.Message.InteractiveMessage.NativeFlowMessage.INativeFlowButton {
  switch (button.kind) {
    case "quick_reply":
      return {
        name: "quick_reply",
        buttonParamsJson: JSON.stringify({
          display_text: button.text,
          id: button.id,
        }),
      };
    case "single_select":
      return {
        name: "single_select",
        buttonParamsJson: JSON.stringify({
          title: button.title,
          sections: button.sections.map((section) => ({
            title: section.title,
            rows: section.rows.map((row) => ({
              ...(row.header ? { header: row.header } : {}),
              title: row.title,
              ...(row.description ? { description: row.description } : {}),
              id: row.id,
            })),
          })),
        }),
      };
    case "cta_url":
      return {
        name: "cta_url",
        buttonParamsJson: JSON.stringify({
          display_text: button.text,
          url: button.url,
          merchant_url: button.url,
        }),
      };
    case "cta_copy":
      return {
        name: "cta_copy",
        buttonParamsJson: JSON.stringify({
          display_text: button.text,
          copy_code: button.copyText,
          id: button.id ?? button.copyText,
        }),
      };
  }
}

async function sendFallback(
  misa: WASocket,
  from: string,
  options: InteractiveMessageOptions,
): Promise<void> {
  const caption = options.fallbackText ?? options.body;
  const mentions = options.mentions && options.mentions.length > 0 ? [...new Set(options.mentions)] : undefined;
  const sendOpts = options.quoted ? { quoted: options.quoted } : undefined;

  if (options.image) {
    await misa.sendMessage(
      from,
      {
        image: options.image,
        caption,
        ...(mentions ? { mentions } : {}),
      },
      sendOpts,
    );
    return;
  }

  await misa.sendMessage(
    from,
    {
      text: caption,
      ...(mentions ? { mentions } : {}),
    },
    sendOpts,
  );
}

/**
 * Sends a WhatsApp nativeFlow interactive message (quick_reply, single_select, cta_url, cta_copy).
 * Falls back cleanly to standard image/text message if buttons are disabled or if relayMessage fails.
 */
export async function sendInteractiveButtons(
  misa: WASocket,
  from: string,
  options: InteractiveMessageOptions,
): Promise<boolean> {
  const config = await getBotConfig();
  if (config.buttonsEnabled === false || options.buttons.length === 0) {
    await sendFallback(misa, from, options);
    return false;
  }

  try {
    let header: proto.Message.InteractiveMessage.IHeader = {
      hasMediaAttachment: false,
      ...(options.title ? { title: options.title } : {}),
    };

    if (options.image) {
      const media = await prepareWAMessageMedia(
        { image: options.image },
        { upload: misa.waUploadToServer },
      );
      header = {
        hasMediaAttachment: true,
        imageMessage: media.imageMessage,
        ...(options.title ? { title: options.title } : {}),
      };
    }

    const contextInfo: proto.IContextInfo = {};
    if (options.mentions && options.mentions.length > 0) {
      contextInfo.mentionedJid = [...new Set(options.mentions)];
    }
    if (options.quoted?.key?.id && options.quoted.message) {
      contextInfo.stanzaId = options.quoted.key.id;
      contextInfo.participant = options.quoted.key.participant || options.quoted.key.remoteJid || undefined;
      contextInfo.quotedMessage = options.quoted.message;
    }

    const interactiveMessage = proto.Message.InteractiveMessage.create({
      header,
      body: proto.Message.InteractiveMessage.Body.create({ text: options.body }),
      footer: proto.Message.InteractiveMessage.Footer.create({
        text: options.footer ?? config.botName,
      }),
      nativeFlowMessage: proto.Message.InteractiveMessage.NativeFlowMessage.create({
        buttons: options.buttons.map(toNativeFlowButton),
        messageParamsJson: "",
      }),
      ...(Object.keys(contextInfo).length > 0 ? { contextInfo } : {}),
    });

    const content = generateWAMessageFromContent(
      from,
      {
        viewOnceMessage: {
          message: {
            messageContextInfo: {
              deviceListMetadata: {},
              deviceListMetadataVersion: 2,
            },
            interactiveMessage,
          },
        },
      },
      {
        userJid: misa.user?.id ?? from,
        quoted: options.quoted,
      },
    );

    if (!content.message || !content.key?.id) {
      throw new Error("FAILED_TO_BUILD_INTERACTIVE_MESSAGE");
    }

    await misa.relayMessage(from, content.message, {
      messageId: content.key.id,
      additionalNodes: [
        {
          tag: "biz",
          attrs: {},
          content: [
            {
              tag: "interactive",
              attrs: { type: "native_flow", v: "1" },
              content: [
                {
                  tag: "native_flow",
                  attrs: { v: "9", name: "mixed" },
                },
              ],
            },
          ],
        },
      ],
    });
    return true;
  } catch (error) {
    const detail = error instanceof Error ? error.message : String(error);
    log.warn("BUTTONS", `INTERACTIVE_SEND_FALLBACK:${from}:${detail}`);
    await sendFallback(misa, from, options);
    return false;
  }
}

export function quickBtn(text: string, id: string): QuickReplyButton {
  return { kind: "quick_reply", text, id };
}

export function listBtn(title: string, sections: ListSection[]): SingleSelectButton {
  return { kind: "single_select", title, sections };
}

export function urlBtn(text: string, url: string): CtaUrlButton {
  return { kind: "cta_url", text, url };
}

export function copyBtn(text: string, copyText: string, id?: string): CtaCopyButton {
  return { kind: "cta_copy", text, copyText, id };
}
