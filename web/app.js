/**
 * NEON GRID：超頻大亨 - 指揮官辦公室與多裝置互動介面 (v7.0)
 */

const ROUND_BUFF_NAMES = {
  disaster_monopoly: "🏛️ 金融豁免 (工廠 +25% 產出)",
};

const AVATAR_META = {
  human: { label: "零號策略師 · 就緒", role: "霓虹都市戰術指揮官" },
  conserv_agri: { label: "艾莉絲 · 就緒", role: "生技生態研究員" },
  hyper_overclock: { label: "維克多 · 就緒", role: "重工超頻改造巨頭" },
  tech_energy: { label: "AX-7 · 就緒", role: "量子電網仿生機僕" },
  balanced: { label: "亞瑟 · 就緒", role: "泰坦資本元老" },
};

const CARD_ART_IDS = new Set([
  "oc_iron_factory",
  "oc_bronze_factory",
  "oc_silver_factory",
  "oc_gold_factory",
  "oc_iron_farm",
  "oc_bronze_farm",
  "oc_silver_farm",
  "oc_gold_farm",
  "oc_iron_generator",
  "oc_bronze_generator",
  "oc_silver_generator",
  "oc_gold_generator",
  "ct_iron_money",
  "ct_bronze_money",
  "ct_silver_money",
  "ct_gold_money",
  "ct_iron_food",
  "ct_bronze_food",
  "ct_silver_food",
  "ct_gold_food",
  "ct_iron_power",
  "ct_bronze_power",
  "ct_silver_power",
  "ct_gold_power",
]);

const BLDG_CARD_ART = new Set([
  "factory_lv1",
  "factory_lv2",
  "factory_lv3",
  "factory_lv4",
  "farm_lv1",
  "farm_lv2",
  "farm_lv3",
  "farm_lv4",
  "generator_lv1",
  "generator_lv2",
  "generator_lv3",
  "generator_lv4",
]);

const EVENT_ART_IDS = new Set([
  "ev_iron_money",
  "ev_iron_food",
  "ev_iron_power",
  "ev_bronze_money",
  "ev_bronze_food",
  "ev_bronze_power",
  "ev_silver_money",
  "ev_silver_food",
  "ev_silver_power",
  "ev_gold_money",
  "ev_gold_food",
  "ev_gold_power",
]);

let currentState = null;
let selectedMode = "vs_ai";
let selectedAvatar = "human";
let selectedDifficulty = "normal";
let activeDevice = "room"; // "room" | "tv" | "computer" | "diorama"
let activeCompTab = "shop"; // "shop" | "tech" | "finance" | "standings" | "logs"
let handDrawerOpen = false;
let lastTurnKey = null;
let isEndingTurn = false;
let isBootTransitioning = false;
let hasFlippedCalendar = false;
let actionInFlight = false;
let lastActionFeedback = null;
let gameoverSfxPlayed = false;
let endingShownForMatch = false;
let endingRevealTimer = null;
let bgMood = "ops"; // "ops" | "event" | "gold"
const lastHudVals = { money: null, food: null, power: null, shop_money: null };

function playSfx(name) {
  if (window.NeonAudio && typeof window.NeonAudio.play === "function") {
    window.NeonAudio.play(name);
  }
}

const officeRoom = document.getElementById("office-room");
const deskCorpBadge = document.getElementById("desk-corp-badge");
const deskCorpName = document.getElementById("desk-corp-name");
const deskCorpLv = document.getElementById("desk-corp-lv");

const deviceTv = document.getElementById("device-tv");
const deviceComputer = document.getElementById("device-computer");
const deviceDiorama = document.getElementById("device-diorama");

const propTv = document.getElementById("prop-tv");
const propComputer = document.getElementById("prop-computer");
const propDiorama = document.getElementById("prop-diorama");
const propHandDeck = document.getElementById("prop-hand-deck");
const propCalendar = document.getElementById("prop-calendar");

const handDrawerBackdrop = document.getElementById("hand-drawer-backdrop");
const dayTransition = document.getElementById("day-transition");
const dayTransText = document.getElementById("day-trans-text");
const settlementStage = document.getElementById("settlement-stage");
const btnSettleSkip = document.getElementById("btn-settle-skip");
const settleDayTitle = document.getElementById("settle-day-title");
const settleCntMoney = document.getElementById("settle-cnt-money");
const settleCntFood = document.getElementById("settle-cnt-food");
const settleCntPower = document.getElementById("settle-cnt-power");
const settleCntMoneyWrap = document.getElementById("settle-cnt-money-wrap");
const settleCntFoodWrap = document.getElementById("settle-cnt-food-wrap");
const settleCntPowerWrap = document.getElementById("settle-cnt-power-wrap");
const settlePopMoney = document.getElementById("settle-pop-money");
const settlePopFood = document.getElementById("settle-pop-food");
const settlePopPower = document.getElementById("settle-pop-power");
const settleBldgRow = document.getElementById("settle-bldg-row");
const settleSpecialRow = document.getElementById("settle-special-row");
const settleStatusLine = document.getElementById("settle-status-line");
const roomInspectBar = document.getElementById("room-inspect-bar");

const FAST_SETTLE_KEY = "neon_grid_fast_settle_v1";
const SKIP_ENDTURN_REMIND_KEY = "neon_grid_skip_endturn_remind_v1";

function isFastSettle() {
  try {
    return window.localStorage.getItem(FAST_SETTLE_KEY) === "1";
  } catch {
    return false;
  }
}

function setFastSettle(enabled) {
  try {
    window.localStorage.setItem(FAST_SETTLE_KEY, enabled ? "1" : "0");
  } catch {}
}

function isSkipEndTurnRemind() {
  try {
    return window.localStorage.getItem(SKIP_ENDTURN_REMIND_KEY) === "1";
  } catch {
    return false;
  }
}

function setSkipEndTurnRemind(enabled) {
  try {
    window.localStorage.setItem(SKIP_ENDTURN_REMIND_KEY, enabled ? "1" : "0");
  } catch {}
}

function syncEndTurnRemindToggles() {
  const skip = isSkipEndTurnRemind();
  const sChk = document.getElementById("chk-skip-endturn-remind");
  const mChk = document.getElementById("chk-endturn-mute-remind");
  if (sChk) sChk.checked = skip;
  if (mChk) mChk.checked = skip;
}

function playComboPop(stepIndex, kind) {
  if (window.NeonAudio && typeof window.NeonAudio.playComboPop === "function") {
    window.NeonAudio.playComboPop(stepIndex, kind);
  }
}

const startModal = document.getElementById("start-modal");
const setupModal = document.getElementById("setup-modal");
const difficultyModal = document.getElementById("difficulty-modal");
const btnResumeGame = document.getElementById("btn-resume-game");
const rulesModal = document.getElementById("rules-modal");
const endingModal = document.getElementById("ending-modal");
const gameoverModal = document.getElementById("gameover-modal");
const settingsModal = document.getElementById("settings-modal");
const endturnConfirmModal = document.getElementById("endturn-confirm-modal");
const endturnConfirmList = document.getElementById("endturn-confirm-list");
const btnEndturnOpenHand = document.getElementById("btn-endturn-open-hand");
const btnCompEndTurn = document.getElementById("btn-comp-end-turn");

function showToast(message, kind = "info") {
  const container = document.getElementById("toast-container");
  const el = document.createElement("div");
  const cls = kind === true || kind === "error" ? "error" : kind === "success" ? "success" : "";
  el.className = `toast ${cls}`.trim();
  el.textContent = message;
  container.appendChild(el);
  setTimeout(() => {
    el.remove();
  }, cls === "error" ? 3200 : 2200);
}

async function apiPost(url, payload, opts = {}) {
  const isAction = url === "/api/action";
  if (isAction) {
    if (actionInFlight) return null;
    actionInFlight = true;
    if (opts.triggerEl) opts.triggerEl.classList.add("is-busy");
    playSfx("ui_click");
  }

  const playedCardType =
    payload && payload.action === "play_card"
      ? currentState?.active_player?.hand?.[payload.hand_index]?.card_type || null
      : null;
  const prevBuildingIds =
    isAction && payload && payload.action === "build"
      ? new Set((currentState?.active_player?.buildings || []).map((b) => b.id))
      : null;

  try {
    const res = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    const data = await res.json();
    if (!data.ok) {
      playSfx("error");
      if (data.message) showToast(data.message, "error");
    } else {
      if (data.message && !opts.silentSuccess) showToast(data.message, "success");
      if (isAction && payload) {
        if (payload.action === "buy_shop") {
          playSfx("buy_card");
          lastActionFeedback = { kind: "buy", shopIndex: payload.shop_index };
        } else if (payload.action === "refresh_shop") {
          playSfx("refresh_shop");
          lastActionFeedback = { kind: "refresh" };
        } else if (payload.action === "build") {
          playSfx("build");
          const newBldg = (data.state?.active_player?.buildings || []).find(
            (b) => prevBuildingIds && !prevBuildingIds.has(b.id)
          );
          lastActionFeedback = { kind: "build", buildingId: newBldg?.id ?? null };
        } else if (payload.action === "upgrade") {
          playSfx("upgrade");
          lastActionFeedback = { kind: "upgrade", buildingId: payload.building_id };
        } else if (payload.action === "tech" || payload.action === "upgrade_spec") {
          playSfx("tech_up");
        } else if (payload.action === "play_card") {
          playSfx(playedCardType === "counter" ? "play_counter" : "play_overclock");
        }
      }
    }
    if (data.state && !opts.deferRender) {
      currentState = data.state;
      renderAll();
    }
    return data;
  } catch (err) {
    playSfx("error");
    showToast(`連線錯誤：${err.message}`, "error");
    return null;
  } finally {
    if (isAction) {
      actionInFlight = false;
      if (opts.triggerEl) opts.triggerEl.classList.remove("is-busy");
    }
  }
}

async function fetchState() {
  try {
    const res = await fetch("/api/state");
    const data = await res.json();
    if (data.state) {
      currentState = data.state;
      if (currentState.phase === "game_over") {
        lastTurnKey = null;
        activeDevice = "room";
        applyDeviceState();
        openTitleScreen();
      } else {
        renderAll();
      }
    }
  } catch (err) {
    showToast("無法讀取遊戲狀態", "error");
  }
}

function tierClass(tier) {
  return `tier-${tier || "iron"}`;
}

function tierLabel(tier) {
  const map = currentState?.config?.tier_labels || {
    iron: "鐵級",
    bronze: "銅級",
    silver: "銀級",
    gold: "金級",
  };
  return map[tier] || tier;
}

function levelTierKey(lv) {
  const keys = ["iron", "bronze", "silver", "gold"];
  const idx = Math.max(1, Math.min(4, Number(lv) || 1)) - 1;
  return keys[idx] || "iron";
}

function levelTierLabel(lv) {
  return tierLabel(levelTierKey(lv));
}

function specTierLabel(specLv) {
  const n = Number(specLv) || 0;
  return n <= 0 ? "未研發" : levelTierLabel(n + 1);
}

function attrLabel(attr) {
  const map = currentState?.config?.attr_labels || {
    money: "💰 金錢系",
    food: "🥗 食物系",
    power: "⚡ 電力系",
  };
  return map[attr] || attr;
}

function fmtSigned(num) {
  if (num > 0) return `+${num}`;
  return `${num}`;
}

function formatCost(costObj) {
  if (!costObj) return "免費";
  const parts = [];
  if (costObj.money) parts.push(`$${costObj.money}`);
  if (costObj.power) parts.push(`${costObj.power}⚡`);
  if (costObj.food) parts.push(`${costObj.food}🥗`);
  return parts.length ? parts.join(" + ") : "免費";
}

function formatCostCompact(costObj) {
  if (!costObj) return "免費";
  const parts = [];
  if (costObj.money) parts.push(`$${costObj.money}`);
  if (costObj.power) parts.push(`${costObj.power}⚡`);
  if (costObj.food) parts.push(`${costObj.food}🥗`);
  return parts.length ? parts.join("+") : "免費";
}

function canAfford(player, costObj) {
  if (!costObj) return true;
  return (
    player.money >= (costObj.money || 0) &&
    player.power >= (costObj.power || 0) &&
    player.food >= (costObj.food || 0)
  );
}

function updateBgMood() {
  if (currentState && currentState.phase === "action") {
    if (currentState.current_event && currentState.current_event.tier === "gold") {
      bgMood = "gold";
    } else if (activeDevice === "tv") {
      bgMood = "event";
    } else {
      bgMood = "ops";
    }
  } else {
    bgMood = "ops";
  }
  document.body.classList.toggle("bg-mood-event", bgMood === "event");
  document.body.classList.toggle("bg-mood-gold", bgMood === "gold");
  if (window.NeonAudio && typeof window.NeonAudio.setContext === "function") {
    const onTitleCover = Boolean(startModal && !startModal.classList.contains("hidden"));
    window.NeonAudio.setContext({
      active: !onTitleCover && Boolean(currentState && currentState.phase === "action"),
      device: onTitleCover ? "title" : activeDevice,
      mood: bgMood,
    });
  }
}

const COMP_WIN_PATHS = {
  shop: "C:\\NEON\\EXCHANGE.EXE",
  tech: "C:\\NEON\\R_AND_D.EXE",
  finance: "C:\\NEON\\FINANCE.EXE",
  standings: "C:\\NEON\\RANKINGS.EXE",
  logs: "C:\\NEON\\SYSLOG.EXE",
  jukebox: "C:\\NEON\\JUKEBOX.EXE",
};

function applyCompTab() {
  document.querySelectorAll("#comp-tabs .comp-tab-btn").forEach((btn) => {
    btn.classList.toggle("active", btn.dataset.compTab === activeCompTab);
  });
  document.querySelectorAll(".comp-pane[data-comp-pane]").forEach((pane) => {
    pane.classList.toggle("hidden", pane.dataset.compPane !== activeCompTab);
  });
  const winPath = document.getElementById("comp-win-path");
  if (winPath) {
    winPath.textContent = COMP_WIN_PATHS[activeCompTab] || "C:\\NEON\\TERMINAL.EXE";
  }
  if (activeDevice === "computer" && currentState && currentState.active_player) {
    renderActiveCompPane();
  }
}

function applyDeviceState() {
  const phase = currentState?.phase || "idle";
  const playable = phase === "action" || phase === "game_over";

  if (!playable) {
    if (officeRoom) officeRoom.classList.add("hidden");
    if (deviceTv) deviceTv.classList.add("hidden");
    if (deviceComputer) deviceComputer.classList.add("hidden");
    if (deviceDiorama) deviceDiorama.classList.add("hidden");
    if (deskCorpBadge) deskCorpBadge.classList.add("hidden");
    closeHandDrawer();
    if (window.NeonAudio && typeof window.NeonAudio.setContext === "function") {
      window.NeonAudio.setContext({ active: false, device: "title", mood: "ops" });
    }
    return;
  }

  if (deskCorpBadge) deskCorpBadge.classList.remove("hidden");
  if (officeRoom) officeRoom.classList.toggle("hidden", activeDevice !== "room");
  if (deviceTv) deviceTv.classList.toggle("hidden", activeDevice !== "tv");
  if (deviceComputer) deviceComputer.classList.toggle("hidden", activeDevice !== "computer");
  if (deviceDiorama) deviceDiorama.classList.toggle("hidden", activeDevice !== "diorama");
  updateBgMood();
}

function setInspectHint(text) {
  if (!roomInspectBar) return;
  if (text) {
    roomInspectBar.textContent = text;
    roomInspectBar.classList.add("is-visible");
  } else {
    roomInspectBar.textContent = "";
    roomInspectBar.classList.remove("is-visible");
  }
}

function openDevice(device, compTab) {
  const prevDevice = activeDevice;
  const target = ["room", "tv", "computer", "diorama"].includes(device) ? device : "room";
  if (target === "computer" && compTab) {
    activeCompTab = compTab;
  }
  if (target !== "room") {
    setInspectHint("");
  }
  if (target === "computer") {
    closeHandDrawer();
    applyCompTab();
  }
  activeDevice = target;
  if (target !== prevDevice) {
    if (target === "tv") playSfx("tv_open");
    else if (target === "computer") playSfx("comp_open");
    else if (target === "diorama") playSfx("diorama_open");
    else if (target === "room") playSfx("device_close");
  }
  applyDeviceState();
  if (target === "diorama" && !tutorialInternalSwitch && typeof showJitHint === "function") {
    showJitHint("diorama");
  }
  if (target === "computer" && !tutorialInternalSwitch && typeof maybeShowCompTabJitHint === "function") {
    maybeShowCompTabJitHint();
  }
  if (currentState && currentState.active_player) {
    renderVisibleDevice();
    if (handDrawerOpen) renderHand();
  }
  if (typeof onTutorialDeviceOpened === "function") {
    onTutorialDeviceOpened(target);
  }
}

function closeDevice() {
  openDevice("room");
}

function openHandDrawer() {
  const wasOpen = handDrawerOpen;
  setInspectHint("");
  handDrawerOpen = true;
  if (!wasOpen) playSfx("deck_open");
  if (currentState && currentState.active_player) {
    renderHand();
    if (
      currentState.active_player.hand.length > 0 &&
      !tutorialInternalSwitch &&
      typeof showJitHint === "function"
    ) {
      showJitHint("hand_drawer");
    }
  }
  if (handDrawerBackdrop) handDrawerBackdrop.classList.remove("hidden");
}

function closeHandDrawer() {
  const wasOpen = handDrawerOpen;
  handDrawerOpen = false;
  if (wasOpen) playSfx("deck_close");
  if (handDrawerBackdrop) handDrawerBackdrop.classList.add("hidden");
}

function openSettingsModal() {
  const onTitleCover = Boolean(startModal && !startModal.classList.contains("hidden"));
  const canReplay = !onTitleCover && Boolean(currentState && currentState.phase === "action");
  const canBackCover = !onTitleCover && Boolean(currentState && currentState.phase !== "idle");
  const btnReplay = document.getElementById("btn-replay-tutorial");
  const btnBackCover = document.getElementById("btn-open-new");
  if (btnReplay) btnReplay.classList.toggle("hidden", !canReplay);
  if (btnBackCover) btnBackCover.classList.toggle("hidden", !canBackCover);
  if (settingsModal) settingsModal.classList.remove("hidden");
}

function closeSettingsModal() {
  if (settingsModal) settingsModal.classList.add("hidden");
}

function openTitleScreen() {
  const hasActiveGame = Boolean(currentState && currentState.phase === "action");
  if (btnResumeGame) {
    btnResumeGame.disabled = !hasActiveGame;
    btnResumeGame.setAttribute("aria-disabled", String(!hasActiveGame));
  }
  closeHandDrawer();
  closeSettingsModal();
  if (endturnConfirmModal) endturnConfirmModal.classList.add("hidden");
  if (typeof closeEndingScreen === "function") closeEndingScreen();
  if (gameoverModal) gameoverModal.classList.add("hidden");
  if (rulesModal) rulesModal.classList.add("hidden");
  if (difficultyModal) difficultyModal.classList.add("hidden");
  if (setupModal) setupModal.classList.add("hidden");
  if (startModal) startModal.classList.remove("hidden");
  if (window.NeonAudio && typeof window.NeonAudio.setContext === "function") {
    window.NeonAudio.setContext({ active: false, device: "title", mood: "ops" });
  }
}

function hasAffordableTech(p) {
  if (!p || !currentState?.config) return false;
  const techMap = currentState.config.tech || {};
  const specMap = currentState.config.spec_tech || {};
  const curMain = techMap[p.tech_level];
  const nextMain = techMap[p.tech_level + 1];
  if (nextMain && !p.tech_upgraded_this_round && canAfford(p, nextMain.cost)) {
    return true;
  }
  const maxSpecAllowed = curMain?.max_spec_level || 1;
  return ["factory", "farm", "generator"].some((btype) => {
    const scfg = specMap[btype];
    if (!scfg) return false;
    const nextLv = (p.spec_tech?.[btype] || 0) + 1;
    const nextCfg = scfg.levels?.[nextLv];
    return Boolean(nextCfg && nextLv <= maxSpecAllowed && canAfford(p, nextCfg.cost));
  });
}

function flashValue(el, key, newValText) {
  if (!el) return;
  el.textContent = newValText;
  if (lastHudVals[key] !== null && lastHudVals[key] !== newValText) {
    el.classList.remove("val-flash");
    void el.offsetWidth;
    el.classList.add("val-flash");
  }
  lastHudVals[key] = newValText;
}

function resourceSpritePath(kind, amount) {
  if (kind === "money") {
    const lv = amount >= 30 ? 3 : amount >= 10 ? 2 : 1;
    return `/assets/room/res_money_${lv}.png`;
  }
  if (kind === "food") {
    const lv = amount >= 9 ? 3 : amount >= 4 ? 2 : 1;
    return `/assets/room/res_food_${lv}.png`;
  }
  const lv = amount >= 9 ? 3 : amount >= 4 ? 2 : 1;
  return `/assets/room/res_power_${lv}.png`;
}

function syncCalendarBeacon() {
  const beacon = document.getElementById("cal-first-beacon");
  if (!beacon) return;
  const shouldShow = Boolean(
    currentState &&
      currentState.phase === "action" &&
      currentState.round === 1 &&
      !hasFlippedCalendar &&
      !tutorialActive
  );
  beacon.classList.toggle("hidden", !shouldShow);
}

