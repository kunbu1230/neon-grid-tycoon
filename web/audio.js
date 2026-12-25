/**
 * NEON GRID：超頻大亨 - Web Audio API 復古賽博 SFX 與雨夜環境音引擎 (v7.0)
 */
(function () {
  "use strict";

  const STORAGE_KEY = "neon_grid_audio_v1";
  const DEFAULT_SETTINGS = {
    sfxVolume: 0.7,
    sfxMuted: false,
    rainVolume: 0.35,
    rainMuted: false,
    bgmVolume: 0.48,
    bgmMuted: false,
    bgmTrackId: "every_day_is_night",
    bgmMode: "order",
  };

  // VA-11 Hall-A OST chapters mapped to YouTube 1XWI9VWhRZc (48 musical tracks)
  const BGM_TRACKS = [
    { id: "hopes_and_dreams", title: "Hopes and Dreams", start: 0, end: 47, category: "main", featured: false },
    { id: "a_neon_glow", title: "A Neon Glow Lights the Way", start: 47, end: 200, category: "main", featured: true },
    { id: "welcome_to_va11_halla", title: "Welcome to VA-11 HALL-A", start: 200, end: 388, category: "main", featured: true },
    { id: "every_day_is_night", title: "Every Day is Night", start: 388, end: 609, category: "main", featured: true },
    { id: "commencing_simulation", title: "Commencing Simulation", start: 609, end: 720, category: "main", featured: false },
    { id: "drive_me_wild", title: "Drive Me Wild", start: 720, end: 949, category: "main", featured: false },
    { id: "good_for_health", title: "Good for Health, Bad for Education", start: 949, end: 1144, category: "main", featured: true },
    { id: "who_was_i", title: "Who Was I?", start: 1144, end: 1224, category: "main", featured: false },
    { id: "troubling_news", title: "Troubling News", start: 1224, end: 1300, category: "main", featured: false },
    { id: "gaze_disaster", title: "A Gaze That Invited Disaster", start: 1300, end: 1524, category: "main", featured: false },
    { id: "friendly_conversation", title: "Friendly Conversation", start: 1524, end: 1659, category: "main", featured: true },
    { id: "youve_got_me", title: "You've Got Me", start: 1659, end: 1868, category: "main", featured: false },
    { id: "umemoto", title: "Umemoto", start: 1924, end: 2142, category: "main", featured: false },
    { id: "jc_eltons", title: "JC Elton's", start: 2142, end: 2247, category: "main", featured: false },
    { id: "streaming_chan", title: "Go! Go! Streaming-chan!", start: 2247, end: 2340, category: "main", featured: false },
    { id: "all_systems_go", title: "All Systems, Go!", start: 2340, end: 2561, category: "main", featured: false },
    { id: "where_do_i_go", title: "Where Do I Go From Here?", start: 2561, end: 2680, category: "main", featured: false },
    { id: "will_you_remember_me", title: "Will You Remember Me?", start: 2680, end: 2787, category: "main", featured: false },
    { id: "everything_will_be_okay", title: "Everything Will Be Okay", start: 2787, end: 2929, category: "main", featured: true },
    { id: "march_white_knights", title: "March of the White Knights", start: 2929, end: 3043, category: "main", featured: false },
    { id: "a_rene", title: "A. Rene", start: 3043, end: 3248, category: "main", featured: false },
    { id: "safe_haven", title: "Safe Haven", start: 3248, end: 3408, category: "main", featured: true },
    { id: "neo_avatar", title: "Neo Avatar", start: 3408, end: 3630, category: "main", featured: false },
    { id: "dwell_in_shadows", title: "Those Who Dwell in Shadows", start: 3630, end: 3825, category: "main", featured: false },
    { id: "nighttime_maneuvers", title: "Nighttime Maneuvers", start: 3825, end: 4072, category: "main", featured: true },
    { id: "star_pierces_darkness", title: "A Star Pierces the Darkness", start: 4072, end: 4212, category: "main", featured: false },
    { id: "your_love_is_a_drug", title: "Your Love is a Drug", start: 4322, end: 4502, category: "main", featured: true },
    { id: "through_the_storm", title: "Through the Storm, We Will Find a Way", start: 4502, end: 4710, category: "main", featured: false },
    { id: "synthestitch", title: "Synthestitch", start: 4710, end: 4992, category: "main", featured: true },
    { id: "snowfall", title: "Snowfall", start: 4992, end: 5162, category: "main", featured: true },
    { id: "answer_lies_within", title: "The Answer Lies Within", start: 5162, end: 5323, category: "main", featured: false },
    { id: "dawn_approaches", title: "Dawn Approaches", start: 5323, end: 5574, category: "main", featured: false },
    { id: "renewed_hope", title: "With Renewed Hope, We Continue Forward", start: 5574, end: 5753, category: "main", featured: false },
    { id: "last_call", title: "Last Call", start: 5753, end: 5886, category: "main", featured: false },
    { id: "reminiscence", title: "Reminiscence", start: 5886, end: 6042, category: "main", featured: false },
    { id: "believe_in_me", title: "Believe in Me Who Believes in You", start: 6042, end: 6322, category: "main", featured: false },
    { id: "final_result", title: "Final Result", start: 6322, end: 6392, category: "main", featured: false },
    { id: "until_we_meet_again", title: "Until We Meet Again", start: 6392, end: 6445, category: "main", featured: false },
    { id: "digital_drive", title: "Digital Drive", start: 6445, end: 6540, category: "main", featured: false },
    { id: "glitch_city", title: "Glitch City", start: 6540, end: 6687, category: "bonus", featured: true },
    { id: "shine_spark", title: "Shine Spark", start: 6687, end: 6988, category: "bonus", featured: false },
    { id: "snowfall_remix", title: "Snowfall (SenzaFine Remix)", start: 6988, end: 7136, category: "bonus", featured: false },
    { id: "base_of_titans", title: "Base of the Titans (Sage Remix)", start: 7136, end: 7233, category: "bonus", featured: false },
    { id: "truth", title: "Truth", start: 7233, end: 7372, category: "bonus", featured: false },
    { id: "lifebeat_of_lilim", title: "Lifebeat of Lilim", start: 7372, end: 7569, category: "bonus", featured: false },
    { id: "every_day_is_night_arrange", title: "Every Day is Night (FamilyJules Arrange)", start: 7569, end: 7797, category: "bonus", featured: false },
    { id: "your_love_is_a_drug_arrange", title: "Your Love is a Drug (insaneintherain Arrange)", start: 7797, end: 8087, category: "bonus", featured: false },
    { id: "lifebeat_instrumental", title: "Lifebeat of Lilim (Instrumental)", start: 8087, end: null, category: "bonus", featured: false },
  ];

  const VALID_BGM_MODES = ["order", "loop_one", "shuffle"];

  let settings = loadSettings();
  let ctx = null;
  let compressor = null;
  let sfxGain = null;
  let sfxRoomSend = null;
  let rainGain = null;
  let synthRainGain = null;
  let realRainBuffer = null;
  let realRainPromise = null;
  let realRainActive = false;
  let realRainTimer = null;
  let noiseBuffer = null;
  let whiteNoiseBuffer = null;

  // Kenney.nl CC0 1.0 curated SFX sample map (falls back to procedural synth recipes if not yet loaded)
  const SFX_SAMPLE_FILES = {
    ui_click: { url: "/assets/sfx/sfx_ui_click.mp3?v=1", gain: 0.48, rateJitter: 0.03 },
    tab_switch: { url: "/assets/sfx/sfx_tab_switch.mp3?v=1", gain: 0.45, rateJitter: 0.025 },
    tv_open: { url: "/assets/sfx/sfx_tv_open.mp3?v=1", gain: 0.56, rateJitter: 0.02 },
    comp_open: { url: "/assets/sfx/sfx_comp_open.mp3?v=1", gain: 0.56, rateJitter: 0.02 },
    diorama_open: { url: "/assets/sfx/sfx_diorama_open.mp3?v=1", gain: 0.58, rateJitter: 0.02 },
    device_close: { url: "/assets/sfx/sfx_device_close.mp3?v=1", gain: 0.52, rateJitter: 0.02 },
    deck_open: { url: "/assets/sfx/sfx_deck_open.mp3?v=1", gain: 0.62, rateJitter: 0.035 },
    deck_close: { url: "/assets/sfx/sfx_deck_close.mp3?v=1", gain: 0.62, rateJitter: 0.035 },
    calendar_flip: { url: "/assets/sfx/sfx_calendar_flip.mp3?v=1", gain: 0.64, rateJitter: 0.03 },
    buy_card: { url: "/assets/sfx/sfx_buy_card.mp3?v=1", gain: 0.68, rateJitter: 0.03 },
    refresh_shop: { url: "/assets/sfx/sfx_refresh_shop.mp3?v=1", gain: 0.62, rateJitter: 0.02 },
    build: { url: "/assets/sfx/sfx_build.mp3?v=1", gain: 0.68, rateJitter: 0.03 },
    upgrade: { url: "/assets/sfx/sfx_upgrade.mp3?v=1", gain: 0.70, rateJitter: 0.025 },
    tech_up: { url: "/assets/sfx/sfx_tech_up.mp3?v=1", gain: 0.68, rateJitter: 0.015 },
    play_counter: { url: "/assets/sfx/sfx_play_counter.mp3?v=1", gain: 0.72, rateJitter: 0.02 },
    play_overclock: { url: "/assets/sfx/sfx_play_overclock.mp3?v=1", gain: 0.68, rateJitter: 0.02 },
    error: { url: "/assets/sfx/sfx_error.mp3?v=1", gain: 0.58, rateJitter: 0.015 },
  };
  const sfxBuffers = Object.create(null);
  const sfxPromises = Object.create(null);
  let sfxPreloadStarted = false;

  let rainStarted = false;
  let rainState = { active: false, device: "room", mood: "ops" };
  let lastHoverAt = 0;
  let thunderTimer = null;
  let dropletTimer = null;

  // Chapter-based HTML5 <audio> BGM state
  let bgmEl = null;
  let bgmInfo = { available: false, url: null, filename: null, sizeMb: 0, folder: "", cloudMode: false };
  let bgmTrackIndex = resolveTrackIndex(settings.bgmTrackId);
  let bgmUserPaused = false;
  let bgmUnlocked = false;
  let bgmSeeking = false;
  let bgmError = "";
  let bgmLastNotifyAt = 0;
  let bgmFadeRaf = null;
  const bgmListeners = new Set();

  function resolveTrackIndex(indexOrId) {
    if (typeof indexOrId === "number" && Number.isFinite(indexOrId)) {
      const idx = Math.floor(indexOrId);
      if (idx >= 0 && idx < BGM_TRACKS.length) return idx;
    }
    if (typeof indexOrId === "string") {
      const found = BGM_TRACKS.findIndex((tr) => tr.id === indexOrId);
      if (found >= 0) return found;
    }
    const fallback = BGM_TRACKS.findIndex((tr) => tr.id === "every_day_is_night");
    return fallback >= 0 ? fallback : 0;
  }

  function clamp01(v) {
    const n = Number(v);
    if (!Number.isFinite(n)) return 0;
    return Math.max(0, Math.min(1, n));
  }

  function loadSettings() {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (!raw) return { ...DEFAULT_SETTINGS };
      const parsed = JSON.parse(raw);
      return {
        sfxVolume: parsed.sfxVolume !== undefined ? clamp01(parsed.sfxVolume) : DEFAULT_SETTINGS.sfxVolume,
        sfxMuted: Boolean(parsed.sfxMuted),
        rainVolume: parsed.rainVolume !== undefined ? clamp01(parsed.rainVolume) : DEFAULT_SETTINGS.rainVolume,
        rainMuted: Boolean(parsed.rainMuted),
        bgmVolume: parsed.bgmVolume !== undefined ? clamp01(parsed.bgmVolume) : DEFAULT_SETTINGS.bgmVolume,
        bgmMuted: Boolean(parsed.bgmMuted),
        bgmTrackId: typeof parsed.bgmTrackId === "string" ? parsed.bgmTrackId : DEFAULT_SETTINGS.bgmTrackId,
        bgmMode: ["order", "loop_one", "shuffle"].includes(parsed.bgmMode) ? parsed.bgmMode : DEFAULT_SETTINGS.bgmMode,
      };
    } catch {
      return { ...DEFAULT_SETTINGS };
    }
  }

  function saveSettings() {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(settings));
    } catch {
      // ignore storage failures in restricted contexts
    }
  }

  function ensureContext() {
    if (ctx) return ctx;
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return null;

    ctx = new AudioCtx();
    compressor = ctx.createDynamicsCompressor();
    compressor.threshold.value = -14;
    compressor.knee.value = 18;
    compressor.ratio.value = 6;
    compressor.attack.value = 0.004;
    compressor.release.value = 0.16;
    compressor.connect(ctx.destination);

    sfxGain = ctx.createGain();
    sfxGain.gain.value = settings.sfxMuted ? 0 : settings.sfxVolume;
    sfxGain.connect(compressor);

    // Subtle dark-office stereo room ambience send (wet path)
    try {
      const convolver = ctx.createConvolver();
      convolver.buffer = createRoomImpulse(ctx, 0.28);
      sfxRoomSend = ctx.createGain();
      sfxRoomSend.gain.value = 0.16;
      sfxGain.connect(convolver);
      convolver.connect(sfxRoomSend);
      sfxRoomSend.connect(compressor);
    } catch {
      sfxRoomSend = null;
    }

    rainGain = ctx.createGain();
    rainGain.gain.value = 0;
    rainGain.connect(compressor);

    synthRainGain = ctx.createGain();
    synthRainGain.gain.value = 1;
    synthRainGain.connect(rainGain);

    noiseBuffer = createPinkNoiseBuffer(ctx, 4.0);
    whiteNoiseBuffer = createWhiteNoiseBuffer(ctx, 1.5);
    preloadSfxSamples();
    return ctx;
  }

  function createWhiteNoiseBuffer(audioCtx, seconds) {
    const sr = audioCtx.sampleRate;
    const length = Math.floor(sr * seconds);
    const buffer = audioCtx.createBuffer(1, length, sr);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    return buffer;
  }

  function createRoomImpulse(audioCtx, duration) {
    const sr = audioCtx.sampleRate;
    const length = Math.max(1, Math.floor(sr * duration));
    const buffer = audioCtx.createBuffer(2, length, sr);
    for (let ch = 0; ch < 2; ch++) {
      const data = buffer.getChannelData(ch);
      let lp = 0;
      for (let i = 0; i < length; i++) {
        const progress = i / length;
        const env = Math.pow(1 - progress, 3.2);
        const white = (Math.random() * 2 - 1) * env;
        // One-pole lowpass smoothing for a warm, small dark-office reflection
        lp += 0.28 * (white - lp);
        data[i] = lp * 0.9;
      }
    }
    return buffer;
  }

  function createPinkNoiseBuffer(audioCtx, seconds) {
    const sr = audioCtx.sampleRate;
    const length = Math.floor(sr * seconds);
    const buffer = audioCtx.createBuffer(1, length, sr);
    const data = buffer.getChannelData(0);

    // Paul Kellet pink-noise approximation with cross-fade wrap for seamless looping
    let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;
    for (let i = 0; i < length; i++) {
      const white = Math.random() * 2 - 1;
      b0 = 0.99886 * b0 + white * 0.0555179;
      b1 = 0.99332 * b1 + white * 0.0750759;
      b2 = 0.96900 * b2 + white * 0.1538520;
      b3 = 0.86650 * b3 + white * 0.3104856;
      b4 = 0.55000 * b4 + white * 0.5329522;
      b5 = -0.7616 * b5 - white * 0.0168980;
      const pink = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362) * 0.055;
      b6 = white * 0.115926;
      data[i] = Math.max(-0.95, Math.min(0.95, pink));
    }

    const fadeSamples = Math.min(Math.floor(sr * 0.12), Math.floor(length / 4));
    for (let i = 0; i < fadeSamples; i++) {
      const t = i / fadeSamples;
      const endIdx = length - fadeSamples + i;
      const blended = data[endIdx] * (1 - t) + data[i] * t;
      data[i] = blended;
      data[endIdx] = blended;
    }
    return buffer;
  }

  function unlock() {
    bgmUnlocked = true;
    const c = ensureContext();
    if (c) {
      if (c.state === "suspended") {
        c.resume().then(() => {
          startRainBedIfNeeded();
          applyRainTargetGain();
          scheduleDropletLoop();
        }).catch(() => {});
      } else {
        startRainBedIfNeeded();
        applyRainTargetGain();
        scheduleDropletLoop();
      }
    }
    if (bgmInfo.available && !bgmUserPaused && !settings.bgmMuted && (!bgmEl || bgmEl.paused)) {
      playTrack(bgmTrackIndex);
    }
    return Boolean(c);
  }

  function loadRealRainBuffer() {
    if (realRainBuffer) return Promise.resolve(realRainBuffer);
    if (realRainPromise) return realRainPromise;
    if (!ensureContext()) return Promise.resolve(null);
    realRainPromise = fetch("/assets/sfx/rain_loop.mp3?v=1", { cache: "force-cache" })
      .then((res) => (res.ok ? res.arrayBuffer() : null))
      .then((buf) => (buf && ctx ? ctx.decodeAudioData(buf) : null))
      .then((decoded) => {
        realRainBuffer = decoded || null;
        return realRainBuffer;
      })
      .catch(() => {
        realRainPromise = null;
        return null;
      });
    return realRainPromise;
  }

  function startRealRainLoop() {
    if (realRainActive || !ctx || !realRainBuffer || !rainGain) return;
    realRainActive = true;

    // 淡出合成備援雨聲並停用假滴水聲
    if (synthRainGain) {
      synthRainGain.gain.setTargetAtTime(0.0001, ctx.currentTime, 0.35);
    }
    if (dropletTimer) {
      clearTimeout(dropletTimer);
      dropletTimer = null;
    }
    applyRainTargetGain();

    const trim = 0.06;
    const xfade = 1.6;
    const usable = Math.max(4.0, realRainBuffer.duration - trim * 2);
    const step = Math.max(2.0, usable - xfade);
    let nextStartAt = ctx.currentTime + 0.02;

    function scheduleSegment(startAt) {
      if (!realRainActive || !ctx || !realRainBuffer || !rainGain) return;
      const src = ctx.createBufferSource();
      src.buffer = realRainBuffer;
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, startAt);
      g.gain.linearRampToValueAtTime(1.0, startAt + xfade);
      g.gain.setValueAtTime(1.0, startAt + step);
      g.gain.linearRampToValueAtTime(0.0001, startAt + step + xfade);
      src.connect(g);
      g.connect(rainGain);
      src.start(startAt, trim, usable);
      src.stop(startAt + step + xfade + 0.05);
    }

    scheduleSegment(nextStartAt);
    nextStartAt += step;

    function tickSchedule() {
      if (!realRainActive || !ctx) return;
      while (nextStartAt < ctx.currentTime + 2.5) {
        scheduleSegment(nextStartAt);
        nextStartAt += step;
      }
      realRainTimer = setTimeout(tickSchedule, 750);
    }
    realRainTimer = setTimeout(tickSchedule, 750);
  }

  function startRainBedIfNeeded() {
    if (rainStarted || !ctx || !noiseBuffer || !rainGain) return;
    rainStarted = true;

    const synthDest = synthRainGain || rainGain;

    // 1. Soft muffled drizzle outside office glass (fallback until real rain_loop.mp3 loads)
    const srcLow = ctx.createBufferSource();
    srcLow.buffer = noiseBuffer;
    srcLow.loop = true;
    const hp = ctx.createBiquadFilter();
    hp.type = "highpass";
    hp.frequency.value = 140;
    hp.Q.value = 0.5;
    const lp = ctx.createBiquadFilter();
    lp.type = "lowpass";
    lp.frequency.value = 420;
    lp.Q.value = 0.5;
    const lowMix = ctx.createGain();
    lowMix.gain.value = 0.28;
    srcLow.connect(hp);
    hp.connect(lp);
    lp.connect(lowMix);
    lowMix.connect(synthDest);
    srcLow.start();

    // 2. Delicate soft mist shimmer
    const srcHigh = ctx.createBufferSource();
    srcHigh.buffer = noiseBuffer;
    srcHigh.loop = true;
    const bp = ctx.createBiquadFilter();
    bp.type = "bandpass";
    bp.frequency.value = 1650;
    bp.Q.value = 0.9;
    const highMix = ctx.createGain();
    highMix.gain.value = 0.075;
    srcHigh.connect(bp);
    bp.connect(highMix);
    highMix.connect(synthDest);
    srcHigh.start(0, 1.3);

    scheduleDropletLoop();

    // 3. 嘗試載入真實錄音窗雨循環並平滑切換
    loadRealRainBuffer().then((buf) => {
      if (buf) startRealRainLoop();
    });
  }

  function applySfxGain() {
    if (!ctx || !sfxGain) return;
    const target = settings.sfxMuted ? 0 : settings.sfxVolume;
    sfxGain.gain.setTargetAtTime(target, ctx.currentTime, 0.02);
  }

  function applyRainTargetGain() {
    if (!ctx || !rainGain) return;
    let target = 0;
    if (rainState.active && !settings.rainMuted && settings.rainVolume > 0) {
      const deviceScale = rainState.device === "room" ? 1.0 : 0.55;
      const moodScale = rainState.mood === "gold" ? 1.12 : 1.0;
      const baseScale = realRainActive ? 0.18 : 0.22;
      target = settings.rainVolume * baseScale * deviceScale * moodScale;
    }
    rainGain.gain.setTargetAtTime(target, ctx.currentTime, 0.35);
  }

  function scheduleDropletLoop() {
    if (dropletTimer) {
      clearTimeout(dropletTimer);
      dropletTimer = null;
    }
    if (realRainActive || !rainState.active || settings.rainMuted || settings.rainVolume <= 0) {
      return;
    }
    const delayMs =
      rainState.mood === "gold"
        ? 130 + Math.random() * 320
        : 180 + Math.random() * 480;
    dropletTimer = setTimeout(() => {
      if (
        !document.hidden &&
        rainState.active &&
        !settings.rainMuted &&
        ctx &&
        ctx.state === "running"
      ) {
        playRainDroplet();
      }
      scheduleDropletLoop();
    }, delayMs);
  }

  function playRainDroplet() {
    if (!ctx || !whiteNoiseBuffer || !rainGain) return;
    const t = ctx.currentTime;
    const dur = 0.01 + Math.random() * 0.01;
    const src = ctx.createBufferSource();
    src.buffer = whiteNoiseBuffer;

    const bp = ctx.createBiquadFilter();
    bp.type = "bandpass";
    bp.frequency.setValueAtTime(1900 + Math.random() * 2400, t);
    bp.Q.value = 4.5;

    const g = ctx.createGain();
    const peak = 0.035 + Math.random() * 0.05;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(peak, t + 0.002);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);

    src.connect(bp);
    bp.connect(g);
    g.connect(rainGain);
    const maxOffset = Math.max(0.01, whiteNoiseBuffer.duration - dur - 0.05);
    src.start(t, Math.random() * maxOffset, dur + 0.01);

    // Subtle tiny water-plink resonance ~35% of the time
    if (Math.random() < 0.35) {
      const pDur = 0.022;
      const pFreq = 1400 + Math.random() * 1200;
      const osc = ctx.createOscillator();
      osc.type = "sine";
      osc.frequency.setValueAtTime(pFreq, t);
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, pFreq * 0.82), t + pDur);

      const og = ctx.createGain();
      const oPeak = 0.018 + Math.random() * 0.017;
      og.gain.setValueAtTime(0.0001, t);
      og.gain.linearRampToValueAtTime(oPeak, t + 0.002);
      og.gain.exponentialRampToValueAtTime(0.0001, t + pDur);

      osc.connect(og);
      og.connect(rainGain);
      osc.start(t);
      osc.stop(t + pDur + 0.01);
    }
  }

  function scheduleThunderLoop() {
    if (thunderTimer) {
      clearTimeout(thunderTimer);
      thunderTimer = null;
    }
    if (!rainState.active || rainState.mood !== "gold" || settings.rainMuted || settings.rainVolume <= 0) {
      return;
    }
    const delayMs = 14000 + Math.random() * 14000;
    thunderTimer = setTimeout(() => {
      if (rainState.active && rainState.mood === "gold" && !settings.rainMuted && ctx && ctx.state === "running") {
        playDistantThunder();
      }
      scheduleThunderLoop();
    }, delayMs);
  }

  function playDistantThunder() {
    if (!ctx || !noiseBuffer || !rainGain) return;
    const t = ctx.currentTime;
    const src = ctx.createBufferSource();
    src.buffer = noiseBuffer;
    const lp = ctx.createBiquadFilter();
    lp.type = "lowpass";
    lp.frequency.setValueAtTime(190, t);
    lp.frequency.exponentialRampToValueAtTime(75, t + 2.2);

    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(0.15 * settings.rainVolume, t + 0.25);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 2.4);

    src.connect(lp);
    lp.connect(g);
    g.connect(compressor);
    src.start(t, Math.random() * 1.5, 2.5);
  }

  // Tone / FM / metallic bell / noise synthesis helpers
  function jitter(base, pct = 0.03) {
    return base * (1 + (Math.random() * 2 - 1) * pct);
  }

  function tone(opts) {
    const t = ctx.currentTime + (opts.delay || 0);
    const dur = Math.max(0.01, opts.dur || 0.1);
    const atk = opts.attack || 0.006;
    const osc = ctx.createOscillator();
    osc.type = opts.type || "triangle";
    osc.frequency.setValueAtTime(Math.max(20, opts.freq || 440), t);
    if (opts.detune) {
      osc.detune.setValueAtTime(opts.detune, t);
    }
    if (opts.freqEnd) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, opts.freqEnd), t + dur);
    }

    let tail = osc;
    if (opts.filterFreq) {
      const flt = ctx.createBiquadFilter();
      flt.type = opts.filterType || "lowpass";
      flt.frequency.setValueAtTime(Math.max(40, opts.filterFreq), t);
      if (opts.q !== undefined) {
        flt.Q.value = opts.q;
      }
      if (opts.filterEnd) {
        flt.frequency.exponentialRampToValueAtTime(Math.max(40, opts.filterEnd), t + dur);
      }
      osc.connect(flt);
      tail = flt;
    }

    const g = ctx.createGain();
    const vol = Math.max(0.001, opts.gain || 0.2);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(vol, t + Math.min(atk, dur * 0.4));
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);

    tail.connect(g);
    g.connect(sfxGain);
    osc.start(t);
    osc.stop(t + dur + 0.025);
  }

  function fmTone(opts) {
    const t = ctx.currentTime + (opts.delay || 0);
    const dur = Math.max(0.015, opts.dur || 0.14);
    const atk = opts.attack || 0.004;

    const carrier = ctx.createOscillator();
    carrier.type = opts.type || "sine";
    const baseFreq = Math.max(20, opts.freq || 440);
    carrier.frequency.setValueAtTime(baseFreq, t);
    if (opts.detune) {
      carrier.detune.setValueAtTime(opts.detune, t);
    }
    if (opts.freqEnd) {
      carrier.frequency.exponentialRampToValueAtTime(Math.max(20, opts.freqEnd), t + dur);
    }

    const mod = ctx.createOscillator();
    mod.type = opts.modType || "sine";
    mod.frequency.setValueAtTime(Math.max(10, opts.modFreq || baseFreq * 2), t);

    const modGain = ctx.createGain();
    const modIndex = Math.max(0.1, opts.modIndex || 120);
    const modDecay = Math.max(0.015, opts.modDecay || dur * 0.7);
    modGain.gain.setValueAtTime(modIndex, t);
    modGain.gain.exponentialRampToValueAtTime(0.01, t + modDecay);

    mod.connect(modGain);
    modGain.connect(carrier.frequency);

    let tail = carrier;
    if (opts.filterFreq) {
      const flt = ctx.createBiquadFilter();
      flt.type = opts.filterType || "lowpass";
      flt.frequency.setValueAtTime(Math.max(40, opts.filterFreq), t);
      if (opts.q !== undefined) {
        flt.Q.value = opts.q;
      }
      if (opts.filterEnd) {
        flt.frequency.exponentialRampToValueAtTime(Math.max(40, opts.filterEnd), t + dur);
      }
      carrier.connect(flt);
      tail = flt;
    }

    const g = ctx.createGain();
    const vol = Math.max(0.001, opts.gain || 0.16);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(vol, t + Math.min(atk, dur * 0.35));
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);

    tail.connect(g);
    g.connect(sfxGain);
    carrier.start(t);
    mod.start(t);
    carrier.stop(t + dur + 0.03);
    mod.stop(t + dur + 0.03);
  }

  function bellStrike(baseFreq, opts) {
    const o = opts || {};
    const delay = o.delay || 0;
    const dur = Math.max(0.06, o.dur || 0.42);
    const masterGain = Math.max(0.001, o.gain || 0.22);

    const ratios = [1.0, 1.495, 2.04, 2.756, 3.48, 4.21];
    const weights = [0.55, 0.3, 0.24, 0.16, 0.1, 0.07];
    const decMult = [1.0, 0.72, 0.56, 0.4, 0.28, 0.2];

    for (let i = 0; i < ratios.length; i++) {
      tone({
        type: "sine",
        freq: Math.max(20, baseFreq * ratios[i]),
        delay,
        dur: Math.max(0.03, dur * decMult[i]),
        attack: 0.0015,
        gain: masterGain * weights[i],
      });
    }

    // Metallic striker click transient
    noiseBurst({
      color: "white",
      delay,
      dur: 0.014,
      attack: 0.001,
      filterType: "highpass",
      filterFreq: 4800,
      q: 1.0,
      gain: masterGain * 0.42,
    });
  }

  function noiseBurst(opts) {
    const buf = opts.color === "white" ? whiteNoiseBuffer : noiseBuffer;
    if (!buf) return;
    const t = ctx.currentTime + (opts.delay || 0);
    const dur = Math.max(0.008, opts.dur || 0.08);
    const src = ctx.createBufferSource();
    src.buffer = buf;

    const flt = ctx.createBiquadFilter();
    flt.type = opts.filterType || "bandpass";
    flt.frequency.setValueAtTime(Math.max(40, opts.filterFreq || 1400), t);
    if (opts.filterEnd) {
      flt.frequency.exponentialRampToValueAtTime(Math.max(60, opts.filterEnd), t + dur);
    }
    flt.Q.value = opts.q !== undefined ? opts.q : 1.2;

    const g = ctx.createGain();
    const vol = Math.max(0.001, opts.gain || 0.16);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(vol, t + Math.min(opts.attack || 0.004, dur * 0.35));
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);

    src.connect(flt);
    flt.connect(g);
    g.connect(sfxGain);
    const maxOffset = Math.max(0.01, buf.duration - dur - 0.05);
    src.start(t, Math.random() * maxOffset, dur + 0.025);
  }

  const SFX_RECIPES = {
    tv_open() {
      // CRT degauss low hum (beating dual sawtooth)
      tone({ type: "sawtooth", freq: 58, freqEnd: 52, dur: 0.24, gain: 0.14, attack: 0.018, filterType: "lowpass", filterFreq: 260, filterEnd: 140 });
      tone({ type: "sawtooth", freq: 116, freqEnd: 108, detune: 9, dur: 0.22, gain: 0.08, attack: 0.02, filterType: "lowpass", filterFreq: 280 });
      // Subtle high CRT flyback chirp
      tone({ type: "sine", freq: 5600, freqEnd: 2400, dur: 0.16, gain: 0.045, attack: 0.008 });
      // Crisp static snap
      noiseBurst({ color: "white", dur: 0.065, filterType: "bandpass", filterFreq: 3400, filterEnd: 950, q: 1.4, gain: 0.2 });
    },
    comp_open() {
      // Mechanical power switch click + low thock
      noiseBurst({ color: "white", dur: 0.018, attack: 0.001, filterType: "bandpass", filterFreq: 3200, q: 2.0, gain: 0.18 });
      tone({ type: "triangle", freq: 180, freqEnd: 90, dur: 0.04, gain: 0.16, attack: 0.002 });
      // Quick relay / floppy micro-tick
      noiseBurst({ color: "white", delay: 0.045, dur: 0.014, attack: 0.001, filterType: "bandpass", filterFreq: 2600, q: 2.6, gain: 0.1 });
      // Warm retro FM workstation boot chord
      fmTone({ type: "sine", freq: 523.25, modFreq: 1046.5, modIndex: 140, modDecay: 0.08, delay: 0.07, dur: 0.16, gain: 0.14 });
      fmTone({ type: "sine", freq: 659.25, modFreq: 1318.5, modIndex: 120, modDecay: 0.09, delay: 0.125, dur: 0.19, gain: 0.13 });
      fmTone({ type: "sine", freq: 1046.5, modFreq: 2093, modIndex: 100, modDecay: 0.12, delay: 0.175, dur: 0.24, gain: 0.1 });
    },
    diorama_open() {
      // Detuned shimmering holographic glass chord
      tone({ type: "sine", freq: 220, freqEnd: 440, detune: -7, dur: 0.28, gain: 0.1, attack: 0.025 });
      tone({ type: "sine", freq: 220, freqEnd: 440, detune: 7, dur: 0.28, gain: 0.1, attack: 0.025 });
      tone({ type: "triangle", freq: 330, freqEnd: 660, detune: -6, dur: 0.25, delay: 0.035, gain: 0.07, attack: 0.025, filterFreq: 2600 });
      tone({ type: "triangle", freq: 330, freqEnd: 660, detune: 6, dur: 0.25, delay: 0.035, gain: 0.07, attack: 0.025, filterFreq: 2600 });
      // Airy holo projection sweep
      noiseBurst({ color: "white", dur: 0.24, attack: 0.03, filterType: "bandpass", filterFreq: 2200, filterEnd: 5200, q: 2.2, gain: 0.06 });
    },
    device_close() {
      // Tactile switch-off clack + soft downward filtered tone
      noiseBurst({ color: "white", dur: 0.032, attack: 0.001, filterType: "bandpass", filterFreq: 1800, filterEnd: 600, q: 1.5, gain: 0.14 });
      tone({ type: "triangle", freq: 360, freqEnd: 135, dur: 0.095, gain: 0.15, filterFreq: 1300, filterEnd: 420 });
    },
    tab_switch() {
      // Mechanical keycap click + pitch-jittered body
      noiseBurst({ color: "white", dur: 0.014, attack: 0.001, filterType: "bandpass", filterFreq: jitter(4200, 0.05), q: 2.2, gain: 0.11 });
      tone({ type: "triangle", freq: jitter(520, 0.04), freqEnd: 740, dur: 0.038, gain: 0.095, attack: 0.002, filterFreq: 2400 });
    },
    ui_click() {
      // Crisp two-part tactile button click
      noiseBurst({ color: "white", dur: 0.012, attack: 0.001, filterType: "bandpass", filterFreq: jitter(3400, 0.05), q: 2.1, gain: 0.11 });
      tone({ type: "sine", freq: jitter(480, 0.04), freqEnd: 320, dur: 0.032, gain: 0.11, attack: 0.002 });
    },
    hover_subtle() {
      const now = performance.now();
      if (now - lastHoverAt < 75) return;
      lastHoverAt = now;
      noiseBurst({ color: "white", dur: 0.01, attack: 0.001, filterType: "bandpass", filterFreq: 3800, q: 2.4, gain: 0.028 });
      tone({ type: "sine", freq: jitter(820, 0.05), dur: 0.022, gain: 0.024, attack: 0.002 });
    },
    deck_open() {
      // 3-step rapid card-riffle fan
      noiseBurst({ color: "white", delay: 0.0, dur: 0.035, filterType: "bandpass", filterFreq: 1400, filterEnd: 2400, q: 1.5, gain: 0.13 });
      noiseBurst({ color: "white", delay: 0.028, dur: 0.038, filterType: "bandpass", filterFreq: 1900, filterEnd: 2900, q: 1.5, gain: 0.14 });
      noiseBurst({ color: "white", delay: 0.058, dur: 0.045, filterType: "bandpass", filterFreq: 2400, filterEnd: 3400, q: 1.4, gain: 0.15 });
      tone({ type: "sine", freq: 290, freqEnd: 460, dur: 0.09, delay: 0.02, gain: 0.055 });
    },
    deck_close() {
      // 2-step quick card stack slap
      noiseBurst({ color: "white", delay: 0.0, dur: 0.036, filterType: "bandpass", filterFreq: 2400, filterEnd: 1300, q: 1.4, gain: 0.13 });
      noiseBurst({ color: "white", delay: 0.034, dur: 0.042, filterType: "bandpass", filterFreq: 1600, filterEnd: 900, q: 1.3, gain: 0.14 });
      tone({ type: "sine", freq: 150, freqEnd: 75, dur: 0.055, delay: 0.03, gain: 0.15 });
    },
    buy_card() {
      // Stage 1: "Ka-" mechanical key press, spring knock & drawer rail zip
      noiseBurst({ color: "white", delay: 0.0, dur: 0.022, attack: 0.001, filterType: "bandpass", filterFreq: 3600, q: 2.2, gain: 0.24 });
      tone({ type: "triangle", freq: 240, freqEnd: 92, delay: 0.0, dur: 0.042, attack: 0.002, gain: 0.22 });
      noiseBurst({ color: "white", delay: 0.018, dur: 0.048, attack: 0.002, filterType: "bandpass", filterFreq: 1600, filterEnd: 4400, q: 3.0, gain: 0.14 });

      // Stage 2: Drawer stop bump + brass cash register bell "-Ching!"
      tone({ type: "sine", freq: 145, freqEnd: 62, delay: 0.056, dur: 0.055, attack: 0.002, gain: 0.16 });
      bellStrike(jitter(2349, 0.015), { delay: 0.062, dur: 0.48, gain: 0.25 });

      // Stage 3: Subtle coin / credit chip settle clinks
      const clinks = [
        { delay: 0.098, freq: jitter(4620, 0.04), gain: 0.042 },
        { delay: 0.138, freq: jitter(5840, 0.04), gain: 0.034 },
        { delay: 0.18, freq: jitter(5120, 0.04), gain: 0.028 },
      ];
      for (const c of clinks) {
        tone({ type: "sine", freq: c.freq, delay: c.delay, dur: 0.065, attack: 0.0015, gain: c.gain });
        tone({ type: "sine", freq: c.freq + 22, delay: c.delay, dur: 0.065, attack: 0.0015, gain: c.gain * 0.65 });
      }
    },
    refresh_shop() {
      // 4-tick mechanical reel clicks + crisp latch FM ping
      [0, 0.038, 0.078, 0.122].forEach((d, idx) => {
        noiseBurst({
          color: "white",
          delay: d,
          dur: 0.022,
          attack: 0.001,
          filterType: "bandpass",
          filterFreq: 1700 + idx * 420,
          q: 2.3,
          gain: 0.12 + idx * 0.012,
        });
      });
      fmTone({ type: "sine", freq: 1320, modFreq: 2640, modIndex: 180, modDecay: 0.05, delay: 0.145, dur: 0.12, gain: 0.1 });
    },
    play_counter() {
      // Crystalline FM shield-lock chord with detune shimmer + bell accent
      [440, 659.25, 880, 1318.5].forEach((f, idx) => {
        const d = idx * 0.042;
        fmTone({
          type: "sine",
          freq: f,
          modFreq: f * 2,
          modIndex: 160,
          modDecay: 0.09,
          detune: idx % 2 === 0 ? -4 : 4,
          delay: d,
          dur: 0.24,
          gain: 0.1,
        });
      });
      bellStrike(1760, { delay: 0.13, dur: 0.24, gain: 0.09 });
    },
    play_overclock() {
      // Heavy sub-bass turbine surge
      tone({ type: "sawtooth", freq: 95, freqEnd: 340, dur: 0.28, gain: 0.16, attack: 0.012, filterType: "lowpass", filterFreq: 520, filterEnd: 2900, q: 1.8 });
      // Two electric arc crackles
      noiseBurst({ color: "white", delay: 0.06, dur: 0.04, attack: 0.001, filterType: "highpass", filterFreq: 3200, q: 1.2, gain: 0.15 });
      noiseBurst({ color: "white", delay: 0.135, dur: 0.055, attack: 0.001, filterType: "highpass", filterFreq: 3600, q: 1.4, gain: 0.14 });
      // Bright FM surge ping
      fmTone({ type: "sine", freq: 1174, modFreq: 2348, modIndex: 320, modDecay: 0.11, delay: 0.17, dur: 0.22, gain: 0.13 });
    },
    build() {
      // Heavy industrial hydraulic thump
      tone({ type: "sine", freq: 140, freqEnd: 48, dur: 0.16, attack: 0.003, gain: 0.26 });
      // Pneumatic air hiss
      noiseBurst({ color: "white", delay: 0.012, dur: 0.11, attack: 0.004, filterType: "bandpass", filterFreq: 2600, filterEnd: 1100, q: 1.3, gain: 0.14 });
      // Metallic rivet clamp
      fmTone({ type: "triangle", freq: 392, modFreq: 784, modIndex: 180, modDecay: 0.06, delay: 0.075, dur: 0.11, gain: 0.13 });
      bellStrike(1180, { delay: 0.082, dur: 0.16, gain: 0.09 });
    },
    upgrade() {
      // Mechanical ratchet click
      noiseBurst({ color: "white", dur: 0.018, attack: 0.001, filterType: "bandpass", filterFreq: 2900, q: 2.2, gain: 0.14 });
      // Ascending FM power-up triad
      fmTone({ type: "sine", freq: 392, modFreq: 784, modIndex: 160, modDecay: 0.07, delay: 0.02, dur: 0.13, gain: 0.14 });
      fmTone({ type: "sine", freq: 587.33, modFreq: 1174.66, modIndex: 180, modDecay: 0.08, delay: 0.085, dur: 0.16, gain: 0.14 });
      fmTone({ type: "sine", freq: 783.99, modFreq: 1567.98, modIndex: 190, modDecay: 0.1, delay: 0.15, dur: 0.22, gain: 0.13 });
      // Metallic overtone shimmer
      bellStrike(1568, { delay: 0.155, dur: 0.22, gain: 0.07 });
    },
    tech_up() {
      // Retro-futuristic FM breakthrough arpeggio with detuned chorus
      [523.25, 659.25, 783.99, 1046.5, 1318.5].forEach((f, idx) => {
        const d = idx * 0.055;
        fmTone({ type: "sine", freq: f, modFreq: f * 2, modIndex: 170, modDecay: 0.1, detune: -5, delay: d, dur: 0.22, gain: 0.085 });
        tone({ type: "triangle", freq: f, detune: 5, delay: d, dur: 0.2, gain: 0.06, filterFreq: 3600 });
      });
      bellStrike(2093, { delay: 0.22, dur: 0.34, gain: 0.11 });
    },
    calendar_flip() {
      // Stage 1: Split-flap release snap + woody knock
      noiseBurst({ color: "white", delay: 0.0, dur: 0.02, attack: 0.001, filterType: "bandpass", filterFreq: 2400, q: 1.9, gain: 0.18 });
      tone({ type: "triangle", freq: 175, freqEnd: 85, delay: 0.0, dur: 0.045, attack: 0.002, gain: 0.18 });
      // Stage 2: Louder card slap + resonant body
      noiseBurst({ color: "white", delay: 0.085, dur: 0.026, attack: 0.001, filterType: "bandpass", filterFreq: 3100, q: 1.8, gain: 0.24 });
      tone({ type: "triangle", freq: 230, freqEnd: 105, delay: 0.085, dur: 0.055, attack: 0.002, gain: 0.22 });
    },
    gold_alert() {
      // Tense two-pulse detuned cyber klaxon
      [0, 0.22].forEach((d) => {
        tone({ type: "sawtooth", freq: 235, freqEnd: 165, detune: -8, delay: d, dur: 0.18, gain: 0.11, filterType: "bandpass", filterFreq: 1400, filterEnd: 680, q: 2.2 });
        tone({ type: "sawtooth", freq: 235, freqEnd: 165, detune: 8, delay: d, dur: 0.18, gain: 0.11, filterType: "bandpass", filterFreq: 1400, filterEnd: 680, q: 2.2 });
      });
    },
    error() {
      // Dead-switch click + muffled double FM buzz
      noiseBurst({ color: "white", dur: 0.014, attack: 0.001, filterType: "lowpass", filterFreq: 1200, gain: 0.12 });
      fmTone({ type: "sawtooth", freq: 195, freqEnd: 168, modFreq: 78, modIndex: 120, modDecay: 0.07, dur: 0.085, gain: 0.12, filterFreq: 760 });
      fmTone({ type: "sawtooth", freq: 145, freqEnd: 118, modFreq: 62, modIndex: 130, modDecay: 0.09, delay: 0.095, dur: 0.12, gain: 0.13, filterFreq: 680 });
    },
    victory() {
      // Warm layered synth + bell fanfare (C5-E5-G5-B5-D6-C6)
      [523.25, 659.25, 783.99, 987.77, 1174.66, 1046.5].forEach((f, idx) => {
        const d = idx * 0.075;
        fmTone({ type: "sine", freq: f, modFreq: f * 2, modIndex: 140, modDecay: 0.16, detune: -4, delay: d, dur: 0.42, gain: 0.085 });
        tone({ type: "triangle", freq: f, detune: 4, delay: d, dur: 0.38, gain: 0.065, filterFreq: 3600 });
      });
      bellStrike(2093, { delay: 0.38, dur: 0.48, gain: 0.13 });
    },
    gameover() {
      // Atmospheric descending minor FM chord with closing lowpass filter
      [392.0, 349.23, 311.13, 261.63].forEach((f, idx) => {
        const d = idx * 0.13;
        fmTone({
          type: "triangle",
          freq: f,
          modFreq: f * 1.5,
          modIndex: 90,
          modDecay: 0.22,
          delay: d,
          dur: 0.38,
          gain: 0.12,
          filterType: "lowpass",
          filterFreq: 1600,
          filterEnd: 420,
        });
      });
    },
    boot_init() {
      // Power relay click + rising low boot hum + subtle laser scan chirp
      noiseBurst({
        color: "white",
        dur: 0.022,
        attack: 0.001,
        filterType: "bandpass",
        filterFreq: 3100,
        q: 1.8,
        gain: 0.2,
      });
      tone({
        type: "triangle",
        freq: 65,
        freqEnd: 130,
        dur: 0.55,
        attack: 0.04,
        gain: 0.14,
        filterType: "lowpass",
        filterFreq: 320,
      });
      tone({
        type: "sine",
        freq: 1400,
        freqEnd: 2600,
        delay: 0.12,
        dur: 0.16,
        attack: 0.01,
        gain: 0.045,
      });
    },
    boot_online() {
      // Rising grid charge sweep + crisp dual metallic confirmation chimes
      tone({
        type: "sawtooth",
        freq: 280,
        freqEnd: 720,
        dur: 0.22,
        attack: 0.01,
        filterType: "lowpass",
        filterFreq: 950,
        filterEnd: 3200,
        gain: 0.11,
      });
      bellStrike(523, { delay: 0.06, dur: 0.44, gain: 0.18 });
      bellStrike(784, { delay: 0.13, dur: 0.52, gain: 0.2 });
    },
  };

  function loadSfxSample(name) {
    const spec = SFX_SAMPLE_FILES[name];
    if (!spec) return Promise.resolve(null);
    if (sfxBuffers[name]) return Promise.resolve(sfxBuffers[name]);
    if (sfxPromises[name]) return sfxPromises[name];
    if (!ctx) return Promise.resolve(null);
    sfxPromises[name] = fetch(spec.url, { cache: "force-cache" })
      .then((res) => (res.ok ? res.arrayBuffer() : null))
      .then((buf) => (buf && ctx ? ctx.decodeAudioData(buf) : null))
      .then((decoded) => {
        sfxBuffers[name] = decoded || null;
        return sfxBuffers[name];
      })
      .catch(() => {
        delete sfxPromises[name];
        return null;
      });
    return sfxPromises[name];
  }

  function preloadSfxSamples() {
    if (sfxPreloadStarted || !ctx) return;
    sfxPreloadStarted = true;
    Object.keys(SFX_SAMPLE_FILES).forEach((name) => {
      loadSfxSample(name);
    });
  }

  function playSampleSfx(name) {
    const spec = SFX_SAMPLE_FILES[name];
    const buffer = sfxBuffers[name];
    if (!spec || !buffer || !ctx || !sfxGain) return false;
    try {
      const src = ctx.createBufferSource();
      src.buffer = buffer;
      const jit = spec.rateJitter || 0;
      if (jit > 0) {
        src.playbackRate.value = 1 + (Math.random() * 2 - 1) * jit;
      }
      const g = ctx.createGain();
      g.gain.value = spec.gain;
      src.connect(g);
      g.connect(sfxGain);
      src.start();
      return true;
    } catch {
      return false;
    }
  }

  function play(name) {
    if (settings.sfxMuted || settings.sfxVolume <= 0) return;
    const recipe = SFX_RECIPES[name];
    const hasSample = Boolean(SFX_SAMPLE_FILES[name]);
    if (!recipe && !hasSample) return;
    const c = ensureContext();
    if (!c) return;
    const trigger = () => {
      if (hasSample) {
        if (playSampleSfx(name)) return;
        loadSfxSample(name);
      }
      if (recipe) recipe();
    };
    if (c.state === "suspended") {
      c.resume().then(() => {
        startRainBedIfNeeded();
        applyRainTargetGain();
        trigger();
      }).catch(() => {});
      return;
    }
    trigger();
  }

  function setContext(next) {
    const prevMood = rainState.mood;
    const prevActive = rainState.active;
    rainState = {
      active: Boolean(next?.active),
      device: next?.device || "room",
      mood: next?.mood || "ops",
    };
    if (ctx && ctx.state === "running") {
      startRainBedIfNeeded();
      applyRainTargetGain();
    }
    if (rainState.active !== prevActive || rainState.mood !== prevMood) {
      scheduleThunderLoop();
      scheduleDropletLoop();
    }
  }

  function getSettings() {
    return { ...settings };
  }

  function setSfxVolume(v) {
    settings.sfxVolume = clamp01(v);
    if (settings.sfxVolume > 0 && settings.sfxMuted) settings.sfxMuted = false;
    saveSettings();
    applySfxGain();
  }

  function setSfxMuted(flag) {
    settings.sfxMuted = Boolean(flag);
    saveSettings();
    applySfxGain();
  }

  function setRainVolume(v) {
    settings.rainVolume = clamp01(v);
    if (settings.rainVolume > 0 && settings.rainMuted) settings.rainMuted = false;
    saveSettings();
    applyRainTargetGain();
    scheduleThunderLoop();
    scheduleDropletLoop();
  }

  function setRainMuted(flag) {
    settings.rainMuted = Boolean(flag);
    saveSettings();
    applyRainTargetGain();
    scheduleThunderLoop();
    scheduleDropletLoop();
  }

  // ==========================================================================
  // Chapter-based VA-11 Hall-A BGM Engine (Scheme A: single file + HTTP Range)
  // ==========================================================================
  function getTargetBgmVolume() {
    return settings.bgmMuted ? 0 : clamp01(settings.bgmVolume * 0.85);
  }

  function cancelBgmFade() {
    if (bgmFadeRaf !== null) {
      cancelAnimationFrame(bgmFadeRaf);
      bgmFadeRaf = null;
    }
  }

  function applyBgmVolume() {
    cancelBgmFade();
    if (bgmEl) {
      bgmEl.volume = getTargetBgmVolume();
    }
  }

  function fadeInBgm(durationMs = 260) {
    if (!bgmEl) return;
    cancelBgmFade();
    const target = getTargetBgmVolume();
    if (target <= 0) {
      bgmEl.volume = 0;
      return;
    }
    const startAt = performance.now();
    bgmEl.volume = 0;
    function step(now) {
      if (!bgmEl) return;
      const p = Math.min(1, (now - startAt) / durationMs);
      bgmEl.volume = getTargetBgmVolume() * p;
      if (p < 1 && !bgmEl.paused) {
        bgmFadeRaf = requestAnimationFrame(step);
      } else {
        bgmEl.volume = getTargetBgmVolume();
        bgmFadeRaf = null;
      }
    }
    bgmFadeRaf = requestAnimationFrame(step);
  }

  function getTrackBounds(track) {
    const start = track ? track.start : 0;
    const rawEnd = track ? track.end : null;
    const audioDur = bgmEl && Number.isFinite(bgmEl.duration) ? bgmEl.duration : null;
    const end = rawEnd !== null ? rawEnd : audioDur;
    const duration = end !== null ? Math.max(1, end - start) : 0;
    return { start, end, duration };
  }

  function getBgmState() {
    const track = BGM_TRACKS[bgmTrackIndex] || BGM_TRACKS[0];
    const bounds = getTrackBounds(track);
    let elapsed = 0;
    if (bgmEl && bgmInfo.available && Number.isFinite(bgmEl.currentTime)) {
      const raw = bgmEl.currentTime - bounds.start;
      if (raw > 0) {
        elapsed = bounds.duration > 0 ? Math.min(bounds.duration, raw) : raw;
      }
    }
    return {
      available: bgmInfo.available,
      cloudMode: bgmInfo.cloudMode,
      filename: bgmInfo.filename,
      sizeMb: bgmInfo.sizeMb,
      folder: bgmInfo.folder,
      error: bgmError,
      playing: Boolean(bgmEl && !bgmEl.paused && !bgmEl.ended),
      pausedByUser: bgmUserPaused,
      volume: settings.bgmVolume,
      muted: settings.bgmMuted,
      mode: settings.bgmMode,
      trackIndex: bgmTrackIndex,
      track,
      tracks: BGM_TRACKS,
      elapsed,
      duration: bounds.duration,
      ratio: bounds.duration > 0 ? clamp01(elapsed / bounds.duration) : 0,
    };
  }

  function notifyBgmListeners(force = false) {
    const now = performance.now();
    if (!force && now - bgmLastNotifyAt < 450) return;
    bgmLastNotifyAt = now;
    const snapshot = getBgmState();
    bgmListeners.forEach((fn) => {
      try {
        fn(snapshot);
      } catch {
        // ignore listener errors
      }
    });
  }

  function onBgmChange(fn) {
    if (typeof fn !== "function") return () => {};
    bgmListeners.add(fn);
    try {
      fn(getBgmState());
    } catch {
      // ignore
    }
    return () => bgmListeners.delete(fn);
  }

  function ensureBgmElement() {
    if (bgmEl) return bgmEl;
    bgmEl = new Audio();
    bgmEl.preload = "metadata";
    bgmEl.volume = getTargetBgmVolume();

    bgmEl.addEventListener("play", () => {
      bgmError = "";
      notifyBgmListeners(true);
    });
    bgmEl.addEventListener("pause", () => notifyBgmListeners(true));
    bgmEl.addEventListener("loadedmetadata", () => notifyBgmListeners(true));
    bgmEl.addEventListener("seeking", () => {
      bgmSeeking = true;
    });
    bgmEl.addEventListener("seeked", () => {
      bgmSeeking = false;
      notifyBgmListeners(true);
    });
    bgmEl.addEventListener("error", () => {
      bgmError = "音訊檔無法解碼或載入失敗，請確認檔案格式與完整性。";
      notifyBgmListeners(true);
    });
    bgmEl.addEventListener("timeupdate", () => {
      const track = BGM_TRACKS[bgmTrackIndex];
      if (!track || bgmSeeking || bgmEl.paused) {
        notifyBgmListeners(false);
        return;
      }
      const { end } = getTrackBounds(track);
      if (end !== null && bgmEl.currentTime >= end - 0.25) {
        handleTrackBoundary(end);
        return;
      }
      notifyBgmListeners(false);
    });
    bgmEl.addEventListener("ended", () => {
      if (settings.bgmMode === "loop_one") {
        playTrack(bgmTrackIndex);
      } else {
        nextTrack();
      }
    });
    return bgmEl;
  }

  function pickRandomOtherTrack(curIdx) {
    if (BGM_TRACKS.length <= 1) return 0;
    let next = curIdx;
    while (next === curIdx) {
      next = Math.floor(Math.random() * BGM_TRACKS.length);
    }
    return next;
  }

  function handleTrackBoundary(trackEnd) {
    if (settings.bgmMode === "loop_one") {
      playTrack(bgmTrackIndex, { fade: false });
      return;
    }
    if (settings.bgmMode === "shuffle") {
      playTrack(pickRandomOtherTrack(bgmTrackIndex), { fade: true });
      return;
    }
    const nextIdx = (bgmTrackIndex + 1) % BGM_TRACKS.length;
    const nextTrackObj = BGM_TRACKS[nextIdx];
    if (nextIdx !== 0 && nextTrackObj && Math.abs(nextTrackObj.start - trackEnd) <= 1.0) {
      // Gapless advance for contiguous chapters in the single OST file
      bgmTrackIndex = nextIdx;
      settings.bgmTrackId = nextTrackObj.id;
      saveSettings();
      notifyBgmListeners(true);
      return;
    }
    playTrack(nextIdx, { fade: true });
  }

  function seekAudioSafely(targetSec, thenPlay, fade) {
    const el = ensureBgmElement();
    const clamped = Math.max(0, Number(targetSec) || 0);
    const applySeek = () => {
      try {
        bgmSeeking = true;
        const maxDur = Number.isFinite(el.duration) ? Math.max(0, el.duration - 0.2) : clamped;
        el.currentTime = Math.min(clamped, maxDur);
      } catch {
        bgmSeeking = false;
      }
      if (thenPlay) {
        if (fade) {
          el.volume = 0;
        } else {
          applyBgmVolume();
        }
        el.play()
          .then(() => {
            if (fade) fadeInBgm(260);
            notifyBgmListeners(true);
          })
          .catch(() => {
            bgmSeeking = false;
            notifyBgmListeners(true);
          });
      }
    };

    if (el.readyState >= 1) {
      applySeek();
    } else {
      const onMeta = () => {
        el.removeEventListener("loadedmetadata", onMeta);
        applySeek();
      };
      el.addEventListener("loadedmetadata", onMeta);
      if (thenPlay) {
        el.play().catch(() => {});
      }
    }
  }

  function playTrack(indexOrId, opts) {
    const o = opts || {};
    bgmTrackIndex = resolveTrackIndex(indexOrId);
    const track = BGM_TRACKS[bgmTrackIndex];
    settings.bgmTrackId = track.id;
    saveSettings();
    bgmUserPaused = false;
    bgmError = "";
    if (!bgmInfo.available || !bgmInfo.url) {
      notifyBgmListeners(true);
      return false;
    }
    ensureBgmElement();
    seekAudioSafely(track.start, true, o.fade !== false);
    notifyBgmListeners(true);
    return true;
  }

  function toggleBgmPlay() {
    if (!bgmInfo.available || !bgmInfo.url) {
      notifyBgmListeners(true);
      return false;
    }
    const el = ensureBgmElement();
    if (!el.paused && !el.ended) {
      bgmUserPaused = true;
      cancelBgmFade();
      el.pause();
      notifyBgmListeners(true);
      return false;
    }
    bgmUserPaused = false;
    const track = BGM_TRACKS[bgmTrackIndex];
    const { start, end } = getTrackBounds(track);
    if (el.currentTime < start - 0.5 || (end !== null && el.currentTime >= end - 0.3)) {
      return playTrack(bgmTrackIndex, { fade: true });
    }
    applyBgmVolume();
    el.play()
      .then(() => {
        fadeInBgm(180);
        notifyBgmListeners(true);
      })
      .catch(() => notifyBgmListeners(true));
    return true;
  }

  function nextTrack() {
    const nextIdx =
      settings.bgmMode === "shuffle"
        ? pickRandomOtherTrack(bgmTrackIndex)
        : (bgmTrackIndex + 1) % BGM_TRACKS.length;
    return playTrack(nextIdx, { fade: true });
  }

  function prevTrack() {
    const track = BGM_TRACKS[bgmTrackIndex];
    if (bgmEl && bgmInfo.available && track && bgmEl.currentTime - track.start > 4) {
      return playTrack(bgmTrackIndex, { fade: false });
    }
    const prevIdx =
      settings.bgmMode === "shuffle"
        ? pickRandomOtherTrack(bgmTrackIndex)
        : (bgmTrackIndex - 1 + BGM_TRACKS.length) % BGM_TRACKS.length;
    return playTrack(prevIdx, { fade: true });
  }

  function seekTrackRatio(ratio) {
    if (!bgmInfo.available || !bgmEl) return;
    const track = BGM_TRACKS[bgmTrackIndex];
    const { start, duration } = getTrackBounds(track);
    if (duration <= 0) return;
    const target = start + clamp01(ratio) * duration;
    seekAudioSafely(target, !bgmEl.paused, false);
    notifyBgmListeners(true);
  }

  function setBgmVolume(v) {
    settings.bgmVolume = clamp01(v);
    if (settings.bgmVolume > 0 && settings.bgmMuted) settings.bgmMuted = false;
    saveSettings();
    applyBgmVolume();
    notifyBgmListeners(true);
  }

  function setBgmMuted(flag) {
    settings.bgmMuted = Boolean(flag);
    saveSettings();
    applyBgmVolume();
    notifyBgmListeners(true);
  }

  function setBgmMode(mode) {
    if (mode) {
      settings.bgmMode = VALID_BGM_MODES.includes(mode) ? mode : "order";
    } else {
      const idx = VALID_BGM_MODES.indexOf(settings.bgmMode);
      settings.bgmMode = VALID_BGM_MODES[(idx + 1) % VALID_BGM_MODES.length];
    }
    saveSettings();
    notifyBgmListeners(true);
    return settings.bgmMode;
  }

  async function refreshBgmSource() {
    try {
      const res = await fetch("/api/bgm", { cache: "no-store" });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = await res.json();
      const prevUrl = bgmInfo.url;
      bgmInfo = {
        available: Boolean(data.available && data.url),
        url: data.url || null,
        filename: data.filename || null,
        sizeMb: Number(data.size_mb) || 0,
        folder: data.folder || "",
        cloudMode: Boolean(data.cloud_mode),
      };
      bgmError = "";
      if (bgmInfo.available && bgmInfo.url !== prevUrl) {
        const el = ensureBgmElement();
        el.src = bgmInfo.url;
        el.load();
        if (bgmUnlocked && !bgmUserPaused && !settings.bgmMuted) {
          playTrack(bgmTrackIndex, { fade: true });
        }
      } else if (!bgmInfo.available && bgmEl) {
        bgmEl.pause();
        bgmEl.removeAttribute("src");
        bgmEl.load();
      }
      notifyBgmListeners(true);
      return getBgmState();
    } catch {
      notifyBgmListeners(true);
      return getBgmState();
    }
  }

  // First user gesture unlocks Web Audio cleanly
  ["pointerdown", "keydown"].forEach((evt) => {
    window.addEventListener(evt, unlock, { once: true, passive: true });
  });

  // Discover BGM file on load so status & metadata are ready right away
  refreshBgmSource();

  function playComboPop(stepIndex = 0, kind = "money") {
    if (settings.sfxMuted) return;
    if (!ensureContext()) return;
    const step = Math.min(18, Math.max(0, Number(stepIndex) || 0));
    const pitch = Math.pow(2, step / 12);

    if (kind === "food" || kind === "power") {
      const base = kind === "food" ? 410 : 450;
      tone({
        type: "triangle",
        freq: base * pitch,
        freqEnd: base * pitch * 1.18,
        dur: 0.11,
        attack: 0.003,
        gain: 0.2,
      });
      tone({
        type: "sine",
        freq: base * pitch * 2,
        delay: 0.015,
        dur: 0.075,
        attack: 0.002,
        gain: 0.09,
      });
      return;
    }

    if (kind === "money") {
      fmTone({
        type: "sine",
        freq: 520 * pitch,
        freqEnd: 560 * pitch,
        modFreq: 1040 * pitch,
        modIndex: 140,
        dur: 0.16,
        attack: 0.002,
        gain: 0.19,
      });
      tone({
        type: "sine",
        freq: 1040 * pitch,
        delay: 0.02,
        dur: 0.09,
        attack: 0.002,
        gain: 0.08,
      });
      return;
    }

    if (kind === "mult") {
      tone({
        type: "sawtooth",
        freq: 290 * pitch,
        freqEnd: 620 * pitch,
        dur: 0.17,
        attack: 0.004,
        filterType: "lowpass",
        filterFreq: 1200,
        filterEnd: 3800,
        gain: 0.13,
      });
      tone({
        type: "triangle",
        freq: 440 * pitch,
        delay: 0.04,
        dur: 0.18,
        attack: 0.004,
        gain: 0.15,
      });
      tone({
        type: "sine",
        freq: 660 * pitch,
        delay: 0.06,
        dur: 0.16,
        attack: 0.004,
        gain: 0.11,
      });
      tone({
        type: "sine",
        freq: 880 * pitch,
        delay: 0.08,
        dur: 0.18,
        attack: 0.004,
        gain: 0.09,
      });
      return;
    }

    if (kind === "bonus") {
      tone({ type: "sine", freq: 620 * pitch, dur: 0.1, attack: 0.002, gain: 0.17 });
      tone({ type: "triangle", freq: 930 * pitch, delay: 0.055, dur: 0.14, attack: 0.002, gain: 0.17 });
      return;
    }

    if (kind === "upkeep" || kind === "damage") {
      tone({
        type: "triangle",
        freq: kind === "damage" ? 175 : 190,
        freqEnd: kind === "damage" ? 72 : 95,
        dur: kind === "damage" ? 0.18 : 0.12,
        attack: 0.002,
        gain: kind === "damage" ? 0.24 : 0.18,
      });
      noiseBurst({
        color: "white",
        dur: 0.035,
        attack: 0.001,
        filterType: "bandpass",
        filterFreq: kind === "damage" ? 900 : 1200,
        q: 1.4,
        gain: kind === "damage" ? 0.16 : 0.11,
      });
      return;
    }

    if (kind === "shield") {
      [587, 880, 1318].forEach((f, idx) => {
        tone({
          type: "sine",
          freq: f,
          delay: idx * 0.032,
          dur: 0.2,
          attack: 0.003,
          gain: 0.14,
        });
      });
      return;
    }

    if (kind === "settle_done") {
      bellStrike(660, { dur: 0.48, gain: 0.2 });
      return;
    }
  }

  let bootVoiceBuffer = null;
  let bootVoicePromise = null;
  let activeBootVoice = null;

  function loadBootVoiceBuffer() {
    if (bootVoiceBuffer) return Promise.resolve(bootVoiceBuffer);
    if (bootVoicePromise) return bootVoicePromise;
    if (!ensureContext()) return Promise.resolve(null);
    bootVoicePromise = fetch("/assets/sfx/boot_welcome.wav?v=2", { cache: "force-cache" })
      .then((res) => (res.ok ? res.arrayBuffer() : null))
      .then((buf) => (buf && ctx ? ctx.decodeAudioData(buf) : null))
      .then((decoded) => {
        bootVoiceBuffer = decoded || null;
        return bootVoiceBuffer;
      })
      .catch(() => {
        bootVoicePromise = null;
        return null;
      });
    return bootVoicePromise;
  }

  function stopBootVoice() {
    if (!activeBootVoice) return;
    const { source, gain } = activeBootVoice;
    activeBootVoice = null;
    try {
      if (ctx) {
        const t = ctx.currentTime;
        gain.gain.cancelScheduledValues(t);
        gain.gain.setValueAtTime(Math.max(0.0001, gain.gain.value), t);
        gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.08);
        source.stop(t + 0.09);
      } else {
        source.stop();
      }
    } catch {}
  }

  async function playBootVoice() {
    if (settings.sfxMuted) return;
    if (!ensureContext()) return;
    const buffer = await loadBootVoiceBuffer();
    if (!buffer || settings.sfxMuted || !ctx) return;
    stopBootVoice();
    try {
      const source = ctx.createBufferSource();
      source.buffer = buffer;
      const hp = ctx.createBiquadFilter();
      hp.type = "highpass";
      hp.frequency.value = 380;
      const g = ctx.createGain();
      g.gain.value = 0.86;
      source.connect(hp);
      hp.connect(g);
      g.connect(sfxGain);
      activeBootVoice = { source, gain: g };
      source.onended = () => {
        if (activeBootVoice && activeBootVoice.source === source) {
          activeBootVoice = null;
        }
      };
      source.start();
    } catch {}
  }

  window.NeonAudio = {
    unlock,
    play,
    playComboPop,
    playBootVoice,
    stopBootVoice,
    setContext,
    getSettings,
    setSfxVolume,
    setSfxMuted,
    setRainVolume,
    setRainMuted,
    BGM_TRACKS,
    refreshBgmSource,
    getBgmState,
    onBgmChange,
    playTrack,
    toggleBgmPlay,
    nextTrack,
    prevTrack,
    seekTrackRatio,
    setBgmVolume,
    setBgmMuted,
    setBgmMode,
  };
})();
