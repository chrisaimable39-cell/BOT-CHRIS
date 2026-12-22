# BOT-CHRIS

Modular WhatsApp Multi-Device bot built with **TypeScript**, **Baileys v7**, **i18n**, and **interactive buttons** (`nativeFlowMessage`: `quick_reply`, `single_select`, `cta_url`, `cta_copy`) with automatic text/image fallback.

> Based on **Misa Bot** by [Hiudy](https://github.com/hiudyy) (MIT License).

## Features

- **Interactive Buttons & Menus**: `single_select` category menus, quick reply toggles, URL/copy buttons, and automatic fallback when buttons are disabled or unsupported.
- **Owner toggle**: `.botoes on | off | toggle` to enable/disable interactive buttons at runtime.
- **Group Moderation**: `antilink`, `antilinkgp`, `antilinkch`, `antifoto`, `antivideo`, `antiaudio`, `antidoc`, `antilista`, `antiloc`, `antistealth`, `soadmin`, `bemvindo`, `modobn`, activity rankings.
- **Downloads & Media**: YouTube (`play`, `playvid`, `ytmp3`, `ytmp4`), TikTok, Instagram, Facebook, Pinterest, APK (Modyolo interactive selector), stickers, URL shortener.
- **X1 System**: Challenges with interactive Accept/Decline buttons, rankings, profiles, streaks, rivalries, seasons.
- **Multilingual (i18n)**: `pt`, `en`, `es`, `id`, `ar`, `bn`, `de`, `fr`, `hi`, `tr`, `ur`.

## Requirements

- **Node.js** `>= 22`
- **npm** `>= 10`

## Setup

```bash
npm ci
cp dados/config.example.json dados/config.json
# Edit dados/config.json with your bot name, owner name, and phone number
npm run build
```

## Running

```bash
# Development
npm run dev

# Production (compiled)
npm run start:prod
```

With Docker Compose:

```bash
docker compose up -d --build
```

## Security Notes

- **Never commit `dados/`** (contains your active WhatsApp session in `dados/misa-qr/`, group configs, owner data, and `config.json`).
- `.gitignore` already excludes `dados/*` (keeping only `dados/.gitkeep` and `dados/config.example.json`), `.env`, `*.key`, `*.pem`, and `node_modules/`.