function renderRoomProps() {
  const s = currentState;
  const p = s?.active_player;
  const pv = s?.preview;
  const cur = s?.current_event;
  const nxt = s?.next_event;
  if (!p) return;

  if (deskCorpName) deskCorpName.textContent = p.name;
  if (deskCorpLv) deskCorpLv.textContent = levelTierLabel(p.tech_level);

  // 1. 桌面三種資源實體擺件＋LED 燈牌
  const moneyImg = document.getElementById("res-img-money");
  const foodImg = document.getElementById("res-img-food");
  const powerImg = document.getElementById("res-img-power");
  if (moneyImg) moneyImg.src = resourceSpritePath("money", p.money);
  if (foodImg) foodImg.src = resourceSpritePath("food", p.food);
  if (powerImg) powerImg.src = resourceSpritePath("power", p.power);

  flashValue(document.getElementById("res-money"), "money", String(p.money));
  flashValue(document.getElementById("res-food"), "food", String(p.food));
  flashValue(document.getElementById("res-power"), "power", String(p.power));

  const setLedDelta = (elId, delta, isDanger) => {
    const el = document.getElementById(elId);
    if (!el) return;
    if (delta === null || delta === undefined || Number.isNaN(delta)) {
      el.textContent = "";
      el.className = "mono-num res-led-delta";
      return;
    }
    const rounded = Math.round(delta);
    el.textContent = rounded > 0 ? `(+${rounded})` : rounded < 0 ? `(${rounded})` : `(+0)`;
    const cls = isDanger
      ? "delta-danger"
      : rounded > 0
      ? "delta-pos"
      : rounded < 0
      ? "delta-neg"
      : "delta-zero";
    el.className = `mono-num res-led-delta ${cls}`;
  };

  const dMoney = pv ? pv.final_money - p.money : null;
  const dFood = pv ? pv.final_food - p.food : null;
  const dPower = pv ? pv.final_power - p.power : null;
  setLedDelta("res-delta-money", dMoney, Boolean(pv && pv.final_money < 0));
  setLedDelta("res-delta-food", dFood, Boolean(pv && (pv.will_eliminate || pv.final_food <= 1)));
  setLedDelta("res-delta-power", dPower, Boolean(pv && pv.blackout));

  const pillFood = document.getElementById("pill-food");
  const pillPower = document.getElementById("pill-power");
  if (pillFood) {
    pillFood.classList.toggle("res-danger", Boolean(pv?.will_eliminate || p.food <= 2));
    pillFood.classList.toggle("res-warn", Boolean(!pv?.will_eliminate && p.food > 2 && p.food <= 4));
  }
  if (pillPower) {
    pillPower.classList.toggle("res-danger", Boolean(pv?.blackout || p.power <= 1));
    pillPower.classList.toggle("res-warn", Boolean(!pv?.blackout && p.power >= 2 && p.power <= 3));
  }

  // 2. 裝置頂部資源條與交易所錢包同步
  [
    ["comp-top-money", p.money],
    ["comp-top-food", p.food],
    ["comp-top-power", p.power],
    ["comp-top-tech", levelTierLabel(p.tech_level)],
    ["comp-res-money", p.money],
    ["comp-res-food", p.food],
    ["comp-res-power", p.power],
    ["comp-res-tech", levelTierLabel(p.tech_level)],
    ["dio-res-money", p.money],
    ["dio-res-food", p.food],
    ["dio-res-power", p.power],
    ["dio-res-tech", levelTierLabel(p.tech_level)],
  ].forEach(([id, val]) => {
    const el = document.getElementById(id);
    if (el) el.textContent = String(val);
  });
  flashValue(document.getElementById("shop-wallet-money"), "shop_money", `$${p.money}`);

  // 3. 左上壁掛新聞電視小螢幕（純精簡訊號字，無 Emoji）與直播介面文字
  const tvLive = document.getElementById("tv-mini-live");
  const tvTitle = document.getElementById("tv-mini-title");
  const tvStatus = document.getElementById("tv-mini-status");
  const tvRadar = document.getElementById("tv-mini-radar");
  if (cur && tvLive && tvTitle && tvStatus && tvRadar) {
    const compSt = cur.competitive ? pv?.event_impact?.competitive_status : null;
    tvTitle.textContent = cur.name || "都市快訊";
    let tvNeedAlert = false;
    let tvGoldAlert = false;
    if (p.counter_played) {
      const pct = pv?.event_impact?.mitigation_pct ?? 100;
      tvLive.textContent = "SHIELD";
      tvLive.className = "tv-mini-live is-ok";
      tvStatus.textContent = `已防禦 -${pct}%`;
      tvStatus.className = "tv-mini-status is-ok";
    } else if (compSt === "leading") {
      tvLive.textContent = "LEAD";
      tvLive.className = "tv-mini-live is-ok";
      tvStatus.textContent = `[${tierLabel(cur.tier)}] 競爭領先（免防）`;
      tvStatus.className = "tv-mini-status is-ok";
    } else if (compSt === "neutral") {
      tvLive.textContent = "COMP";
      tvLive.className = "tv-mini-live is-ok";
      tvStatus.textContent = `[${tierLabel(cur.tier)}] 競爭居中（無罰）`;
      tvStatus.className = "tv-mini-status is-ok";
    } else if (compSt === "losing") {
      tvLive.textContent = "RISK";
      tvLive.className = "tv-mini-live is-warn";
      tvStatus.textContent = `[${tierLabel(cur.tier)}] 競爭墊底！需防禦`;
      tvStatus.className = "tv-mini-status is-warn";
      tvNeedAlert = true;
    } else {
      tvLive.textContent = cur.tier === "gold" ? "ALERT" : "LIVE";
      tvLive.className = "tv-mini-live is-warn";
      tvStatus.textContent = `[${tierLabel(cur.tier)}] 未防禦`;
      tvStatus.className = "tv-mini-status is-warn";
      tvNeedAlert = true;
      tvGoldAlert = cur.tier === "gold";
    }
    tvRadar.textContent = nxt ? `下回:${nxt.name}` : "最終結算";
    if (propTv) {
      propTv.classList.toggle("is-shielded", Boolean(p.counter_played));
      propTv.classList.toggle("is-alert", tvNeedAlert);
      propTv.classList.toggle("is-gold", tvGoldAlert);
    }
  }

  const tvBanner = document.getElementById("tv-round-banner");
  if (tvBanner) {
    tvBanner.textContent = `NNN 都市快報 // 第 ${s.round} 回合事件專題`;
  }
  const tvTicker = document.getElementById("tv-ticker-text");
  if (tvTicker) {
    const compSt = cur?.competitive ? pv?.event_impact?.competitive_status : null;
    const defTxt = p.counter_played
      ? "已部署防禦"
      : compSt === "leading"
      ? "目前競爭領先"
      : compSt === "neutral"
      ? "目前競爭居中"
      : compSt === "losing"
      ? "競爭墊底尚未防禦"
      : "尚未防禦";
    const nxtTxt = nxt ? `${tierLabel(nxt.tier)}·${nxt.name}` : "最終回合結算";
    tvTicker.textContent = `本回焦點：${cur?.name || "--"}（${defTxt}） ｜ 下回預告：${nxtTxt}`;
  }

  // 4. 翻頁日曆顯示（雙翻頁）與電腦系統匣日期
  const calDay = document.getElementById("cal-day-num");
  const calMax = document.getElementById("cal-day-max");
  const calHint = document.getElementById("cal-hint-text");
  const calHoverTag = document.getElementById("cal-hover-tag");
  if (calDay) calDay.textContent = `D${String(s.round).padStart(2, "0")}`;
  if (calMax) calMax.textContent = String(s.max_rounds);
  if (calHint) {
    calHint.classList.toggle("hidden", !pv?.will_eliminate);
  }
  if (calHoverTag) {
    calHoverTag.textContent = pv?.will_eliminate
      ? "⚠ 糧食歸零！下一天"
      : s.round >= s.max_rounds
        ? "最終結算 ➔"
        : "下一天 ➔";
  }
  syncCalendarBeacon();
  if (propCalendar) {
    propCalendar.classList.toggle("is-danger", Boolean(pv?.will_eliminate));
    propCalendar.classList.toggle(
      "is-ready",
      Boolean(p.counter_played && pv && !pv.will_eliminate && !pv.blackout)
    );
    propCalendar.classList.toggle("hidden", s.phase !== "action");
    propCalendar.setAttribute(
      "data-inspect",
      pv?.will_eliminate
        ? `機械翻頁日曆（第 ${s.round}/${s.max_rounds} 回合）— 警告：結算後糧食將歸零，點擊仍會結束回合`
        : `機械翻頁日曆（第 ${s.round}/${s.max_rounds} 回合）— 點擊翻頁結束本回合並結算`
    );
  }
  const trayDay = document.getElementById("comp-tray-day");
  if (trayDay) {
    trayDay.textContent = `DAY ${String(s.round).padStart(2, "0")}/${s.max_rounds}`;
  }

  // 5. 電腦、手牌盒與全息沙盤指示燈及即時檢視提示
  const hasDanger = Boolean(pv && (pv.will_eliminate || pv.blackout || (pv.warnings && pv.warnings.length > 0)));
  const canTech = s.phase === "action" && hasAffordableTech(p);

  const compAlertDot = document.getElementById("comp-alert-dot");
  const compTechDot = document.getElementById("comp-tech-dot");
  const compFinanceAlert = document.getElementById("comp-finance-alert");
  const compTechAlert = document.getElementById("comp-tech-alert");
  if (compAlertDot) compAlertDot.classList.toggle("hidden", !hasDanger);
  if (compFinanceAlert) compFinanceAlert.classList.toggle("hidden", !hasDanger);
  if (compTechDot) compTechDot.classList.toggle("hidden", !canTech);
  if (compTechAlert) compTechAlert.classList.toggle("hidden", !canTech);
  if (propComputer) propComputer.classList.toggle("is-danger", Boolean(pv?.will_eliminate || pv?.blackout));

  const ocDotEl = document.getElementById("desk-oc-dot");
  if (ocDotEl) ocDotEl.classList.toggle("hidden", !p.overclock_card);
  if (propHandDeck) {
    propHandDeck.setAttribute(
      "data-inspect",
      p.overclock_card
        ? `企業手牌盒 — 持有 ${p.hand.length} 張手牌（本回超頻中：${p.overclock_card.name}）`
        : `企業手牌盒 — 目前持有 ${p.hand.length} 張手牌，點擊拉出抽屜`
    );
  }

  const dioDanger = Boolean(pv && (pv.will_eliminate || pv.blackout));
  const dioAlertDot = document.getElementById("dio-alert-dot");
  if (dioAlertDot) dioAlertDot.classList.toggle("hidden", !dioDanger);
  if (propDiorama) {
    propDiorama.classList.toggle("is-overclocked", Boolean(p.overclock_card));
    propDiorama.classList.toggle("is-danger", dioDanger);
    propDiorama.setAttribute(
      "data-inspect",
      `名下產業投影沙盤 — 目前擁有 ${p.buildings.length}/12 座生產設施 [快捷鍵 3]`
    );
  }

  const dioSummary = document.getElementById("dio-passive-summary");
  if (dioSummary) {
    dioSummary.textContent = p.overclock_card
      ? `⚡ 本回合超頻中：【${p.overclock_card.name}】`
      : `手牌持有 ${p.hand.length} 張 · 尚未啟動超頻增益`;
  }
}

function renderActiveCompPane() {
  if (!currentState || !currentState.active_player) return;
  if (activeCompTab === "shop") renderShop();
  else if (activeCompTab === "tech") renderTech();
  else if (activeCompTab === "finance") renderPreview();
  else if (activeCompTab === "standings") renderStandings();
  else if (activeCompTab === "logs") renderLogs();
}

function renderVisibleDevice() {
  if (!currentState || !currentState.active_player) return;
  if (activeDevice === "tv") {
    renderEvents();
    renderEventStageActions();
  } else if (activeDevice === "computer") {
    renderCommander();
    renderActiveCompPane();
  } else if (activeDevice === "diorama") {
    renderBuildings();
  }
}

function renderAll() {
  if (!currentState) return;

  if (currentState.phase === "idle") {
    lastTurnKey = null;
    hasFlippedCalendar = false;
    gameoverSfxPlayed = false;
    endingShownForMatch = false;
    activeDevice = "room";
    applyDeviceState();
    closeSettingsModal();
    if (typeof closeTutorial === "function") closeTutorial(false);
    openTitleScreen();
    lastActionFeedback = null;
    return;
  }

  if (currentState.phase === "action") {
    gameoverSfxPlayed = false;
    endingShownForMatch = false;
    const turnKey = `${currentState.round}:${currentState.active_player_id}`;
    if (turnKey !== lastTurnKey) {
      const wasPlaying = lastTurnKey !== null;
      lastTurnKey = turnKey;
      if (currentState.round === 1) hasFlippedCalendar = false;
      activeDevice = "room";
      closeHandDrawer();
      if (wasPlaying && currentState.mode === "hotseat" && currentState.active_player) {
        showToast(`輪到【${currentState.active_player.name}】決策`, "info");
      }
      if (currentState.current_event && currentState.current_event.tier === "gold") {
        setTimeout(() => playSfx("gold_alert"), 260);
      }
    }
  } else if (currentState.phase === "game_over") {
    closeHandDrawer();
    closeSettingsModal();
    if (!gameoverSfxPlayed) {
      gameoverSfxPlayed = true;
      const winner = currentState.standings?.[0];
      const won = Boolean(winner && !winner.eliminated && (currentState.mode === "hotseat" || winner.id === 0));
      playSfx(won ? "victory" : "gameover");
    }
  }

  applyDeviceState();
  syncHistoryControls();
  renderRoomProps();
  renderPreview();
  renderCommander();
  renderVisibleDevice();
  if (handDrawerOpen) renderHand();

  if (currentState.phase === "game_over") {
    if (typeof closeTutorial === "function") closeTutorial(false);
    if (!endingShownForMatch) {
      endingShownForMatch = true;
      showEndingScreen();
    }
  } else {
    if (typeof checkTutorialRound2 === "function") checkTutorialRound2();
  }

  lastActionFeedback = null;
}

function personaAvatarUrl(persona) {
  const valid = new Set(["human", "conserv_agri", "hyper_overclock", "tech_energy", "balanced"]);
  const key = valid.has(persona) ? persona : "human";
  return `/assets/chars/${key}.jpg`;
}

function cardArtUrl(cardId) {
  return `/assets/cards/${cardId}.jpg`;
}

function buildCardInnerHtml(card, modeTag, matchTag, footerHtml) {
  if (CARD_ART_IDS.has(card.id)) {
    return `
      <div class="tcg-face">
        <img src="${cardArtUrl(card.id)}" class="pixel-art tcg-bg" alt="${card.name}" />
        <div class="tcg-top-badges">
          <div class="card-badges-left">
            <span class="attr-badge attr-${card.attr}">${attrLabel(card.attr)}</span>
            ${modeTag}
          </div>
          <span class="tier-badge ${tierClass(card.tier)}">${tierLabel(card.tier)}</span>
        </div>
        ${matchTag ? `<div class="tcg-match-wrap">${matchTag}</div>` : ""}
        <div class="tcg-plate">
          <div class="tcg-title">${card.name}</div>
          <div class="tcg-desc">${card.description}</div>
        </div>
      </div>
      <div class="tcg-footer">${footerHtml}</div>
    `;
  }

  return `
    <div>
      <div class="card-top">
        <div class="card-badges-left">
          <span class="attr-badge attr-${card.attr}">${attrLabel(card.attr)}</span>
          ${modeTag}
        </div>
        <span class="tier-badge ${tierClass(card.tier)}">${tierLabel(card.tier)}</span>
      </div>
      ${matchTag}
      <div class="card-title">${card.name}</div>
      <div class="card-desc">${card.description}</div>
    </div>
    <div>${footerHtml}</div>
  `;
}

function renderAvatarImg(persona, name, sizeClass = "avatar-md") {
  const valid = new Set(["human", "conserv_agri", "hyper_overclock", "tech_energy", "balanced"]);
  const key = valid.has(persona) ? persona : "human";
  return `<img src="${personaAvatarUrl(key)}" class="pixel-art avatar-frame ${sizeClass} avatar-${key}" alt="${name}" />`;
}

function setEventCardArt(prefix, ev) {
  const wrap = document.getElementById(`${prefix}-ev-art-wrap`);
  const img = document.getElementById(`${prefix}-ev-art`);
  const plate = document.getElementById(`${prefix}-ev-plate`);
  if (!wrap || !img || !plate) return;

  if (ev && EVENT_ART_IDS.has(ev.id)) {
    img.src = `assets/events/${ev.id}.jpg`;
    img.alt = ev.name || "";
    plate.textContent = "";
    const titleEl = document.createElement("span");
    titleEl.className = "ev-plate-title";
    titleEl.textContent = ev.name || "";
    plate.appendChild(titleEl);
    wrap.classList.remove("hidden");
  } else {
    img.removeAttribute("src");
    img.alt = "";
    plate.textContent = "";
    wrap.classList.add("hidden");
  }
}

function renderEvents() {
  const cur = currentState.current_event;
  const nxt = currentState.next_event;
  const p = currentState.active_player;
  const pv = currentState.preview;

  setEventCardArt("cur", cur);
  setEventCardArt("nxt", nxt);

  if (cur) {
    const curPanel = document.getElementById("current-event-panel");
    curPanel.classList.remove("ev-tier-iron", "ev-tier-bronze", "ev-tier-silver", "ev-tier-gold");
    curPanel.classList.add(`ev-tier-${cur.tier || "iron"}`);

    const attrEl = document.getElementById("cur-ev-attr");
    attrEl.textContent = attrLabel(cur.attr);
    attrEl.className = `attr-badge attr-${cur.attr}`;

    const badge = document.getElementById("cur-ev-tier");
    badge.textContent = tierLabel(cur.tier);
    badge.className = `tier-badge ${tierClass(cur.tier)}`;

    document.getElementById("cur-ev-name").textContent = cur.name;
    document.getElementById("cur-ev-desc").textContent = cur.description;

    const defBox = document.getElementById("cur-ev-defense");
    if (p && p.counter_played) {
      const pct = pv?.event_impact?.mitigation_pct ?? 100;
      defBox.textContent = `🛡️ 已部署【${p.counter_played.name}】→ 減傷 ${pct}%（${pv?.event_impact?.note || ""}）`;
      defBox.style.color = "var(--emerald)";
    } else if (cur.competitive) {
      const compSt = pv?.event_impact?.competitive_status;
      if (compSt === "leading") {
        defBox.textContent = "🏆 目前競爭領先（預計獲獎，無需打防禦卡；AI 結算前仍可能變動）";
        defBox.style.color = "var(--emerald)";
      } else if (compSt === "neutral") {
        defBox.textContent = "⚖️ 目前競爭居中／平手（暫無懲罰；AI 結算前仍可能變動）";
        defBox.style.color = "var(--cyan)";
      } else {
        defBox.textContent = `⚠️ 目前競爭墊底！預計受罰：${pv?.event_impact?.note || ""}（可打【${attrLabel(cur.attr)}】應對卡免疫）`;
        defBox.style.color = "var(--gold)";
      }
    } else {
      defBox.textContent = `尚未打出【${attrLabel(cur.attr)}】應對卡｜預計影響：${pv?.event_impact?.note || "無"}`;
      defBox.style.color = "var(--gold)";
    }
  }

  if (nxt) {
    const attrEl = document.getElementById("nxt-ev-attr");
    attrEl.textContent = attrLabel(nxt.attr);
    attrEl.className = `attr-badge attr-${nxt.attr}`;

    const badge = document.getElementById("nxt-ev-tier");
    badge.textContent = tierLabel(nxt.tier);
    badge.className = `tier-badge ${tierClass(nxt.tier)}`;

    document.getElementById("nxt-ev-name").textContent = nxt.name;
    document.getElementById("nxt-ev-desc").textContent = nxt.description;

    const readyEl = document.getElementById("nxt-ev-ready");
    if (p) {
      const held = p.hand.filter((c) => c.card_type === "counter" && c.attr === nxt.attr);
      if (held.length > 0) {
        const tiers = held.map((c) => tierLabel(c.tier)).join(" / ");
        readyEl.className = "radar-tip ready";
        readyEl.textContent = `✅ 手牌已備妥【${attrLabel(nxt.attr)}】應對卡（${tiers}）`;
      } else {
        readyEl.className = "radar-tip warn";
        readyEl.textContent = `💡 尚無【${attrLabel(nxt.attr)}】應對卡，可先去交易所囤牌`;
      }
    }
  }
}

function getCounterMatchTag(cardAttr, curEv, nxtEv) {
  if (curEv && cardAttr === curEv.attr) {
    return `<span class="match-tag match-now">🎯 對應本回合事件</span>`;
  }
  if (nxtEv && cardAttr === nxtEv.attr) {
    return `<span class="match-tag match-next">🔮 對應下回合預告</span>`;
  }
  return "";
}

function renderEventStageActions() {
  const body = document.getElementById("event-counter-body");
  const p = currentState.active_player;
  const cur = currentState.current_event;
  const nxt = currentState.next_event;
  const pv = currentState.preview;
  if (!body || !p) return;

  body.innerHTML = "";

  if (p.counter_played) {
    const pct = pv?.event_impact?.mitigation_pct ?? 100;
    const okBox = document.createElement("div");
    okBox.className = "event-defense-confirmed";
    okBox.innerHTML = `
      <div class="ev-def-confirmed-main">
        <span class="tier-badge ${tierClass(p.counter_played.tier)}">${tierLabel(p.counter_played.tier)}</span>
        <strong>🛡️ 已部署【${p.counter_played.name}】→ 減傷 ${pct}%</strong>
        <span class="muted-text">（${pv?.event_impact?.note || "已生效"}）</span>
      </div>
      <div class="muted-text">防禦部署完成！可按右上角返回辦公桌進行建設、購買或直接翻日曆結算。</div>
    `;
    body.appendChild(okBox);
    return;
  }

  const matches = cur
    ? p.hand
        .map((c, idx) => ({ c, idx }))
        .filter(({ c }) => c.card_type === "counter" && c.attr === cur.attr)
    : [];

  if (matches.length === 0) {
    const empty = document.createElement("div");
    empty.className = "event-counter-empty";
    empty.innerHTML = `
      <span>手牌目前沒有可配對的【${attrLabel(cur?.attr)}】應對卡。可點右上方 <strong>💻 開啟交易所買應對卡</strong>，或直接返回辦公桌繼續經營。</span>
    `;
    body.appendChild(empty);
    return;
  }

  const grid = document.createElement("div");
  grid.className = "event-counter-grid";
  matches.forEach(({ c, idx }) => {
    const hasTcgArt = CARD_ART_IDS.has(c.id);
    const div = document.createElement("div");
    div.className = `card-box ${hasTcgArt ? "card-tcg " : ""}card-tier-${c.tier} clickable`;
    const matchTag = getCounterMatchTag(c.attr, cur, nxt);
    const footer = `<button type="button" class="btn btn-cyan btn-sm" style="width:100%">🛡️ 立即打出防禦</button>`;
    div.innerHTML = buildCardInnerHtml(c, "", matchTag, footer);
    const actBtn = div.querySelector("button");
    actBtn.addEventListener("click", () => {
      apiPost(
        "/api/action",
        {
          player_id: p.id,
          action: "play_card",
          hand_index: idx,
        },
        { triggerEl: actBtn }
      );
    });
    grid.appendChild(div);
  });
  body.appendChild(grid);
}

