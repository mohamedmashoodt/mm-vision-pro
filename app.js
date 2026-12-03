(() => {
  'use strict';

  const STORAGE_PREFS_KEY = 'mmVisionPrefs_v2';
  const STORAGE_KEYS_KEY = 'mmVisionKeys_v2';
  const LEGACY_KEYS_KEY = 'mmVisionKeys';
  const PRESETS_KEY = 'mmVisionPresets_v1';
  const HISTORY_KEY = 'mmVisionHistory_v2';
  const SHARE_CACHE_NAME = 'mm-vision-share-v1';

  const MAX_MEDIA_ITEMS = 8;
  const MAX_TOTAL_BASE64_BYTES = 14 * 1024 * 1024;
  const MAX_IMAGE_DIM = 1600;
  const MAX_VIDEO_DIM = 1280;
  const MAX_HISTORY_ITEMS = 5;
  const MAX_CONCURRENT_GENERATIONS = 3;

  const DEFAULT_GEMINI_MODELS = [
    { id: 'gemini-3.8-flash', label: 'gemini-3.8-flash (Recommended — Fast & Reliable)' },
    { id: 'gemini-4-hydrogen', label: 'gemini-4-hydrogen (Frontier Fast)' },
    { id: 'gemini-3.5-flash-lite', label: 'gemini-3.5-flash-lite (Fastest / Low Cost)' },
    { id: 'gemini-4-neon', label: 'gemini-4-neon (Deep Reasoning)' },
    { id: 'gemini-4-carbon', label: 'gemini-4-carbon (Flagship)' }
  ];

  const DEFAULT_GROQ_MODELS = [
    { id: 'llama-3.3-70b-versatile', label: 'llama-3.3-70b-versatile (Recommended)' },
    { id: 'llama-3.1-8b-instant', label: 'llama-3.1-8b-instant (Ultra Fast)' }
  ];

  const GEMINI_FALLBACK_ORDER = ['gemini-3.8-flash', 'gemini-3.5-flash-lite', 'gemini-4-hydrogen'];
  const GROQ_FALLBACK_ORDER = ['llama-3.3-70b-versatile', 'llama-3.1-8b-instant'];

  const FORMAT_CONFIG = {
    instagram: { label: 'Instagram', checkboxId: 'genInstagram', filename: 'instagram-caption.txt', maxChars: 2200 },
    blog: { label: 'Blog', checkboxId: 'genBlog', filename: 'article.md' },
    youtube: { label: 'YouTube', checkboxId: 'genYoutube', filename: 'youtube-metadata.txt' },
    email: { label: 'Email', checkboxId: 'genEmail', filename: 'email-campaign.txt' },
    linkedin: { label: 'LinkedIn', checkboxId: 'genLinkedin', filename: 'linkedin-post.txt', maxChars: 3000 },
    twitter: { label: 'X / Thread', checkboxId: 'genTwitter', filename: 'x-thread.txt' },
    tiktok: { label: 'TikTok / Reels', checkboxId: 'genTiktok', filename: 'reels-script.txt' },
    ecommerce: { label: 'E-Commerce', checkboxId: 'genEcommerce', filename: 'product-listing.txt' }
  };

  const FORMATS = Object.keys(FORMAT_CONFIG);
  const SOCIAL_FORMATS = new Set(['instagram', 'linkedin', 'twitter', 'tiktok']);

  const REFINE_INSTRUCTIONS = {
    shorter: 'Tighten this draft by ~40% while keeping the opening hook, key value, and call to action.',
    punchier: 'Rewrite this draft with a sharper opening hook, stronger verbs, and higher engagement.',
    hooks: 'Keep the core content and add a section at the top with 5 distinct scroll-stopping opening hook variations.',
    casual: 'Rewrite this draft in a warmer, more conversational, approachable voice.',
    formal: 'Rewrite this draft in a polished, authoritative, executive-professional tone.'
  };

  const DEMO_ANALYSIS = [
    '1. SCENE & SUBJECTS - Matte ivory ceramic V-cone pour-over dripper resting on a fluted glass carafe over a warm timber counter, paired with a matching ceramic mug and rising steam.',
    '2. MOOD, COLORS & AESTHETIC - Warm amber studio lighting, earthy espresso and oak tones, clean minimalist craft aesthetic.',
    '3. COMPOSITION & KEY DETAILS - Centered hero carafe with strong vertical steam lines, crisp "KYOTO CERAMIC POUR-OVER — Autumn Roast" badge in the upper-left corner.',
    '4. AUDIENCE HOOKS - Tactile slow-morning ritual, precision craft brewing, seasonal limited-batch appeal.',
    '5. RECOMMENDED ANGLES - Highlight the slow-brew ritual on social, craftsmanship & thermal retention for e-commerce, and a 3-step brew guide for blog/YouTube.'
  ].join('\n');

  const DEMO_OUTPUTS = {
    instagram: [
      'Slow mornings hit differently when the brew matches the ritual. ☕✨',
      '',
      'Meet the Kyoto Ceramic Pour-Over — crafted with precision heat retention so every drop of our Autumn Roast blooms evenly from first pour to final sip.',
      '',
      'Settle in, take three deep breaths, and pour your pace today. Link in bio to explore the limited Autumn Roast bundle.',
      '',
      '#SpecialtyCoffee #PourOverCoffee #SlowMorning #CoffeeRitual #HomeBarista #CeramicDesign #AutumnRoast #CraftCoffee #MorningRoutine #CoffeeLovers',
      '',
      'ALT TEXT: Matte ivory ceramic pour-over dripper over a glass coffee server beside a steaming ceramic mug on a dark wood table.'
    ].join('\n'),
    blog: [
      '# Why Ceramic Pour-Over Makes Your Autumn Brew Taste Cleaner',
      '',
      '**SEO Title:** Kyoto Ceramic Pour-Over: Brew Cleaner Coffee at Home',
      '**Meta Description:** Discover how thermal-retaining ceramic pour-over drippers unlock sweeter, clearer flavor notes in your morning roast.',
      '',
      '## The Secret Behind a Balanced Morning Cup',
      'Great coffee rarely requires complex machinery—it relies on stable water temperature and steady extraction.',
      '',
      '## Why Material Matters',
      '- **Even thermal mass:** Ceramic holds heat evenly throughout a 3-minute brew.',
      '- **Ribbed extraction:** Guided spiral channels prevent stalling and bitterness.',
      '- **Built for daily ritual:** Pairs effortlessly with our seasonal **Autumn Roast**.',
      '',
      'Ready to upgrade your counter setup? Explore the Kyoto Ceramic Pour-Over collection via our shop link.'
    ].join('\n'),
    youtube: [
      'TITLES:',
      '1. The 3-Minute Ceramic Pour-Over Method (Cafe Quality at Home)',
      '2. Why Your Pour-Over Tastes Bitter — And the Simple Fix',
      '3. Kyoto Ceramic Dripper Review + Autumn Roast Recipe',
      '',
      'DESCRIPTION:',
      'Upgrade your morning coffee ritual with the Kyoto Ceramic Pour-Over Dripper and our seasonal Autumn Roast.',
      '0:00 Morning setup | 0:45 Bloom & water temp | 1:50 Final pour & tasting notes',
      '',
      'TAGS: pour over coffee, ceramic dripper, home barista, specialty coffee, coffee ritual, autumn roast, kyoto ceramic, coffee brewing guide, manual coffee, slow coffee',
      '',
      'THUMBNAIL TEXT: 3-MIN CAFE BREW',
      'COMMUNITY POST: Hot take: manual pour-over beats any pod machine on flavor AND calm. Agree or disagree? ☕👇'
    ].join('\n'),
    email: [
      'SUBJECT A: Your calmer 3-minute morning ritual ☕',
      'SUBJECT B: Meet the Kyoto Ceramic Pour-Over (+ Autumn Roast)',
      'PREVIEW: Thermal-balanced ceramic design built for sweeter home brews.',
      '',
      'Good morning,',
      '',
      'Most mornings start in a rush. The Kyoto Ceramic Pour-Over was designed to bring calm precision back to your kitchen counter—holding steady brewing heat so caramel and toasted-nut notes shine in every cup.',
      '',
      'Pair it with our small-batch Autumn Roast while this season’s harvest lasts.',
      '',
      '[CTA BUTTON: Shop the Autumn Bundle ->]',
      '',
      'P.S. Reply to this email if you want our exact 1:16 water-to-coffee recipe card!'
    ].join('\n'),
    linkedin: [
      'Great product design removes noise until only the ritual remains.',
      '',
      'When we created the Kyoto Ceramic Pour-Over for our Autumn Roast launch, we focused on one overlooked variable in home brewing: thermal consistency during the first 90 seconds of extraction.',
      '',
      'Three lessons from designing physical products for daily habits:',
      '1. Tactile materials invite consistency more than digital timers.',
      '2. Small improvements in heat retention outperform gimmicky add-ons.',
      '3. People do not just buy tools—they buy 5 quiet minutes before the workday starts.',
      '',
      'What is one analog tool on your desk or kitchen counter that quietly improves your day?',
      '',
      '#ProductDesign #IndustrialDesign #SpecialtyCoffee #BrandStorytelling'
    ].join('\n'),
    twitter: [
      '1/ Most home pour-overs taste flat for one simple reason: temperature drop during extraction. Here is how a ceramic cone fixes it 🧵👇',
      '',
      '2/ Thin plastic cools unevenly. Heavy ceramic pre-warmed for 10 seconds holds steady thermal energy through the bloom.',
      '',
      '3/ Pair steady heat with a medium-fine grind and a 45-second bloom, and bitter edges turn into sweet cocoa and caramel notes.',
      '',
      '4/ We built the Kyoto Ceramic Pour-Over for this exact 3-minute slow-morning ritual. Check out the Autumn Roast bundle via the link in bio ☕'
    ].join('\n'),
    tiktok: [
      '[0:00-0:03 HOOK - Close-up steam rising over ceramic dripper]',
      'ON-SCREEN TEXT: Stop drinking bitter morning coffee',
      'VOICEOVER: "If your home coffee tastes sour or flat, your dripper is losing heat."',
      '',
      '[0:04-0:15 BODY - Pouring water in slow spiral]',
      'ON-SCREEN TEXT: Kyoto Ceramic • 45s Bloom • 1:16 Ratio',
      'VOICEOVER: "Warm ceramic locks in brewing temperature so Autumn Roast extracts sweet and clean in under 3 minutes."',
      '',
      '[0:16-0:22 CTA - Pouring into mug]',
      'ON-SCREEN TEXT: Autumn Bundle — Link in Bio ☕',
      'VOICEOVER: "Grab the Kyoto Pour-Over + Autumn Roast set at the link in bio."'
    ].join('\n'),
    ecommerce: [
      'SEO TITLE: Kyoto Ceramic Pour-Over Coffee Dripper & Glass Carafe Set — Ivory Matte',
      '',
      'KEY BULLETS:',
      '• SUPERIOR HEAT RETENTION: High-fired stoneware ceramic keeps brewing temperatures steady for sweeter extraction.',
      '• EVEN SPIRAL EXTRACTION: Precision inner ribs regulate flow rate and prevent channeling.',
      '• BARISTA-GRADE CARAFE: Includes heat-resistant borosilicate server and matching stoneware tasting mug.',
      '• EASY DAILY CLEANUP: Smooth glazed interior rinses clean in seconds and resists coffee oils.',
      '• GIFT-READY LAUNCH BUNDLE: Ideal centerpiece for home baristas and Autumn Roast coffee enthusiasts.',
      '',
      'DESCRIPTION:',
      'Elevate your daily brew with the Kyoto Ceramic Pour-Over Set. Designed for clarity, warmth, and durability, it transforms any kitchen counter into a calm specialty cafe.'
    ].join('\n')
  };

  const appState = {
    media: [],
    outputs: Object.fromEntries(FORMATS.map((fmt) => [fmt, ''])),
    activeTab: 'instagram',
    blogPreviewOpen: false,
    deferredInstallPrompt: null,
    isProcessing: false,
    isDemo: false
  };

  const els = {};

  function cacheElements() {
    const ids = [
      'installPrompt', 'installBtn', 'inputCard', 'tryDemoBtn', 'dropZone', 'fileInput',
      'mediaNotice', 'previewGrid',
      'brandPresetSelect', 'brandPresetName', 'savePresetBtn', 'deletePresetBtn',
      'contextInput', 'audienceInput', 'toneSelect', 'languageSelect',
      'providerMode', 'geminiKey', 'toggleGeminiKey', 'geminiModel', 'geminiCustomModel',
      'syncGeminiModelsBtn', 'groqConfigGroup', 'groqKey', 'toggleGroqKey',
      'groqModel', 'groqCustomModel', 'syncGroqModelsBtn', 'autoFallbackModel', 'sessionOnlyKeys',
      'saveKeysBtn', 'testKeysBtn', 'clearKeysBtn', 'keyStatus',
      'selectAllFormatsBtn', 'selectSocialFormatsBtn',
      'genInstagram', 'genBlog', 'genYoutube', 'genEmail',
      'genLinkedin', 'genTwitter', 'genTiktok', 'genEcommerce',
      'processBtn', 'clearAllBtn', 'generationProgress',
      'analysisSection', 'analysisStatus', 'analysisBox', 'copyAnalysisBtn', 'regenFromAnalysisBtn',
      'outputSection', 'exportAllMdBtn', 'exportAllJsonBtn',
      'instagramOutput', 'blogOutput', 'youtubeOutput', 'emailOutput',
      'linkedinOutput', 'twitterOutput', 'tiktokOutput', 'ecommerceOutput',
      'instagramCount', 'blogCount', 'youtubeCount', 'emailCount',
      'linkedinCount', 'twitterCount', 'tiktokCount', 'ecommerceCount',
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
    const maxChars = FORMAT_CONFIG[format]?.maxChars;
    if (maxChars && len > maxChars) {
      countEl.classList.add('warn');
      countEl.textContent = `${len.toLocaleString()} / ${maxChars.toLocaleString()} chars`;
    } else {
      countEl.classList.remove('warn');
      countEl.textContent = `${len.toLocaleString()} chars`;
    }
  }

  function setProcessingLock(locked) {
    appState.isProcessing = locked;
    els.processBtn.disabled = locked;
    els.processBtn.textContent = locked ? 'Processing...' : 'Generate Content';
    els.regenFromAnalysisBtn.disabled = locked;
    els.tryDemoBtn.disabled = locked;
    document.querySelectorAll('.refine-btn').forEach((btn) => {
      btn.disabled = locked;
    });
  }

  // ---------- Storage, Keys & Brand Presets ----------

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
    if (typeof prefs.autoFallback === 'boolean') els.autoFallbackModel.checked = prefs.autoFallback;
    updateProviderUI();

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
      autoFallback: Boolean(els.autoFallbackModel.checked),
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

  function loadPresets() {
    return safeParseJson(localStorage.getItem(PRESETS_KEY), []);
  }

  function renderPresetOptions(selectedName = '') {
    const presets = loadPresets();
    els.brandPresetSelect.replaceChildren();

    const defaultOpt = document.createElement('option');
    defaultOpt.value = '';
    defaultOpt.textContent = 'None (Custom settings)';
    els.brandPresetSelect.appendChild(defaultOpt);

    presets.forEach((p) => {
      const opt = document.createElement('option');
      opt.value = p.name;
      opt.textContent = p.name;
      els.brandPresetSelect.appendChild(opt);
    });

    if (selectedName && presets.some((p) => p.name === selectedName)) {
      els.brandPresetSelect.value = selectedName;
    }
  }

  function saveBrandPreset() {
    const name = els.brandPresetName.value.trim() || els.brandPresetSelect.value.trim();
    if (!name) {
      setBanner(els.mediaNotice, 'error', 'Enter a preset name before saving.');
      els.brandPresetName.focus();
      return;
    }

    const entry = {
      name,
      context: els.contextInput.value.trim(),
      audience: els.audienceInput.value.trim(),
      tone: els.toneSelect.value,
      language: els.languageSelect.value
    };

    const presets = loadPresets().filter((p) => p.name !== name);
    presets.unshift(entry);
    localStorage.setItem(PRESETS_KEY, JSON.stringify(presets.slice(0, 20)));
    els.brandPresetName.value = '';
    renderPresetOptions(name);
    setBanner(els.mediaNotice, 'success', `Brand preset "${name}" saved.`);
    clearStatusAfter(els.mediaNotice, 3000);
  }

  function applyBrandPreset(name) {
    if (!name) return;
    const preset = loadPresets().find((p) => p.name === name);
    if (!preset) return;
    els.contextInput.value = preset.context || '';
    els.audienceInput.value = preset.audience || '';
    if (preset.tone) els.toneSelect.value = preset.tone;
    if (preset.language) els.languageSelect.value = preset.language;
    savePreferences();
    setBanner(els.mediaNotice, 'info', `Applied preset "${preset.name}".`);
    clearStatusAfter(els.mediaNotice, 2500);
  }

  function deleteBrandPreset() {
    const name = els.brandPresetSelect.value;
    if (!name) {
      setBanner(els.mediaNotice, 'error', 'Select a saved brand preset to delete.');
      return;
    }
    const remaining = loadPresets().filter((p) => p.name !== name);
    localStorage.setItem(PRESETS_KEY, JSON.stringify(remaining));
    renderPresetOptions('');
    setBanner(els.mediaNotice, 'info', `Deleted preset "${name}".`);
    clearStatusAfter(els.mediaNotice, 2500);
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

    appState.isDemo = false;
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

  // ---------- API & SSE Streaming Clients ----------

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
    const err = new Error(`${providerName} error (${response.status}): ${detail}`);
    err.status = response.status;
    const retryAfter = Number(response.headers?.get?.('retry-after'));
    if (Number.isFinite(retryAfter) && retryAfter > 0) {
      err.retryAfterMs = Math.min(4000, retryAfter * 1000);
    }
    return err;
  }

  function isTransientApiError(err) {
    const status = err?.status;
    return status === 429 || status === 500 || status === 502 || status === 503 || status === 504;
  }

  function sleep(ms) {
    return new Promise((resolve) => setTimeout(resolve, ms));
  }

  async function executeWithRetryAndFallback({ primaryModel, fallbackOrder, enableFallback, runAttempt, onStatus }) {
    const candidates = [primaryModel];
    if (enableFallback) {
      fallbackOrder.forEach((m) => {
        if (m && m !== primaryModel) candidates.push(m);
      });
    }

    let lastError = null;
    for (let idx = 0; idx < candidates.length; idx += 1) {
      const model = candidates[idx];
      const maxAttempts = idx === 0 ? 2 : 1;

      for (let attempt = 1; attempt <= maxAttempts; attempt += 1) {
        try {
          const text = await runAttempt(model);
          return { text, usedModel: model };
        } catch (err) {
          lastError = err;
          const transient = isTransientApiError(err);
          const allowFallback = enableFallback && (transient || err?.status === 404);

          if (!transient && !allowFallback) {
            throw err;
          }

          if (transient && attempt < maxAttempts) {
            const delayMs = err.retryAfterMs || (900 + Math.floor(Math.random() * 400));
            if (onStatus) {
              onStatus(`${model} busy (${err.status}) — retrying shortly...`);
            }
            await sleep(delayMs);
            continue;
          }

          if (allowFallback && idx + 1 < candidates.length) {
            const nextModel = candidates[idx + 1];
            if (onStatus) {
              onStatus(`${model} unavailable (${err.status}) — falling back to ${nextModel}...`);
            }
            break;
          }

          throw err;
        }
      }
    }

    throw lastError || new Error('API request failed.');
  }

  async function runWithConcurrency(items, limit, worker) {
    const results = new Array(items.length);
    let cursor = 0;

    async function next() {
      while (cursor < items.length) {
        const current = cursor;
        cursor += 1;
        try {
          results[current] = { status: 'fulfilled', value: await worker(items[current], current) };
        } catch (reason) {
          results[current] = { status: 'rejected', reason };
        }
      }
    }

    const workers = Array.from({ length: Math.min(limit, items.length) }, () => next());
    await Promise.all(workers);
    return results;
  }

  function extractGeminiText(data) {
    if (data?.status === 'failed') {
      throw new Error(data?.error?.message || 'Gemini interaction failed.');
    }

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

    if (Array.isArray(data?.outputs)) {
      const text = data.outputs
        .filter((out) => out?.type === 'text' && out.text)
        .map((out) => out.text)
        .join('\n')
        .trim();
      if (text) return text;
    }

    if (Array.isArray(data?.candidates) && data.candidates[0]?.content?.parts) {
      const text = data.candidates[0].content.parts
        .map((part) => part.text || '')
        .join('\n')
        .trim();
      if (text) return text;
    }

    throw new Error('Gemini returned an empty response.');
  }

  async function readSseStream(response, onPayload) {
    if (!response.body) {
      throw new Error('Streaming response body unavailable.');
    }
    const reader = response.body.getReader();
    const decoder = new TextDecoder();
    let buffer = '';

    while (true) {
      const { value, done } = await reader.read();
      if (done) break;

      buffer += decoder.decode(value, { stream: true });
      const lines = buffer.split(/\r?\n/);
      buffer = lines.pop() || '';

      for (const rawLine of lines) {
        const line = rawLine.trim();
        if (!line.startsWith('data:')) continue;
        const payload = line.slice(5).trim();
        if (!payload || payload === '[DONE]') continue;

        let parsed = null;
        try {
          parsed = JSON.parse(payload);
        } catch {
          parsed = null;
        }
        if (parsed) {
          onPayload(parsed);
        }
      }
    }

    if (buffer.trim().startsWith('data:')) {
      const payload = buffer.trim().slice(5).trim();
      if (payload && payload !== '[DONE]') {
        try {
          onPayload(JSON.parse(payload));
        } catch {
          // Ignore incomplete trailing line
        }
      }
    }
  }

  async function callGeminiInteraction(apiKey, model, inputItems, onStreamUpdate = null) {
    const useStream = typeof onStreamUpdate === 'function';
    const response = await fetch('https://generativelanguage.googleapis.com/v1beta/interactions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-goog-api-key': apiKey
      },
      body: JSON.stringify({
        model,
        store: false,
        stream: useStream,
        input: inputItems
      })
    });

    if (!response.ok) {
      throw await extractApiError(response, 'Gemini API');
    }

    const contentType = (response.headers.get('content-type') || '').toLowerCase();
    if (!useStream || contentType.includes('application/json')) {
      const data = await response.json();
      const fullText = extractGeminiText(data);
      if (useStream) onStreamUpdate(fullText);
      return fullText;
    }

    let accumulated = '';
    let completedFallback = '';
    await readSseStream(response, (ev) => {
      if (ev.event_type === 'error' || ev.error) {
        throw new Error(ev.error?.message || ev.message || 'Gemini streaming error.');
      }
      if (ev.event_type === 'interaction.status_update' && ev.status === 'failed') {
        throw new Error(ev.error?.message || 'Gemini interaction failed.');
      }
      if (ev.event_type === 'step.delta' && ev.delta?.type === 'text' && ev.delta.text) {
        accumulated += ev.delta.text;
        onStreamUpdate(accumulated);
      } else if (ev.event_type === 'interaction.completed' && ev.interaction) {
        try {
          completedFallback = extractGeminiText(ev.interaction);
        } catch {
          // Keep streamed accumulated text
        }
      }
    });

    const finalText = (accumulated || completedFallback).trim();
    if (!finalText) {
      throw new Error('Gemini stream completed with empty output.');
    }
    if (finalText !== accumulated) {
      onStreamUpdate(finalText);
    }
    return finalText;
  }

  async function callGroqChat(apiKey, model, promptText, onStreamUpdate = null) {
    const useStream = typeof onStreamUpdate === 'function';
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
        temperature: 0.7,
        stream: useStream
      })
    });

    if (!response.ok) {
      throw await extractApiError(response, 'Groq API');
    }

    const contentType = (response.headers.get('content-type') || '').toLowerCase();
    if (!useStream || contentType.includes('application/json')) {
      const data = await response.json();
      const content = data?.choices?.[0]?.message?.content?.trim();
      if (!content) throw new Error('Groq returned an empty response.');
      if (useStream) onStreamUpdate(content);
      return content;
    }

    let accumulated = '';
    await readSseStream(response, (ev) => {
      if (ev.error) {
        throw new Error(ev.error?.message || 'Groq streaming error.');
      }
      const delta = ev?.choices?.[0]?.delta?.content;
      if (delta) {
        accumulated += delta;
        onStreamUpdate(accumulated);
      }
    });

    const finalText = accumulated.trim();
    if (!finalText) {
      throw new Error('Groq stream completed with empty output.');
    }
    return finalText;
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
    const audience = els.audienceInput.value.trim();
    const itemLabel = appState.media.length === 1 ? 'this visual' : `these ${appState.media.length} visuals/frames`;
    return [
      `Analyze ${itemLabel} for a content creator.`,
      context ? `CREATOR CONTEXT / NOTES: ${context}` : '',
      audience ? `TARGET AUDIENCE / KEYWORDS: ${audience}` : '',
      '',
      'Provide concise, structured, actionable notes covering:',
      '1. SCENE & SUBJECTS - What is shown across the media?',
      '2. MOOD, COLORS & AESTHETIC - Lighting, palette, emotional feel',
      '3. COMPOSITION & KEY DETAILS - Focal points, visible products/text/actions',
      '4. AUDIENCE HOOKS - What makes this compelling or shareable?',
      '5. RECOMMENDED ANGLES - Best angles across social, blog, video, email, and e-commerce'
    ]
      .filter(Boolean)
      .join('\n');
  }

  function buildFormatPrompts(analysisText) {
    const context = els.contextInput.value.trim();
    const audience = els.audienceInput.value.trim();
    const tone = els.toneSelect.value;
    const language = els.languageSelect.value;

    const sharedHeader = [
      `LANGUAGE: Write the entire response in ${language}.`,
      `TONE & STYLE: ${tone}.`,
      context ? `CREATOR CONTEXT / CTA: ${context}` : '',
      audience ? `TARGET AUDIENCE / BRAND KEYWORDS: ${audience}` : '',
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
6. PS LINE`,

      linkedin: `${sharedHeader}

Create a high-engagement LinkedIn post (under 3,000 characters):
1. STRONG OPENING HOOK (first 2 lines before "see more")
2. STORY / INSIGHT BODY (short scannable paragraphs or 3 numbered takeaways)
3. CONVERSATION-STARTING QUESTION CTA
4. 3-5 RELEVANT HASHTAGS`,

      twitter: `${sharedHeader}

Create an X / Twitter thread (4-6 numbered posts, each strictly <= 280 characters):
1. Post 1: Scroll-stopping hook + thread indicator
2. Posts 2-5: Clear takeaways, details, or story beats grounded in the visual
3. Final post: Summary + CTA`,

      tiktok: `${sharedHeader}

Create a 20-35 second TikTok / Instagram Reels short-form video script:
1. [0:00-0:03 HOOK]: Visual direction, on-screen text overlay, and spoken line
2. [0:04-0:20 BODY]: 2-3 beat-by-beat shots, on-screen text, and voiceover script
3. [0:21-0:30 CTA]: Closing visual + spoken/text CTA
4. SHORT CAPTION + 5 HASHTAGS`,

      ecommerce: `${sharedHeader}

Create a conversion-focused e-commerce product listing:
1. SEO PRODUCT TITLE (<= 120 chars)
2. 5 BENEFIT-DRIVEN BULLET POINTS (BOLD LABEL: concise benefit + detail)
3. PRODUCT DESCRIPTION (2 engaging paragraphs)
4. 10 SEARCH KEYWORDS / TAGS`
    };
  }

  // ---------- Generation, Streaming & Quick Refinements ----------

  function getCheckedFormats() {
    return Object.fromEntries(
      FORMATS.map((fmt) => [fmt, Boolean(els[FORMAT_CONFIG[fmt].checkboxId]?.checked)])
    );
  }

  function validateGenerationInputs(requireMedia) {
    if (requireMedia && appState.media.length === 0) {
      setBanner(els.generationProgress, 'error', 'Add a photo/video first, or click "Try Sample Demo".');
      return null;
    }

    const geminiKey = els.geminiKey.value.trim();
    const groqKey = els.groqKey.value.trim();
    const providerMode = els.providerMode.value;
    const geminiModel = getSelectedModel(els.geminiModel, els.geminiCustomModel);
    const groqModel = getSelectedModel(els.groqModel, els.groqCustomModel);

    if (!geminiKey) {
      setBanner(els.generationProgress, 'error', 'Please enter your Gemini API key (or use "Try Sample Demo").');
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

    return {
      geminiKey,
      groqKey,
      providerMode,
      geminiModel,
      groqModel,
      autoFallback: Boolean(els.autoFallbackModel.checked),
      checked
    };
  }

  async function generateTextWithActiveProvider(config, promptText, onStreamUpdate, onStatus) {
    const isGroq = config.providerMode === 'gemini_groq';
    return executeWithRetryAndFallback({
      primaryModel: isGroq ? config.groqModel : config.geminiModel,
      fallbackOrder: isGroq ? GROQ_FALLBACK_ORDER : GEMINI_FALLBACK_ORDER,
      enableFallback: config.autoFallback,
      onStatus,
      runAttempt: (model) =>
        isGroq
          ? callGroqChat(config.groqKey, model, promptText, onStreamUpdate)
          : callGeminiInteraction(config.geminiKey, model, [{ type: 'text', text: promptText }], onStreamUpdate)
    });
  }

  async function runFormatGeneration(config, analysisText) {
    const prompts = buildFormatPrompts(analysisText);
    const selectedFormats = FORMATS.filter((fmt) => config.checked[fmt]);

    els.outputSection.classList.remove('hidden');
    switchTab(selectedFormats[0]);

    selectedFormats.forEach((fmt) => {
      els[`${fmt}Output`].value = 'Queued...';
      updateCharCount(fmt);
    });

    let activeModelLabel = config.providerMode === 'gemini_groq' ? config.groqModel : config.geminiModel;
    const usedModels = new Set();

    setBanner(
      els.generationProgress,
      'info',
      `Streaming ${selectedFormats.length} format(s) (up to ${MAX_CONCURRENT_GENERATIONS} at a time) via ${activeModelLabel}...`,
      true
    );

    const results = await runWithConcurrency(selectedFormats, MAX_CONCURRENT_GENERATIONS, async (fmt) => {
      els[`${fmt}Output`].value = 'Streaming...';
      const { text, usedModel } = await generateTextWithActiveProvider(
        config,
        prompts[fmt],
        (partial) => {
          appState.outputs[fmt] = partial;
          els[`${fmt}Output`].value = partial;
          updateCharCount(fmt);
        },
        (statusMsg) => {
          setBanner(els.generationProgress, 'info', `${FORMAT_CONFIG[fmt].label}: ${statusMsg}`, true);
        }
      );

      usedModels.add(usedModel);
      if (config.providerMode !== 'gemini_groq' && usedModel !== config.geminiModel) {
        config.geminiModel = usedModel;
      } else if (config.providerMode === 'gemini_groq' && usedModel !== config.groqModel) {
        config.groqModel = usedModel;
      }

      appState.outputs[fmt] = text;
      els[`${fmt}Output`].value = text;
      updateCharCount(fmt);
      if (fmt === 'blog' && appState.blogPreviewOpen) {
        renderSafeMarkdown(els.blogPreview, text);
      }
      return fmt;
    });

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

    const modelSummary = usedModels.size > 0 ? ` using ${Array.from(usedModels).join(', ')}` : '';
    if (failed === 0) {
      setBanner(els.generationProgress, 'success', `Generated ${selectedFormats.length} format(s) successfully${modelSummary}.`);
      saveToHistory(analysisText);
    } else if (failed < selectedFormats.length) {
      setBanner(els.generationProgress, 'info', `${selectedFormats.length - failed} succeeded${modelSummary}, ${failed} failed. Check the failing tab for details.`);
      saveToHistory(analysisText);
    } else {
      setBanner(els.generationProgress, 'error', 'All format generations failed. Try selecting another model or check your API key/network.');
    }
  }

  async function processContent() {
    if (appState.isProcessing) return;
    const config = validateGenerationInputs(true);
    if (!config) return;

    appState.isDemo = false;
    savePreferences();
    setProcessingLock(true);

    const requestedModel = config.geminiModel;
    els.analysisSection.classList.remove('hidden');
    els.analysisBox.value = '';
    setBanner(els.analysisStatus, 'info', `Analyzing ${appState.media.length} visual item(s) with ${requestedModel}...`, true);
    setBanner(els.generationProgress, 'info', 'Step 1/2: Streaming visual analysis...', true);

    try {
      const inputItems = [
        { type: 'text', text: buildAnalysisPrompt() },
        ...appState.media.map((item) => ({
          type: 'image',
          data: item.base64,
          mime_type: item.mimeType
        }))
      ];

      const { text: analysis, usedModel } = await executeWithRetryAndFallback({
        primaryModel: requestedModel,
        fallbackOrder: GEMINI_FALLBACK_ORDER,
        enableFallback: config.autoFallback,
        onStatus: (statusMsg) => {
          setBanner(els.analysisStatus, 'info', statusMsg, true);
          setBanner(els.generationProgress, 'info', `Step 1/2: ${statusMsg}`, true);
        },
        runAttempt: (model) =>
          callGeminiInteraction(config.geminiKey, model, inputItems, (partial) => {
            els.analysisBox.value = partial;
          })
      });

      els.analysisBox.value = analysis;
      if (usedModel !== requestedModel) {
        config.geminiModel = usedModel;
        setBanner(
          els.analysisStatus,
          'success',
          `Visual analysis complete using fallback ${usedModel} (${requestedModel} was busy).`
        );
      } else {
        setBanner(els.analysisStatus, 'success', 'Visual analysis complete (you can edit it below and regenerate).');
      }

      await runFormatGeneration(config, analysis);
    } catch (err) {
      setBanner(els.analysisStatus, 'error', err.message);
      setBanner(els.generationProgress, 'error', 'Stopped during visual analysis.');
    } finally {
      setProcessingLock(false);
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

    appState.isDemo = false;
    savePreferences();
    setProcessingLock(true);

    try {
      await runFormatGeneration(config, analysis);
    } finally {
      setProcessingLock(false);
    }
  }

  async function refineActiveTab(mode) {
    if (appState.isProcessing) return;
    const fmt = appState.activeTab;
    const currentText = els[`${fmt}Output`]?.value.trim();
    const instruction = REFINE_INSTRUCTIONS[mode];
    if (!currentText || !instruction) return;

    const geminiKey = els.geminiKey.value.trim();
    const groqKey = els.groqKey.value.trim();
    const providerMode = els.providerMode.value;
    const geminiModel = getSelectedModel(els.geminiModel, els.geminiCustomModel);
    const groqModel = getSelectedModel(els.groqModel, els.groqCustomModel);

    if (!geminiKey && !(providerMode === 'gemini_groq' && groqKey)) {
      setBanner(
        els.generationProgress,
        'error',
        'Add a Gemini API key (or Groq key in dual mode) to run live quick refinements.'
      );
      return;
    }

    const activeConfig = {
      geminiKey,
      groqKey,
      providerMode: providerMode === 'gemini_groq' && groqKey ? 'gemini_groq' : 'gemini',
      geminiModel,
      groqModel,
      autoFallback: Boolean(els.autoFallbackModel.checked)
    };

    const prompt = [
      `Platform: ${FORMAT_CONFIG[fmt].label}`,
      `Language: ${els.languageSelect.value}`,
      `Instruction: ${instruction}`,
      'Return only the revised ready-to-use content without preamble.',
      '',
      'CURRENT DRAFT:',
      currentText
    ].join('\n');

    setProcessingLock(true);
    setBanner(els.generationProgress, 'info', `Refining ${FORMAT_CONFIG[fmt].label} (${mode})...`, true);

    try {
      const { text: updated } = await generateTextWithActiveProvider(
        activeConfig,
        prompt,
        (partial) => {
          appState.outputs[fmt] = partial;
          els[`${fmt}Output`].value = partial;
          updateCharCount(fmt);
        },
        (statusMsg) => {
          setBanner(els.generationProgress, 'info', statusMsg, true);
        }
      );
      appState.outputs[fmt] = updated;
      els[`${fmt}Output`].value = updated;
      updateCharCount(fmt);
      if (fmt === 'blog' && appState.blogPreviewOpen) {
        renderSafeMarkdown(els.blogPreview, updated);
      }
      setBanner(els.generationProgress, 'success', `Refined ${FORMAT_CONFIG[fmt].label} draft.`);
    } catch (err) {
      setBanner(els.generationProgress, 'error', err.message);
    } finally {
      setProcessingLock(false);
    }
  }

  // ---------- Zero-Key Sample Demo Mode ----------

  async function runSampleDemo() {
    if (appState.isProcessing) return;

    setBanner(els.mediaNotice, 'info', 'Loading sample demo...', true);
    try {
      const res = await fetch('./assets/sample-product.png');
      if (!res.ok) throw new Error('Could not load bundled sample image.');
      const blob = await res.blob();
      const sampleFile = new File([blob], 'sample-product.png', { type: 'image/png' });
      const items = await prepareImageFile(sampleFile);

      appState.media = items;
      appState.isDemo = true;
      updatePreview();

      els.contextInput.value = 'Kyoto Ceramic Pour-Over Dripper — Autumn Roast launch, link in bio';
      els.audienceInput.value = 'Specialty coffee lovers & home baristas';
      els.toneSelect.value = 'Warm storytelling';
      els.languageSelect.value = 'English';

      FORMATS.forEach((fmt) => {
        els[FORMAT_CONFIG[fmt].checkboxId].checked = true;
      });

      els.analysisSection.classList.remove('hidden');
      els.analysisBox.value = DEMO_ANALYSIS;
      setBanner(
        els.analysisStatus,
        'info',
        'Sample demo loaded (no API key used). Add your Gemini key to analyze your own photos or videos.'
      );

      els.outputSection.classList.remove('hidden');
      FORMATS.forEach((fmt) => {
        const text = DEMO_OUTPUTS[fmt] || '';
        appState.outputs[fmt] = text;
        els[`${fmt}Output`].value = text;
        updateCharCount(fmt);
      });

      if (appState.blogPreviewOpen) {
        renderSafeMarkdown(els.blogPreview, els.blogOutput.value);
      }

      switchTab('instagram');
      setBanner(els.mediaNotice, 'success', 'Demo loaded with 8 ready-to-edit platform formats.');
      setBanner(els.generationProgress, 'info', 'Demo mode active — paste a Gemini API key when ready to generate live AI copy.');
      els.outputSection.scrollIntoView({ behavior: 'smooth', block: 'start' });
    } catch (err) {
      setBanner(els.mediaNotice, 'error', err.message);
    }
  }

  // ---------- Exports & History ----------

  function triggerTextDownload(text, filename, mimeType = 'text/plain;charset=utf-8') {
    const blob = new Blob([text], { type: mimeType });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  }

  function exportAllMarkdown() {
    const sections = ['# MM Vision Pro Export', ''];
    const analysis = els.analysisBox.value.trim();
    if (analysis) {
      sections.push('## Visual Analysis', '', analysis, '');
    }
    FORMATS.forEach((fmt) => {
      const content = els[`${fmt}Output`].value.trim();
      if (content) {
        sections.push(`## ${FORMAT_CONFIG[fmt].label}`, '', content, '');
      }
    });
    triggerTextDownload(sections.join('\n'), 'mm-vision-pro-bundle.md', 'text/markdown;charset=utf-8');
  }

  function exportAllJson() {
    const payload = {
      exportedAt: new Date().toISOString(),
      context: els.contextInput.value.trim(),
      audience: els.audienceInput.value.trim(),
      tone: els.toneSelect.value,
      language: els.languageSelect.value,
      analysis: els.analysisBox.value.trim(),
      outputs: Object.fromEntries(
        FORMATS.map((fmt) => [fmt, els[`${fmt}Output`].value.trim()]).filter(([, val]) => Boolean(val))
      )
    };
    triggerTextDownload(JSON.stringify(payload, null, 2), 'mm-vision-pro-bundle.json', 'application/json;charset=utf-8');
  }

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

  // ---------- Tabs, Copy, Share, Clear ----------

  function switchTab(tabName) {
    if (!FORMAT_CONFIG[tabName]) return;
    appState.activeTab = tabName;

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
    triggerTextDownload(text, filename || 'content.txt');
  }

  function clearAll() {
    appState.media = [];
    appState.isDemo = false;
    els.fileInput.value = '';
    els.previewGrid.replaceChildren();
    els.mediaNotice.replaceChildren();
    els.generationProgress.replaceChildren();
    els.analysisStatus.replaceChildren();
    els.analysisBox.value = '';
    els.analysisSection.classList.add('hidden');
    els.outputSection.classList.add('hidden');

    FORMATS.forEach((fmt) => {
      appState.outputs[fmt] = '';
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

    els.tryDemoBtn.addEventListener('click', runSampleDemo);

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

    document.addEventListener('paste', (e) => {
      const files = Array.from(e.clipboardData?.files || []);
      if (files.some((f) => f.type.startsWith('image/') || f.type.startsWith('video/'))) {
        handleFiles(files);
      }
    });

    // Brand presets
    els.brandPresetSelect.addEventListener('change', () => applyBrandPreset(els.brandPresetSelect.value));
    els.savePresetBtn.addEventListener('click', saveBrandPreset);
    els.deletePresetBtn.addEventListener('click', deleteBrandPreset);

    // Format group quick toggles
    els.selectAllFormatsBtn.addEventListener('click', () => {
      FORMATS.forEach((fmt) => {
        els[FORMAT_CONFIG[fmt].checkboxId].checked = true;
      });
    });
    els.selectSocialFormatsBtn.addEventListener('click', () => {
      FORMATS.forEach((fmt) => {
        els[FORMAT_CONFIG[fmt].checkboxId].checked = SOCIAL_FORMATS.has(fmt);
      });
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
    els.autoFallbackModel.addEventListener('change', savePreferences);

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
    els.exportAllMdBtn.addEventListener('click', exportAllMarkdown);
    els.exportAllJsonBtn.addEventListener('click', exportAllJson);

    // Output tabs & quick refinements
    document.querySelectorAll('.tab').forEach((tab) => {
      tab.addEventListener('click', () => switchTab(tab.dataset.tab));
    });

    document.querySelectorAll('.refine-btn').forEach((btn) => {
      btn.addEventListener('click', () => refineActiveTab(btn.dataset.refine));
    });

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

    document.querySelectorAll('.action-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        const { action, target, title, filename } = btn.dataset;
        if (action === 'copy') copyFromElement(target, btn);
        else if (action === 'share') shareFromElement(target, title, btn);
        else if (action === 'download') downloadFromElement(target, filename);
      });
    });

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
    renderPresetOptions('');
    bindEvents();
    renderHistory();

    if ('serviceWorker' in navigator) {
      navigator.serviceWorker.register('sw.js').catch(() => {});
    }

    handleIncomingShareTarget();
  }

  document.addEventListener('DOMContentLoaded', init);
})();
