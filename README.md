# MM Vision Pro - AI-Powered Content Creator

[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](https://opensource.org/licenses/MIT)
[![Open Source](https://img.shields.io/badge/open--source-blue)](https://github.com/mohamedmashoodt/mm-vision-pro)
[![PWA Ready](https://img.shields.io/badge/PWA-Ready-667eea)](https://mohamedmashoodt.github.io/mm-vision-pro/)

**Free, open-source, client-side multimodal content creator** powered by the Gemini API (and optional Groq inference).

Upload photos or videos and generate ready-to-edit Instagram captions, Markdown blog posts, YouTube metadata, and email campaigns directly in your browser.

---

## ✨ Features

* **Multimodal Visual Analysis** — Analyzes single images, multi-photo carousels, and extracted video key frames via the Gemini Interactions API (`store: false`).
* **1-Key or 2-Key Modes** — Run entirely with a **Gemini API key**, or pair **Gemini Vision** with a **Groq API key** (`llama-3.3-70b-versatile` / `llama-3.1-8b-instant`) for writing.
* **Client-Side Optimization** — Automatically resizes/compresses large photos and extracts video frames in the browser before upload.
* **Parallel Content Generation** — Generates Instagram, Blog, YouTube, and Email drafts simultaneously instead of sequentially.
* **Custom Context, Tone & Language** — Add product notes/CTAs, pick a writing tone, and generate in multiple languages.
* **Editable Outputs & Markdown Preview** — Tweak drafts inline with live character counts, toggle a safe Markdown preview for blog posts, copy, share, or download `.txt`/`.md`.
* **Local Generation History** — Stores recent outputs locally so refreshes don't wipe your drafts.
* **PWA Support** — Installable on desktop and mobile with network-first shell caching and Web Share Target support.

---

## 🚀 Quick Start

### Option 1: Live Web App (No Setup)

1. Open **[https://mohamedmashoodt.github.io/mm-vision-pro/](https://mohamedmashoodt.github.io/mm-vision-pro/)**
2. Get a free **Gemini API key** at [Google AI Studio](https://aistudio.google.com/apikey) (and optionally a **Groq API key** at [Groq Console](https://console.groq.com/keys)).
3. Paste your key, choose **Gemini Only** or **Gemini Vision + Groq Writer**, and click **Test Keys** / **Save Keys**.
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
  * **Gemini Interactions API:** `POST https://generativelanguage.googleapis.com/v1beta/interactions` (defaults to `gemini-4-hydrogen`, also supports `gemini-3.8-flash`, `gemini-3.5-flash-lite`, `gemini-4-neon`, `gemini-4-carbon`, or live-synced/custom models)
  * **Groq Chat Completions (Optional):** `POST https://api.groq.com/openai/v1/chat/completions` (defaults to `llama-3.3-70b-versatile` or `llama-3.1-8b-instant`, with live `/models` sync)
* **Storage:** Browser `localStorage` or session-only `sessionStorage`
* **PWA:** `manifest.json`, `sw.js`, and PNG icons under `icons/`

---

## 📁 File Structure

```text
mm-vision-pro/
├── index.html              # Semantic HTML shell
├── styles.css              # Responsive dark-glass UI styles
├── app.js                  # Media compression, video frame extraction, API clients, UI logic
├── manifest.json           # PWA manifest & Web Share Target config
├── sw.js                   # Service worker (network-first app shell + share target handler)
├── icons/                  # PNG icons (192x192, 512x512, maskable, Apple touch, shortcut)
├── README.md               # Documentation
├── GITHUB_DEPLOYMENT.md    # GitHub Pages deployment guide
├── LICENSE                 # MIT License
└── .gitignore              # Git ignore rules
```

---

## 🔒 Privacy & Key Handling

* **No backend server:** All image resizing, video frame extraction, and API requests happen directly in your browser.
* **Stateless Gemini requests:** Calls set `store: false` and send the API key in the `x-goog-api-key` header (not in URL query strings).
* **Local browser storage:** Saved API keys are stored **unencrypted** in browser `localStorage` (or `sessionStorage` if you enable **Session-only keys**). Only use keys you control, and click **Clear Keys** when on a shared device.

---

## ❓ FAQ

* **Do I need both Gemini and Groq keys?**
  No. **Gemini Only** mode works with just a Gemini API key. Groq is optional if you want to pair Gemini visual analysis with Groq text models.
* **Can I upload multiple photos or videos?**
  Yes. Multiple photos are resized and sent together (useful for carousels), and videos have up to 3 representative frames extracted locally via `<canvas>`.
* **What if a model ID changes in the future?**
  Click **Sync** next to the Gemini or Groq model dropdown to pull currently available models directly from the API, or pick **Custom model ID...**.

---

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/your-feature`)
3. Commit your changes (`git commit -m "Add your feature"`)
4. Push to your branch (`git push origin feature/your-feature`)
5. Open a Pull Request

---

## 📝 License & Support

* Licensed under the [MIT License](LICENSE).
* **Author:** [Mohamed Mashood](https://github.com/mohamedmashoodt) — `mohamedmashoodt@gmail.com`
* **Issues:** [github.com/mohamedmashoodt/mm-vision-pro/issues](https://github.com/mohamedmashoodt/mm-vision-pro/issues)