function renderShop() {
  const shop = currentState.shop;
  const p = currentState.active_player;
  const curEv = currentState.current_event;
  const nxtEv = currentState.next_event;
  if (!shop || !p) return;

  const noteEl = document.getElementById("shop-status-note");
  const statusParts = [
    `📊 本回合物價：應對區 ×${shop.counter_inflation.toFixed(2)} ｜ 增益區 ×${shop.buff_inflation.toFixed(2)}`,
  ];
  if (shop.discount > 0) statusParts.push(`🎁 落後首購補貼 -$${shop.discount}`);
  noteEl.textContent = statusParts.join(" ｜ ");

  const counterNote = document.getElementById("zone-note-counter");
  counterNote.textContent =
    shop.counter_surge > 0
      ? `本回合已購 ${shop.counter_buys} 張（本區溢價 +$${shop.counter_surge}）`
      : `每買 1 張，本區其餘卡 +$${shop.surge_step.counter}`;

  const buffNote = document.getElementById("zone-note-buff");
  buffNote.textContent =
    shop.buff_surge > 0
      ? `本回合已購 ${shop.buff_buys} 張（本區溢價 +$${shop.buff_surge}）`
      : `每買 1 張，本區其餘卡 +$${shop.surge_step.buff}`;

  const refreshBtn = document.getElementById("btn-refresh-shop");
  refreshBtn.textContent =
    shop.refresh_cost === 0 ? "🔄 刷新應對區（免費）" : `🔄 刷新應對區 ($${shop.refresh_cost})`;
  refreshBtn.className = `btn btn-sm ${shop.refresh_cost === 0 ? "btn-free-refresh" : "btn-ghost"}`;
  refreshBtn.disabled = !shop.can_refresh;

  const renderZone = (gridId, slots) => {
    const grid = document.getElementById(gridId);
    grid.innerHTML = "";
    slots.forEach((slot) => {
      const c = slot.card;
      const isCounter = c.card_type === "counter";
      const hasTcgArt = CARD_ART_IDS.has(c.id);
      const div = document.createElement("div");
      div.className = `card-box ${hasTcgArt ? "card-tcg " : ""}card-tier-${c.tier} ${
        slot.sold ? "claimed" : slot.can_buy ? "clickable" : "card-disabled"
      }`;

      const modeTag = !isCounter
        ? c.oc_mode === "flat"
          ? `<span class="oc-mode-tag oc-mode-flat">固定加成</span>`
          : `<span class="oc-mode-tag oc-mode-mult">倍率加成</span>`
        : "";
      const matchTag = isCounter ? getCounterMatchTag(c.attr, curEv, nxtEv) : "";

      let footerHtml = "";
      if (slot.sold) {
        footerHtml = `<div class="sold-banner">✅ 已購入手牌</div>`;
      } else {
        const btnLabel = slot.can_buy ? `💰 購買 ($${slot.price})` : `資金不足 ($${slot.price})`;
        footerHtml = `<button class="btn ${isCounter ? "btn-cyan" : "btn-magenta"} btn-sm mono-num" style="width:100%" ${
          slot.can_buy ? "" : "disabled"
        }>${btnLabel}</button>`;
      }

      div.innerHTML = buildCardInnerHtml(c, modeTag, matchTag, footerHtml);

      if (lastActionFeedback?.kind === "buy" && slot.sold && lastActionFeedback.shopIndex === slot.index) {
        div.classList.add("action-stamp-in");
      } else if (lastActionFeedback?.kind === "refresh" && gridId === "shop-grid-counter") {
        div.classList.add("action-card-deal");
        div.style.animationDelay = `${slots.indexOf(slot) * 45}ms`;
      }

      if (!slot.sold && slot.can_buy) {
        const buyBtn = div.querySelector("button");
        buyBtn.addEventListener("click", () => {
          apiPost(
            "/api/action",
            {
              player_id: p.id,
              action: "buy_shop",
              shop_index: slot.index,
            },
            { triggerEl: buyBtn }
          );
        });
      }
      grid.appendChild(div);
    });
  };

  renderZone("shop-grid-counter", shop.counter_cards || []);
  renderZone("shop-grid-buff", shop.buff_cards || []);
}

function renderHand() {
  const p = currentState.active_player;
  const curEv = currentState.current_event;
  const nxtEv = currentState.next_event;
  const bldgMap = currentState.config.buildings || {};
  if (!p) return;

  document.getElementById("hand-count-badge").textContent = `${p.hand.length} 張`;

  const strip = document.getElementById("passive-strip");
  strip.innerHTML = "";

  if (p.overclock_card) {
    const sp = document.createElement("span");
    sp.className = "passive-badge";
    sp.style.borderColor = "var(--magenta)";
    sp.style.color = "#ff9fd0";
    sp.style.background = "rgba(255, 59, 154, 0.15)";
    sp.textContent = `⚡ 本回合超頻中：${p.overclock_card.name}`;
    strip.appendChild(sp);
  }

  if (p.living_discount > 0) {
    const sp = document.createElement("span");
    sp.className = "passive-badge";
    sp.textContent = `🌱 本回合生活耗糧 -${p.living_discount}`;
    strip.appendChild(sp);
  }

  p.round_buffs.forEach((bk) => {
    const sp = document.createElement("span");
    sp.className = "passive-badge";
    sp.style.borderColor = "var(--gold)";
    sp.style.color = "var(--gold)";
    sp.style.background = "rgba(245, 183, 0, 0.14)";
    sp.textContent = `${ROUND_BUFF_NAMES[bk] || bk}`;
    strip.appendChild(sp);
  });

  const grid = document.getElementById("hand-grid");
  grid.innerHTML = "";

  if (p.hand.length === 0) {
    grid.innerHTML = `<div class="muted-text">目前手牌為空，可打開「企業終端電腦」於卡牌交易所購買應對或超頻增益卡。</div>`;
    return;
  }

  const tierRank = { iron: 1, bronze: 2, silver: 3, gold: 4 };
  const preferBuffs = activeDevice === "diorama";
  const sortedItems = p.hand
    .map((c, idx) => ({ c, idx }))
    .sort((a, b) => {
      const rankOf = (item) => {
        if (preferBuffs) {
          if (item.c.card_type === "buff") {
            const hasTarget = p.buildings.some((bl) => bl.type === item.c.target_type);
            if (p.overclock_card === null && hasTarget) return 0;
            return 1;
          }
          if (curEv && item.c.attr === curEv.attr && p.counter_played === null) return 2;
          return 3;
        }
        if (item.c.card_type === "counter") {
          if (curEv && item.c.attr === curEv.attr && p.counter_played === null) return 0;
          if (nxtEv && item.c.attr === nxtEv.attr) return 1;
          return 2;
        }
        return 3;
      };
      const ra = rankOf(a);
      const rb = rankOf(b);
      if (ra !== rb) return ra - rb;
      return (tierRank[b.c.tier] || 0) - (tierRank[a.c.tier] || 0);
    });

  sortedItems.forEach(({ c, idx }) => {
    const isCounter = c.card_type === "counter";
    let disabled = false;
    let btnText = "";

    if (isCounter) {
      const attrMatch = curEv && c.attr === curEv.attr;
      if (p.counter_played !== null) {
        disabled = true;
        btnText = "本回合已打過應對卡";
      } else if (!attrMatch) {
        disabled = true;
        btnText = `屬性不符（需${attrLabel(curEv?.attr)}）`;
      } else {
        btnText = "🛡️ 打出抵禦本回合事件";
      }
    } else {
      const targetName = bldgMap[c.target_type]?.name || c.target_type;
      const hasTarget = p.buildings.some((b) => b.type === c.target_type);
      if (p.overclock_card !== null) {
        disabled = true;
        btnText = "本回合已啟動過超頻卡";
      } else if (!hasTarget) {
        disabled = true;
        btnText = `尚未擁有${targetName}`;
      } else {
        btnText = `⚡ 啟動【${targetName}】超頻`;
      }
    }

    const hasTcgArt = CARD_ART_IDS.has(c.id);
    const div = document.createElement("div");
    div.className = `card-box ${hasTcgArt ? "card-tcg " : ""}card-tier-${c.tier} ${disabled ? "card-disabled" : "clickable"}`;

    const modeTag = !isCounter
      ? c.oc_mode === "flat"
        ? `<span class="oc-mode-tag oc-mode-flat">固定加成</span>`
        : `<span class="oc-mode-tag oc-mode-mult">倍率加成</span>`
      : "";
    const matchTag = isCounter ? getCounterMatchTag(c.attr, curEv, nxtEv) : "";
    const handFooter = `<button class="btn ${isCounter ? "btn-cyan" : "btn-magenta"} btn-sm" style="width:100%" ${
      disabled ? "disabled" : ""
    }>${btnText}</button>`;

    div.innerHTML = buildCardInnerHtml(c, modeTag, matchTag, handFooter);

    const btn = div.querySelector("button");
    btn.addEventListener("click", () => {
      apiPost(
        "/api/action",
        {
          player_id: p.id,
          action: "play_card",
          hand_index: idx,
        },
        { triggerEl: btn }
      );
    });

    grid.appendChild(div);
  });
}

function renderBuildings() {
  const p = currentState.active_player;
  const cfgAll = currentState.config.buildings;
  const specCfgAll = currentState.config.spec_tech || {};
  const buildCosts = currentState.build_costs || {};
  const ocCard = p.overclock_card;
  const genSpec = p.spec_tech?.generator || 0;
  const allBonus = genSpec >= 3 ? 1 : 0;

  const grid = document.getElementById("buildings-grid");
  grid.innerHTML = "";

  ["factory", "farm", "generator"].forEach((btype) => {
    const cfg = cfgAll[btype];
    const items = p.buildings.filter((b) => b.type === btype);
    const isOc = ocCard && ocCard.target_type === btype;
    const bCost = buildCosts[btype] || cfg.build_cost;
    const specLv = p.spec_tech?.[btype] || 0;
    const maxAllowedLv = Math.min(cfg.max_level, 1 + specLv);

    const resKey = btype === "factory" ? "money" : btype === "farm" ? "food" : "power";
    const resUnit = btype === "factory" ? "金錢" : btype === "farm" ? "食物" : "電力";
    const perBldgBonus = allBonus + (specLv >= 1 ? 1 : 0);
    const baseTotal = items.reduce((acc, b) => acc + (cfg.output[b.level][resKey] || 0) + perBldgBonus, 0);

    const lane = document.createElement("div");
    lane.className = `bldg-lane ${isOc ? "overclocked" : ""}`;

    const pipsHtml = Array.from({ length: cfg.max_count }, (_, i) =>
      `<span class="cap-pip ${i < items.length ? "filled" : ""}"></span>`
    ).join("");

    const statusHtml = isOc
      ? `<span class="bldg-status-pill bldg-status-oc">⚡ 超頻中：【${ocCard.name}】</span>`
      : `<span class="bldg-status-pill bldg-status-ok">🟢 正常運作中</span>`;

    let slotsHtml = "";
    items.forEach((b, idx) => {
      const out = cfg.output[b.level];
      const up = cfg.upkeep[b.level];
      const stars = "★".repeat(b.level) + "☆".repeat(cfg.max_level - b.level);
      const tierKey = ["iron", "bronze", "silver", "gold"][b.level - 1] || "iron";

      const outChips = Object.entries(out)
        .map(([k, v]) => {
          const val = v + perBldgBonus;
          const u = k === "money" ? "金" : k === "food" ? "糧" : "電";
          return `<span class="stat-chip chip-out mono-num">+${val}${u}</span>`;
        })
        .join("");

      const upChips = Object.entries(up)
        .map(([k, v]) => {
          const adj = btype === "farm" && k === "money" && specLv >= 2 ? Math.max(0, v - 1) : v;
          const u = k === "money" ? "金" : k === "food" ? "糧" : "電";
          return `<span class="stat-chip chip-up mono-num">-${adj}${u}</span>`;
        })
        .join("");

      const nextLv = b.level + 1;
      let footerHtml = `<div class="sold-banner" style="padding:5px 6px;font-size:0.76rem">✅ 已達滿級</div>`;
      if (nextLv <= cfg.max_level) {
        const upCost = cfg.upgrade_cost[nextLv];
        const reqSpec = nextLv - 1;
        const locked = nextLv > maxAllowedLv;
        const affordable = !locked && canAfford(p, upCost);
        const specTitle = specCfgAll[btype]?.title || "專精";
        const label = locked ? `🔒 需${specTitle}·${specTierLabel(reqSpec)}` : `⬆ 升至${levelTierLabel(nextLv)} (${formatCost(upCost)})`;
        footerHtml = `<button type="button" class="btn btn-cyan btn-sm btn-upgrade" style="width:100%" data-bid="${b.id}" ${
          affordable ? "" : "disabled"
        }>${label}</button>`;
      }

      const artKey = `${btype}_lv${b.level}`;
      const hasCardArt = BLDG_CARD_ART.has(artKey);
      const isActionPop =
        (lastActionFeedback?.kind === "build" || lastActionFeedback?.kind === "upgrade") &&
        lastActionFeedback.buildingId === b.id;
      const popCls = isActionPop ? " action-pop-in" : "";
      const faceInnerHtml = `
        <div class="tcg-top-badges">
          <span class="attr-badge mono-num">#${idx + 1}</span>
          <span class="tier-badge tier-${tierKey} mono-num">${levelTierLabel(b.level)} ${stars}</span>
        </div>
        <div class="tcg-plate bldg-tcg-plate">
          <div class="tcg-title">${cfg.icon} ${cfg.name}</div>
          <div class="bldg-chips">${outChips}${upChips}</div>
        </div>
      `;

      if (hasCardArt) {
        slotsHtml += `
          <div class="card-box card-tcg bldg-slot-card card-tier-${tierKey} bldg-lv-${b.level}${popCls}">
            <div class="tcg-face">
              <img src="/assets/buildings/bldg_${artKey}.jpg" class="pixel-art tcg-bg" alt="${cfg.name} ${levelTierLabel(b.level)}" />
              ${faceInnerHtml}
            </div>
            <div class="tcg-footer">${footerHtml}</div>
          </div>
        `;
      } else {
        slotsHtml += `
          <div class="card-box card-tcg bldg-slot-card bldg-slot-fallback card-tier-${tierKey} bldg-lv-${b.level}${popCls}">
            <div class="tcg-face bldg-fallback-face">
              <div class="bldg-fallback-window">
                <img src="/assets/buildings/bldg_${btype}.jpg" class="pixel-art bldg-fallback-img" alt="${cfg.name} ${levelTierLabel(b.level)}" />
              </div>
              ${faceInnerHtml}
            </div>
            <div class="tcg-footer">${footerHtml}</div>
          </div>
        `;
      }
    });

    const canBuild = items.length < cfg.max_count && canAfford(p, bCost);
    for (let k = items.length; k < cfg.max_count; k++) {
      slotsHtml += `
        <button type="button" class="bldg-empty-card btn-build" data-btype="${btype}" ${canBuild ? "" : "disabled"}>
          <div class="bldg-empty-face">
            <span class="bldg-empty-slotid mono-num">#${k + 1} 空槽位</span>
            <span class="bldg-empty-plus">＋</span>
            <span class="bldg-empty-name">建造${cfg.name}</span>
          </div>
          <div class="bldg-empty-footer mono-num">${canBuild ? `🔨 建造 (${formatCostCompact(bCost)})` : `資源不足 (${formatCostCompact(bCost)})`}</div>
        </button>
      `;
    }

    lane.innerHTML = `
      <div class="bldg-lane-head">
        <div class="bldg-lane-title-group">
          <div class="bldg-title">${cfg.icon} ${cfg.name}</div>
          <div class="cap-wrap">
            <div class="cap-pips">${pipsHtml}</div>
            <div class="bldg-count mono-num">${items.length}/${cfg.max_count}</div>
          </div>
          <div class="bldg-base-summary mono-num">基礎總產出：+${baseTotal} ${resUnit}${perBldgBonus > 0 ? `（含科技 +${perBldgBonus}/座）` : ""}</div>
        </div>
        ${statusHtml}
      </div>
      <div class="bldg-card-row">${slotsHtml}</div>
    `;

    grid.appendChild(lane);
  });

  grid.querySelectorAll(".btn-build").forEach((btn) => {
    btn.addEventListener("click", () => {
      apiPost(
        "/api/action",
        {
          player_id: p.id,
          action: "build",
          btype: btn.dataset.btype,
        },
        { triggerEl: btn }
      );
    });
  });

  grid.querySelectorAll(".btn-upgrade").forEach((btn) => {
    btn.addEventListener("click", () => {
      apiPost(
        "/api/action",
        {
          player_id: p.id,
          action: "upgrade",
          building_id: Number(btn.dataset.bid),
        },
        { triggerEl: btn }
      );
    });
  });
}

function renderTech() {
  const p = currentState.active_player;
  const techMap = currentState.config.tech;
  const specMap = currentState.config.spec_tech || {};
  const cur = techMap[p.tech_level];
  const next = techMap[p.tech_level + 1];

  const body = document.getElementById("tech-body");
  if (!body) return;

  const nodePerksList = {
    1: [
      "商店卡池：僅鐵級",
      "專精上限：銅級",
      "建造折扣：無",
    ],
    2: [
      "商店解鎖：銅級卡",
      "專精上限：銀級",
      "新建建築 -$1",
      "倍率超頻 +0.10",
    ],
    3: [
      "商店解鎖：銀級卡",
      "增益區不再出鐵級卡",
      "專精上限：金級",
      "建造 -$1｜超頻 +0.15 / 耗 -1",
    ],
    4: [
      "商店解鎖：稀有金級卡",
      "增益區不再出鐵級卡",
      "新建建築 -$2",
      "倍率超頻 +0.20 / 耗 -1",
    ],
  };

  function buildMainTechBullets(lv) {
    const t = techMap[lv];
    if (!t) return [];
    const bullets = [];
    const shopRange = t.shop_tiers?.map((k) => tierLabel(k)).join(" / ") || "";
    const buffRange = t.shop_buff_tiers?.map((k) => tierLabel(k)).join(" / ") || "";
    bullets.push(`應對區卡池：${shopRange}`);
    bullets.push(`增益區卡池：${buffRange}${lv >= 3 ? "（不再出鐵級卡）" : ""}`);
    bullets.push(`專精研發上限：${specTierLabel(t.max_spec_level)}`);
    if (t.build_discount > 0) bullets.push(`新建建築費用：-$${t.build_discount}`);
    if (t.overclock_bonus_mult > 0) {
      const redTxt = t.overclock_upkeep_reduction > 0 ? `，維持消耗 -${t.overclock_upkeep_reduction}` : "";
      bullets.push(`銀/金倍率型超頻：產出 +${t.overclock_bonus_mult.toFixed(2)}${redTxt}`);
    }
    return bullets;
  }

  const nodesHtml = [1, 2, 3, 4]
    .map((lv) => {
      const tCfg = techMap[lv];
      const stateCls = lv < p.tech_level ? "done" : lv === p.tech_level ? "current" : "";
      const shortName = tCfg.name.replace(/^(?:Lv\.\d+\s*|(?:鐵|銅|銀|金)級\s*[·・]\s*)/, "");
      const perksHtml = (nodePerksList[lv] || [])
        .map((line) => `<li>${line}</li>`)
        .join("");
      return `
        <div class="tech-node ${stateCls}">
          <img src="/assets/tech/tech_lv${lv}.jpg" class="pixel-art tech-icon tech-icon-lv${lv}" alt="${shortName}" />
          <div class="tech-node-lv mono-num">${lv < p.tech_level ? "✅ " : lv === p.tech_level ? "▶ " : ""}${levelTierLabel(lv)}</div>
          <div class="tech-node-name">${shortName}</div>
          <ul class="tech-node-perks">${perksHtml}</ul>
        </div>
      `;
    })
    .join("");

  let nextCardHtml = `
    <div class="tech-next-card">
      <div class="tech-next-head">
        <img src="/assets/tech/tech_lv4.jpg" class="pixel-art tech-next-icon tech-icon-lv4" alt="主科技滿級" />
        <div>
          <div class="tech-lv-title">🎉 主科技已達頂峰</div>
          <div class="tech-next-sub">已解鎖全部高階商店與超頻紅利</div>
        </div>
      </div>
      <ul class="tech-next-perks">
        ${buildMainTechBullets(4).map((b) => `<li>${b}</li>`).join("")}
      </ul>
      <div class="bldg-status-pill bldg-status-ok" style="text-align:center">✅ 最高權限已解鎖</div>
    </div>
  `;

  if (next) {
    const nextLv = p.tech_level + 1;
    const canUpgrade = !p.tech_upgraded_this_round && canAfford(p, next.cost);
    const lockNote = p.tech_upgraded_this_round ? "（本回合已升級過）" : "";
    nextCardHtml = `
      <div class="tech-next-card">
        <div class="tech-next-head">
          <img src="/assets/tech/tech_lv${nextLv}.jpg" class="pixel-art tech-next-icon tech-icon-lv${nextLv}" alt="${next.name}" />
          <div>
            <div class="tech-next-title">下一階突破：${next.name}</div>
            <div class="tech-next-sub">升級後立即生效，每回合限升 1 階</div>
          </div>
        </div>
        <ul class="tech-next-perks">
          ${buildMainTechBullets(nextLv).map((b) => `<li>${b}</li>`).join("")}
        </ul>
        <button class="btn btn-cyan btn-sm" id="btn-upgrade-tech" style="width:100%" ${
          canUpgrade ? "" : "disabled"
        }>
          🔬 升級主科技（${formatCost(next.cost)}）${lockNote}
        </button>
      </div>
    `;
  }

  let specsHtml = "";
  ["factory", "farm", "generator"].forEach((btype) => {
    const scfg = specMap[btype];
    if (!scfg) return;
    const curLv = p.spec_tech?.[btype] || 0;
    const nextLv = curLv + 1;
    const nextCfg = scfg.levels[nextLv];
    const maxSpecAllowed = cur.max_spec_level || 1;

    const specPips = [1, 2, 3]
      .map((i) => `<span class="spec-pip ${i <= curLv ? "filled" : ""}"></span>`)
      .join("");

    const tiersRoadmapHtml = [1, 2, 3]
      .map((lv) => {
        const lvCfg = scfg.levels[lv];
        if (!lvCfg) return "";
        const isUnlocked = lv <= curLv;
        const isNext = lv === nextLv;
        const rowCls = isUnlocked ? "is-unlocked" : isNext ? "is-next" : "is-locked";
        const icon = isUnlocked ? "✅" : isNext ? "▶" : "🔒";
        const tierName = specTierLabel(lv);
        const costTag = isUnlocked
          ? `<span class="spec-tier-badge is-active">已啟用</span>`
          : `<span class="spec-tier-cost mono-num">${formatCost(lvCfg.cost)}</span>`;
        return `
          <div class="spec-tier-row ${rowCls}">
            <div class="spec-tier-head">
              <span class="spec-tier-name">${icon} ${tierName} · ${lvCfg.name}</span>
              ${costTag}
            </div>
            <div class="spec-tier-desc">${lvCfg.description}</div>
          </div>
        `;
      })
      .join("");

    let actionHtml = `<div class="bldg-status-pill bldg-status-ok" style="text-align:center">✅ 專精滿級</div>`;
    if (nextCfg) {
      const lockedByMain = nextLv > maxSpecAllowed;
      const affordable = !lockedByMain && canAfford(p, nextCfg.cost);
      const label = lockedByMain
        ? `🔒 需主科技：${levelTierLabel(nextLv)}`
        : `研發${specTierLabel(nextLv)}（${formatCost(nextCfg.cost)}）`;
      actionHtml = `<button class="btn btn-magenta btn-sm btn-spec-up" style="width:100%" data-btype="${btype}" ${
        affordable ? "" : "disabled"
      }>${label}</button>`;
    }

    specsHtml += `
      <div class="tech-mod-card ${curLv === 3 ? "researched" : ""}">
        <div class="spec-card-body">
          <div class="tech-mod-head">
            <span class="spec-title-wrap">
              <img src="/assets/buildings/bldg_${btype}.jpg" class="pixel-art spec-thumb" alt="${scfg.title}" />
              <span>${scfg.icon} ${scfg.title}</span>
            </span>
            <span class="mono-num spec-cur-badge">${specTierLabel(curLv)}</span>
          </div>
          <div class="spec-pips" style="margin:6px 0 8px">${specPips}</div>
          <div class="spec-tier-list">${tiersRoadmapHtml}</div>
        </div>
        <div class="spec-card-action">${actionHtml}</div>
      </div>
    `;
  });

  body.innerHTML = `
    <div class="tech-top-grid">
      <div class="tech-stepper-box">
        <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:6px">
          <div class="tech-lv-title">目前主科技：${cur.name}</div>
          <span class="mono-num tech-cur-meta">
            專精上限 ${specTierLabel(cur.max_spec_level)} ｜ 倍率超頻 +${cur.overclock_bonus_mult.toFixed(2)}
          </span>
        </div>
        <div class="tech-stepper">${nodesHtml}</div>
      </div>
      ${nextCardHtml}
    </div>
    <div class="spec-section-title">⚙️ 三大建築專精路線（已啟用效果持續生效，可同時研發多條）</div>
    <div class="spec-grid">${specsHtml}</div>
  `;

  const btn = document.getElementById("btn-upgrade-tech");
  if (btn) {
    btn.addEventListener("click", () => {
      apiPost("/api/action", { player_id: p.id, action: "tech" }, { triggerEl: btn });
    });
  }

  body.querySelectorAll(".btn-spec-up").forEach((sbtn) => {
    sbtn.addEventListener("click", () => {
      apiPost(
        "/api/action",
        {
          player_id: p.id,
          action: "upgrade_spec",
          btype: sbtn.dataset.btype,
        },
        { triggerEl: sbtn }
      );
    });
  });
}

