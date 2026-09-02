(() => {
  "use strict";

  const HINT_ID = "qtarot-shake-hint";
  const STORAGE_KEY = "qtarot-shake-enabled";
  const TEST_MODE = window.QTAROT_SHAKE_TEST_MODE === true;

  const REQUIRED_SHAKES = 2;
  const SHAKE_WINDOW_MS = 1400;
  const MIN_SHAKE_GAP_MS = 220;
  const DRAW_COOLDOWN_MS = 3200;
  const LINEAR_FORCE_THRESHOLD = 10.5;
  const GRAVITY_DELTA_THRESHOLD = 12.5;

  const copy = {
    zh: {
      ready: "搖動兩下也可抽牌",
      permission: "點一下開啟搖動抽牌",
      requesting: "正在開啟動作感應…",
      denied: "未取得感應權限，點此重試",
      oneShake: "已感應一次，再搖一次",
      drawing: "已感應，開始抽牌…"
    },
    en: {
      ready: "Shake twice to draw",
      permission: "Tap to enable shake draw",
      requesting: "Enabling motion access…",
      denied: "Motion access denied — tap to retry",
      oneShake: "One shake — one more",
      drawing: "Shake detected — drawing…"
    }
  };

  const state = {
    support: "checking",
    enabled: false,
    listenerAttached: false,
    requesting: false,
    denied: false,
    drawing: false,
    progress: 0,
    peaks: [],
    lastPeakAt: 0,
    cooldownUntil: 0,
    lastGravity: null
  };

  function saveDefaultOn() {
    try {
      // V2 intentionally migrates the feature to ON by default.
      localStorage.setItem(STORAGE_KEY, "true");
    } catch {}
  }

  function language() {
    const lang = String(document.documentElement.lang || "").toLowerCase();
    if (lang.startsWith("zh")) return "zh";
    const oldLocale = document.querySelector(".locale-button.liquid-button");
    if (oldLocale && (oldLocale.textContent || "").trim() === "EN") return "zh";
    return "en";
  }

  const t = (key) => copy[language()][key];
  const motionConstructor = () => window.DeviceMotionEvent;
  const needsExplicitPermission = () => Boolean(
    motionConstructor() && typeof motionConstructor().requestPermission === "function"
  );

  function detectSupport() {
    if (!window.isSecureContext && !TEST_MODE) return state.support = "insecure";
    if (!("DeviceMotionEvent" in window)) return state.support = TEST_MODE ? "supported" : "unsupported";
    state.support = needsExplicitPermission() ? "permission" : "supported";
  }

  const getDrawButton = () => document.querySelector(".setup-stage .primary-button");

  function canStartReading() {
    const button = getDrawButton();
    return Boolean(
      button && button.isConnected && !button.disabled &&
      document.visibilityState === "visible" && !document.querySelector(".shuffle-stage")
    );
  }

  function resetSamples() {
    state.peaks = [];
    state.lastPeakAt = 0;
    state.lastGravity = null;
    state.progress = 0;
  }

  function view() {
    if (state.requesting) return { text: t("requesting"), mode: "requesting", action: false };
    if (state.denied) return { text: t("denied"), mode: "denied", action: true };
    if (state.drawing) return { text: t("drawing"), mode: "drawing", action: false };
    if (state.enabled && state.progress === 1) return { text: t("oneShake"), mode: "progress", action: false };
    if (state.enabled) return { text: t("ready"), mode: "ready", action: false };
    return { text: t("permission"), mode: "permission", action: true };
  }

  function updateHint() {
    const hint = document.getElementById(HINT_ID);
    if (!hint) return;
    const unavailable = state.support === "unsupported" || state.support === "insecure";
    hint.hidden = unavailable;
    if (unavailable) return;

    const current = view();
    const label = hint.querySelector(".qtarot-shake-hint-text");
    hint.dataset.mode = current.mode;
    hint.classList.toggle("is-actionable", current.action);
    hint.setAttribute("aria-disabled", current.action ? "false" : "true");
    hint.tabIndex = current.action ? 0 : -1;
    hint.disabled = state.requesting;
    hint.title = current.text;
    hint.setAttribute("aria-label", current.text);
    if (label && label.textContent !== current.text) label.textContent = current.text;
  }

  function attachListener() {
    if (state.listenerAttached) return;
    addEventListener("devicemotion", handleMotion, { passive: true });
    state.listenerAttached = true;
  }

  function detachListener() {
    if (!state.listenerAttached) return;
    removeEventListener("devicemotion", handleMotion);
    state.listenerAttached = false;
  }

  function enableWithoutPrompt() {
    state.enabled = true;
    state.denied = false;
    saveDefaultOn();
    attachListener();
    updateHint();
  }

  async function requestAndEnable() {
    if (state.requesting || state.support === "unsupported" || state.support === "insecure") return false;
    state.requesting = true;
    state.denied = false;
    updateHint();

    try {
      if (needsExplicitPermission()) {
        const result = await motionConstructor().requestPermission();
        if (result !== "granted") {
          state.requesting = false;
          state.denied = true;
          state.enabled = false;
          updateHint();
          return false;
        }
      }
      state.requesting = false;
      state.enabled = true;
      state.denied = false;
      saveDefaultOn();
      resetSamples();
      attachListener();
      updateHint();
      if (navigator.vibrate) navigator.vibrate(18);
      return true;
    } catch {
      state.requesting = false;
      state.denied = true;
      state.enabled = false;
      updateHint();
      return false;
    }
  }

  function validVector(v) {
    return Boolean(v && Number.isFinite(v.x) && Number.isFinite(v.y) && Number.isFinite(v.z));
  }

  function measuredForce(event) {
    if (validVector(event.acceleration)) {
      return {
        value: Math.hypot(event.acceleration.x, event.acceleration.y, event.acceleration.z),
        threshold: LINEAR_FORCE_THRESHOLD
      };
    }
    if (validVector(event.accelerationIncludingGravity)) {
      const current = {
        x: event.accelerationIncludingGravity.x,
        y: event.accelerationIncludingGravity.y,
        z: event.accelerationIncludingGravity.z
      };
      if (!state.lastGravity) {
        state.lastGravity = current;
        return { value: 0, threshold: GRAVITY_DELTA_THRESHOLD };
      }
      const value = Math.hypot(
        current.x - state.lastGravity.x,
        current.y - state.lastGravity.y,
        current.z - state.lastGravity.z
      );
      state.lastGravity = current;
      return { value, threshold: GRAVITY_DELTA_THRESHOLD };
    }
    return { value: 0, threshold: Infinity };
  }

  function triggerReading() {
    if (!canStartReading()) return;
    const button = getDrawButton();
    state.cooldownUntil = performance.now() + DRAW_COOLDOWN_MS;
    state.drawing = true;
    state.progress = 0;
    state.peaks = [];
    updateHint();
    if (document.activeElement && typeof document.activeElement.blur === "function") document.activeElement.blur();
    if (navigator.vibrate) navigator.vibrate([35, 45, 70]);
    document.dispatchEvent(new CustomEvent("qtarot:shake-draw", { detail: { requiredShakes: REQUIRED_SHAKES } }));
    setTimeout(() => {
      if (button && button.isConnected && !button.disabled) button.click();
    }, 90);
    setTimeout(() => {
      state.drawing = false;
      resetSamples();
      updateHint();
    }, 1600);
  }

  function registerPeak(now) {
    if (!state.enabled || now - state.lastPeakAt < MIN_SHAKE_GAP_MS) return;
    state.lastPeakAt = now;
    state.peaks = state.peaks.filter((time) => now - time <= SHAKE_WINDOW_MS);
    state.peaks.push(now);
    state.progress = Math.min(state.peaks.length, REQUIRED_SHAKES);
    if (state.progress < REQUIRED_SHAKES) {
      if (navigator.vibrate) navigator.vibrate(20);
      updateHint();
      return;
    }
    triggerReading();
  }

  function handleMotion(event) {
    if (!state.enabled || state.drawing || !canStartReading()) {
      if (!canStartReading()) resetSamples();
      return;
    }
    const now = performance.now();
    if (now < state.cooldownUntil) return;
    if (state.lastPeakAt && now - state.lastPeakAt > SHAKE_WINDOW_MS) {
      state.peaks = [];
      state.progress = 0;
      updateHint();
    }
    const force = measuredForce(event);
    if (force.value >= force.threshold) registerPeak(now);
  }

  function activateHint(event) {
    event.preventDefault();
    event.stopPropagation();
    if (view().action) void requestAndEnable();
  }

  function bindPrimaryGesture(button) {
    if (!button || button.dataset.qtarotShakePermissionBound === "true") return;
    button.dataset.qtarotShakePermissionBound = "true";
    button.addEventListener("click", () => {
      // The ordinary draw continues. On iOS this same tap also requests motion permission.
      if (state.support === "permission" && !state.enabled && !state.requesting && !state.denied) {
        void requestAndEnable();
      }
    }, true);
  }

  function createHint() {
    const button = getDrawButton();
    if (!button) return;
    bindPrimaryGesture(button);

    let hint = document.getElementById(HINT_ID);
    if (!hint) {
      hint = document.createElement("button");
      hint.id = HINT_ID;
      hint.type = "button";
      hint.className = "qtarot-shake-hint";
      hint.setAttribute("aria-live", "polite");
      hint.innerHTML = '<span class="qtarot-shake-mini-phone" aria-hidden="true"><i></i></span><span class="qtarot-shake-hint-text"></span>';
      hint.addEventListener("click", activateHint);
      button.insertAdjacentElement("afterend", hint);
    } else if (hint.previousElementSibling !== button) {
      button.insertAdjacentElement("afterend", hint);
    }
    updateHint();
  }

  detectSupport();
  saveDefaultOn();
  if (state.support === "supported") enableWithoutPrompt();

  const observer = new MutationObserver(() => { createHint(); updateHint(); });
  observer.observe(document.documentElement, {
    childList: true,
    subtree: true,
    characterData: true,
    attributes: true,
    attributeFilter: ["lang"]
  });

  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState !== "visible") resetSamples();
  });
  addEventListener("pagehide", detachListener);
  document.addEventListener("DOMContentLoaded", createHint, { once: true });
  addEventListener("load", createHint, { once: true });
  [50, 250, 750, 1500].forEach((delay) => setTimeout(createHint, delay));

  window.qTarotShakeDraw = Object.freeze({
    enable: requestAndEnable,
    simulatePeak() {
      if (!state.enabled && state.support === "supported") enableWithoutPrompt();
      registerPeak(performance.now());
    },
    simulateDoubleShake() {
      if (!state.enabled && state.support === "supported") enableWithoutPrompt();
      registerPeak(performance.now());
      setTimeout(() => registerPeak(performance.now()), MIN_SHAKE_GAP_MS + 40);
    },
    status() {
      return {
        support: state.support,
        enabled: state.enabled,
        defaultEnabled: true,
        progress: state.progress,
        requiredShakes: REQUIRED_SHAKES
      };
    }
  });
})();
