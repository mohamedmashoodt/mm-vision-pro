# 📤 GitHub Deployment Guide - MM Vision Pro

## 📋 Project Files

Ensure these files and directories are pushed to the repository root:

```text
index.html
styles.css
app.js
manifest.json
sw.js
assets/sample-product.png
icons/
  ├── apple-touch-icon.png
  ├── icon-192.png
  ├── icon-512.png
  ├── icon-maskable-512.png
  └── shortcut-generate.png
screenshots/
  ├── desktop.png
  └── mobile.png
.github/workflows/ci.yml
README.md
LICENSE
.gitignore
GITHUB_DEPLOYMENT.md
```

---

## 🚀 Push Updates to GitHub

```bash
git status
git add .
git commit -m "Release v2.1: Demo Mode, 8 formats, SSE streaming, brand presets, CI"
git push origin main
```

---

## 🌐 GitHub Pages Configuration

1. Open your repository settings on GitHub (`Settings` -> `Pages`).
2. Under **Build and deployment**:
   - **Source:** `Deploy from a branch`
   - **Branch:** `main` / `/ (root)`
3. Save and wait 1-2 minutes for deployment.

Live URL: **[https://mohamedmashoodt.github.io/mm-vision-pro/](https://mohamedmashoodt.github.io/mm-vision-pro/)**

---

## 🔍 Post-Deploy Verification Checklist

1. Open `https://mohamedmashoodt.github.io/mm-vision-pro/`.
2. Open browser DevTools -> **Network** and verify `200` responses for `index.html`, `styles.css`, `app.js`, `manifest.json`, `sw.js`, `assets/sample-product.png`, and `icons/icon-192.png`.
3. Click **Try Sample Demo** to verify instant demo rendering across all 8 tabs and Markdown preview.
4. Open **Application -> Service Workers** and confirm `sw.js` (`mm-vision-v3`) activates cleanly.
5. Open **Application -> Manifest** and verify icons, screenshots, and no manifest errors appear.
6. Check the **Actions** tab on GitHub to confirm `CI Checks` passed.