function renderPreview() {
  const pv = currentState.preview;
  const warnBox = document.getElementById("preview-warnings");
  const breakdown = document.getElementById("preview-breakdown");
  if (!warnBox || !breakdown) return;

  warnBox.innerHTML = "";
  breakdown.innerHTML = "";

  if (!pv) {
    breakdown.innerHTML = `<div class="muted-text">等待行動中...</div>`;
    return;
  }

  pv.warnings.forEach((w) => {
    const div = document.createElement("div");
    div.className = "warn-item";
    div.textContent = w;
    warnBox.appendChild(div);
  });

  const evImp = pv.event_impact;
  const pctNotes = [];
  if (evImp.factory_output_pct < 0) pctNotes.push(`廠${Math.round(evImp.factory_output_pct * 100)}%`);
  if (evImp.farm_output_pct < 0) pctNotes.push(`農${Math.round(evImp.farm_output_pct * 100)}%`);
  if (evImp.gen_output_pct < 0) pctNotes.push(`電${Math.round(evImp.gen_output_pct * 100)}%`);
  const pctStr = pctNotes.length ? ` (${pctNotes.join(" ")})` : "";

  const rows = [
    ["🏭 工廠產出", pv.blackout ? "0 (跳電停工)" : `+${pv.factory_money_out} 金錢`, pv.blackout ? "pv-val-neg" : "pv-val-gold"],
    ["🌱 農田產出", `+${pv.farm_food_out} 食物`, "pv-val-pos"],
    ["⚡ 電廠產出", `+${pv.gen_power_out} 電力`, "pv-val-pos"],
    ["🔧 建築維持費", `-${pv.non_factory_money_upkeep}金 / -${pv.factory_food_upkeep}糧 / -${pv.factory_power_upkeep}電`, "pv-val-neg"],
    ["🍚 基礎生活耗糧", `-${pv.living_cost} 食物`, "pv-val-neg"],
    [
      "🌪️ 事件淨影響",
      `${fmtSigned(evImp.money)}金 / ${fmtSigned(evImp.food)}糧 / ${fmtSigned(evImp.power)}電${pctStr}`,
      evImp.money < 0 || evImp.food < 0 || evImp.power < 0 || pctStr ? "pv-val-neg" : "pv-val-pos",
    ],
  ];

  if (currentState.current_event?.competitive) {
    rows.push(["ℹ️ 競爭判定提醒", "依結算時各家最終數值判定（AI 行動後可能變動）", "muted-text"]);
  }

  if (pv.arbitrage_money > 0) {
    rows.push(["⚡ 微電網套利", `+$${pv.arbitrage_money} (-${pv.arbitrage_power_used} 電)`, "pv-val-gold"]);
  }
  if (pv.food_arbitrage_money > 0) {
    rows.push(["🌱 合成糧出口", `+$${pv.food_arbitrage_money} (-${pv.food_arbitrage_used} 糧)`, "pv-val-gold"]);
  }

  rows.forEach(([label, val, valCls]) => {
    const r = document.createElement("div");
    r.className = "pv-row";
    r.innerHTML = `<span class="muted-text">${label}</span><span class="mono-num ${valCls}">${val}</span>`;
    breakdown.appendChild(r);
  });

  const foodTileCls = pv.will_eliminate ? "danger" : pv.final_food <= 1 ? "warn" : "";
  const moneyTileCls = pv.final_money < 0 ? "warn" : "";
  const powerTileCls = pv.blackout ? "danger" : "";

  const grid = document.createElement("div");
  grid.className = "pv-final-grid";
  grid.innerHTML = `
    <div class="pv-tile ${moneyTileCls}">
      <div class="pv-tile-label">預計金錢</div>
      <div class="pv-tile-val mono-num" style="color:var(--gold)">💰 ${Math.max(0, pv.final_money)}</div>
    </div>
    <div class="pv-tile ${foodTileCls}">
      <div class="pv-tile-label">預計食物</div>
      <div class="pv-tile-val mono-num" style="color:${pv.will_eliminate ? "#ffd4dc" : "var(--emerald)"}">🥗 ${pv.final_food}</div>
    </div>
    <div class="pv-tile ${powerTileCls}">
      <div class="pv-tile-label">預計電力</div>
      <div class="pv-tile-val mono-num" style="color:var(--cyan)">⚡ ${pv.final_power}</div>
    </div>
  `;
  breakdown.appendChild(grid);

  if (btnCompEndTurn) {
    const endLabel = pv.will_eliminate ? "⚠️ 糧食將歸零！確定結束回合？" : "⚡ 確認結束本回合並結算";
    btnCompEndTurn.className = pv.will_eliminate ? "btn btn-danger-pulse btn-lg" : "btn btn-magenta btn-lg";
    btnCompEndTurn.textContent = endLabel;
    btnCompEndTurn.classList.toggle("hidden", currentState.phase !== "action");
  }
}

function renderStandings() {
  const list = document.getElementById("standings-list");
  if (!list) return;
  list.innerHTML = "";
  const activeId = currentState.active_player_id;
  const maxMoney = Math.max(1, ...currentState.standings.filter((s) => !s.eliminated).map((s) => s.money));
  const medals = { 1: "🥇", 2: "🥈", 3: "🥉" };

  currentState.standings.forEach((st) => {
    const row = document.createElement("div");
    row.className = `standing-row ${st.id === activeId ? "is-active" : ""} ${
      st.eliminated ? "is-eliminated" : ""
    }`;
    const barPct = st.eliminated ? 0 : Math.min(100, Math.round((st.money / maxMoney) * 100));
    row.style.setProperty("--bar-pct", `${barPct}%`);

    const rankBadge = medals[st.rank] || `#${st.rank}`;
    const tag = st.eliminated ? `💀 R${st.eliminated_round}淘汰` : `💰 ${st.money}`;
    row.innerHTML = `
      <div class="standing-left">
        ${renderAvatarImg(st.avatar || st.persona, st.name, "avatar-md")}
        <div>
          <strong>${rankBadge} ${st.name}</strong>
          <div class="muted-text mono-num" style="font-size:0.74rem">
            科技 ${levelTierLabel(st.tech_level)} ｜ 專精 ${st.spec_total}/9 ｜ 建築 ${st.building_count} 座
          </div>
        </div>
      </div>
      <div class="mono-num" style="font-weight:800;color:var(--gold)">${tag}</div>
    `;
    list.appendChild(row);
  });
}

function renderCommander() {
  const box = document.getElementById("commander-card");
  const p = currentState.active_player;
  const pv = currentState.preview;
  if (!box || !p) return;

  const stEntry = (currentState.standings || []).find((s) => s.id === p.id);
  const rankText = stEntry ? `第 ${stEntry.rank} 名` : "--";

  let statusCls = "status-ok";
  let statusText = "🟢 電網運作正常";
  if (pv && pv.will_eliminate) {
    statusCls = "status-danger";
    statusText = "🚨 糧食警戒！結算將淘汰";
  } else if (pv && pv.blackout) {
    statusCls = "status-danger";
    statusText = "⚡ 跳電警告！工廠將停工";
  } else if (p.overclock_card) {
    statusCls = "status-oc";
    statusText = `⚡ 超頻中：${p.overclock_card.name}`;
  } else if (p.counter_played) {
    statusCls = "status-ok";
    statusText = `🛡️ 已防禦：${p.counter_played.name}`;
  }

  const avUrl = personaAvatarUrl(p.avatar || p.persona);
  const diffMeta = currentState.difficulty_meta;
  const diffText = diffMeta ? `${diffMeta.title}` : "";
  box.innerHTML = `
    <div class="comp-comms-frame">
      <img id="comp-comms-avatar" src="${avUrl}" class="pixel-art comp-comms-img" alt="${p.name}" />
      <div class="comp-comms-scanlines"></div>
    </div>
    <div class="commander-info">
      <div class="commander-kicker">COMMS LINK // ${diffText || "ONLINE"}</div>
      <div class="commander-name">${p.name}</div>
      <div class="commander-meta mono-num">目前 ${rankText} ｜ 主科技 ${levelTierLabel(p.tech_level)} ｜ 建築 ${p.buildings.length} 座</div>
      <div class="commander-status ${statusCls}">${statusText}</div>
    </div>
  `;
}

function renderLogs() {
  const box = document.getElementById("game-logs");
  if (!box) return;
  box.innerHTML = "";
  const recent = [...currentState.logs].reverse().slice(0, 28);
  recent.forEach((line) => {
    const div = document.createElement("div");
    const isHi = line.startsWith("===") || line.includes("淘汰") || line.includes("突破") || line.includes("災變");
    div.className = `log-line ${isHi ? "highlight" : ""}`;
    div.textContent = line;
    box.appendChild(div);
  });
}

