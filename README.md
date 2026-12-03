# MM Vision Pro - AI-Powered Content Creator

[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](https://opensource.org/licenses/MIT)
[![Open Source](https://img.shields.io/badge/open--source-blue)](https://github.com/mohamedmashoodt/mm-vision-pro)
[![PWA Ready](https://img.shields.io/badge/PWA-Ready-667eea)](https://mohamedmashoodt.github.io/mm-vision-pro/)
[![CI Checks](https://github.com/mohamedmashoodt/mm-vision-pro/actions/workflows/ci.yml/badge.svg)](https://github.com/mohamedmashoodt/mm-vision-pro/actions/workflows/ci.yml)

**Free, open-source, client-side multimodal content creator** powered by the Gemini API (and optional Groq inference).

Upload photos or videos—or click **Try Sample Demo** with zero API key—and generate ready-to-edit content across **8 platforms** directly in your browser.

---

## ✨ Features

* **Try Sample Demo (No Key Required)** — One-click bundled studio sample loads visual analysis and all 8 format drafts so visitors can preview the full workflow immediately.
* **8 Output Formats** — **Instagram**, **Blog Post (Markdown + Live Preview)**, **YouTube**, **Email Campaign**, **LinkedIn**, **X / Twitter Thread**, **TikTok / Reels Script**, and **E-Commerce Listing**.
* **Real-Time SSE Streaming** — Streams visual analysis (`step.delta`) and parallel platform drafts live as they generate on both Gemini and Groq.
* **1-Click Quick Refinements** — Tighten (**Shorter**), sharpen (**Punchier**), generate **5 Hook Variations**, or shift tone (**More Casual** / **More Formal**) on the active tab without re-analyzing media.
* **Saved Brand Presets** — Save and switch between reusable context, audience keywords, tone, and language presets locally.
* **1-Key or 2-Key Modes** — Run purely with a **Gemini API key**, or pair **Gemini Vision** with a **Groq API key** (`llama-3.3-70b-versatile` / `llama-3.1-8b-instant`).
* **Client-Side Media Optimization** — Automatically resizes/compresses multi-photo uploads and extracts up to 3 representative frames from videos locally on `<canvas>`.
* **Full Bundle Exports & Local History** — Export all generated formats together as `.md` or `.json`, and restore recent generations from `localStorage`.
* **PWA Ready** — Installable app with network-first shell caching, shortcuts, and Web Share Target support.

---

## 📸 Preview

| Desktop View | Mobile View |
|---|---|
| ![MM Vision Pro Desktop](screenshots/desktop.png) | ![MM Vision Pro Mobile](screenshots/mobile.png) |

---

## 🚀 Quick Start

### Option 1: Live Web App (No Setup)

1. Open **[https://mohamedmashoodt.github.io/mm-vision-pro/](https://mohamedmashoodt.github.io/mm-vision-pro/)**
2. Click **Try Sample Demo** to preview immediately, **or** paste a free **Gemini API key** from [Google AI Studio](https://aistudio.google.com/apikey) (and optionally a **Groq API key** from [Groq Console](https://console.groq.com/keys)).
3. Choose **Gemini Only** or **Gemini Vision + Groq Writer**, then click **Test Keys** / **Save Keys**.
4. Drag, select, or paste photos/videos and click **Generate Content**.

### Option 2: Run Locally

```bash
git clone https://github.com/mohamedmashoodt/mm-vision-pro.git
cd mm-vision-pro
python -m http.server 8000
# Open http://localhost:8000
```

> **Note:** Service Worker and PWA features require `https://` or `http://localhost`.

---

## 💻 Tech Stack & Architecture

* **Frontend:** Vanilla HTML5, CSS3, ES6+ JavaScript (zero build step, zero runtime dependencies)
* **APIs:**
  * **Gemini Interactions API:** `POST https://generativelanguage.googleapis.com/v1beta/interactions` (`stream: true`, `store: false`, defaults to `gemini-3.8-flash` with automatic `503`/`429` retry and fallback across `gemini-3.5-flash-lite` and `gemini-4-hydrogen`, plus live `/models` sync)
  * **Groq Chat Completions (Optional):** `POST https://api.groq.com/openai/v1/chat/completions` (`stream: true`, defaults to `llama-3.3-70b-versatile` / `llama-3.1-8b-instant`, with live `/models` sync)
* **Storage:** Browser `localStorage` or session-only `sessionStorage`
* **PWA & CI:** `manifest.json`, `sw.js`, PNG icons under `icons/`, and GitHub Actions CI in `.github/workflows/ci.yml`

---

## 📁 File Structure

```text
mm-vision-pro/
├── index.html                  # Semantic HTML shell
├── styles.css                  # Responsive dark-glass UI styles
├── app.js                      # Media processing, SSE streaming, presets, 8 formats, UI logic
├── manifest.json               # PWA manifest, screenshots & Web Share Target config
├── sw.js                       # Service worker (network-first app shell + share target handler)
├── assets/
│   └── sample-product.png      # Bundled demo image for zero-key preview mode
├── icons/                      # PNG icons (192x192, 512x512, maskable, Apple touch, shortcut)
├── screenshots/                # Desktop & mobile app screenshots
├── .github/workflows/ci.yml    # Automated JS/manifest/SW/DOM CI checks
├── README.md                   # Documentation
├── GITHUB_DEPLOYMENT.md        # GitHub Pages deployment guide
├── LICENSE                     # MIT License
└── .gitignore                  # Git ignore rules
```

---

## 🔒 Privacy & Key Handling

* **No backend server:** All image resizing, video frame extraction, and API requests happen directly in your browser.
* **Stateless Gemini requests:** Calls set `store: false` and send the API key in the `x-goog-api-key` header (not in URL query strings).
* **Local browser storage:** Saved API keys are stored **unencrypted** in browser `localStorage` (or `sessionStorage` if you enable **Session-only keys**). Only use keys you control, and click **Clear Keys** when on a shared device.

---

## 📝 License & Support

* Licensed under the [MIT License](LICENSE).
* **Author:** [Mohamed Mashood](https://github.com/mohamedmashoodt) — `mohamedmashoodt@gmail.com`
* **Issues:** [github.com/mohamedmashoodt/mm-vision-pro/issues](https://github.com/mohamedmashoodt/mm-vision-pro/issues)
