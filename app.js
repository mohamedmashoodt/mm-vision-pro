(() => {
  'use strict';

  const STORAGE_PREFS_KEY = 'mmVisionPrefs_v2';
  const STORAGE_KEYS_KEY = 'mmVisionKeys_v2';
  const LEGACY_KEYS_KEY = 'mmVisionKeys';
  const HISTORY_KEY = 'mmVisionHistory_v2';
  const SHARE_CACHE_NAME = 'mm-vision-share-v1';

  const MAX_MEDIA_ITEMS = 8;
  const MAX_TOTAL_BASE64_BYTES = 14 * 1024 * 1024;
  const MAX_IMAGE_DIM = 1600;
  const MAX_VIDEO_DIM = 1280;
  const MAX_HISTORY_ITEMS = 5;

  const DEFAULT_GEMINI_MODELS = [
    { id: 'gemini-4-hydrogen', label: 'gemini-4-hydrogen (Recommended)' },
    { id: 'gemini-3.8-flash', label: 'gemini-3.8-flash (Fast Multimodal)' },
    { id: 'gemini-3.5-flash-lite', label: 'gemini-3.5-flash-lite (Fastest / Low Cost)' },
    { id: 'gemini-4-neon', label: 'gemini-4-neon (Deep Reasoning)' },
    { id: 'gemini-4-carbon', label: 'gemini-4-carbon (Flagship)' }
  ];

  const DEFAULT_GROQ_MODELS = [
    { id: 'llama-3.3-70b-versatile', label: 'llama-3.3-70b-versatile (Recommended)' },
    { id: 'llama-3.1-8b-instant', label: 'llama-3.1-8b-instant (Ultra Fast)' }
  ];

  const FORMATS = ['instagram', 'blog', 'youtube', 'email'];

  const appState = {
    media: [],
    outputs: {
      instagram: '',
      blog: '',
      youtube: '',
      email: ''
    },
    blogPreviewOpen: false,
    deferredInstallPrompt: null,
    isProcessing: false
  };

  const els = {};

  function cacheElements() {
    const ids = [
      'installPrompt', 'installBtn', 'inputCard', 'dropZone', 'fileInput',
      'mediaNotice', 'previewGrid', 'contextInput', 'toneSelect', 'languageSelect',
      'providerMode', 'geminiKey', 'toggleGeminiKey', 'geminiModel', 'geminiCustomModel',
      'syncGeminiModelsBtn', 'groqConfigGroup', 'groqKey', 'toggleGroqKey',
      'groqModel', 'groqCustomModel', 'syncGroqModelsBtn', 'sessionOnlyKeys',
      'saveKeysBtn', 'testKeysBtn', 'clearKeysBtn', 'keyStatus',
      'genInstagram', 'genBlog', 'genYoutube', 'genEmail',
      'processBtn', 'clearAllBtn', 'generationProgress',
      'analysisSection', 'analysisStatus', 'analysisBox', 'copyAnalysisBtn', 'regenFromAnalysisBtn',
      'outputSection', 'instagramOutput', 'blogOutput', 'youtubeOutput', 'emailOutput',
      'instagramCount', 'blogCount', 'youtubeCount', 'emailCount',
      'toggleBlogPreviewBtn', 'blogPreview',
      'historySection', 'historyList', 'clearHistoryBtn'
    ];
    ids.forEach((id) => {
      els[id] = document.getElementById(id);
    });
  }

  // ---------- Safe UI Helpers ----------

  function setBanner(container, type, text, withSpinner = false) {
    if (!container) return;
    container.replaceChildren();
    if (!text) return;

    const banner = document.createElement('div');
    banner.className = `status-banner ${type}`;
    if (withSpinner) {
      const spinner = document.createElement('div');
      spinner.className = 'spinner';
      spinner.setAttribute('aria-hidden', 'true');
      banner.appendChild(spinner);
    }
    const span = document.createElement('span');
    span.textContent = text;
    banner.appendChild(span);
    container.appendChild(banner);
  }

  function clearStatusAfter(container, ms = 3500) {
    setTimeout(() => {
      if (container) container.replaceChildren();
    }, ms);
  }

  function togglePasswordVisibility(inputEl, btnEl) {
    const isPassword = inputEl.type === 'password';
    inputEl.type = isPassword ? 'text' : 'password';
    btnEl.textContent = isPassword ? 'Hide' : 'Show';
  }

  function getSelectedModel(selectEl, customEl) {
    if (selectEl.value === '__custom__') {
      return customEl.value.trim();
    }
    return selectEl.value.trim();
  }

  function setModelSelection(selectEl, customEl, modelId) {
    if (!modelId) return;
    const match = Array.from(selectEl.options).find((opt) => opt.value === modelId);
    if (match) {
      selectEl.value = modelId;
      customEl.classList.add('hidden');
    } else {
      selectEl.value = '__custom__';
      customEl.value = modelId;
      customEl.classList.remove('hidden');
    }
  }

  function populateModelSelect(selectEl, customEl, models, preferredValue) {
    const current = preferredValue || getSelectedModel(selectEl, customEl);
    selectEl.replaceChildren();

    models.forEach((m) => {
      const opt = document.createElement('option');
      opt.value = m.id;
      opt.textContent = m.label || m.id;
      selectEl.appendChild(opt);
    });

    const customOpt = document.createElement('option');
    customOpt.value = '__custom__';
    customOpt.textContent = 'Custom model ID...';
    selectEl.appendChild(customOpt);

    if (current) {
      setModelSelection(selectEl, customEl, current);
    } else {
      customEl.classList.add('hidden');
    }
  }

  function updateProviderUI() {
    const isDual = els.providerMode.value === 'gemini_groq';
    els.groqConfigGroup.classList.toggle('hidden', !isDual);
  }

  function updateCharCount(format) {
    const textarea = els[`${format}Output`];
    const countEl = els[`${format}Count`];
    if (!textarea || !countEl) return;

    const len = textarea.value.length;
    countEl.textContent = `${len.toLocaleString()} chars`;
    if (format === 'instagram' && len > 2200) {
      countEl.classList.add('warn');
      countEl.textContent = `${len.toLocaleString()} / 2,200 chars`;
    } else {
      countEl.classList.remove('warn');
    }
  }

  // ---------- Key & Preference Storage ----------

  function safeParseJson(raw, fallback) {
    if (!raw) return fallback;
    try {
      return JSON.parse(raw);
    } catch {
      return fallback;
    }
  }

  function loadSettings() {
    const prefs = safeParseJson(localStorage.getItem(STORAGE_PREFS_KEY), {});
    if (prefs.providerMode) els.providerMode.value = prefs.providerMode;
    if (prefs.tone) els.toneSelect.value = prefs.tone;
    if (prefs.language) els.languageSelect.value = prefs.language;
    if (prefs.geminiModel) setModelSelection(els.geminiModel, els.geminiCustomModel, prefs.geminiModel);
    if (prefs.groqModel) setModelSelection(els.groqModel, els.groqCustomModel, prefs.groqModel);
    updateProviderUI();

    // Check sessionStorage first, then localStorage, then legacy key format
    const sessionKeys = safeParseJson(sessionStorage.getItem(STORAGE_KEYS_KEY), null);
    const localKeys = safeParseJson(localStorage.getItem(STORAGE_KEYS_KEY), null);
    const legacyKeys = safeParseJson(localStorage.getItem(LEGACY_KEYS_KEY), null);

    if (sessionKeys) {
      els.sessionOnlyKeys.checked = true;
      els.geminiKey.value = sessionKeys.gemini || '';
      els.groqKey.value = sessionKeys.groq || '';
    } else if (localKeys) {
      els.sessionOnlyKeys.checked = false;
      els.geminiKey.value = localKeys.gemini || '';
      els.groqKey.value = localKeys.groq || '';
    } else if (legacyKeys) {
      els.geminiKey.value = legacyKeys.gemini || '';
      els.groqKey.value = legacyKeys.groq || '';
    }
  }

  function savePreferences() {
    const prefs = {
      providerMode: els.providerMode.value,
      geminiModel: getSelectedModel(els.geminiModel, els.geminiCustomModel),
      groqModel: getSelectedModel(els.groqModel, els.groqCustomModel),
      tone: els.toneSelect.value,
      language: els.languageSelect.value
    };
    try {
      localStorage.setItem(STORAGE_PREFS_KEY, JSON.stringify(prefs));
    } catch {
      // Ignore quota errors on preference saves
    }
  }

  function saveKeys() {
    const gemini = els.geminiKey.value.trim();
    const groq = els.groqKey.value.trim();
    const isDual = els.providerMode.value === 'gemini_groq';

    if (!gemini) {
      setBanner(els.keyStatus, 'error', 'Gemini API key is required.');
      return;
    }
    if (isDual && !groq) {
      setBanner(els.keyStatus, 'error', 'Groq API key is required in Gemini + Groq mode (or switch to Gemini Only).');
      return;
    }

    const payload = JSON.stringify({ gemini, groq });
    localStorage.removeItem(LEGACY_KEYS_KEY);

    if (els.sessionOnlyKeys.checked) {
      sessionStorage.setItem(STORAGE_KEYS_KEY, payload);
      localStorage.removeItem(STORAGE_KEYS_KEY);
      setBanner(els.keyStatus, 'success', 'Saved for this browser session only (sessionStorage).');
    } else {
      localStorage.setItem(STORAGE_KEYS_KEY, payload);
      sessionStorage.removeItem(STORAGE_KEYS_KEY);
      setBanner(els.keyStatus, 'success', 'Saved locally in this browser (localStorage).');
    }

    savePreferences();
    clearStatusAfter(els.keyStatus);
  }

  function clearKeys() {
    els.geminiKey.value = '';
    els.groqKey.value = '';
    localStorage.removeItem(STORAGE_KEYS_KEY);
    localStorage.removeItem(LEGACY_KEYS_KEY);
    sessionStorage.removeItem(STORAGE_KEYS_KEY);
    setBanner(els.keyStatus, 'info', 'Stored API keys removed from this browser.');
    clearStatusAfter(els.keyStatus);
  }

  // ---------- Media Processing (Images & Video Frames) ----------

  function estimateTotalBase64Bytes(mediaList) {
    return mediaList.reduce((sum, item) => sum + item.base64.length, 0);
  }

  function parseDataUrl(dataUrl) {
    const match = /^data:([^;]+);base64,(.+)$/.exec(dataUrl);
    if (!match) throw new Error('Failed to encode media frame.');
    return { mimeType: match[1], base64: match[2] };
  }

  function renderScaledCanvas(sourceEl, srcWidth, srcHeight, maxDim) {
    const scale = Math.min(1, maxDim / Math.max(srcWidth, srcHeight));
    const width = Math.max(1, Math.round(srcWidth * scale));
    const height = Math.max(1, Math.round(srcHeight * scale));
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    ctx.drawImage(sourceEl, 0, 0, width, height);
    return canvas;
  }

  function prepareImageFile(file) {
    return new Promise((resolve, reject) => {
      const objectUrl = URL.createObjectURL(file);
      const img = new Image();

      img.onload = () => {
        try {
          const canvas = renderScaledCanvas(img, img.naturalWidth, img.naturalHeight, MAX_IMAGE_DIM);
          let outMime = 'image/jpeg';
          let dataUrl = '';

          if (file.type === 'image/png' || file.type === 'image/webp') {
            const candidate = canvas.toDataURL(file.type, 0.9);
            if (candidate.startsWith(`data:${file.type}`) && candidate.length < 2.2 * 1024 * 1024) {
              outMime = file.type;
              dataUrl = candidate;
            }
          }

          if (!dataUrl) {
            dataUrl = canvas.toDataURL('image/jpeg', 0.86);
            outMime = 'image/jpeg';
          }

          const thumbCanvas = renderScaledCanvas(img, img.naturalWidth, img.naturalHeight, 220);
          const thumbDataUrl = thumbCanvas.toDataURL('image/jpeg', 0.72);
          const parsed = parseDataUrl(dataUrl);

          resolve([
            {
              name: file.name || 'image.jpg',
              badge: `${canvas.width}x${canvas.height}`,
              mimeType: parsed.mimeType || outMime,
              base64: parsed.base64,
              thumbDataUrl
            }
          ]);
        } catch (err) {
          reject(err);
        } finally {
          URL.revokeObjectURL(objectUrl);
        }
      };

      img.onerror = () => {
        URL.revokeObjectURL(objectUrl);
        reject(new Error(`Could not decode image "${file.name}".`));
      };

      img.src = objectUrl;
    });
  }

  function formatTimestamp(seconds) {
    const total = Math.max(0, Math.floor(seconds));
    const mins = Math.floor(total / 60);
    const secs = String(total % 60).padStart(2, '0');
    return `${mins}:${secs}`;
  }

  function prepareVideoFrames(file) {
    return new Promise((resolve, reject) => {
      const objectUrl = URL.createObjectURL(file);
      const video = document.createElement('video');
      video.muted = true;
      video.playsInline = true;
      video.preload = 'metadata';

      const cleanup = () => {
        video.removeAttribute('src');
        video.load();
        URL.revokeObjectURL(objectUrl);
      };

      video.onerror = () => {
        cleanup();
        reject(new Error(`Unsupported video format or codec in "${file.name}".`));
      };

      video.onloadedmetadata = async () => {
        try {
          const duration = Number.isFinite(video.duration) && video.duration > 0 ? video.duration : 0;
          const fractions = duration >= 2 ? [0.12, 0.5, 0.85] : [0];
          const timestamps = [...new Set(fractions.map((f) => Math.min(Math.max(0, duration * f), Math.max(0, duration - 0.1))))];
          const frames = [];

          for (let i = 0; i < timestamps.length; i += 1) {
            const targetTime = timestamps[i];
            await new Promise((resSeek, rejSeek) => {
              if (Math.abs(video.currentTime - targetTime) < 0.02 && video.readyState >= 2) {
                resSeek();
                return;
              }
              const timeoutId = setTimeout(() => {
                video.removeEventListener('seeked', onSeeked);
                video.removeEventListener('error', onErr);
                rejSeek(new Error(`Timed out reading video frame from "${file.name}".`));
              }, 6000);
              const onSeeked = () => {
                clearTimeout(timeoutId);
                video.removeEventListener('error', onErr);
                resSeek();
              };
              const onErr = () => {
                clearTimeout(timeoutId);
                video.removeEventListener('seeked', onSeeked);
                rejSeek(new Error(`Failed reading frame from "${file.name}".`));
              };
              video.addEventListener('seeked', onSeeked, { once: true });
              video.addEventListener('error', onErr, { once: true });
              video.currentTime = targetTime;
            });

            const canvas = renderScaledCanvas(video, video.videoWidth || 1280, video.videoHeight || 720, MAX_VIDEO_DIM);
            const dataUrl = canvas.toDataURL('image/jpeg', 0.82);
            const thumbCanvas = renderScaledCanvas(video, video.videoWidth || 1280, video.videoHeight || 720, 220);
            const parsed = parseDataUrl(dataUrl);

            frames.push({
              name: `${file.name} (frame ${i + 1})`,
              badge: `Video ${formatTimestamp(targetTime)}`,
              mimeType: parsed.mimeType,
              base64: parsed.base64,
              thumbDataUrl: thumbCanvas.toDataURL('image/jpeg', 0.7)
            });
          }

          cleanup();
          resolve(frames);
        } catch (err) {
          cleanup();
          reject(err);
        }
      };

      video.src = objectUrl;
    });
  }

  async function handleFiles(fileList) {
    const files = Array.from(fileList || []);
    if (files.length === 0) return;

    setBanner(els.mediaNotice, 'info', 'Preparing media...', true);
    const warnings = [];
    let addedCount = 0;

    for (const file of files) {
      if (appState.media.length >= MAX_MEDIA_ITEMS) {
        warnings.push(`Limit of ${MAX_MEDIA_ITEMS} media items reached.`);
        break;
      }

      try {
        let items = [];
        if (file.type.startsWith('image/')) {
          items = await prepareImageFile(file);
        } else if (file.type.startsWith('video/')) {
          items = await prepareVideoFrames(file);
        } else {
          warnings.push(`Skipped unsupported file "${file.name}".`);
          continue;
        }

        for (const item of items) {
          if (appState.media.length >= MAX_MEDIA_ITEMS) {
            warnings.push(`Stopped at ${MAX_MEDIA_ITEMS} items/frames.`);
            break;
          }
          if (estimateTotalBase64Bytes(appState.media) + item.base64.length > MAX_TOTAL_BASE64_BYTES) {
            warnings.push('Payload size limit (~14 MB) reached; remaining frames skipped.');
            break;
          }
          appState.media.push(item);
          addedCount += 1;
        }
      } catch (err) {
        warnings.push(err.message);
      }
    }

    updatePreview();

    if (warnings.length > 0) {
      setBanner(els.mediaNotice, addedCount > 0 ? 'info' : 'error', warnings.join(' '));
    } else if (addedCount > 0) {
      setBanner(
        els.mediaNotice,
        'success',
        `Ready: ${appState.media.length} visual ${appState.media.length === 1 ? 'item' : 'items'} loaded and optimized.`
      );
      clearStatusAfter(els.mediaNotice, 3000);
    } else {
      els.mediaNotice.replaceChildren();
    }
  }

  function updatePreview() {
    els.previewGrid.replaceChildren();

    appState.media.forEach((item, idx) => {
      const card = document.createElement('div');
      card.className = 'preview-item';

      const img = document.createElement('img');
      img.className = 'preview-thumb';
      img.src = item.thumbDataUrl;
      img.alt = item.name;
      card.appendChild(img);

      if (item.badge) {
        const badge = document.createElement('span');
        badge.className = 'preview-badge';
        badge.textContent = item.badge;
        card.appendChild(badge);
      }

      const removeBtn = document.createElement('button');
      removeBtn.type = 'button';
      removeBtn.className = 'remove-btn';
      removeBtn.textContent = '×';
      removeBtn.setAttribute('aria-label', `Remove ${item.name}`);
      removeBtn.addEventListener('click', () => {
        appState.media.splice(idx, 1);
        updatePreview();
      });
      card.appendChild(removeBtn);

      els.previewGrid.appendChild(card);
    });
  }

  // ---------- Safe Markdown Renderer ----------

  function appendInlineMarkdown(parent, text) {
    const tokenRegex = /(`[^`]+`|\*\*[^*]+\*\*)/g;
    let lastIdx = 0;
    let match;

    while ((match = tokenRegex.exec(text)) !== null) {
      if (match.index > lastIdx) {
        parent.appendChild(document.createTextNode(text.slice(lastIdx, match.index)));
      }
      const token = match[0];
      if (token.startsWith('**')) {
        const strong = document.createElement('strong');
        strong.textContent = token.slice(2, -2);
        parent.appendChild(strong);
      } else {
        const code = document.createElement('code');
        code.textContent = token.slice(1, -1);
        parent.appendChild(code);
      }
      lastIdx = tokenRegex.lastIndex;
    }

    if (lastIdx < text.length) {
      parent.appendChild(document.createTextNode(text.slice(lastIdx)));
    }
  }

  function renderSafeMarkdown(container, markdown) {
    container.replaceChildren();
    const lines = String(markdown || '').split(/\r?\n/);
    let currentList = null;

    const flushList = () => {
      if (currentList) {
        container.appendChild(currentList);
        currentList = null;
      }
    };

    lines.forEach((rawLine) => {
      const line = rawLine.trim();
      if (!line) {
        flushList();
        return;
      }

      const headingMatch = /^(#{1,3})\s+(.+)$/.exec(line);
      if (headingMatch) {
        flushList();
        const level = headingMatch[1].length;
        const h = document.createElement(`h${level}`);
        appendInlineMarkdown(h, headingMatch[2]);
        container.appendChild(h);
        return;
      }

      const listMatch = /^(?:[-*]|\d+\.)\s+(.+)$/.exec(line);
      if (listMatch) {
        if (!currentList) currentList = document.createElement('ul');
        const li = document.createElement('li');
        appendInlineMarkdown(li, listMatch[1]);
        currentList.appendChild(li);
        return;
      }

      flushList();
      const p = document.createElement('p');
      appendInlineMarkdown(p, line);
      container.appendChild(p);
    });

    flushList();
  }

  // ---------- API Clients (Gemini Interactions + Groq) ----------

  async function extractApiError(response, providerName) {
    let detail = `HTTP ${response.status}`;
    try {
      const text = await response.text();
      if (text) {
        try {
          const parsed = JSON.parse(text);
          detail = parsed?.error?.message || parsed?.message || detail;
        } catch {
          detail = text.slice(0, 180);
        }
      }
    } catch {
      // Use HTTP status fallback
    }
    return new Error(`${providerName} error (${response.status}): ${detail}`);
  }

  function extractGeminiText(data) {
    if (data?.status === 'failed') {
      throw new Error(data?.error?.message || 'Gemini interaction failed.');
    }

    // Current Interactions API schema (steps[])
    if (Array.isArray(data?.steps)) {
      const chunks = [];
      for (const step of data.steps) {
        if (step?.type === 'model_output' && Array.isArray(step.content)) {
          for (const part of step.content) {
            if (part?.type === 'text' && part.text) {
              chunks.push(part.text);
            }
          }
        }
      }
      if (chunks.length > 0) return chunks.join('\n').trim();
    }

    // Legacy Interactions fallback (outputs[])
    if (Array.isArray(data?.outputs)) {
      const text = data.outputs
        .filter((out) => out?.type === 'text' && out.text)
        .map((out) => out.text)
        .join('\n')
        .trim();
      if (text) return text;
    }

    // Fallback for generateContent shape (candidates[])
    if (Array.isArray(data?.candidates) && data.candidates[0]?.content?.parts) {
      const text = data.candidates[0].content.parts
        .map((part) => part.text || '')
        .join('\n')
        .trim();
      if (text) return text;
    }

    throw new Error('Gemini returned an empty response.');
  }

  async function callGeminiInteraction(apiKey, model, inputItems) {
    const response = await fetch('https://generativelanguage.googleapis.com/v1beta/interactions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-goog-api-key': apiKey
      },
      body: JSON.stringify({
        model,
        store: false,
        input: inputItems
      })
    });

    if (!response.ok) {
      throw await extractApiError(response, 'Gemini API');
    }

    const data = await response.json();
    return extractGeminiText(data);
  }

  async function callGroqChat(apiKey, model, promptText) {
    const response = await fetch('https://api.groq.com/openai/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${apiKey}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        model,
        messages: [{ role: 'user', content: promptText }],
        max_tokens: 1800,
        temperature: 0.7
      })
    });

    if (!response.ok) {
      throw await extractApiError(response, 'Groq API');
    }

    const data = await response.json();
    const content = data?.choices?.[0]?.message?.content?.trim();
    if (!content) {
      throw new Error('Groq returned an empty response.');
    }
    return content;
  }

  async function syncGeminiModels(silent = false) {
    const apiKey = els.geminiKey.value.trim();
    if (!apiKey) {
      if (!silent) setBanner(els.keyStatus, 'error', 'Enter your Gemini API key first to sync models.');
      return false;
    }

    if (!silent) setBanner(els.keyStatus, 'info', 'Checking Gemini key and fetching models...', true);

    const response = await fetch('https://generativelanguage.googleapis.com/v1beta/models', {
      method: 'GET',
      headers: { 'x-goog-api-key': apiKey }
    });

    if (!response.ok) {
      throw await extractApiError(response, 'Gemini API');
    }

    const data = await response.json();
    const fetchedIds = (data.models || [])
      .map((m) => String(m.name || '').replace(/^models\//, ''))
      .filter((id) =>
        /^gemini-/.test(id) &&
        !/(embedding|tts|image|omni|transcribe|live|robotics|lyria)/i.test(id)
      );

    if (fetchedIds.length > 0) {
      const merged = [...DEFAULT_GEMINI_MODELS];
      const existing = new Set(merged.map((m) => m.id));
      fetchedIds.forEach((id) => {
        if (!existing.has(id)) {
          merged.push({ id, label: id });
        }
      });
      populateModelSelect(els.geminiModel, els.geminiCustomModel, merged);
    }

    if (!silent) {
      setBanner(els.keyStatus, 'success', `Gemini key verified (${fetchedIds.length} models available).`);
      clearStatusAfter(els.keyStatus);
    }
    return true;
  }

  async function syncGroqModels(silent = false) {
    const apiKey = els.groqKey.value.trim();
    if (!apiKey) {
      if (!silent) setBanner(els.keyStatus, 'error', 'Enter your Groq API key first to sync models.');
      return false;
    }

    if (!silent) setBanner(els.keyStatus, 'info', 'Checking Groq key and fetching active models...', true);

    const response = await fetch('https://api.groq.com/openai/v1/models', {
      method: 'GET',
      headers: { 'Authorization': `Bearer ${apiKey}` }
    });

    if (!response.ok) {
      throw await extractApiError(response, 'Groq API');
    }

    const data = await response.json();
    const fetchedIds = (data.data || [])
      .map((m) => m.id)
      .filter((id) => id && !/(whisper|tts|playai|guard|safeguard)/i.test(id))
      .sort();

    if (fetchedIds.length > 0) {
      const merged = [...DEFAULT_GROQ_MODELS];
      const existing = new Set(merged.map((m) => m.id));
      fetchedIds.forEach((id) => {
        if (!existing.has(id)) {
          merged.push({ id, label: id });
        }
      });
      populateModelSelect(els.groqModel, els.groqCustomModel, merged);
    }

    if (!silent) {
      setBanner(els.keyStatus, 'success', `Groq key verified (${fetchedIds.length} active models loaded).`);
      clearStatusAfter(els.keyStatus);
    }
    return true;
  }

  async function testKeys() {
    try {
      const okGemini = await syncGeminiModels(false);
      if (!okGemini) return;

      if (els.providerMode.value === 'gemini_groq') {
        const groqOk = await syncGroqModels(true);
        if (!groqOk) {
          setBanner(els.keyStatus, 'error', 'Gemini key passed, but Groq key is missing for Gemini + Groq mode.');
          return;
        }
        setBanner(els.keyStatus, 'success', 'Both Gemini and Groq API keys verified!');
        clearStatusAfter(els.keyStatus);
      }
    } catch (err) {
      setBanner(els.keyStatus, 'error', err.message);
    }
  }

  // ---------- Prompt Builders ----------

  function buildAnalysisPrompt() {
    const context = els.contextInput.value.trim();
    const itemLabel = appState.media.length === 1 ? 'this visual' : `these ${appState.media.length} visuals/frames`;
    return [
      `Analyze ${itemLabel} for a content creator.`,
      context ? `CREATOR CONTEXT / NOTES: ${context}` : '',
      '',
      'Provide concise, structured, actionable notes covering:',
      '1. SCENE & SUBJECTS - What is shown across the media?',
      '2. MOOD, COLORS & AESTHETIC - Lighting, palette, emotional feel',
      '3. COMPOSITION & KEY DETAILS - Focal points, visible products/text/actions',
      '4. AUDIENCE HOOKS - What makes this compelling or shareable?',
      '5. RECOMMENDED ANGLES - Best story angles for social, blog, video, and email'
    ]
      .filter(Boolean)
      .join('\n');
  }

  function buildFormatPrompts(analysisText) {
    const context = els.contextInput.value.trim();
    const tone = els.toneSelect.value;
    const language = els.languageSelect.value;

    const sharedHeader = [
      `LANGUAGE: Write the entire response in ${language}.`,
      `TONE & STYLE: ${tone}.`,
      context ? `CREATOR CONTEXT / CTA: ${context}` : '',
      '',
      `VISUAL ANALYSIS:\n${analysisText}`
    ]
      .filter(Boolean)
      .join('\n');

    return {
      instagram: `${sharedHeader}

Create ready-to-paste Instagram content:
1. HOOK LINE + CAPTION (120-160 words, scroll-stopping opener, natural emojis, clear CTA, under 2,200 chars total)
2. HASHTAGS (15-25 relevant niche + broad tags)
3. ALT TEXT (concise accessibility description of the image/frames)`,

      blog: `${sharedHeader}

Write a complete Markdown blog post:
1. SEO TITLE (<= 60 characters)
2. META DESCRIPTION (<= 160 characters)
3. ARTICLE (~700-900 words in clean Markdown with # / ## headings, engaging intro hook, 3-4 structured sections, practical takeaways, and closing CTA)
4. FEATURED IMAGE CAPTION & ALT TEXT`,

      youtube: `${sharedHeader}

Create YouTube publishing metadata:
1. 3 CLICK-WORTHY VIDEO TITLES (<= 60 chars each, SEO-friendly)
2. VIDEO DESCRIPTION (engaging first 2 lines above the fold, summary, suggested chapters/timestamps placeholder, and CTA)
3. 15 COMMA-SEPARATED YOUTUBE TAGS
4. THUMBNAIL TEXT OVERLAY IDEA (2-4 words)
5. SHORT COMMUNITY POST`,

      email: `${sharedHeader}

Create a ready-to-send email campaign:
1. SUBJECT LINE (<= 50 chars) + 1 A/B VARIANT
2. PREVIEW TEXT (<= 95 chars)
3. OPENING HOOK
4. BODY COPY (2-3 crisp paragraphs)
5. CTA BUTTON LABEL + LINK PLACEHOLDER
6. PS LINE`
    };
  }

  // ---------- Generation Pipeline ----------

  function getCheckedFormats() {
    return {
      instagram: els.genInstagram.checked,
      blog: els.genBlog.checked,
      youtube: els.genYoutube.checked,
      email: els.genEmail.checked
    };
  }

  function validateGenerationInputs(requireMedia) {
    if (requireMedia && appState.media.length === 0) {
      setBanner(els.generationProgress, 'error', 'Add at least one photo or video first.');
      return null;
    }

    const geminiKey = els.geminiKey.value.trim();
    const groqKey = els.groqKey.value.trim();
    const providerMode = els.providerMode.value;
    const geminiModel = getSelectedModel(els.geminiModel, els.geminiCustomModel);
    const groqModel = getSelectedModel(els.groqModel, els.groqCustomModel);

    if (!geminiKey) {
      setBanner(els.generationProgress, 'error', 'Please enter your Gemini API key.');
      els.geminiKey.focus();
      return null;
    }
    if (!geminiModel) {
      setBanner(els.generationProgress, 'error', 'Please choose or enter a Gemini model ID.');
      return null;
    }
    if (providerMode === 'gemini_groq' && (!groqKey || !groqModel)) {
      setBanner(els.generationProgress, 'error', 'Enter your Groq API key and model, or switch Provider Mode to Gemini Only.');
      return null;
    }

    const checked = getCheckedFormats();
    if (!Object.values(checked).some(Boolean)) {
      setBanner(els.generationProgress, 'error', 'Select at least one output format.');
      return null;
    }

    return { geminiKey, groqKey, providerMode, geminiModel, groqModel, checked };
  }

  async function runFormatGeneration(config, analysisText) {
    const prompts = buildFormatPrompts(analysisText);
    const selectedFormats = FORMATS.filter((fmt) => config.checked[fmt]);

    els.outputSection.classList.remove('hidden');
    switchTab(selectedFormats[0]);

    selectedFormats.forEach((fmt) => {
      const box = els[`${fmt}Output`];
      box.value = 'Generating...';
      updateCharCount(fmt);
    });

    setBanner(
      els.generationProgress,
      'info',
      `Generating ${selectedFormats.length} format(s) in parallel via ${config.providerMode === 'gemini_groq' ? config.groqModel : config.geminiModel}...`,
      true
    );

    const results = await Promise.allSettled(
      selectedFormats.map(async (fmt) => {
        const text =
          config.providerMode === 'gemini_groq'
            ? await callGroqChat(config.groqKey, config.groqModel, prompts[fmt])
            : await callGeminiInteraction(config.geminiKey, config.geminiModel, [{ type: 'text', text: prompts[fmt] }]);

        appState.outputs[fmt] = text;
        els[`${fmt}Output`].value = text;
        updateCharCount(fmt);
        if (fmt === 'blog' && appState.blogPreviewOpen) {
          renderSafeMarkdown(els.blogPreview, text);
        }
        return fmt;
      })
    );

    let failed = 0;
    results.forEach((res, idx) => {
      if (res.status === 'rejected') {
        failed += 1;
        const fmt = selectedFormats[idx];
        const msg = `Error: ${res.reason?.message || 'Generation failed'}`;
        appState.outputs[fmt] = msg;
        els[`${fmt}Output`].value = msg;
        updateCharCount(fmt);
      }
    });

    if (failed === 0) {
      setBanner(els.generationProgress, 'success', `Generated ${selectedFormats.length} format(s) successfully.`);
      saveToHistory(analysisText);
    } else if (failed < selectedFormats.length) {
      setBanner(els.generationProgress, 'info', `${selectedFormats.length - failed} succeeded, ${failed} failed. Check the failing tab for details.`);
      saveToHistory(analysisText);
    } else {
      setBanner(els.generationProgress, 'error', 'All format generations failed. Check your API key, model ID, or network.');
    }
  }

  async function processContent() {
    if (appState.isProcessing) return;
    const config = validateGenerationInputs(true);
    if (!config) return;

    savePreferences();
    appState.isProcessing = true;
    els.processBtn.disabled = true;
    els.processBtn.textContent = 'Processing...';
    els.regenFromAnalysisBtn.disabled = true;

    els.analysisSection.classList.remove('hidden');
    setBanner(els.analysisStatus, 'info', `Analyzing ${appState.media.length} visual item(s) with ${config.geminiModel}...`, true);
    setBanner(els.generationProgress, 'info', 'Step 1/2: Visual analysis running...', true);

    try {
      const inputItems = [
        { type: 'text', text: buildAnalysisPrompt() },
        ...appState.media.map((item) => ({
          type: 'image',
          data: item.base64,
          mime_type: item.mimeType
        }))
      ];

      const analysis = await callGeminiInteraction(config.geminiKey, config.geminiModel, inputItems);
      els.analysisBox.value = analysis;
      setBanner(els.analysisStatus, 'success', 'Visual analysis complete (you can edit it below and regenerate).');

      await runFormatGeneration(config, analysis);
    } catch (err) {
      setBanner(els.analysisStatus, 'error', err.message);
      setBanner(els.generationProgress, 'error', 'Stopped during visual analysis.');
    } finally {
      appState.isProcessing = false;
      els.processBtn.disabled = false;
      els.processBtn.textContent = 'Generate Content';
      els.regenFromAnalysisBtn.disabled = false;
    }
  }

  async function regenerateFromAnalysis() {
    if (appState.isProcessing) return;
    const analysis = els.analysisBox.value.trim();
    if (!analysis) {
      setBanner(els.analysisStatus, 'error', 'Visual analysis is empty.');
      return;
    }

    const config = validateGenerationInputs(false);
    if (!config) return;

    savePreferences();
    appState.isProcessing = true;
    els.processBtn.disabled = true;
    els.regenFromAnalysisBtn.disabled = true;

    try {
      await runFormatGeneration(config, analysis);
    } finally {
      appState.isProcessing = false;
      els.processBtn.disabled = false;
      els.regenFromAnalysisBtn.disabled = false;
    }
  }

  // ---------- History ----------

  function loadHistory() {
    return safeParseJson(localStorage.getItem(HISTORY_KEY), []);
  }

  function saveToHistory(analysis) {
    const history = loadHistory();
    const entry = {
      id: Date.now(),
      createdAt: new Date().toLocaleString(),
      context: els.contextInput.value.trim() || `${appState.media.length} visual(s) • ${els.toneSelect.value}`,
      thumbDataUrl: appState.media[0]?.thumbDataUrl || '',
      analysis,
      outputs: { ...appState.outputs }
    };

    const next = [entry, ...history].slice(0, MAX_HISTORY_ITEMS);
    try {
      localStorage.setItem(HISTORY_KEY, JSON.stringify(next));
    } catch {
      // Trim thumbnails if storage quota is tight
      const compact = next.map((item, idx) => (idx === 0 ? { ...item, thumbDataUrl: '' } : item));
      try {
        localStorage.setItem(HISTORY_KEY, JSON.stringify(compact.slice(0, 3)));
      } catch {
        // Ignore if localStorage unavailable
      }
    }
    renderHistory();
  }

  function renderHistory() {
    const history = loadHistory();
    els.historyList.replaceChildren();

    if (history.length === 0) {
      els.historySection.classList.add('hidden');
      return;
    }

    els.historySection.classList.remove('hidden');
    history.forEach((entry) => {
      const row = document.createElement('div');
      row.className = 'history-item';

      const meta = document.createElement('div');
      meta.className = 'history-meta';

      if (entry.thumbDataUrl) {
        const img = document.createElement('img');
        img.className = 'history-thumb';
        img.src = entry.thumbDataUrl;
        img.alt = 'Saved generation preview';
        meta.appendChild(img);
      }

      const textWrap = document.createElement('div');
      const title = document.createElement('div');
      title.className = 'history-title';
      title.textContent = entry.context;

      const sub = document.createElement('div');
      sub.className = 'history-sub';
      sub.textContent = entry.createdAt;

      textWrap.appendChild(title);
      textWrap.appendChild(sub);
      meta.appendChild(textWrap);

      const loadBtn = document.createElement('button');
      loadBtn.type = 'button';
      loadBtn.className = 'btn btn-secondary btn-small';
      loadBtn.textContent = 'Load';
      loadBtn.addEventListener('click', () => {
        els.analysisSection.classList.remove('hidden');
        els.analysisBox.value = entry.analysis || '';
        setBanner(els.analysisStatus, 'info', `Loaded saved generation from ${entry.createdAt}.`);

        els.outputSection.classList.remove('hidden');
        FORMATS.forEach((fmt) => {
          const val = entry.outputs?.[fmt] || '';
          appState.outputs[fmt] = val;
          els[`${fmt}Output`].value = val;
          updateCharCount(fmt);
        });
        if (appState.blogPreviewOpen) {
          renderSafeMarkdown(els.blogPreview, els.blogOutput.value);
        }
        els.outputSection.scrollIntoView({ behavior: 'smooth', block: 'start' });
      });

      row.appendChild(meta);
      row.appendChild(loadBtn);
      els.historyList.appendChild(row);
    });
  }

  // ---------- Tabs, Copy, Share, Download ----------

  function switchTab(tabName) {
    document.querySelectorAll('.tab').forEach((tab) => {
      const isMatch = tab.dataset.tab === tabName;
      tab.classList.toggle('active', isMatch);
      tab.setAttribute('aria-selected', String(isMatch));
    });

    document.querySelectorAll('.tab-content').forEach((panel) => {
      panel.classList.toggle('active', panel.id === tabName);
    });
  }

  async function copyFromElement(targetId, triggerBtn) {
    const el = document.getElementById(targetId);
    if (!el) return;
    const text = 'value' in el ? el.value : el.textContent;
    if (!text) return;

    try {
      await navigator.clipboard.writeText(text);
    } catch {
      if ('select' in el) {
        el.select();
        document.execCommand('copy');
      }
    }

    if (triggerBtn) {
      const original = triggerBtn.textContent;
      triggerBtn.textContent = 'Copied!';
      setTimeout(() => {
        triggerBtn.textContent = original;
      }, 1800);
    }
  }

  async function shareFromElement(targetId, title, triggerBtn) {
    const el = document.getElementById(targetId);
    if (!el) return;
    const text = 'value' in el ? el.value : el.textContent;
    if (!text) return;

    if (navigator.share) {
      try {
        await navigator.share({ title: `MM Vision Pro - ${title}`, text });
        return;
      } catch (err) {
        if (err?.name === 'AbortError') return;
      }
    }
    await copyFromElement(targetId, triggerBtn);
  }

  function downloadFromElement(targetId, filename) {
    const el = document.getElementById(targetId);
    if (!el) return;
    const text = 'value' in el ? el.value : el.textContent;
    const blob = new Blob([text], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename || 'content.txt';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  }

  function clearAll() {
    appState.media = [];
    appState.outputs = { instagram: '', blog: '', youtube: '', email: '' };
    els.fileInput.value = '';
    els.previewGrid.replaceChildren();
    els.mediaNotice.replaceChildren();
    els.generationProgress.replaceChildren();
    els.analysisStatus.replaceChildren();
    els.analysisBox.value = '';
    els.analysisSection.classList.add('hidden');
    els.outputSection.classList.add('hidden');

    FORMATS.forEach((fmt) => {
      els[`${fmt}Output`].value = '';
      updateCharCount(fmt);
    });
    els.blogPreview.replaceChildren();
  }

  // ---------- PWA Share Target & Shortcut Handling ----------

  async function handleIncomingShareTarget() {
    const params = new URLSearchParams(window.location.search);

    if (params.get('action') === 'generate') {
      els.inputCard?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      els.dropZone?.focus();
    }

    if (params.get('shared') === '1' && 'caches' in window) {
      try {
        const cache = await caches.open(SHARE_CACHE_NAME);
        const indexRes = await cache.match('./__shared_media__/index.json');
        if (indexRes) {
          const items = await indexRes.json();
          const sharedFiles = [];
          for (const entry of items) {
            const blobRes = await cache.match(entry.url);
            if (blobRes) {
              const blob = await blobRes.blob();
              sharedFiles.push(new File([blob], entry.name, { type: entry.type || blob.type }));
            }
          }
          await caches.delete(SHARE_CACHE_NAME);
          if (sharedFiles.length > 0) {
            await handleFiles(sharedFiles);
          }
        }
      } catch {
        // Ignore shared-cache read failures
      } finally {
        window.history.replaceState({}, document.title, './index.html');
      }
    }
  }

  // ---------- Event Wiring ----------

  function bindEvents() {
    // PWA install banner
    window.addEventListener('beforeinstallprompt', (e) => {
      e.preventDefault();
      appState.deferredInstallPrompt = e;
      els.installPrompt.classList.add('visible');
    });

    els.installBtn.addEventListener('click', async () => {
      if (!appState.deferredInstallPrompt) return;
      appState.deferredInstallPrompt.prompt();
      await appState.deferredInstallPrompt.userChoice.catch(() => {});
      appState.deferredInstallPrompt = null;
      els.installPrompt.classList.remove('visible');
    });

    // Drop zone & file input
    els.dropZone.addEventListener('click', () => els.fileInput.click());
    els.dropZone.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        els.fileInput.click();
      }
    });
    els.dropZone.addEventListener('dragover', (e) => {
      e.preventDefault();
      els.dropZone.classList.add('active');
    });
    els.dropZone.addEventListener('dragleave', () => {
      els.dropZone.classList.remove('active');
    });
    els.dropZone.addEventListener('drop', (e) => {
      e.preventDefault();
      els.dropZone.classList.remove('active');
      handleFiles(e.dataTransfer.files);
    });

    els.fileInput.addEventListener('change', (e) => {
      const selected = Array.from(e.target.files || []);
      e.target.value = '';
      handleFiles(selected);
    });

    // Clipboard image paste support
    document.addEventListener('paste', (e) => {
      const files = Array.from(e.clipboardData?.files || []);
      if (files.some((f) => f.type.startsWith('image/') || f.type.startsWith('video/'))) {
        handleFiles(files);
      }
    });

    // API config controls
    els.providerMode.addEventListener('change', () => {
      updateProviderUI();
      savePreferences();
    });

    els.geminiModel.addEventListener('change', () => {
      els.geminiCustomModel.classList.toggle('hidden', els.geminiModel.value !== '__custom__');
      savePreferences();
    });

    els.groqModel.addEventListener('change', () => {
      els.groqCustomModel.classList.toggle('hidden', els.groqModel.value !== '__custom__');
      savePreferences();
    });

    els.toneSelect.addEventListener('change', savePreferences);
    els.languageSelect.addEventListener('change', savePreferences);

    els.toggleGeminiKey.addEventListener('click', () => togglePasswordVisibility(els.geminiKey, els.toggleGeminiKey));
    els.toggleGroqKey.addEventListener('click', () => togglePasswordVisibility(els.groqKey, els.toggleGroqKey));

    els.syncGeminiModelsBtn.addEventListener('click', async () => {
      try {
        await syncGeminiModels(false);
      } catch (err) {
        setBanner(els.keyStatus, 'error', err.message);
      }
    });

    els.syncGroqModelsBtn.addEventListener('click', async () => {
      try {
        await syncGroqModels(false);
      } catch (err) {
        setBanner(els.keyStatus, 'error', err.message);
      }
    });

    els.saveKeysBtn.addEventListener('click', saveKeys);
    els.testKeysBtn.addEventListener('click', testKeys);
    els.clearKeysBtn.addEventListener('click', clearKeys);

    // Generation actions
    els.processBtn.addEventListener('click', processContent);
    els.clearAllBtn.addEventListener('click', clearAll);
    els.copyAnalysisBtn.addEventListener('click', () => copyFromElement('analysisBox', els.copyAnalysisBtn));
    els.regenFromAnalysisBtn.addEventListener('click', regenerateFromAnalysis);

    // Output tabs
    document.querySelectorAll('.tab').forEach((tab) => {
      tab.addEventListener('click', () => switchTab(tab.dataset.tab));
    });

    // Live character counters & markdown sync
    FORMATS.forEach((fmt) => {
      els[`${fmt}Output`].addEventListener('input', () => {
        appState.outputs[fmt] = els[`${fmt}Output`].value;
        updateCharCount(fmt);
        if (fmt === 'blog' && appState.blogPreviewOpen) {
          renderSafeMarkdown(els.blogPreview, els.blogOutput.value);
        }
      });
    });

    els.toggleBlogPreviewBtn.addEventListener('click', () => {
      appState.blogPreviewOpen = !appState.blogPreviewOpen;
      els.blogOutput.classList.toggle('hidden', appState.blogPreviewOpen);
      els.blogPreview.classList.toggle('hidden', !appState.blogPreviewOpen);
      els.toggleBlogPreviewBtn.textContent = appState.blogPreviewOpen ? 'Edit Markdown' : 'Preview Markdown';
      if (appState.blogPreviewOpen) {
        renderSafeMarkdown(els.blogPreview, els.blogOutput.value);
      }
    });

    // Output action buttons (copy, share, download)
    document.querySelectorAll('.action-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        const { action, target, title, filename } = btn.dataset;
        if (action === 'copy') copyFromElement(target, btn);
        else if (action === 'share') shareFromElement(target, title, btn);
        else if (action === 'download') downloadFromElement(target, filename);
      });
    });

    // History clear
    els.clearHistoryBtn.addEventListener('click', () => {
      localStorage.removeItem(HISTORY_KEY);
      renderHistory();
    });
  }

  function init() {
    cacheElements();
    populateModelSelect(els.geminiModel, els.geminiCustomModel, DEFAULT_GEMINI_MODELS, DEFAULT_GEMINI_MODELS[0].id);
    populateModelSelect(els.groqModel, els.groqCustomModel, DEFAULT_GROQ_MODELS, DEFAULT_GROQ_MODELS[0].id);
    loadSettings();
    bindEvents();
    renderHistory();

    if ('serviceWorker' in navigator) {
      navigator.serviceWorker.register('sw.js').catch(() => {});
    }

    handleIncomingShareTarget();
  }

  document.addEventListener('DOMContentLoaded', init);
})();