function escapeHtmlText(str) {
  return String(str ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function renderGameOverChart(standings) {
  const chartEl = document.getElementById("gameover-chart");
  const legendEl = document.getElementById("gameover-chart-legend");
  const wrapEl = document.getElementById("gameover-chart-wrap");
  if (!chartEl || !legendEl || !wrapEl) return;

  const seriesList = (standings || []).filter((item) => Array.isArray(item.money_history) && item.money_history.length > 0);
  if (!seriesList.length) {
    wrapEl.classList.add("hidden");
    return;
  }
  wrapEl.classList.remove("hidden");

  const palette = ["#f5b700", "#00f0ff", "#ff5c93", "#7dff8a", "#b388ff", "#ff9f43"];
  const maxLen = Math.max(2, ...seriesList.map((s) => s.money_history.length));
  const allVals = seriesList.flatMap((s) => s.money_history.map((v) => Number(v) || 0));
  const maxVal = Math.max(20, ...allVals);
  const yMax = Math.ceil(maxVal / 10) * 10;

  const W = 720;
  const H = 112;
  const padL = 44;
  const padR = 14;
  const padT = 10;
  const padB = 22;
  const plotW = W - padL - padR;
  const plotH = H - padT - padB;

  const xOf = (idx) => (maxLen <= 1 ? padL : padL + (idx / (maxLen - 1)) * plotW);
  const yOf = (val) => padT + plotH - (Math.max(0, val) / yMax) * plotH;

  let gridSvg = "";
  const ySteps = 2;
  for (let i = 0; i <= ySteps; i++) {
    const val = Math.round((yMax * i) / ySteps);
    const y = yOf(val).toFixed(1);
    gridSvg += `<line x1="${padL}" y1="${y}" x2="${W - padR}" y2="${y}" stroke="rgba(255,255,255,0.09)" stroke-dasharray="3,4"/>`;
    gridSvg += `<text x="${padL - 7}" y="${Number(y) + 4}" text-anchor="end" font-size="11" fill="rgba(200,220,240,0.68)" font-family="monospace">$${val}</text>`;
  }
  const tickStep = maxLen <= 8 ? 1 : maxLen <= 16 ? 3 : 4;
  for (let i = 0; i < maxLen; i += tickStep) {
    const x = xOf(i).toFixed(1);
    gridSvg += `<text x="${x}" y="${H - 5}" text-anchor="middle" font-size="11" fill="rgba(200,220,240,0.68)" font-family="monospace">D${i}</text>`;
  }
  if ((maxLen - 1) % tickStep !== 0) {
    gridSvg += `<text x="${xOf(maxLen - 1).toFixed(1)}" y="${H - 5}" text-anchor="middle" font-size="11" fill="rgba(200,220,240,0.68)" font-family="monospace">D${maxLen - 1}</text>`;
  }

  let pathsSvg = "";
  let legendHtml = "";
  seriesList.forEach((item, idx) => {
    const color = palette[idx % palette.length];
    const pts = item.money_history.map((v, i) => [xOf(i), yOf(Number(v) || 0)]);
    const d =
      pts.length === 1
        ? `M ${pts[0][0].toFixed(1)} ${pts[0][1].toFixed(1)} L ${(pts[0][0] + 2).toFixed(1)} ${pts[0][1].toFixed(1)}`
        : pts.map((p, i) => `${i === 0 ? "M" : "L"} ${p[0].toFixed(1)} ${p[1].toFixed(1)}`).join(" ");
    const strokeW = item.rank === 1 ? 2.8 : 1.9;
    const opacity = item.eliminated ? 0.55 : 0.92;
    pathsSvg += `<path d="${d}" fill="none" stroke="${color}" stroke-width="${strokeW}" stroke-linejoin="round" stroke-linecap="round" opacity="${opacity}"/>`;
    const last = pts[pts.length - 1];
    pathsSvg += `<circle cx="${last[0].toFixed(1)}" cy="${last[1].toFixed(1)}" r="${item.rank === 1 ? 3.8 : 2.8}" fill="${color}" opacity="${opacity}"/>`;
    legendHtml += `<span class="gameover-legend-item"><i class="gameover-legend-dot" style="background:${color}"></i>${escapeHtmlText(item.name)}</span>`;
  });

  chartEl.innerHTML = `<svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMid meet" role="img" aria-label="資金成長曲線">${gridSvg}${pathsSvg}</svg>`;
  legendEl.innerHTML = legendHtml;
}

function computeCommanderGrade(target, won, mode, maxRounds) {
  if (!target || target.eliminated) return "F";
  if (mode === "solo") {
    if (target.money >= 260) return "S";
    if (target.money >= 160) return "A";
    if (target.money >= 90) return "B";
    return "C";
  }
  if (won) {
    if (target.money >= 220 || target.tech_level >= 4) return "S";
    return "A";
  }
  if (target.rank === 2) return "B";
  return target.eliminated_round && target.eliminated_round < maxRounds ? "F" : "C";
}

function resolveEndingSpec(state) {
  const st = state?.standings || [];
  const winner = st[0];
  const mode = state?.mode || "vs_ai";
  const maxRounds = state?.config?.max_rounds || 15;
  const focusPlayer =
    mode === "hotseat"
      ? winner
      : st.find((item) => item.id === 0) || winner;

  let tier = "rank4";
  if (!focusPlayer || focusPlayer.eliminated) {
    tier = "bankrupt";
  } else if (mode === "solo") {
    const grade = computeCommanderGrade(focusPlayer, true, "solo", maxRounds);
    tier = grade === "S" ? "rank1" : grade === "A" ? "rank2" : grade === "B" ? "rank3" : "rank4";
  } else if (mode === "hotseat") {
    tier = "rank1";
  } else {
    const total = st.length;
    const rank = Number(focusPlayer.rank) || total;
    if (rank === 1) {
      tier = "rank1";
    } else if (total <= 2) {
      tier = "rank4";
    } else if (total === 3) {
      tier = rank === 2 ? "rank2" : "rank4";
    } else {
      tier = rank === 2 ? "rank2" : rank === 3 ? "rank3" : "rank4";
    }
  }

  const corpName = escapeHtmlText(focusPlayer?.name || "霓虹財團");
  const corp = `<span class="ending-hl">${corpName}</span>`;
  const money = `<span class="ending-hl">$${Number(focusPlayer?.money || 0)}</span>`;
  const elimRound = escapeHtmlText(String(focusPlayer?.eliminated_round || state?.round || 1));

  const specs = {
    rank1: {
      code: "ENDING 01 // 雲端之上",
      badge: mode === "solo" ? "S 級通關" : `第 1 名 · ${focusPlayer?.name || "霓虹財團"}`,
      htmlText: `你成功登上了頂點，${corp} 的名字成了傳奇，陰影籠罩整座城市，所有霓虹都隨著你的一舉一動運轉。這裡隔絕了底層的雨聲與喧囂，你舉起酒杯，俯瞰腳下的世界。只是這片雲端從來不屬於任何人，眾人仰望著你，也等著你失足跌落。`,
    },
    rank2: {
      code: "ENDING 02 // 巨塔之影",
      badge: mode === "solo" ? "A 級通關" : `第 ${focusPlayer?.rank || 2} 名 · ${focusPlayer?.name || "霓虹財團"}`,
      htmlText: `${corp} 以 ${money} 的身家站上了金融核心的高層，版圖一路擴張。往下看去，你享受著令眾人垂涎的生活。可每當你抬起視線，遠處那座刺入雲層的巨塔依然靜靜矗立在前方。你贏過了幾乎所有人，卻始終活在最大那道陰影底下。`,
    },
    rank3: {
      code: "ENDING 03 // 立足之地",
      badge: mode === "solo" ? "B 級通關" : `第 ${focusPlayer?.rank || 3} 名 · ${focusPlayer?.name || "霓虹財團"}`,
      htmlText: `窗外的單軌列車按時經過，桌上的咖啡還留著餘溫。這十五天裡，${corp} 在奔波求生之餘，總算也留出了一點喘息的空間。但在這座無情的城市裡，這份得來不易的安穩能維持多久呢？`,
    },
    rank4: {
      code: "ENDING 04 // 狹縫微光",
      badge: mode === "solo" ? "C 級通關" : `第 ${focusPlayer?.rank || 4} 名 · ${focusPlayer?.name || "霓虹財團"}`,
      htmlText: `狹小的老屋裡，${corp} 靠著最後的 ${money} 熬過了終局。窗外霓虹閃爍，雨滴滲進室內，破敗的牆壁散發著霉味。一張張帳單壓得你喘不過氣，光是維持桌上的燈光，就已經用盡了全部力氣。`,
    },
    bankrupt: {
      code: "ENDING 05 // 燈火之外",
      badge: `第 ${focusPlayer?.eliminated_round || state?.round || 1} 天破產`,
      htmlText: `也許是第 ${elimRound} 天的一次決策失誤，又或許是哪裡的規劃出了差錯。無論原因為何，${corp} 已經徹底出局，辦公室被清空，舊終端也留在了高架橋底的積水邊。遠處的高塔依舊燈火通明，這座繁華美麗的城市照常運轉，只是再也與你無關。雨還在下，明天，還會到來嗎？`,
    },
  };

  const chosen = specs[tier] || specs.rank4;
  return {
    tier,
    imgUrl: `/assets/endings/ending_${tier}.jpg?v=1`,
    code: chosen.code,
    badge: chosen.badge,
    htmlText: chosen.htmlText,
  };
}

function revealEndingTextNow() {
  if (endingRevealTimer) {
    clearTimeout(endingRevealTimer);
    endingRevealTimer = null;
  }
  const box = document.getElementById("ending-narrative-box");
  if (box) box.classList.add("is-text-visible");
}

function closeEndingScreen() {
  if (endingRevealTimer) {
    clearTimeout(endingRevealTimer);
    endingRevealTimer = null;
  }
  if (endingModal) endingModal.classList.add("hidden");
  const frame = document.getElementById("ending-cg-frame");
  const box = document.getElementById("ending-narrative-box");
  if (frame) frame.classList.remove("is-cg-visible");
  if (box) box.classList.remove("is-text-visible");
}

function showEndingScreen({ immediateText = false } = {}) {
  if (!endingModal || !currentState) {
    renderGameOver();
    return;
  }
  if (endingRevealTimer) {
    clearTimeout(endingRevealTimer);
    endingRevealTimer = null;
  }
  const spec = resolveEndingSpec(currentState);
  const stage = document.getElementById("ending-stage");
  const frame = document.getElementById("ending-cg-frame");
  const img = document.getElementById("ending-cg-img");
  const code = document.getElementById("ending-code");
  const badge = document.getElementById("ending-badge");
  const text = document.getElementById("ending-text");
  const box = document.getElementById("ending-narrative-box");

  if (stage) {
    stage.classList.remove("tier-rank1", "tier-rank2", "tier-rank3", "tier-rank4", "tier-bankrupt");
    stage.classList.add(`tier-${spec.tier}`);
  }
  if (img) {
    img.src = spec.imgUrl;
    img.alt = spec.code;
  }
  if (code) code.textContent = spec.code;
  if (badge) badge.textContent = spec.badge;
  if (text) text.innerHTML = spec.htmlText;

  if (window.NeonAudio && typeof window.NeonAudio.setContext === "function") {
    window.NeonAudio.setContext({
      active: spec.tier !== "rank1",
      device: "room",
      mood: spec.tier === "bankrupt" ? "gold" : "ops",
    });
  }

  if (gameoverModal) gameoverModal.classList.add("hidden");
  if (frame) frame.classList.remove("is-cg-visible");
  if (box) box.classList.remove("is-text-visible");
  endingModal.classList.remove("hidden");

  const reduceMotion =
    window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  requestAnimationFrame(() => {
    if (frame) frame.classList.add("is-cg-visible");
  });

  if (immediateText || reduceMotion) {
    requestAnimationFrame(() => {
      revealEndingTextNow();
    });
  } else {
    endingRevealTimer = setTimeout(() => {
      revealEndingTextNow();
    }, 700);
  }
}

function renderGameOver() {
  const st = currentState.standings || [];
  const winner = st[0];
  const mode = currentState.mode || "vs_ai";
  const maxRounds = currentState.config?.max_rounds || 15;
  const isAllElim = !winner || winner.eliminated;
  const won = Boolean(winner && !winner.eliminated && (mode === "hotseat" || winner.id === 0));

  const focusPlayer =
    mode === "hotseat"
      ? winner
      : st.find((item) => item.id === 0) || winner;

  const hero = document.getElementById("gameover-hero");
  const outcomeTag = document.getElementById("gameover-outcome-tag");
  const gradeEl = document.getElementById("gameover-grade");
  const metaPills = document.getElementById("gameover-meta-pills");
  const statsEl = document.getElementById("gameover-stats");

  if (hero) {
    hero.classList.toggle("is-victory", won);
    hero.classList.toggle("is-defeat", !won);
  }
  if (outcomeTag) {
    if (won) outcomeTag.textContent = mode === "solo" ? "MISSION COMPLETE" : "VICTORY";
    else if (isAllElim) outcomeTag.textContent = "ALL ELIMINATED";
    else outcomeTag.textContent = focusPlayer?.eliminated ? "BANKRUPT" : "DEFEAT";
  }

  document.getElementById("gameover-title").textContent =
    winner && !winner.eliminated ? `優勝：${winner.name}` : "全員破產淘汰";
  document.getElementById("gameover-subtitle").textContent =
    winner && !winner.eliminated
      ? `DAY ${currentState.round} 結算，以 $${winner.money} 稱霸電網`
      : "所有財團皆因糧食危機破產";

  if (gradeEl) {
    gradeEl.textContent = computeCommanderGrade(focusPlayer, won, mode, maxRounds);
  }
  if (metaPills) {
    const modeLabel = mode === "solo" ? "單人挑戰" : mode === "hotseat" ? "本機對戰" : "人機對戰";
    const diffLabel = currentState.difficulty_meta?.title || "市場競爭";
    const pills = [
      `${modeLabel} · ${diffLabel}`,
      `結算回合：DAY ${currentState.round}/${maxRounds}`,
    ];
    if (focusPlayer) {
      pills.push(`主科技：${levelTierLabel(focusPlayer.tech_level)}`);
      pills.push(`建築：${focusPlayer.building_count} 座`);
    }
    metaPills.innerHTML = pills.map((t) => `<span class="gameover-meta-pill">${escapeHtmlText(t)}</span>`).join("");
  }

  if (statsEl && focusPlayer) {
    const ps = focusPlayer.stats || {};
    const kpis = [
      {
        label: "累計產出資金",
        val: `$${Number(ps.total_money_earned || 0)}`,
        sub: `峰值持有 $${Number(ps.peak_money || focusPlayer.money || 0)}`,
        gold: true,
      },
      {
        label: "單回最高淨賺",
        val: `${Number(ps.best_round_income || 0) >= 0 ? "+" : ""}$${Number(ps.best_round_income || 0)}`,
        sub: `購買卡牌 ${Number(ps.cards_bought || 0)} 張`,
        gold: false,
      },
      {
        label: "成功防禦災變",
        val: `${Number(ps.counters_defended || 0)} 次`,
        sub: focusPlayer.eliminated ? `第 ${focusPlayer.eliminated_round} 回合淘汰` : "成功存活至終局",
        gold: false,
      },
      {
        label: "啟動超頻次數",
        val: `${Number(ps.overclocks_used || 0)} 次`,
        sub: Number(ps.blackouts || 0) > 0 ? `跳電停工 ${ps.blackouts} 次` : "零跳電紀錄",
        gold: false,
      },
    ];
    statsEl.innerHTML = kpis
      .map(
        (k) => `
      <div class="gameover-kpi ${k.gold ? "is-gold" : ""}">
        <div class="gameover-kpi-label">${escapeHtmlText(k.label)}</div>
        <div class="gameover-kpi-val mono-num">${escapeHtmlText(k.val)}</div>
        <div class="gameover-kpi-sub mono-num">${escapeHtmlText(k.sub)}</div>
      </div>`
      )
      .join("");
  }

  renderGameOverChart(st);

  const podium = document.getElementById("gameover-podium");
  podium.innerHTML = "";
  podium.style.setProperty("--podium-cols", String(Math.max(1, Math.min(4, st.length))));
  podium.classList.toggle("is-solo", st.length <= 1);
  st.forEach((item) => {
    const isMe = mode !== "hotseat" && item.id === 0;
    const statusText = item.eliminated
      ? `D${item.eliminated_round}淘汰`
      : isMe
        ? "你"
        : "存活";
    const statusClass = item.eliminated
      ? "is-out"
      : isMe
        ? "is-me-tag"
        : "";
    const div = document.createElement("div");
    div.className = `podium-card ${item.rank === 1 ? "is-rank1" : ""} ${isMe ? "is-me" : ""} ${item.eliminated ? "is-eliminated" : ""}`;
    div.innerHTML = `
      <div class="podium-card-top mono-num">
        <span class="podium-rank-badge">#${item.rank}</span>
        <span class="podium-status ${statusClass}">${escapeHtmlText(statusText)}</span>
      </div>
      ${renderAvatarImg(item.avatar || item.persona, item.name, "podium-card-avatar")}
      <div class="podium-card-name">${escapeHtmlText(item.name)}</div>
      <div class="podium-card-money mono-num">$${item.money}</div>
      <div class="podium-card-meta mono-num">${levelTierLabel(item.tech_level)} · ${item.building_count}座</div>
    `;
    podium.appendChild(div);
  });

  gameoverModal.classList.remove("hidden");
}

function initFastSettleUi() {
  const chk = document.getElementById("chk-fast-settle");
  if (chk) {
    chk.checked = isFastSettle();
    chk.addEventListener("change", () => {
      setFastSettle(chk.checked);
      playSfx("ui_click");
    });
  }
  syncEndTurnRemindToggles();
  ["chk-skip-endturn-remind", "chk-endturn-mute-remind"].forEach((id) => {
    const el = document.getElementById(id);
    if (!el) return;
    el.addEventListener("change", () => {
      setSkipEndTurnRemind(el.checked);
      syncEndTurnRemindToggles();
      playSfx("ui_click");
    });
  });
}

function playSettlementShowcase(settle, nextState) {
  return new Promise((resolve) => {
    if (!settlementStage || !settle || !settle.start || !settle.end) {
      resolve();
      return;
    }

    let skipped = false;
    let finished = false;
    let activeTimer = null;
    let timerResolve = null;

    const counters = {
      money: Number(settle.start.money) || 0,
      food: Number(settle.start.food) || 0,
      power: Number(settle.start.power) || 0,
    };

    const wrapMap = {
      money: settleCntMoneyWrap,
      food: settleCntFoodWrap,
      power: settleCntPowerWrap,
    };
    const valMap = {
      money: settleCntMoney,
      food: settleCntFood,
      power: settleCntPower,
    };
    const popMap = {
      money: settlePopMoney,
      food: settlePopFood,
      power: settlePopPower,
    };

    function paintCounters() {
      if (settleCntMoney) settleCntMoney.textContent = `$${counters.money}`;
      if (settleCntFood) settleCntFood.textContent = `${counters.food}`;
      if (settleCntPower) settleCntPower.textContent = `${counters.power}`;
    }

    function bumpCounter(res, delta, colorCls) {
      const w = wrapMap[res];
      const p = popMap[res];
      if (!w || !p || !delta) return;
      const cls = delta < 0 ? "is-shake" : "is-bump";
      w.classList.remove("is-bump", "is-shake");
      void w.offsetWidth;
      w.classList.add(cls);
      setTimeout(() => w.classList.remove("is-bump", "is-shake"), 240);

      const sign = delta > 0 ? `+${delta}` : `${delta}`;
      p.textContent = res === "money" ? (delta > 0 ? `+$${delta}` : `-$${Math.abs(delta)}`) : sign;
      p.className = `settle-cnt-pop mono-num ${colorCls || (delta > 0 ? "is-pos" : "is-neg")}`;
      void p.offsetWidth;
      p.classList.add("is-show");
    }

    function applyDelta(res, delta, colorCls) {
      if (!delta) return;
      counters[res] = Math.max(0, counters[res] + delta);
      paintCounters();
      bumpCounter(res, delta, colorCls);
    }

    function setStatus(text, tone = "") {
      if (!settleStatusLine) return;
      settleStatusLine.textContent = text;
      settleStatusLine.className = `settle-status-line ${tone}`.trim();
    }

    function waitStep(ms) {
      if (skipped) return Promise.resolve();
      return new Promise((res) => {
        timerResolve = res;
        activeTimer = setTimeout(() => {
          activeTimer = null;
          timerResolve = null;
          res();
        }, ms);
      });
    }

    function finish() {
      if (finished) return;
      finished = true;
      if (activeTimer) {
        clearTimeout(activeTimer);
        activeTimer = null;
      }
      if (btnSettleSkip) btnSettleSkip.removeEventListener("click", onSkip);
      window.removeEventListener("keydown", onKeySkip, true);
      settlementStage.classList.add("hidden");
      resolve();
    }

    const openedAt = performance.now();

    function onSkip(e) {
      if (performance.now() - openedAt < 380) return;
      if (e) e.stopPropagation();
      skipped = true;
      if (activeTimer) {
        clearTimeout(activeTimer);
        activeTimer = null;
      }
      if (timerResolve) {
        const fn = timerResolve;
        timerResolve = null;
        fn();
      }
      finish();
    }

    function onKeySkip(e) {
      if (e.code === "Space" || e.code === "Enter" || e.code === "Escape") {
        e.preventDefault();
        e.stopPropagation();
        onSkip();
      }
    }

    // 初始化舞台內容
    const r = Number(settle.round) || 1;
    const isFinal = Boolean(nextState && nextState.phase === "game_over" && r >= (nextState.max_rounds || 15));
    if (settleDayTitle) {
      settleDayTitle.textContent = isFinal
        ? `DAY ${String(r).padStart(2, "0")} 最終結算`
        : `DAY ${String(r).padStart(2, "0")} 結算中`;
    }
    paintCounters();
    setStatus("啟動產線結算序列...");

    if (settleBldgRow) settleBldgRow.innerHTML = "";
    if (settleSpecialRow) settleSpecialRow.innerHTML = "";

    const details = Array.isArray(settle.building_details) ? settle.building_details : [];
    const cardElsById = new Map();

    details.forEach((b) => {
      const card = document.createElement("div");
      const tk = levelTierKey(b.level);
      card.className = `settle-bldg-card ${tierClass(tk)}${b.overclocked ? " is-overclocked" : ""}`;

      const artKey = `${b.type}_lv${b.level}`;
      if (BLDG_CARD_ART.has(artKey)) {
        const img = document.createElement("img");
        img.className = "pixel-art settle-card-art";
        img.src = `/assets/buildings/bldg_${artKey}.jpg`;
        img.alt = b.name || b.type;
        card.appendChild(img);
      }

      const nameEl = document.createElement("div");
      nameEl.className = "settle-card-name";
      nameEl.textContent = b.name || b.type;
      card.appendChild(nameEl);

      const tierEl = document.createElement("div");
      tierEl.className = "settle-card-tier";
      tierEl.textContent = levelTierLabel(b.level);
      card.appendChild(tierEl);

      const badgeEl = document.createElement("div");
      badgeEl.className = "settle-card-badge";
      card.appendChild(badgeEl);

      if (settleBldgRow) settleBldgRow.appendChild(card);
      cardElsById.set(b.id, { card, badgeEl });
    });

    if (details.length === 0 && settleBldgRow) {
      const emptyEl = document.createElement("div");
      emptyEl.className = "muted-text";
      emptyEl.textContent = "（本回合無運作中的產業建築）";
      settleBldgRow.appendChild(emptyEl);
    }

    function appendChip({ cls, imgSrc, text }) {
      if (!settleSpecialRow) return null;
      const chip = document.createElement("div");
      chip.className = `settle-special-chip ${cls || ""}`.trim();
      if (imgSrc) {
        const img = document.createElement("img");
        img.className = "pixel-art settle-chip-art";
        img.src = imgSrc;
        img.alt = "";
        chip.appendChild(img);
      }
      const span = document.createElement("span");
      span.textContent = text;
      chip.appendChild(span);
      settleSpecialRow.appendChild(chip);
      requestAnimationFrame(() => chip.classList.add("is-lit"));
      return chip;
    }

    settlementStage.classList.remove("hidden");
    if (btnSettleSkip) btnSettleSkip.addEventListener("click", onSkip);
    window.addEventListener("keydown", onKeySkip, true);

    (async () => {
      let stepIdx = 0;
      let delayMs = 440;
      const nextDelay = () => {
        const d = Math.round(delayMs);
        delayMs = Math.max(155, delayMs * 0.84);
        return d;
      };

      const oc = settle.overclock_info || null;
      const groups = [
        { type: "farm", label: "水耕農田產出", res: "food", badgeCls: "badge-food", popCls: "is-pos", unit: "🥗" },
        { type: "generator", label: "核融合發電產出", res: "power", badgeCls: "badge-power", popCls: "is-cyan", unit: "⚡" },
        { type: "factory", label: "合成工廠營收", res: "money", badgeCls: "badge-money", popCls: "is-gold", unit: "$" },
      ];

      await waitStep(300);
      if (skipped) return;

      for (const grp of groups) {
        const items = details.filter((d) => d.type === grp.type);
        if (items.length === 0) continue;

        if (oc && oc.target_type === grp.type) {
          const isMult = oc.oc_mode === "mult";
          const imgSrc = CARD_ART_IDS.has(oc.id) ? `/assets/cards/${oc.id}.jpg` : null;
          const ocText = isMult
            ? `⚡ ${oc.name} (×${Number(oc.mult).toFixed(2)})`
            : `⚡ ${oc.name} (+${oc.flat_out || 0}${grp.unit === "$" ? " 💰" : ` ${grp.unit}`})`;
          appendChip({ cls: "chip-oc", imgSrc, text: ocText });
          setStatus(`超頻啟動：${oc.name}`, "is-gold");
          playComboPop(stepIdx++, isMult ? "mult" : grp.res);
          if (!isMult && oc.flat_out > 0) {
            applyDelta(oc.res || grp.res, oc.flat_out, grp.popCls);
          }
          await waitStep(nextDelay() + 130);
          if (skipped) return;
        }

        if (grp.type === "factory" && settle.monopoly && !settle.blackout) {
          appendChip({ cls: "chip-bonus", text: "🏆 金融豁免（工廠 +25%）" });
          playComboPop(stepIdx++, "bonus");
          await waitStep(nextDelay() + 80);
          if (skipped) return;
        }

        for (const item of items) {
          const ref = cardElsById.get(item.id);
          if (item.blackout) {
            if (ref) {
              ref.card.classList.add("settle-card-shake");
              ref.badgeEl.textContent = "⚡ 跳電";
              ref.badgeEl.className = "settle-card-badge badge-danger is-show";
            }
            setStatus("⚡ 電力不足，工廠跳電停工！", "is-danger");
            playComboPop(stepIdx++, "damage");
          } else {
            if (ref) {
              ref.card.classList.add("is-lit", "settle-card-pop");
              ref.badgeEl.textContent = grp.res === "money" ? `+$${item.amount}` : `+${item.amount}${grp.unit}`;
              ref.badgeEl.className = `settle-card-badge ${grp.badgeCls} is-show`;
            }
            setStatus(`${grp.label}：${item.name} +${item.amount}`);
            applyDelta(grp.res, item.amount, grp.popCls);
            playComboPop(stepIdx++, grp.res);
          }
          await waitStep(nextDelay());
          if (skipped) return;
        }
      }

      // 專精變現 Bonus
      const arbM = Number(settle.arbitrage_money) || 0;
      const arbP = Number(settle.arbitrage_power_used) || 0;
      const fArbM = Number(settle.food_arbitrage_money) || 0;
      const fArbF = Number(settle.food_arbitrage_used) || 0;
      const aiBonus = Number(settle.ai_bonus_money) || 0;

      if (arbM > 0) {
        appendChip({ cls: "chip-bonus", text: `⚡ 餘電售出 -${arbP}⚡ → +$${arbM}` });
        applyDelta("power", -arbP, "is-neg");
        applyDelta("money", arbM, "is-gold");
        setStatus(`專精變現：餘電換得 +$${arbM}`, "is-gold");
        playComboPop(stepIdx++, "bonus");
        await waitStep(nextDelay() + 80);
        if (skipped) return;
      }

      if (fArbM > 0) {
        appendChip({ cls: "chip-bonus", text: `🥗 餘糧出口 -${fArbF}🥗 → +$${fArbM}` });
        applyDelta("food", -fArbF, "is-neg");
        applyDelta("money", fArbM, "is-gold");
        setStatus(`專精變現：餘糧換得 +$${fArbM}`, "is-gold");
        playComboPop(stepIdx++, "bonus");
        await waitStep(nextDelay() + 80);
        if (skipped) return;
      }

      if (aiBonus > 0) {
        applyDelta("money", aiBonus, "is-gold");
      }

      // 維持費與生活耗糧
      const upM = Number(settle.non_factory_money_upkeep) || 0;
      const upF = (Number(settle.factory_food_upkeep) || 0) + (Number(settle.living_cost) || 0);
      const upP = Number(settle.factory_power_upkeep) || 0;
      if (upM > 0 || upF > 0 || upP > 0) {
        const parts = [];
        if (upM > 0) parts.push(`-$${upM}`);
        if (upF > 0) parts.push(`-${upF}🥗`);
        if (upP > 0) parts.push(`-${upP}⚡`);
        appendChip({ cls: "chip-upkeep", text: `🔧 維持與耗糧 ${parts.join(" / ")}` });
        if (upM > 0) applyDelta("money", -upM, "is-neg");
        if (upF > 0) applyDelta("food", -upF, "is-neg");
        if (upP > 0) applyDelta("power", -upP, "is-neg");
        setStatus("扣除建築維持費與市民生活耗糧");
        playComboPop(stepIdx++, "upkeep");
        await waitStep(nextDelay() + 130);
        if (skipped) return;
      }

      // 都市事件結算
      const ev = settle.event_info || null;
      const evImp = settle.event_impact || {};
      if (ev) {
        const evImg = EVENT_ART_IDS.has(ev.id) ? `/assets/events/${ev.id}.jpg` : null;
        const mit = Number(evImp.mitigation_pct) || 0;
        const hasNeg = (evImp.money || 0) < 0 || (evImp.food || 0) < 0 || (evImp.power || 0) < 0;
        const isLeading = ev.competitive && evImp.competitive_status === "leading";

        if (settle.counter_info && mit >= 100) {
          appendChip({ cls: "chip-shield", imgSrc: evImg, text: `🛡️ 100% 免疫：${ev.name}` });
          setStatus(`🛡️ 應對成功！完全免疫「${ev.name}」`, "is-ok");
          playComboPop(stepIdx++, "shield");
        } else if (isLeading) {
          appendChip({ cls: "chip-bonus", imgSrc: evImg, text: `🏆 領先獎勵：${ev.name}` });
          if (evImp.money) applyDelta("money", evImp.money, "is-gold");
          if (evImp.food) applyDelta("food", evImp.food, "is-pos");
          if (evImp.power) applyDelta("power", evImp.power, "is-cyan");
          setStatus(`🏆 競爭領先！「${ev.name}」獲得獎勵`, "is-gold");
          playComboPop(stepIdx++, "bonus");
        } else if (hasNeg) {
          const dParts = [];
          if (evImp.money) dParts.push(evImp.money > 0 ? `+$${evImp.money}` : `-$${Math.abs(evImp.money)}`);
          if (evImp.food) dParts.push(`${fmtSigned(evImp.food)}🥗`);
          if (evImp.power) dParts.push(`${fmtSigned(evImp.power)}⚡`);
          const mitNote = mit > 0 ? `（減傷 ${mit}%）` : "";
          appendChip({ cls: "chip-damage", imgSrc: evImg, text: `⚠️ ${ev.name} ${dParts.join(" ")}${mitNote}` });
          if (evImp.money) applyDelta("money", evImp.money);
          if (evImp.food) applyDelta("food", evImp.food);
          if (evImp.power) applyDelta("power", evImp.power);
          setStatus(`事件衝擊：${ev.name}${mitNote}`, "is-danger");
          playComboPop(stepIdx++, "damage");
        } else if (mit > 0) {
          appendChip({ cls: "chip-shield", imgSrc: evImg, text: `🛡️ 減傷 ${mit}%：${ev.name}` });
          setStatus(`🛡️ 應對卡減傷 ${mit}%`, "is-ok");
          playComboPop(stepIdx++, "shield");
        } else {
          appendChip({ cls: "chip-bonus", imgSrc: evImg, text: `📡 ${ev.name}` });
          setStatus(`事件結算：${ev.name}`);
          playComboPop(stepIdx++, "bonus");
        }
        await waitStep(nextDelay() + 190);
        if (skipped) return;
      }

      // 最終精準對齊結算後數值
      counters.money = Number(settle.end.money) || 0;
      counters.food = Number(settle.end.food) || 0;
      counters.power = Number(settle.end.power) || 0;
      paintCounters();

      if (settle.will_eliminate) {
        setStatus("💀 糧食耗盡，財團破產淘汰！", "is-danger");
        playComboPop(stepIdx++, "damage");
      } else {
        const md = Number(settle.money_delta) || 0;
        const fd = Number(settle.food_delta) || 0;
        const pd = Number(settle.power_delta) || 0;
        setStatus(
          `結算完成：💰 ${fmtSigned(md)} ｜ 🥗 ${fmtSigned(fd)} ｜ ⚡ ${fmtSigned(pd)}`,
          "is-ok"
        );
        playComboPop(stepIdx++, "settle_done");
      }

      await waitStep(settle.will_eliminate ? 1250 : 900);
      finish();
    })();
  });
}

function syncHistoryControls() {
  const h = currentState?.history || {};
  const isAction = Boolean(currentState && currentState.phase === "action");
  const canUndo = isAction && Boolean(h.can_undo);
  const undoCount = canUndo ? Number(h.undo_count || 0) : 0;

  let undoTitle = "目前沒有可撤銷的當日操作";
  if (canUndo) {
    undoTitle = `撤銷：${h.last_undo_label} [Ctrl+Z]`;
  } else if (isAction && h.locked_by_refresh) {
    undoTitle = "刷新商店前的操作已鎖定，無法撤銷";
  }

  document.querySelectorAll(".js-btn-undo").forEach((btn) => {
    btn.disabled = !canUndo;
    btn.title = undoTitle;
    const compact = btn.dataset.compact === "1";
    btn.textContent = compact
      ? (undoCount > 0 ? `↩ ${undoCount}` : "↩")
      : (undoCount > 0 ? `↩ 撤銷 (${undoCount})` : "↩ 撤銷");
  });
}

function performHistoryAction() {
  if (!currentState || currentState.active_player_id === null || currentState.phase !== "action") return;
  const h = currentState.history || {};
  if (!h.can_undo) return;
  playSfx("ui_click");
  apiPost("/api/action", {
    player_id: currentState.active_player_id,
    action: "undo",
  });
}

function getEndTurnReminders(state) {
  const items = [];
  let hasHandAction = false;
  if (!state || state.phase !== "action" || !state.active_player) {
    return { items, hasHandAction };
  }
  const p = state.active_player;
  const hand = Array.isArray(p.hand) ? p.hand : [];
  const ev = state.current_event;
  const pv = state.preview || {};

  // 1. 尚有同屬性應對卡未打出
  if (!p.counter_played && ev) {
    const matching = hand.filter((c) => c.card_type === "counter" && c.attr === ev.attr);
    if (matching.length > 0) {
      hasHandAction = true;
      const names = matching.slice(0, 2).map((c) => `【${c.name}】`).join("、");
      const more = matching.length > 2 ? ` 等 ${matching.length} 張` : "";
      items.push({
        level: "danger",
        icon: "🛡️",
        title: `尚有同屬性應對卡未打出`,
        detail: `本回合事件為【${ev.name}】（${attrLabel(ev.attr)}），手中有 ${names}${more} 可直接防禦。`,
      });
    }
  }

  // 2. 結算高風險警告（淘汰 / 跳電）
  if (pv.will_eliminate) {
    items.push({
      level: "danger",
      icon: "💀",
      title: "結算後合成糧食將歸零（直接淘汰）",
      detail: "請先確認是否要補糧、增建農田或啟動農田超頻卡。",
    });
  } else if (pv.blackout) {
    items.push({
      level: "warn",
      icon: "⚡",
      title: "電力不足，所有工廠將跳電停工",
      detail: "結算時所有工廠產出將歸零，可先確認是否能補電或改用其他超頻。",
    });
  }

  // 3. 尚有可對應現有建築的超頻增益卡未啟動
  if (!p.overclock_card) {
    const ownedTypes = new Set((p.buildings || []).map((b) => b.type));
    const usableBuffs = hand.filter((c) => c.card_type === "buff" && ownedTypes.has(c.target_type));
    if (usableBuffs.length > 0) {
      hasHandAction = true;
      const names = usableBuffs.slice(0, 2).map((c) => `【${c.name}】`).join("、");
      const more = usableBuffs.length > 2 ? ` 等 ${usableBuffs.length} 張` : "";
      items.push({
        level: "info",
        icon: "⚡",
        title: "本回合尚未啟動超頻增益卡",
        detail: `手中有 ${names}${more} 可搭配現有建築使用（每回合限用 1 張）。`,
      });
    }
  }

  return { items, hasHandAction };
}

function closeEndTurnConfirmModal() {
  if (endturnConfirmModal) endturnConfirmModal.classList.add("hidden");
}

function openEndTurnConfirmModal(reminder) {
  if (!endturnConfirmModal || !endturnConfirmList) return;
  endturnConfirmList.innerHTML = reminder.items
    .map(
      (it) => `
        <div class="endturn-reminder-item is-${it.level}">
          <div class="endturn-reminder-head">
            <span class="endturn-reminder-icon">${it.icon}</span>
            <strong>${it.title}</strong>
          </div>
          <p class="endturn-reminder-detail">${it.detail}</p>
        </div>
      `
    )
    .join("");
  if (btnEndturnOpenHand) {
    btnEndturnOpenHand.classList.toggle("hidden", !reminder.hasHandAction);
  }
  syncEndTurnRemindToggles();
  endturnConfirmModal.classList.remove("hidden");
  playSfx("ui_click");
}

async function triggerEndTurnWithFlip(opts = {}) {
  if (currentState && currentState.phase === "game_over") {
    renderGameOver();
    return;
  }
  if (!currentState || currentState.active_player_id === null || currentState.phase !== "action" || isEndingTurn) {
    return;
  }
  if (!opts.skipConfirm && !isSkipEndTurnRemind()) {
    const reminder = getEndTurnReminders(currentState);
    if (reminder.items.length > 0) {
      openEndTurnConfirmModal(reminder);
      return;
    }
  }
  closeEndTurnConfirmModal();
  isEndingTurn = true;
  hasFlippedCalendar = true;
  syncCalendarBeacon();
  playSfx("calendar_flip");
  closeHandDrawer();

  const curRound = currentState.round;
  const maxRounds = currentState.max_rounds;
  const nextLabel = curRound >= maxRounds ? "FINAL SETTLEMENT" : `DAY ${String(curRound + 1).padStart(2, "0")}`;
  if (dayTransText) {
    dayTransText.textContent = `DAY ${String(curRound).padStart(2, "0")} ➔ ${nextLabel}`;
  }
  if (dayTransition) dayTransition.classList.remove("hidden");

  try {
    const fast = isFastSettle();
    const waitMin = new Promise((resolve) => setTimeout(resolve, fast ? 320 : 120));
    const req = apiPost(
      "/api/end_turn",
      { player_id: currentState.active_player_id },
      { deferRender: true, silentSuccess: !fast }
    );
    const [, data] = await Promise.all([waitMin, req]);

    if (data && data.state) {
      if (!fast && data.settlement) {
        if (dayTransition) dayTransition.classList.add("hidden");
        await playSettlementShowcase(data.settlement, data.state);
      } else if (dayTransition && !fast) {
        await new Promise((resolve) => setTimeout(resolve, 200));
      }
      currentState = data.state;
      renderAll();
    }
  } finally {
    if (dayTransition) dayTransition.classList.add("hidden");
    if (settlementStage) settlementStage.classList.add("hidden");
    isEndingTurn = false;
  }
}

// ==========================================================================
// 事件綁定與桌面實體物件互動
// ==========================================================================

document.querySelectorAll(".mode-btn").forEach((btn) => {
  btn.addEventListener("click", () => {
    document.querySelectorAll(".mode-btn").forEach((b) => b.classList.remove("active"));
    btn.classList.add("active");
    selectedMode = btn.dataset.mode;
    const countGroup = document.getElementById("player-count-group");
    if (selectedMode === "solo") {
      countGroup.classList.add("hidden");
    } else {
      countGroup.classList.remove("hidden");
    }
  });
});

document.getElementById("btn-open-setup").addEventListener("click", () => {
  playSfx("ui_click");
  setupModal.classList.remove("hidden");
});

document.getElementById("btn-close-setup").addEventListener("click", () => {
  playSfx("ui_click");
  setupModal.classList.add("hidden");
});

btnResumeGame.addEventListener("click", async () => {
  if (btnResumeGame.disabled || !currentState || currentState.phase !== "action" || isBootTransitioning) return;
  playSfx("ui_click");
  setupModal.classList.add("hidden");
  startModal.classList.add("hidden");

  const active = currentState.active_player;
  const corpName = active?.name || "霓虹財團";
  const avatar = active?.avatar || active?.persona || selectedAvatar;
  const diffTitle = currentState.difficulty_meta?.title || "市場競爭";
  const dayNum = Number(currentState.round) || 1;

  await playGameStartTransition({
    corpName,
    avatar,
    diffTitle,
    dayNum,
    isResume: true,
    apiPromise: Promise.resolve(null),
    onReveal() {
      updateBgMood();
    },
  });
});

document.querySelectorAll("#avatar-picker .avatar-choice").forEach((btn) => {
  btn.addEventListener("click", () => {
    document.querySelectorAll("#avatar-picker .avatar-choice").forEach((b) => b.classList.remove("active"));
    btn.classList.add("active");
    selectedAvatar = btn.dataset.avatar || "human";
    const meta = AVATAR_META[selectedAvatar] || AVATAR_META.human;
    const prevImg = document.getElementById("setup-preview-avatar");
    const prevName = document.getElementById("setup-preview-name");
    if (prevImg) {
      prevImg.src = personaAvatarUrl(selectedAvatar);
      prevImg.className = `pixel-art avatar-frame avatar-setup avatar-${selectedAvatar}`;
    }
    if (prevName) {
      prevName.textContent = `${meta.label}（${meta.role}）`;
    }
  });
});

function syncDifficultyCards() {
  document.querySelectorAll("#diff-grid .diff-card").forEach((card) => {
    card.classList.toggle("active", card.dataset.difficulty === selectedDifficulty);
  });
}

document.querySelectorAll("#diff-grid .diff-card").forEach((card) => {
  card.addEventListener("click", () => {
    const nextDiff = card.dataset.difficulty || "normal";
    if (nextDiff !== selectedDifficulty) playSfx("tab_switch");
    selectedDifficulty = nextDiff;
    syncDifficultyCards();
  });
});

document.getElementById("btn-to-difficulty").addEventListener("click", () => {
  playSfx("ui_click");
  setupModal.classList.add("hidden");
  syncDifficultyCards();
  const chkSkip = document.getElementById("chk-skip-tutorial");
  if (chkSkip) chkSkip.checked = false;
  if (difficultyModal) difficultyModal.classList.remove("hidden");
});

function backToSetupFromDifficulty() {
  playSfx("ui_click");
  if (difficultyModal) difficultyModal.classList.add("hidden");
  setupModal.classList.remove("hidden");
}

document.getElementById("btn-diff-back").addEventListener("click", backToSetupFromDifficulty);
document.getElementById("btn-diff-back-top").addEventListener("click", backToSetupFromDifficulty);

function playGameStartTransition({ corpName, avatar, diffTitle, dayNum = 1, isResume = false, apiPromise, onReveal }) {
  return new Promise((resolve) => {
    if (isBootTransitioning) {
      Promise.resolve(apiPromise).then((data) => {
        if (onReveal) onReveal(data);
        resolve(data);
      });
      return;
    }

    const overlay = document.getElementById("boot-transition");
    const idBox = document.getElementById("boot-id-box");
    const avatarImg = document.getElementById("boot-avatar");
    const verifiedEl = document.getElementById("boot-verified");
    const line1 = document.getElementById("boot-line-1");
    const line2 = document.getElementById("boot-line-2");
    const line3 = document.getElementById("boot-line-3");
    const barFill = document.getElementById("boot-bar-fill");
    const stamp = document.getElementById("boot-online-stamp");
    const officeCanvas = document.getElementById("office-canvas");

    const reduceMotion =
      window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    if (!overlay || reduceMotion) {
      Promise.resolve(apiPromise).then((data) => {
        if (onReveal) onReveal(data);
        resolve(data);
      });
      return;
    }

    isBootTransitioning = true;
    let settled = false;
    let skipped = false;
    const timers = [];
    const schedule = (fn, ms) => {
      const id = setTimeout(() => {
        if (!skipped && !settled) fn();
      }, ms);
      timers.push(id);
    };

    const clearAllTimers = () => {
      while (timers.length) clearTimeout(timers.pop());
    };

    async function revealAndFinish(immediate) {
      if (settled) return;
      settled = true;
      clearAllTimers();
      window.removeEventListener("keydown", onKeySkip, true);

      const data = await Promise.resolve(apiPromise);
      if (onReveal) onReveal(data);

      if (officeCanvas) {
        officeCanvas.classList.remove("is-waking");
        void officeCanvas.offsetWidth;
        officeCanvas.classList.add("is-waking");
        setTimeout(() => officeCanvas.classList.remove("is-waking"), 680);
      }

      if (immediate) {
        overlay.classList.add("hidden");
        overlay.classList.remove("is-revealing");
        isBootTransitioning = false;
        resolve(data);
        return;
      }

      overlay.classList.add("is-revealing");
      setTimeout(() => {
        overlay.classList.add("hidden");
        overlay.classList.remove("is-revealing");
        isBootTransitioning = false;
        resolve(data);
      }, 320);
    }

    function onKeySkip(e) {
      if (e.code === "Space" || e.code === "Enter" || e.code === "Escape") {
        e.preventDefault();
        e.stopPropagation();
        if (skipped || settled) return;
        skipped = true;
        if (window.NeonAudio && typeof window.NeonAudio.stopBootVoice === "function") {
          window.NeonAudio.stopBootVoice();
        }
        revealAndFinish(true);
      }
    }

    // 重置登入面板狀態
    overlay.classList.remove("hidden", "is-revealing");
    if (idBox) idBox.classList.remove("is-verified");
    if (avatarImg) avatarImg.src = personaAvatarUrl(avatar);
    if (verifiedEl) verifiedEl.textContent = "SCANNING";
    if (line1) {
      line1.textContent = isResume
        ? "> NEON-OS v7.0 // RECONNECTING GRID..."
        : "> NEON-OS v7.0 // GRID LINK INITIALIZING...";
      line1.classList.remove("is-show");
    }
    if (line2) {
      line2.textContent = `> CORP: ${corpName} // ${diffTitle}`;
      line2.classList.remove("is-show");
    }
    if (line3) {
      line3.textContent = "> POWER GRID: STANDBY";
      line3.classList.remove("is-show");
    }
    if (barFill) barFill.style.width = "0%";
    if (stamp) {
      stamp.textContent = `GRID ONLINE // DAY ${String(dayNum).padStart(2, "0")}`;
      stamp.classList.remove("is-show");
    }

    window.addEventListener("keydown", onKeySkip, true);

    // 0ms: 繼電器開機音效 + 第一行
    playSfx("boot_init");
    if (line1) line1.classList.add("is-show");

    // 220ms: 第二行 + 充能條開始 + 機械副官語音
    schedule(() => {
      if (line2) line2.classList.add("is-show");
      if (barFill) barFill.style.width = "100%";
      if (window.NeonAudio && typeof window.NeonAudio.playBootVoice === "function") {
        window.NeonAudio.playBootVoice();
      }
    }, 220);

    // 740ms: 生物辨識通過 + 第三行
    schedule(() => {
      if (idBox) idBox.classList.add("is-verified");
      if (verifiedEl) verifiedEl.textContent = "ID VERIFIED";
      if (line3) {
        line3.textContent = "> POWER GRID: ONLINE [OK]";
        line3.classList.add("is-show");
      }
    }, 740);

    // 1320ms: GRID ONLINE 印章 + 確認鐘鳴
    schedule(() => {
      if (stamp) stamp.classList.add("is-show");
      playSfx("boot_online");
    }, 1320);

    // 2150ms: 揭曉辦公室並依序通電喚醒（至少等 /api/new 完成）
    schedule(() => {
      revealAndFinish(false);
    }, 2150);
  });
}

document.getElementById("btn-start-game").addEventListener("click", async () => {
  playSfx("ui_click");
  const count = Number(document.getElementById("input-player-count").value || 4);
  const name = document.getElementById("input-human-name").value.trim() || "霓虹財團";
  const skipTut = Boolean(document.getElementById("chk-skip-tutorial")?.checked);
  const diffTitleMap = { easy: "政府補貼", normal: "市場競爭", hard: "資本寒冬" };
  const diffTitle = diffTitleMap[selectedDifficulty] || "市場競爭";

  lastTurnKey = null;
  endingShownForMatch = false;
  activeDevice = "room";
  closeHandDrawer();
  closeEndingScreen();
  if (difficultyModal) difficultyModal.classList.add("hidden");
  setupModal.classList.add("hidden");
  startModal.classList.add("hidden");
  gameoverModal.classList.add("hidden");

  const apiPromise = apiPost(
    "/api/new",
    {
      mode: selectedMode,
      player_count: selectedMode === "solo" ? 1 : count,
      human_name: name,
      human_avatar: selectedAvatar,
      difficulty: selectedDifficulty,
    },
    { deferRender: true, silentSuccess: true }
  );

  await playGameStartTransition({
    corpName: name,
    avatar: selectedAvatar,
    diffTitle,
    apiPromise,
    onReveal(data) {
      if (data && data.state) {
        currentState = data.state;
        renderAll();
      }
    },
  });

  if (currentState && currentState.phase === "action") {
    if (skipTut) {
      closeTutorial(true);
    } else if (typeof startTutorial === "function") {
      startTutorial(0);
    }
  }
});

// 桌面物件點擊進入裝置介面
if (propTv) propTv.addEventListener("click", () => openDevice("tv"));
if (propComputer) propComputer.addEventListener("click", () => openDevice("computer"));
if (propDiorama) propDiorama.addEventListener("click", () => openDevice("diorama"));
if (propHandDeck) propHandDeck.addEventListener("click", () => openHandDrawer());
if (propCalendar) propCalendar.addEventListener("click", () => triggerEndTurnWithFlip());

["prop-res-money", "prop-res-food", "prop-res-power"].forEach((id) => {
  const el = document.getElementById(id);
  if (el) el.addEventListener("click", () => openDevice("computer", "finance"));
});

// 裝置頂部返回與跨裝置跳轉
document.getElementById("btn-tv-close").addEventListener("click", () => closeDevice());
document.getElementById("btn-tv-to-shop").addEventListener("click", () => openDevice("computer", "shop"));
document.getElementById("btn-event-open-shop").addEventListener("click", () => openDevice("computer", "shop"));
document.getElementById("btn-tv-open-hand").addEventListener("click", () => openHandDrawer());

document.getElementById("btn-comp-close").addEventListener("click", () => closeDevice());
document.getElementById("btn-comp-to-diorama").addEventListener("click", () => openDevice("diorama"));
document.getElementById("btn-comp-to-tv").addEventListener("click", () => openDevice("tv"));

document.getElementById("btn-dio-close").addEventListener("click", () => closeDevice());
document.getElementById("btn-dio-to-tech").addEventListener("click", () => openDevice("computer", "tech"));
document.getElementById("btn-dio-to-shop").addEventListener("click", () => openDevice("computer", "shop"));
document.getElementById("btn-dio-open-hand").addEventListener("click", () => openHandDrawer());

// 電腦側欄分頁切換
document.querySelectorAll("#comp-tabs .comp-tab-btn").forEach((btn) => {
  btn.addEventListener("click", () => {
    const nextTab = btn.dataset.compTab || "shop";
    if (nextTab !== activeCompTab) playSfx("tab_switch");
    activeCompTab = nextTab;
    applyCompTab();
    if (activeDevice === "computer" && !tutorialInternalSwitch && typeof maybeShowCompTabJitHint === "function") {
      maybeShowCompTabJitHint();
    }
  });
});

if (btnCompEndTurn) {
  btnCompEndTurn.addEventListener("click", () => {
    openDevice("room");
    triggerEndTurnWithFlip();
  });
}

// 當日撤銷按鈕
document.querySelectorAll(".js-btn-undo").forEach((btn) => {
  btn.addEventListener("click", () => performHistoryAction());
});

// 每日結算前條件式提醒彈窗按鈕
const btnCloseEndturnConfirm = document.getElementById("btn-close-endturn-confirm");
const btnEndturnCancel = document.getElementById("btn-endturn-cancel");
const btnEndturnProceed = document.getElementById("btn-endturn-proceed");
if (btnCloseEndturnConfirm) {
  btnCloseEndturnConfirm.addEventListener("click", () => {
    playSfx("ui_click");
    closeEndTurnConfirmModal();
  });
}
if (btnEndturnCancel) {
  btnEndturnCancel.addEventListener("click", () => {
    playSfx("ui_click");
    closeEndTurnConfirmModal();
  });
}
if (btnEndturnOpenHand) {
  btnEndturnOpenHand.addEventListener("click", () => {
    playSfx("ui_click");
    closeEndTurnConfirmModal();
    openHandDrawer();
  });
}
if (btnEndturnProceed) {
  btnEndturnProceed.addEventListener("click", () => {
    closeEndTurnConfirmModal();
    openDevice("room");
    triggerEndTurnWithFlip({ skipConfirm: true });
  });
}
if (endturnConfirmModal) {
  endturnConfirmModal.addEventListener("click", (e) => {
    if (e.target === endturnConfirmModal) closeEndTurnConfirmModal();
  });
}

// 共用底部手牌抽屜關閉
document.getElementById("btn-close-hand").addEventListener("click", () => closeHandDrawer());
if (handDrawerBackdrop) {
  handDrawerBackdrop.addEventListener("click", (e) => {
    if (e.target === handDrawerBackdrop) closeHandDrawer();
  });
}

const btnRefreshShop = document.getElementById("btn-refresh-shop");
btnRefreshShop.addEventListener("click", () => {
  if (!currentState || currentState.active_player_id === null) return;
  apiPost(
    "/api/action",
    {
      player_id: currentState.active_player_id,
      action: "refresh_shop",
    },
    { triggerEl: btnRefreshShop }
  );
});

// 系統選單與規則／結算彈窗
document.getElementById("btn-open-settings").addEventListener("click", () => {
  playSfx("ui_click");
  openSettingsModal();
});
document.getElementById("btn-close-settings").addEventListener("click", () => {
  playSfx("ui_click");
  closeSettingsModal();
});
if (settingsModal) {
  settingsModal.addEventListener("click", (e) => {
    if (e.target === settingsModal) closeSettingsModal();
  });
}

document.getElementById("btn-open-new").addEventListener("click", () => {
  playSfx("ui_click");
  closeSettingsModal();
  openTitleScreen();
});

document.getElementById("btn-open-rules").addEventListener("click", () => {
  playSfx("ui_click");
  closeSettingsModal();
  rulesModal.classList.remove("hidden");
});

document.getElementById("btn-start-rules").addEventListener("click", () => {
  playSfx("ui_click");
  rulesModal.classList.remove("hidden");
});

const btnStartSettings = document.getElementById("btn-start-settings");
if (btnStartSettings) {
  btnStartSettings.addEventListener("click", () => {
    playSfx("ui_click");
    openSettingsModal();
  });
}

document.querySelectorAll(".title-menu-item").forEach((el) => {
  el.addEventListener("mouseenter", () => {
    if (!el.disabled) playSfx("hover_subtle");
  });
  el.addEventListener("focus", () => {
    if (!el.disabled) playSfx("hover_subtle");
  });
});

document.getElementById("btn-close-rules").addEventListener("click", () => {
  playSfx("ui_click");
  rulesModal.classList.add("hidden");
});

const btnEndingNext = document.getElementById("btn-ending-next");
if (btnEndingNext) {
  btnEndingNext.addEventListener("click", () => {
    playSfx("ui_click");
    closeEndingScreen();
    renderGameOver();
  });
}

if (endingModal) {
  endingModal.addEventListener("click", (e) => {
    if (e.target.closest("#btn-ending-next")) return;
    const box = document.getElementById("ending-narrative-box");
    if (box && !box.classList.contains("is-text-visible")) {
      revealEndingTextNow();
    }
  });
}

const btnReplayEnding = document.getElementById("btn-gameover-replay-ending");
if (btnReplayEnding) {
  btnReplayEnding.addEventListener("click", () => {
    playSfx("ui_click");
    gameoverModal.classList.add("hidden");
    showEndingScreen({ immediateText: true });
  });
}

document.getElementById("btn-play-again").addEventListener("click", () => {
  playSfx("ui_click");
  gameoverModal.classList.add("hidden");
  openTitleScreen();
});

rulesModal.addEventListener("click", (e) => {
  if (e.target === rulesModal) rulesModal.classList.add("hidden");
});

setupModal.addEventListener("click", (e) => {
  if (e.target === setupModal) setupModal.classList.add("hidden");
});

document.querySelectorAll("[data-inspect]").forEach((el) => {
  el.addEventListener("mouseenter", () => {
    setInspectHint(el.getAttribute("data-inspect") || "");
    playSfx("hover_subtle");
  });
  el.addEventListener("focus", () => setInspectHint(el.getAttribute("data-inspect") || ""));
  el.addEventListener("mouseleave", () => setInspectHint(""));
  el.addEventListener("blur", () => setInspectHint(""));
});

function initAudioSettingsUi() {
  const btnSfxMute = document.getElementById("btn-toggle-sfx-mute");
  const sliderSfx = document.getElementById("slider-sfx-vol");
  const valSfx = document.getElementById("val-sfx-vol");
  const btnTestSfx = document.getElementById("btn-test-sfx");
  const btnRainMute = document.getElementById("btn-toggle-rain-mute");
  const sliderRain = document.getElementById("slider-rain-vol");
  const valRain = document.getElementById("val-rain-vol");
  const btnBgmMute = document.getElementById("btn-toggle-bgm-mute");
  const sliderBgm = document.getElementById("slider-bgm-vol");
  const valBgm = document.getElementById("val-bgm-vol");
  const btnSetBgmPrev = document.getElementById("btn-settings-bgm-prev");
  const btnSetBgmToggle = document.getElementById("btn-settings-bgm-toggle");
  const btnSetBgmNext = document.getElementById("btn-settings-bgm-next");
  if (!window.NeonAudio) return;

  function syncUi() {
    const st = window.NeonAudio.getSettings();
    const sfxPct = Math.round(st.sfxVolume * 100);
    const rainPct = Math.round(st.rainVolume * 100);
    const bgmPct = Math.round((st.bgmVolume ?? 0.48) * 100);
    if (sliderSfx) sliderSfx.value = String(sfxPct);
    if (valSfx) valSfx.textContent = `${sfxPct}%`;
    if (btnSfxMute) {
      btnSfxMute.textContent = st.sfxMuted ? "🔇" : "🔊";
      btnSfxMute.classList.toggle("is-muted", st.sfxMuted);
    }
    if (sliderRain) sliderRain.value = String(rainPct);
    if (valRain) valRain.textContent = `${rainPct}%`;
    if (btnRainMute) {
      btnRainMute.textContent = st.rainMuted ? "🔇" : "🌧️";
      btnRainMute.classList.toggle("is-muted", st.rainMuted);
    }
    if (sliderBgm) sliderBgm.value = String(bgmPct);
    if (valBgm) valBgm.textContent = `${bgmPct}%`;
    if (btnBgmMute) {
      btnBgmMute.textContent = st.bgmMuted ? "🔇" : "🎵";
      btnBgmMute.classList.toggle("is-muted", Boolean(st.bgmMuted));
    }
  }

  if (btnSfxMute) {
    btnSfxMute.addEventListener("click", () => {
      const cur = window.NeonAudio.getSettings();
      window.NeonAudio.setSfxMuted(!cur.sfxMuted);
      syncUi();
      if (cur.sfxMuted) playSfx("ui_click");
    });
  }
  if (sliderSfx) {
    sliderSfx.addEventListener("input", () => {
      window.NeonAudio.setSfxVolume(Number(sliderSfx.value) / 100);
      syncUi();
    });
  }
  if (btnTestSfx) {
    const testCycle = ["buy_card", "build", "tech_up", "calendar_flip"];
    let testIdx = 0;
    btnTestSfx.addEventListener("click", () => {
      playSfx(testCycle[testIdx]);
      testIdx = (testIdx + 1) % testCycle.length;
    });
  }
  if (btnRainMute) {
    btnRainMute.addEventListener("click", () => {
      const cur = window.NeonAudio.getSettings();
      window.NeonAudio.setRainMuted(!cur.rainMuted);
      syncUi();
    });
  }
  if (sliderRain) {
    sliderRain.addEventListener("input", () => {
      window.NeonAudio.setRainVolume(Number(sliderRain.value) / 100);
      syncUi();
    });
  }
  if (btnBgmMute) {
    btnBgmMute.addEventListener("click", () => {
      const cur = window.NeonAudio.getSettings();
      window.NeonAudio.setBgmMuted(!cur.bgmMuted);
      syncUi();
    });
  }
  if (sliderBgm) {
    sliderBgm.addEventListener("input", () => {
      window.NeonAudio.setBgmVolume(Number(sliderBgm.value) / 100);
      syncUi();
    });
  }
  if (btnSetBgmPrev) {
    btnSetBgmPrev.addEventListener("click", () => {
      playSfx("ui_click");
      window.NeonAudio.prevTrack();
    });
  }
  if (btnSetBgmToggle) {
    btnSetBgmToggle.addEventListener("click", () => {
      playSfx("ui_click");
      window.NeonAudio.toggleBgmPlay();
    });
  }
  if (btnSetBgmNext) {
    btnSetBgmNext.addEventListener("click", () => {
      playSfx("ui_click");
      window.NeonAudio.nextTrack();
    });
  }

  syncUi();
}

function fmtSec(sec) {
  const s = Math.max(0, Math.floor(Number(sec) || 0));
  const m = Math.floor(s / 60);
  const r = s % 60;
  return `${String(m).padStart(2, "0")}:${String(r).padStart(2, "0")}`;
}

function initJukeboxUi() {
  if (!window.NeonAudio || typeof window.NeonAudio.onBgmChange !== "function") return;

  const missingBanner = document.getElementById("jukebox-missing-banner");
  const folderPathEl = document.getElementById("jukebox-folder-path");
  const nowNumEl = document.getElementById("jukebox-now-num");
  const nowTitleEl = document.getElementById("jukebox-now-title");
  const nowBadgeEl = document.getElementById("jukebox-now-badge");
  const fileMetaEl = document.getElementById("jukebox-file-meta");
  const timeCurEl = document.getElementById("jukebox-time-cur");
  const timeTotalEl = document.getElementById("jukebox-time-total");
  const progressBar = document.getElementById("jukebox-progress-bar");
  const progressFill = document.getElementById("jukebox-progress-fill");
  const btnPrev = document.getElementById("btn-bgm-prev");
  const btnToggle = document.getElementById("btn-bgm-toggle");
  const btnNext = document.getElementById("btn-bgm-next");
  const btnMode = document.getElementById("btn-bgm-mode");
  const btnRescan = document.getElementById("btn-bgm-rescan");
  const filtersWrap = document.getElementById("jukebox-filters");
  const trackListEl = document.getElementById("jukebox-track-list");
  const compPlayingDot = document.getElementById("comp-bgm-playing");
  const settingsTitleEl = document.getElementById("settings-bgm-title");
  const settingsToggleEl = document.getElementById("btn-settings-bgm-toggle");
  const selectSettingsBgm = document.getElementById("select-settings-bgm");

  let lastTrackSig = "";

  function syncBgmTrackCatalog(tracks) {
    const list = Array.isArray(tracks) ? tracks : [];
    const sig = list.map((t) => t.id).join("|");
    if (sig === lastTrackSig) return false;
    lastTrackSig = sig;

    if (filtersWrap) {
      const featCount = list.filter((t) => t.featured).length;
      const btnFeat = filtersWrap.querySelector('[data-jb-filter="featured"]');
      const btnAll = filtersWrap.querySelector('[data-jb-filter="all"]');
      if (btnFeat) btnFeat.textContent = `★ 精選 ${featCount} 首`;
      if (btnAll) btnAll.textContent = `💿 全部曲目 (${list.length})`;
    }

    if (selectSettingsBgm && list.length > 0) {
      selectSettingsBgm.innerHTML = "";
      const featGroup = document.createElement("optgroup");
      featGroup.label = "★ 精選曲目";
      const allGroup = document.createElement("optgroup");
      allGroup.label = "💿 全部曲目";

      list.forEach((t, idx) => {
        const label = `#${String(idx + 1).padStart(2, "0")} ${t.title}`;
        if (t.featured) {
          const optF = document.createElement("option");
          optF.value = String(idx);
          optF.textContent = label;
          featGroup.appendChild(optF);
        }
        const optA = document.createElement("option");
        optA.value = String(idx);
        optA.textContent = label;
        allGroup.appendChild(optA);
      });

      if (featGroup.children.length > 0) selectSettingsBgm.appendChild(featGroup);
      selectSettingsBgm.appendChild(allGroup);
    }
    return true;
  }

  if (selectSettingsBgm) {
    selectSettingsBgm.addEventListener("change", () => {
      const idx = Number(selectSettingsBgm.value);
      if (Number.isNaN(idx)) return;
      playSfx("ui_click");
      const ok = window.NeonAudio.playTrack(idx);
      if (!ok) {
        showToast("請先將音樂檔放入 web/assets/bgm/ 資料夾", "error");
      }
    });
  }
  syncBgmTrackCatalog(window.NeonAudio.BGM_TRACKS);

  let jbFilter = "featured";
  let lastRenderedTrackId = null;
  let lastRenderedFilter = null;
  let lastRenderedPlaying = null;

  const MODE_LABELS = {
    order: "🔁 循序播放",
    loop_one: "🔂 單曲循環",
    shuffle: "🔀 隨機播放",
  };

  function renderTrackList(st) {
    if (!trackListEl) return;
    if (
      lastRenderedTrackId === st.track?.id &&
      lastRenderedFilter === jbFilter &&
      lastRenderedPlaying === st.playing &&
      trackListEl.children.length > 0
    ) {
      return;
    }
    lastRenderedTrackId = st.track?.id || null;
    lastRenderedFilter = jbFilter;
    lastRenderedPlaying = st.playing;

    const indexed = (st.tracks || []).map((t, idx) => ({ track: t, idx }));
    const filtered = indexed.filter(({ track }) => {
      if (jbFilter === "featured") return track.featured;
      return true;
    });

    trackListEl.innerHTML = "";
    filtered.forEach(({ track, idx }) => {
      const btn = document.createElement("button");
      const active = idx === st.trackIndex;
      btn.type = "button";
      btn.className = `jukebox-track-row${active ? " is-active" : ""}`;

      const left = document.createElement("div");
      left.className = "jb-row-left";

      const num = document.createElement("span");
      num.className = "jb-row-num mono-num";
      num.textContent = active && st.playing ? "♪" : String(idx + 1).padStart(2, "0");

      const title = document.createElement("span");
      title.className = "jb-row-title";
      title.textContent = track.title;

      left.appendChild(num);
      left.appendChild(title);

      if (track.featured) {
        const tag = document.createElement("span");
        tag.className = "jb-row-tag";
        tag.textContent = "★ 精選";
        left.appendChild(tag);
      }

      const dur = document.createElement("span");
      dur.className = "jb-row-dur mono-num";
      dur.textContent = track.end !== null ? fmtSec(track.end - track.start) : "--:--";

      btn.appendChild(left);
      btn.appendChild(dur);
      btn.addEventListener("click", () => {
        playSfx("ui_click");
        const ok = window.NeonAudio.playTrack(idx);
        if (!ok) {
          showToast("請先將音樂檔放入 web/assets/bgm/ 資料夾", "error");
        }
      });
      trackListEl.appendChild(btn);
    });
  }

  function renderJukebox(st) {
    const catalogChanged = syncBgmTrackCatalog(st.tracks);
    if (catalogChanged) {
      lastRenderedTrackId = null;
    }
    if (missingBanner) {
      missingBanner.classList.toggle("hidden", st.available);
      if (!st.available) {
        const titleEl = missingBanner.querySelector(".jb-missing-title");
        const descs = missingBanner.querySelectorAll(".jb-missing-desc");
        if (st.cloudMode) {
          if (titleEl) titleEl.textContent = "☁ 雲端展示版（精簡音訊模式）";
          if (descs[0]) {
            descs[0].textContent =
              "為符合 GitHub 單檔容量與版權規範，線上部署版未附上大型原聲帶音檔；操作音效與雨夜環境音仍完整保留。";
          }
          if (descs[1]) {
            descs[1].textContent =
              "若於本機遊玩，將音檔放入上方資料夾並重新掃描即可啟用完整點唱機。";
          }
        } else {
          if (titleEl) titleEl.textContent = "⚠ 尚未偵測到音樂檔";
          if (descs[0]) {
            descs[0].innerHTML =
              "請將下載好的 VA-11 Hall-A 音檔（<code>.mp3</code> / <code>.m4a</code> / <code>.ogg</code> / <code>.webm</code> / <code>.opus</code> / <code>.wav</code>）直接放入：";
          }
          if (descs[1]) {
            descs[1].textContent =
              "免重新命名，放好後按上方「重新掃描音樂檔」即可立即播放與切歌。";
          }
        }
      }
    }
    if (folderPathEl && st.folder) folderPathEl.textContent = st.folder;

    if (nowNumEl) nowNumEl.textContent = `#${String(st.trackIndex + 1).padStart(2, "0")}`;
    if (nowTitleEl) nowTitleEl.textContent = st.track ? st.track.title : "--";
    if (nowBadgeEl) {
      if (st.track?.featured) {
        nowBadgeEl.textContent = "★ 精選";
        nowBadgeEl.classList.remove("hidden");
      } else {
        nowBadgeEl.classList.add("hidden");
      }
    }

    if (fileMetaEl) {
      if (st.error) {
        fileMetaEl.textContent = st.error;
      } else if (st.available) {
        fileMetaEl.textContent = `${st.filename} (${st.sizeMb.toFixed(1)} MB)`;
      } else if (st.cloudMode) {
        fileMetaEl.textContent = "線上版未附 BGM";
      } else {
        fileMetaEl.textContent = "尚未載入音檔";
      }
    }

    if (timeCurEl) timeCurEl.textContent = fmtSec(st.elapsed);
    if (timeTotalEl) timeTotalEl.textContent = st.duration > 0 ? fmtSec(st.duration) : "--:--";
    if (progressFill) progressFill.style.width = `${(st.ratio * 100).toFixed(1)}%`;

    if (btnToggle) btnToggle.textContent = st.playing ? "⏸ 暫停" : "▶ 播放";
    if (btnMode) btnMode.textContent = MODE_LABELS[st.mode] || MODE_LABELS.order;
    if (compPlayingDot) compPlayingDot.classList.toggle("hidden", !st.playing);

    if (settingsTitleEl) {
      if (st.available && st.track) {
        settingsTitleEl.textContent = st.track.title;
      } else if (st.cloudMode) {
        settingsTitleEl.textContent = "線上版未附 BGM";
      } else {
        settingsTitleEl.textContent = "尚未放入音樂檔";
      }
    }
    if (settingsToggleEl) {
      settingsToggleEl.textContent = st.playing ? "⏸" : "▶";
    }
    if (selectSettingsBgm) {
      selectSettingsBgm.disabled = !st.available;
      if (st.available) {
        const targetVal = String(st.trackIndex);
        if (selectSettingsBgm.querySelector(`option[value="${targetVal}"]`)) {
          selectSettingsBgm.value = targetVal;
        }
      }
    }

    renderTrackList(st);
  }

  if (btnPrev) btnPrev.addEventListener("click", () => { playSfx("ui_click"); window.NeonAudio.prevTrack(); });
  if (btnNext) btnNext.addEventListener("click", () => { playSfx("ui_click"); window.NeonAudio.nextTrack(); });
  if (btnToggle) {
    btnToggle.addEventListener("click", () => {
      playSfx("ui_click");
      const cur = window.NeonAudio.getBgmState();
      if (!cur.available) {
        showToast("尚未偵測到音樂檔，請放入 web/assets/bgm/ 後重新掃描", "error");
        return;
      }
      window.NeonAudio.toggleBgmPlay();
    });
  }
  if (btnMode) {
    btnMode.addEventListener("click", () => {
      playSfx("tab_switch");
      window.NeonAudio.setBgmMode();
    });
  }
  if (btnRescan) {
    btnRescan.addEventListener("click", async () => {
      playSfx("ui_click");
      const st = await window.NeonAudio.refreshBgmSource();
      if (st.available) {
        showToast(`已載入音樂檔：${st.filename} (${st.sizeMb.toFixed(1)} MB)`, "success");
      } else {
        showToast("資料夾內仍未找到支援的音訊檔", "error");
      }
    });
  }
  if (progressBar) {
    progressBar.addEventListener("click", (e) => {
      const rect = progressBar.getBoundingClientRect();
      if (rect.width <= 0) return;
      const ratio = (e.clientX - rect.left) / rect.width;
      window.NeonAudio.seekTrackRatio(ratio);
    });
  }
  if (filtersWrap) {
    filtersWrap.querySelectorAll(".jukebox-filter-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        playSfx("tab_switch");
        filtersWrap.querySelectorAll(".jukebox-filter-btn").forEach((b) => b.classList.remove("active"));
        btn.classList.add("active");
        jbFilter = btn.dataset.jbFilter || "featured";
        renderTrackList(window.NeonAudio.getBgmState());
      });
    });
  }

  window.NeonAudio.onBgmChange(renderJukebox);
}

// ==========================================================================
// 實戰互動式新手引導（7 步核心經營圖示短句）＋ 單行即時微提示
// ==========================================================================
const TUTORIAL_STORAGE_KEY = "neon_grid_tutorial_done_v3";
const JIT_STORAGE_KEY = "neon_grid_jit_seen_v1";
const JIT_HINTS = {
  diorama: "🏙️ 沙盤：工廠賺錢、農田保糧、電廠供電。鎖住的升級去電腦「研發」解鎖。",
  comp_tech: "🔬 研發：主科技解鎖高階卡，下方專精樹解鎖建築升級與被動。",
  comp_finance: "📊 試算：系統已算好結算增減，有紅字就先補農田或電廠。",
  hand_drawer: "🎴 手牌：同色應對卡防事件；每回合還能打 1 張超頻卡衝產出。",
};

const TUTORIAL_STEPS = [
  {
    id: "goal_resources",
    device: "room",
    target: ".desk-resources-rack",
    title: "🎯 目標與三大資源",
    body: "🏆 15 回合後 💰 金錢最多者獲勝\n🥗 糧食歸零立刻破產 ｜ ⚡ 電力不足工廠停工\n數字旁紅綠括號 ＝ 本回合預估增減",
    tip: "",
    nextLabel: "核心經營：沙盤 →",
    showPrev: false,
  },
  {
    id: "diorama_core",
    device: "diorama",
    target: "#buildings-panel",
    title: "🏗️ 核心經營：產業沙盤（桌右）",
    body: "🏭 工廠賺 💰（會消耗糧食與電力）\n🌱 農田產 🥗 ｜ ⚡ 電廠產 ⚡\n擴建與升階建築，才是滾大資金的根本！",
    tip: "",
    nextLabel: "都市災變：電視 →",
    showPrev: true,
  },
  {
    id: "tv_events",
    device: "tv",
    target: ".event-radar-grid",
    title: "📺 防禦災變：新聞電視（左上）",
    body: "左：本回合災變（不防會扣資源或減產）\n右：下回合預告，方便提前囤牌\n必須打「同顏色屬性」應對卡才能防禦",
    tip: "",
    nextLabel: "採購強化：交易所 →",
    showPrev: true,
  },
  {
    id: "comp_shop",
    device: "computer",
    compTab: "shop",
    target: "#shop-panel",
    title: "🏪 買牌強化：電腦交易所（桌左）",
    body: "🛡️ 上區應對卡：防禦事件（每回首刷免費）\n⚡ 下區超頻卡：讓整排建築產出暴衝\n同區連買會漲價，買完記得控管預算",
    tip: "",
    nextLabel: "解鎖高階：研發 →",
    showPrev: true,
  },
  {
    id: "comp_tech",
    device: "computer",
    compTab: "tech",
    target: "#tech-panel",
    title: "🔬 解鎖高階：研發中心",
    body: "上方主科技：解鎖高階卡（鐵 → 銅 → 銀 → 金）\n下方專精樹：解鎖建築升級與強力被動",
    tip: "",
    nextLabel: "結算防呆：損益試算 →",
    showPrev: true,
  },
  {
    id: "comp_finance",
    device: "computer",
    compTab: "finance",
    target: "#comp-pane-finance",
    title: "📊 結算防呆：損益試算",
    body: "系統已算好本回合全部收支，免自己心算\n看到紅字警告 → 先補農田、電廠或防禦卡",
    tip: "",
    nextLabel: "手牌與結束回合 →",
    showPrev: true,
  },
  {
    id: "hand_deck",
    device: "room",
    target: "#prop-hand-deck",
    title: "🎴 使用手牌：企業手牌盒（桌前）",
    body: "交易所買來的卡全在這裡（無張數上限）\n點應對卡防災 ｜ 每回限打 1 張超頻卡",
    tip: "",
    nextLabel: "最後：翻日曆結算 →",
    showPrev: true,
  },
  {
    id: "end_calendar",
    device: "room",
    target: "#prop-calendar",
    title: "📅 結束回合：翻頁日曆（右下）",
    body: "確認桌中紅綠預估沒變紅 → 點日曆看產線逐卡結算！\n經營擴產 ＋ 防災 ＋ 超頻 ＝ 稱霸電網",
    tip: "",
    nextLabel: "開始指揮！",
    showPrev: true,
  },
];

let jitSeen = new Set();
let jitHideTimer = null;

function loadJitSeen() {
  try {
    const raw = window.localStorage.getItem(JIT_STORAGE_KEY);
    if (raw) {
      const arr = JSON.parse(raw);
      if (Array.isArray(arr)) jitSeen = new Set(arr);
    }
  } catch {
    jitSeen = new Set();
  }
}

function saveJitSeen() {
  try {
    window.localStorage.setItem(JIT_STORAGE_KEY, JSON.stringify([...jitSeen]));
  } catch {
    // ignore storage failures
  }
}

function clearJitSeen() {
  jitSeen.clear();
  try {
    window.localStorage.removeItem(JIT_STORAGE_KEY);
  } catch {
    // ignore storage failures
  }
}

function hideJitHint() {
  if (jitHideTimer !== null) {
    clearTimeout(jitHideTimer);
    jitHideTimer = null;
  }
  const bar = document.getElementById("jit-hint-bar");
  if (bar) bar.classList.add("hidden");
}

function showJitHint(key, overrideText = "") {
  const text = overrideText || JIT_HINTS[key];
  if (!text) return;
  if (!overrideText && key) {
    if (jitSeen.has(key)) return;
    jitSeen.add(key);
    saveJitSeen();
  }
  const bar = document.getElementById("jit-hint-bar");
  const textEl = document.getElementById("jit-hint-text");
  if (!bar || !textEl) return;
  textEl.textContent = text;
  bar.classList.remove("hidden");
  if (jitHideTimer !== null) clearTimeout(jitHideTimer);
  jitHideTimer = setTimeout(() => {
    bar.classList.add("hidden");
    jitHideTimer = null;
  }, 6500);
}

function maybeShowCompTabJitHint() {
  if (activeCompTab === "tech") showJitHint("comp_tech");
  else if (activeCompTab === "finance") showJitHint("comp_finance");
}

function initJitHintsUi() {
  loadJitSeen();
  const closeBtn = document.getElementById("btn-jit-close");
  if (closeBtn) {
    closeBtn.addEventListener("click", () => {
      playSfx("ui_click");
      hideJitHint();
    });
  }
}

function markAllJitSeen() {
  Object.keys(JIT_HINTS).forEach((k) => jitSeen.add(k));
  saveJitSeen();
}

let tutorialActive = false;
let tutorialStepIdx = 0;
let tutorialInternalSwitch = false;
let tutorialRafId = null;

function hasCompletedTutorial() {
  try {
    return window.localStorage.getItem(TUTORIAL_STORAGE_KEY) === "1";
  } catch {
    return false;
  }
}

function markTutorialCompleted() {
  try {
    window.localStorage.setItem(TUTORIAL_STORAGE_KEY, "1");
  } catch {
    // ignore storage failures
  }
}

function getTutorialEls() {
  return {
    overlay: document.getElementById("tutorial-overlay"),
    backdrop: document.getElementById("tutorial-dim-backdrop"),
    spotlight: document.getElementById("tutorial-spotlight"),
    card: document.getElementById("tutorial-card"),
    badge: document.getElementById("tutorial-step-badge"),
    title: document.getElementById("tutorial-title"),
    body: document.getElementById("tutorial-body"),
    tip: document.getElementById("tutorial-tip"),
    prevBtn: document.getElementById("btn-tutorial-prev"),
    nextBtn: document.getElementById("btn-tutorial-next"),
  };
}

function hideTutorialOverlay() {
  const { overlay, backdrop, spotlight } = getTutorialEls();
  if (overlay) overlay.classList.add("hidden");
  if (backdrop) backdrop.classList.add("hidden");
  if (spotlight) spotlight.classList.add("hidden");
}

function closeTutorial(markDone = false) {
  const wasOnDrawer = tutorialActive && TUTORIAL_STEPS[tutorialStepIdx]?.openDrawer;
  tutorialActive = false;
  if (tutorialRafId !== null) {
    cancelAnimationFrame(tutorialRafId);
    tutorialRafId = null;
  }
  if (wasOnDrawer) closeHandDrawer();
  if (markDone) markTutorialCompleted();
  hideTutorialOverlay();
  syncCalendarBeacon();
}

function positionTutorialCard(targetRect) {
  const { card } = getTutorialEls();
  if (!card) return;
  if (!targetRect) {
    card.classList.add("is-centered");
    card.style.left = "";
    card.style.top = "";
    return;
  }
  card.classList.remove("is-centered");
  const vw = window.innerWidth;
  const vh = window.innerHeight;
  const margin = 12;
  const gap = 14;
  const cw = Math.min(390, vw - margin * 2);
  card.style.width = `${cw}px`;
  const ch = card.offsetHeight || 210;

  const spaceRight = vw - targetRect.right;
  const spaceLeft = targetRect.left;
  const spaceBottom = vh - targetRect.bottom;
  const spaceTop = targetRect.top;

  let left = margin;
  let top = margin;
  if (spaceRight >= cw + gap + margin) {
    left = targetRect.right + gap;
    top = targetRect.top + (targetRect.height - ch) / 2;
  } else if (spaceLeft >= cw + gap + margin) {
    left = targetRect.left - cw - gap;
    top = targetRect.top + (targetRect.height - ch) / 2;
  } else if (spaceBottom >= ch + gap + margin) {
    left = targetRect.left + (targetRect.width - cw) / 2;
    top = targetRect.bottom + gap;
  } else if (spaceTop >= ch + gap + margin) {
    left = targetRect.left + (targetRect.width - cw) / 2;
    top = targetRect.top - ch - gap;
  } else {
    left = (vw - cw) / 2;
    top = Math.max(margin, vh - ch - margin);
  }

  left = Math.max(margin, Math.min(vw - cw - margin, left));
  top = Math.max(margin, Math.min(vh - ch - margin, top));
  card.style.left = `${Math.round(left)}px`;
  card.style.top = `${Math.round(top)}px`;
}

function positionTutorialStep() {
  if (!tutorialActive) return;
  const step = TUTORIAL_STEPS[tutorialStepIdx];
  const els = getTutorialEls();
  if (!step || !els.overlay || !els.card) return;

  els.overlay.classList.remove("hidden");
  if (els.badge) els.badge.textContent = `GUIDE ${tutorialStepIdx + 1} / ${TUTORIAL_STEPS.length}`;
  if (els.title) els.title.textContent = step.title;
  if (els.body) els.body.textContent = step.body;
  if (els.tip) {
    els.tip.textContent = step.tip || "";
    els.tip.classList.toggle("hidden", !step.tip);
  }
  if (els.prevBtn) els.prevBtn.classList.toggle("hidden", !step.showPrev);
  if (els.nextBtn) els.nextBtn.textContent = step.nextLabel || "下一步 →";

  const targetEl = step.target ? document.querySelector(step.target) : null;
  if (!targetEl) {
    if (els.spotlight) els.spotlight.classList.add("hidden");
    if (els.backdrop) els.backdrop.classList.remove("hidden");
    positionTutorialCard(null);
    return;
  }

  const rect = targetEl.getBoundingClientRect();
  if (rect.width < 4 || rect.height < 4) {
    if (els.spotlight) els.spotlight.classList.add("hidden");
    if (els.backdrop) els.backdrop.classList.remove("hidden");
    positionTutorialCard(null);
    return;
  }

  const pad = 6;
  const left = Math.max(2, rect.left - pad);
  const top = Math.max(2, rect.top - pad);
  const right = Math.min(window.innerWidth - 2, rect.right + pad);
  const bottom = Math.min(window.innerHeight - 2, rect.bottom + pad);
  const paddedRect = { left, top, right, bottom, width: right - left, height: bottom - top };

  if (els.backdrop) els.backdrop.classList.add("hidden");
  if (els.spotlight) {
    els.spotlight.classList.remove("hidden");
    els.spotlight.style.left = `${Math.round(left)}px`;
    els.spotlight.style.top = `${Math.round(top)}px`;
    els.spotlight.style.width = `${Math.round(paddedRect.width)}px`;
    els.spotlight.style.height = `${Math.round(paddedRect.height)}px`;
  }
  positionTutorialCard(paddedRect);
}

function goToTutorialStep(idx) {
  const clamped = Math.max(0, Math.min(TUTORIAL_STEPS.length - 1, idx));
  tutorialStepIdx = clamped;
  tutorialActive = true;
  syncCalendarBeacon();
  hideJitHint();
  const step = TUTORIAL_STEPS[clamped];

  if (step.device && (activeDevice !== step.device || (step.device === "computer" && step.compTab && activeCompTab !== step.compTab))) {
    tutorialInternalSwitch = true;
    try {
      openDevice(step.device, step.compTab);
    } finally {
      tutorialInternalSwitch = false;
    }
  }
  if (step.openDrawer) {
    openHandDrawer();
  } else {
    closeHandDrawer();
  }

  if (tutorialRafId !== null) cancelAnimationFrame(tutorialRafId);
  tutorialRafId = requestAnimationFrame(() => {
    tutorialRafId = requestAnimationFrame(() => {
      tutorialRafId = null;
      positionTutorialStep();
    });
  });
}

function startTutorial(stepIdx = 0) {
  closeSettingsModal();
  if (rulesModal) rulesModal.classList.add("hidden");
  goToTutorialStep(stepIdx);
}

function maybeAutoStartTutorial() {
  if (!hasCompletedTutorial()) {
    startTutorial(0);
  }
}

function onTutorialDeviceOpened() {
  // Linear 7-step tour navigates explicitly via Next/Prev buttons.
}

function checkTutorialRound2() {
  if (!currentState || currentState.phase !== "action") return;
  if (tutorialActive && currentState.round >= 2) {
    closeTutorial(true);
  }
}

function initTutorialUi() {
  const btnReplayTut = document.getElementById("btn-replay-tutorial");
  const btnSkip = document.getElementById("btn-tutorial-skip");
  const btnPrev = document.getElementById("btn-tutorial-prev");
  const btnNext = document.getElementById("btn-tutorial-next");

  async function launchSoloTutorialGame() {
    lastTurnKey = null;
    activeDevice = "room";
    closeHandDrawer();
    endingShownForMatch = false;
    closeEndingScreen();
    if (difficultyModal) difficultyModal.classList.add("hidden");
    setupModal.classList.add("hidden");
    startModal.classList.add("hidden");
    gameoverModal.classList.add("hidden");
    await apiPost("/api/new", {
      mode: "solo",
      player_count: 1,
      human_name: "實習指揮官",
      human_avatar: selectedAvatar,
      difficulty: "easy",
    });
    if (currentState && currentState.phase === "action") {
      startTutorial(0);
    }
  }

  if (btnReplayTut) {
    btnReplayTut.addEventListener("click", () => {
      playSfx("ui_click");
      clearJitSeen();
      closeSettingsModal();
      if (currentState && currentState.phase === "action") {
        tutorialInternalSwitch = true;
        try {
          openDevice("room");
        } finally {
          tutorialInternalSwitch = false;
        }
        startTutorial(0);
      } else {
        launchSoloTutorialGame();
      }
    });
  }
  if (btnSkip) {
    btnSkip.addEventListener("click", () => {
      playSfx("ui_click");
      closeTutorial(true);
    });
  }
  if (btnPrev) {
    btnPrev.addEventListener("click", () => {
      playSfx("ui_click");
      goToTutorialStep(tutorialStepIdx - 1);
    });
  }
  if (btnNext) {
    btnNext.addEventListener("click", () => {
      playSfx("ui_click");
      const step = TUTORIAL_STEPS[tutorialStepIdx];
      if (!step) {
        closeTutorial(true);
        return;
      }
      if (tutorialStepIdx >= TUTORIAL_STEPS.length - 1) {
        markAllJitSeen();
        closeTutorial(true);
        showToast("新手導覽完成，祝指揮順利！", "success");
        return;
      }
      goToTutorialStep(tutorialStepIdx + 1);
    });
  }

  window.addEventListener("resize", () => {
    if (tutorialActive) positionTutorialStep();
  });
}

initAudioSettingsUi();
initFastSettleUi();
initJukeboxUi();
initJitHintsUi();
initTutorialUi();

// 快捷鍵：Tab 開關電腦、Esc 逐層返回、1/2/3 從桌面快捷進入裝置
document.addEventListener("keydown", (e) => {
  const tag = (document.activeElement?.tagName || "").toUpperCase();
  const isTyping = tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT";
  const blockingModalOpen =
    (settingsModal && !settingsModal.classList.contains("hidden")) ||
    (endturnConfirmModal && !endturnConfirmModal.classList.contains("hidden")) ||
    !rulesModal.classList.contains("hidden") ||
    (endingModal && !endingModal.classList.contains("hidden")) ||
    !gameoverModal.classList.contains("hidden") ||
    (difficultyModal && !difficultyModal.classList.contains("hidden")) ||
    !setupModal.classList.contains("hidden") ||
    !startModal.classList.contains("hidden");

  if (endingModal && !endingModal.classList.contains("hidden")) {
    if (e.key === "Escape") {
      return;
    }
    if (e.key === " " || e.key === "Enter") {
      e.preventDefault();
      const box = document.getElementById("ending-narrative-box");
      if (box && !box.classList.contains("is-text-visible")) {
        revealEndingTextNow();
      } else {
        playSfx("ui_click");
        closeEndingScreen();
        renderGameOver();
      }
      return;
    }
    return;
  }

  if (e.key === "Tab") {
    if (currentState && currentState.phase === "action" && !blockingModalOpen && !isTyping) {
      e.preventDefault();
      if (activeDevice === "computer") {
        closeDevice();
      } else {
        openDevice("computer");
      }
    }
    return;
  }

  if (e.key === "Escape") {
    if (tutorialActive) {
      closeTutorial(true);
    } else if (endturnConfirmModal && !endturnConfirmModal.classList.contains("hidden")) {
      closeEndTurnConfirmModal();
    } else if (settingsModal && !settingsModal.classList.contains("hidden")) {
      closeSettingsModal();
    } else if (!rulesModal.classList.contains("hidden")) {
      rulesModal.classList.add("hidden");
    } else if (!gameoverModal.classList.contains("hidden")) {
      return;
    } else if (difficultyModal && !difficultyModal.classList.contains("hidden")) {
      backToSetupFromDifficulty();
    } else if (!setupModal.classList.contains("hidden")) {
      setupModal.classList.add("hidden");
    } else if (!startModal.classList.contains("hidden") && currentState && currentState.phase === "action") {
      startModal.classList.add("hidden");
    } else if (handDrawerOpen) {
      closeHandDrawer();
    } else if (activeDevice !== "room") {
      closeDevice();
    } else if (
      currentState &&
      currentState.phase === "action" &&
      !isBootTransitioning &&
      !isEndingTurn &&
      startModal.classList.contains("hidden")
    ) {
      playSfx("ui_click");
      openSettingsModal();
    }
    return;
  }

  if (!blockingModalOpen && !isTyping && currentState?.phase === "action") {
    const key = e.key.toLowerCase();
    if ((e.ctrlKey || e.metaKey) && !e.shiftKey && key === "z") {
      e.preventDefault();
      performHistoryAction();
      return;
    }
  }

  if (!blockingModalOpen && !isTyping && !handDrawerOpen && activeDevice === "room" && currentState?.phase === "action") {
    if (e.key === "1") openDevice("tv");
    else if (e.key === "2") openDevice("computer");
    else if (e.key === "3") openDevice("diorama");
  }
});

function initPixelRain() {
  const canvas = document.getElementById("cyber-rain-canvas");
  if (!canvas) return;
  const ctx = canvas.getContext("2d");
  if (!ctx) return;

  const W = 420;
  const H = 140;
  canvas.width = W;
  canvas.height = H;

  const drops = Array.from({ length: 96 }, (_, i) => {
    const near = i % 3 === 0;
    return {
      x: Math.random() * W,
      y: Math.random() * H,
      len: near ? 7 + Math.random() * 5 : 4 + Math.random() * 4,
      speed: near ? 2.6 + Math.random() * 1.1 : 1.4 + Math.random() * 0.8,
      near,
    };
  });

  const glints = Array.from({ length: 14 }, () => ({
    x: Math.floor(Math.random() * W),
    y: Math.floor(Math.random() * (H * 0.72)),
    phase: Math.random() * Math.PI * 2,
  }));

  const reduceMotion = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  let flashAlpha = 0;
  let lastTick = 0;

  function drawFrame(ts) {
    if (!reduceMotion) {
      requestAnimationFrame(drawFrame);
    }
    if (document.hidden) return;
    if (ts - lastTick < 32) return;
    lastTick = ts;

    ctx.clearRect(0, 0, W, H);

    const speedMult = bgMood === "gold" ? 1.45 : bgMood === "event" ? 1.15 : 1.0;

    if (bgMood === "gold" && flashAlpha <= 0 && Math.random() < 0.004) {
      flashAlpha = 0.16;
    }
    if (flashAlpha > 0.005) {
      ctx.fillStyle = `rgba(255, 130, 165, ${flashAlpha.toFixed(3)})`;
      ctx.fillRect(0, 0, W, H * 0.65);
      flashAlpha *= 0.82;
    }

    for (let i = 0; i < drops.length; i++) {
      const d = drops[i];
      if (!reduceMotion) {
        d.y += d.speed * speedMult;
        d.x -= d.speed * 0.24 * speedMult;
        if (d.y > H + 10) {
          d.y = -d.len;
          d.x = Math.random() * (W + 40);
        }
        if (d.x < -12) d.x += W + 24;
      }

      const x0 = Math.round(d.x);
      const y0 = Math.round(d.y);
      const dx = Math.round(d.len * 0.24);
      const dy = Math.round(d.len);

      if (bgMood === "gold") {
        ctx.strokeStyle = d.near ? "rgba(255, 165, 190, 0.34)" : "rgba(155, 165, 225, 0.2)";
      } else {
        ctx.strokeStyle = d.near ? "rgba(120, 232, 255, 0.34)" : "rgba(125, 155, 225, 0.18)";
      }
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(x0, y0);
      ctx.lineTo(x0 - dx, y0 + dy);
      ctx.stroke();
    }

    for (let i = 0; i < glints.length; i++) {
      const g = glints[i];
      const pulse = 0.08 + 0.14 * Math.sin(ts * 0.002 + g.phase);
      if (pulse > 0.05) {
        ctx.fillStyle = `rgba(180, 240, 255, ${pulse.toFixed(2)})`;
        ctx.fillRect(g.x, g.y, 1, 2);
      }
    }
  }

  if (reduceMotion) {
    drawFrame(0);
  } else {
    requestAnimationFrame(drawFrame);
  }
}

function initTitleAtmosphere() {
  const layer = document.getElementById("title-scene-layer");
  const canvas = document.getElementById("title-fx-canvas");
  if (!canvas || !startModal) return;
  const ctx = canvas.getContext("2d");
  if (!ctx) return;

  // 精準對齊 cover.jpg (1344x756) 的 1/2 整數網格，保持銳利像素感
  const W = 672;
  const H = 378;
  canvas.width = W;
  canvas.height = H;
  ctx.imageSmoothingEnabled = false;

  const reduceMotion =
    window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  // 三層斜落細雨絲（順應原圖左上往右下 `\` 風向；右側遮雨棚與主角區域自動壓低透明度）
  const drops = Array.from({ length: 72 }, (_, i) => {
    const tier = i % 3; // 0: 遠景細雨, 1: 中景, 2: 近景微亮雨
    return {
      x: Math.random() * (W + 120) - 60,
      y: Math.random() * H,
      len: tier === 2 ? 12 + Math.random() * 8 : tier === 1 ? 7 + Math.random() * 5 : 4 + Math.random() * 4,
      speed: tier === 2 ? 225 + Math.random() * 70 : tier === 1 ? 150 + Math.random() * 45 : 95 + Math.random() * 35,
      tier,
    };
  });

  // 高空陣風微霧絲（嚴格限定在左側與中景開闊夜空，兩端平滑淡入淡出）
  const mists = Array.from({ length: 8 }, (_, i) => ({
    x: -40 + Math.random() * 380,
    y: 42 + ((i * 23) % 180),
    w: 54 + Math.random() * 56,
    speed: 32 + Math.random() * 28,
    alpha: 0.028 + Math.random() * 0.024,
    tint: i % 3 === 0 ? "180, 140, 255" : "120, 224, 255",
  }));

  // 露台積水微細水花（嚴格限定在左中濕潤露台地板與欄杆範圍，不會濺到沙發或主角）
  const splashes = Array.from({ length: 14 }, () => ({
    x: 45 + Math.floor(Math.random() * 280),
    y: 230 + Math.floor(Math.random() * 134),
    life: Math.random() * 1.1,
    rate: 0.85 + Math.random() * 0.75,
  }));

  // 遠景天際線微光飛車（嚴格限定在左側開闊夜空與中左遠方天際線，兩端淡入淡出，絕不穿過右側建築或主角）
  const CAR_MIN_X = 18;
  const CAR_MAX_X = 305;
  const cars = [
    { x: 64, y: 152, speed: 34, dir: 1, r: 110, g: 240, b: 255 },
    { x: 242, y: 170, speed: 26, dir: -1, r: 255, g: 122, b: 190 },
    { x: 148, y: 186, speed: 42, dir: 1, r: 150, g: 245, b: 255 },
  ];

  // 滑鼠平滑微視差（全幀率指數平滑）
  let targetPx = 0;
  let targetPy = 0;
  let curPx = 0;
  let curPy = 0;

  if (layer && !reduceMotion) {
    startModal.addEventListener("pointermove", (e) => {
      const w = window.innerWidth || 1;
      const h = window.innerHeight || 1;
      const nx = e.clientX / w - 0.5;
      const ny = e.clientY / h - 0.5;
      targetPx = -nx * 10;
      targetPy = -ny * 6;
    });
    startModal.addEventListener("pointerleave", () => {
      targetPx = 0;
      targetPy = 0;
    });
  }

  let prevTs = 0;
  let elapsed = 0;

  function drawFrame(ts) {
    if (!reduceMotion) {
      requestAnimationFrame(drawFrame);
    }
    if (prevTs === 0) prevTs = ts;
    const dt = Math.min(0.05, Math.max(0.001, (ts - prevTs) / 1000));
    prevTs = ts;

    if (document.hidden || startModal.classList.contains("hidden")) return;
    elapsed += dt;

    // 微幅自然陣風節奏（僅驅動雨絲斜率與開闊夜空微霧速度）
    const baseBreeze = 0.24 + 0.1 * Math.sin(elapsed * 0.75) + 0.05 * Math.sin(elapsed * 1.9 + 1.0);
    const gustCycle = elapsed % 6.8;
    let gustEnv = 0;
    if (gustCycle > 2.4 && gustCycle < 5.0) {
      const p = (gustCycle - 2.4) / 2.6;
      gustEnv = Math.sin(p * Math.PI);
      gustEnv = gustEnv * gustEnv * 0.55;
    }
    const wind = reduceMotion ? 0.2 : Math.max(0.14, Math.min(0.9, baseBreeze + gustEnv));

    // 全幀率絲滑微視差（無 30fps 鎖幀）
    if (layer && !reduceMotion) {
      const k = 1 - Math.exp(-dt * 9.0);
      curPx += (targetPx - curPx) * k;
      curPy += (targetPy - curPy) * k;
      layer.style.transform = `translate3d(${curPx.toFixed(2)}px, ${curPy.toFixed(2)}px, 0) scale(1.012)`;
    }

    ctx.clearRect(0, 0, W, H);

    // 1. 遠景開闊夜空飛車（限定 x: [18, 305]，於兩端平滑淡入淡出呈現遮擋感）
    for (let i = 0; i < cars.length; i++) {
      const c = cars[i];
      if (!reduceMotion) {
        c.x += c.speed * c.dir * dt;
        if (c.dir > 0 && c.x > CAR_MAX_X) c.x = CAR_MIN_X;
        if (c.dir < 0 && c.x < CAR_MIN_X) c.x = CAR_MAX_X;
      }
      let fade = 1;
      if (c.x < CAR_MIN_X + 30) fade = Math.max(0, (c.x - CAR_MIN_X) / 30);
      else if (c.x > CAR_MAX_X - 33) fade = Math.max(0, (CAR_MAX_X - c.x) / 33);
      if (fade <= 0.02) continue;

      const trailX = c.dir > 0 ? c.x - 8 : c.x + 3;
      ctx.fillStyle = `rgba(${c.r}, ${c.g}, ${c.b}, ${(0.28 * fade).toFixed(3)})`;
      ctx.fillRect(trailX, c.y, 7, 1);
      ctx.fillStyle = `rgba(${c.r}, ${c.g}, ${c.b}, ${(0.78 * fade).toFixed(3)})`;
      ctx.fillRect(c.x, c.y, 2, 1);
    }

    // 2. 左中開闊夜空微霧絲（右緣 x > 340 平滑淡出，不壓過角色臉部與前景）
    const mistMult = 0.55 + wind * 1.25;
    for (let i = 0; i < mists.length; i++) {
      const m = mists[i];
      if (!reduceMotion) {
        m.x += m.speed * mistMult * dt;
        m.y += m.speed * 0.12 * dt;
        if (m.x > 420) {
          m.x = -m.w - 18;
          m.y = 42 + ((i * 23) % 180);
        }
        if (m.y > 232) m.y = 42;
      }
      const rightFade = m.x > 300 ? Math.max(0, (420 - m.x) / 120) : 1;
      const alpha = m.alpha * (0.5 + wind * 0.85) * rightFade;
      if (alpha <= 0.002) continue;
      const grad = ctx.createLinearGradient(m.x, m.y, m.x + m.w, m.y + 3);
      grad.addColorStop(0, `rgba(${m.tint}, 0)`);
      grad.addColorStop(0.5, `rgba(${m.tint}, ${alpha.toFixed(3)})`);
      grad.addColorStop(1, `rgba(${m.tint}, 0)`);
      ctx.fillStyle = grad;
      ctx.fillRect(m.x, m.y, m.w, 2);
    }

    // 3. 三層斜落細雨絲（順應 `\` 方向；右側遮雨棚與主角區域自動壓低至 22% 透明度）
    const rainSlope = 0.24 + wind * 0.26;
    const rainSpeedMult = 0.85 + wind * 0.55;
    for (let i = 0; i < drops.length; i++) {
      const d = drops[i];
      if (!reduceMotion) {
        const step = d.speed * rainSpeedMult * dt;
        d.y += step;
        d.x += step * rainSlope;
        if (d.y > H + 16) {
          d.y = -d.len - Math.random() * 14;
          d.x = Math.random() * (W + 140) - 90;
        }
        if (d.x > W + 40) d.x -= W + 110;
      }
      const shelterFade = d.x > 460 && d.y > 65 ? 0.22 : 1.0;
      const baseAlpha = d.tier === 2 ? 0.27 : d.tier === 1 ? 0.17 : 0.11;
      const a = baseAlpha * shelterFade;
      ctx.strokeStyle =
        d.tier === 2
          ? `rgba(148, 232, 255, ${a.toFixed(3)})`
          : d.tier === 1
            ? `rgba(130, 175, 235, ${a.toFixed(3)})`
            : `rgba(120, 145, 210, ${a.toFixed(3)})`;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(d.x, d.y);
      ctx.lineTo(d.x + d.len * rainSlope, d.y + d.len);
      ctx.stroke();
    }

    // 4. 左中濕潤露台積水微細水花（x ∈ [45, 335], y ∈ [224, 368]）
    for (let i = 0; i < splashes.length; i++) {
      const sp = splashes[i];
      if (!reduceMotion) {
        sp.life -= sp.rate * (0.85 + wind * 0.3) * dt;
        if (sp.life <= 0) {
          sp.x = 45 + Math.floor(Math.random() * 290);
          sp.y = 224 + Math.floor(Math.random() * 144);
          sp.life = 0.65 + Math.random() * 1.1;
        }
      }
      if (sp.life > 0.62 && sp.life < 0.88) {
        const a = ((sp.life - 0.62) / 0.26) * 0.42;
        ctx.fillStyle = `rgba(145, 240, 255, ${a.toFixed(2)})`;
        ctx.fillRect(sp.x, sp.y, 1, 1);
        ctx.fillRect(sp.x + 2, sp.y, 1, 1);
      }
    }
  }

  if (reduceMotion) {
    drawFrame(0);
  } else {
    requestAnimationFrame(drawFrame);
  }
}

initTitleAtmosphere();
initPixelRain();
fetchState();
