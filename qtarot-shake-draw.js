(() => {
  "use strict";

  const CONTROL_ID = "qtarot-shake-draw";
  const TOAST_ID = "qtarot-shake-toast";
  const STORAGE_KEY = "qtarot-shake-enabled";
  const TEST_MODE = window.QTAROT_SHAKE_TEST_MODE === true;

  // A deliberate draw requires at least two strong motion peaks.
  const REQUIRED_SHAKES = 2;
  const SHAKE_WINDOW_MS = 1400;
  const MIN_SHAKE_GAP_MS = 220;
  const DRAW_COOLDOWN_MS = 3200;
  const LINEAR_FORCE_THRESHOLD = 10.5;
  const GRAVITY_DELTA_THRESHOLD = 12.5;

  const copy = {
    zh: {
      enable: "啟用搖動抽牌",
      enableNote: "點一下授權動作感應，之後搖動兩下即可抽牌",
      enabled: "搖動兩下抽牌",
      enabledNote: "感應到兩次有效力道後自動開始；下方按鈕仍可使用",
      oneShake: "已感應 1 次，再搖一次",
      oneShakeNote: "請在短時間內再搖動一次",
      drawing: "已感應，開始抽牌…",
      drawingNote: "正在洗牌，請稍候",
      requesting: "正在請求動作感應權限…",
      requestingNote: "請在系統視窗中選擇允許",
      denied: "未取得動作感應權限",
      deniedNote: "請點此重試，或到 Safari 網站設定允許動作與方向存取",
      disabled: "搖動抽牌已關閉",
      disabledNote: "點一下重新開啟；按鍵抽牌不受影響",
      unsupported: "此裝置不支援搖動抽牌",
      unsupportedNote: "請改用下方的抽牌按鈕",
      insecure: "搖動抽牌需要 HTTPS",
      insecureNote: "請使用 GitHub Pages 或 Hostinger 的安全網址開啟",
      toastOne: "已感應一次，再搖一次",
      toastDraw: "搖動完成，開始抽牌",
      on: "已開啟",
      off: "已關閉"
    },
    en: {
      enable: "Enable shake to draw",
      enableNote: "Tap once to allow motion access, then shake twice to draw",
      enabled: "Shake twice to draw",
      enabledNote: "Two deliberate motion peaks start the reading; the button still works",
      oneShake: "1 shake detected — one more",
      oneShakeNote: "Shake once more within a moment",
      drawing: "Shake detected — drawing…",
      drawingNote: "Shuffling the deck",
      requesting: "Requesting motion access…",
      requestingNote: "Choose Allow in the system prompt",
      denied: "Motion access was not granted",
      deniedNote: "Tap to try again or allow Motion & Orientation access in Safari settings",
      disabled: "Shake draw is off",
      disabledNote: "Tap to turn it back on; button drawing still works",
      unsupported: "Shake draw is unavailable on this device",
      unsupportedNote: "Use the draw button below",
      insecure: "Shake draw requires HTTPS",
      insecureNote: "Open the secure GitHub Pages or Hostinger address",
      toastOne: "One shake detected — shake once more",
      toastDraw: "Shake complete — drawing cards",
      on: "On",
      off: "Off"
    }
  };

  const state = {
    support: "checking",
    enabled: false,
    listenerAttached: false,
    permissionGranted: false,
    requesting: false,
    denied: false,
    peaks: [],
    lastPeakAt: 0,
    cooldownUntil: 0,
    lastGravity: null,
    progress: 0,
    drawing: false,
    toastTimer: 0
  };

  function safeStorageGet(key) {
    try {
      return window.localStorage.getItem(key);
    } catch {
      return null;
    }
  }

  function safeStorageSet(key, value) {
    try {
      window.localStorage.setItem(key, value);
    } catch {
      // Storage is optional; shake drawing still works for the current session.
    }
  }

  function language() {
    const lang = String(document.documentElement.lang || "").toLowerCase();
    if (lang.startsWith("zh")) return "zh";

    // Fallback for the current qTarot compiled bundle.
    const originalLocaleButton = document.querySelector(".locale-button.liquid-button");
    if (originalLocaleButton && (originalLocaleButton.textContent || "").trim() === "EN") {
      return "zh";
    }
    return "en";
  }

  function t(key) {
    return copy[language()][key];
  }

  function motionConstructor() {
    return window.DeviceMotionEvent;
  }

  function needsExplicitPermission() {
    const MotionEventConstructor = motionConstructor();
    return Boolean(
      MotionEventConstructor &&
      typeof MotionEventConstructor.requestPermission === "function"
    );
  }

  function detectSupport() {
    if (!window.isSecureContext && !TEST_MODE) {
      state.support = "insecure";
      return;
    }

    if (!("DeviceMotionEvent" in window)) {
      state.support = TEST_MODE ? "supported" : "unsupported";
      return;
    }

    state.support = needsExplicitPermission() ? "permission" : "supported";
  }

  function getSetupDrawButton() {
    return document.querySelector(".setup-stage .primary-button");
  }

  function canStartReading() {
    const button = getSetupDrawButton();
    return Boolean(
      button &&
      !button.disabled &&
      document.visibilityState === "visible" &&
      !document.querySelector(".shuffle-stage")
    );
  }

  function setText(node, value) {
    if (node && node.textContent !== value) node.textContent = value;
  }

  function resetMotionSamples() {
    state.peaks = [];
    state.lastPeakAt = 0;
    state.lastGravity = null;
    state.progress = 0;
  }

  function showToast(message, kind = "progress") {
    let toast = document.getElementById(TOAST_ID);
    if (!toast) {
      toast = document.createElement("div");
      toast.id = TOAST_ID;
      toast.className = "qtarot-shake-toast";
      toast.setAttribute("role", "status");
      toast.setAttribute("aria-live", "polite");
      document.body.appendChild(toast);
    }

    toast.dataset.kind = kind;
    setText(toast, message);
    toast.classList.add("is-visible");

    window.clearTimeout(state.toastTimer);
    state.toastTimer = window.setTimeout(() => {
      toast.classList.remove("is-visible");
    }, kind === "draw" ? 1500 : 1100);
  }

  function labelForState() {
    if (state.support === "insecure") {
      return { title: t("insecure"), note: t("insecureNote"), mode: "unavailable" };
    }
    if (state.support === "unsupported") {
      return { title: t("unsupported"), note: t("unsupportedNote"), mode: "unavailable" };
    }
    if (state.requesting) {
      return { title: t("requesting"), note: t("requestingNote"), mode: "requesting" };
    }
    if (state.denied) {
      return { title: t("denied"), note: t("deniedNote"), mode: "denied" };
    }
    if (state.drawing) {
      return { title: t("drawing"), note: t("drawingNote"), mode: "drawing" };
    }
    if (state.enabled && state.progress === 1) {
      return { title: t("oneShake"), note: t("oneShakeNote"), mode: "progress" };
    }
    if (state.enabled) {
      return { title: t("enabled"), note: t("enabledNote"), mode: "enabled" };
    }
    if (state.support === "permission") {
      return { title: t("enable"), note: t("enableNote"), mode: "permission" };
    }
    return { title: t("disabled"), note: t("disabledNote"), mode: "disabled" };
  }

  function updateControl() {
    const root = document.getElementById(CONTROL_ID);
    if (!root) return;

    const button = root.querySelector("button");
    const title = root.querySelector("b");
    const note = root.querySelector("small");
    const status = root.querySelector(".qtarot-shake-state");
    const presentation = labelForState();

    root.dataset.mode = presentation.mode;
    root.classList.toggle("is-enabled", state.enabled);
    root.classList.toggle("has-progress", state.progress === 1);
    root.classList.toggle("is-drawing", state.drawing);

    setText(title, presentation.title);
    setText(note, presentation.note);
    setText(status, state.enabled ? t("on") : t("off"));

    if (button) {
      button.setAttribute("aria-pressed", state.enabled ? "true" : "false");
      button.setAttribute("aria-label", `${presentation.title}. ${presentation.note}`);
      button.disabled = state.requesting || state.support === "unsupported" || state.support === "insecure";
    }
  }

  function attachMotionListener() {
    if (state.listenerAttached) return;
    window.addEventListener("devicemotion", handleMotion, { passive: true });
    state.listenerAttached = true;
  }

  function detachMotionListener() {
    if (!state.listenerAttached) return;
    window.removeEventListener("devicemotion", handleMotion);
    state.listenerAttached = false;
  }

  function enableWithoutPrompt() {
    state.enabled = true;
    state.denied = false;
    state.permissionGranted = true;
    safeStorageSet(STORAGE_KEY, "true");
    attachMotionListener();
    updateControl();
  }

  function disableShake() {
    state.enabled = false;
    state.denied = false;
    state.drawing = false;
    safeStorageSet(STORAGE_KEY, "false");
    resetMotionSamples();
    detachMotionListener();
    updateControl();
  }

  async function requestAndEnable() {
    if (state.support === "unsupported" || state.support === "insecure") return;

    state.requesting = true;
    state.denied = false;
    updateControl();

    try {
      if (needsExplicitPermission()) {
        const result = await motionConstructor().requestPermission();
        if (result !== "granted") {
          state.requesting = false;
          state.denied = true;
          state.enabled = false;
          safeStorageSet(STORAGE_KEY, "false");
          updateControl();
          return;
        }
      }

      state.requesting = false;
      state.permissionGranted = true;
      state.enabled = true;
      state.denied = false;
      safeStorageSet(STORAGE_KEY, "true");
      resetMotionSamples();
      attachMotionListener();
      updateControl();
    } catch {
      state.requesting = false;
      state.denied = true;
      state.enabled = false;
      safeStorageSet(STORAGE_KEY, "false");
      updateControl();
    }
  }

  function toggleShake() {
    if (state.enabled) {
      disableShake();
    } else {
      void requestAndEnable();
    }
  }

  function validVector(vector) {
    return Boolean(
      vector &&
      Number.isFinite(vector.x) &&
      Number.isFinite(vector.y) &&
      Number.isFinite(vector.z)
    );
  }

  function measuredForce(event) {
    if (validVector(event.acceleration)) {
      return {
        value: Math.hypot(
          event.acceleration.x,
          event.acceleration.y,
          event.acceleration.z
        ),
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

      const force = Math.hypot(
        current.x - state.lastGravity.x,
        current.y - state.lastGravity.y,
        current.z - state.lastGravity.z
      );

      state.lastGravity = current;
      return { value: force, threshold: GRAVITY_DELTA_THRESHOLD };
    }

    return { value: 0, threshold: Number.POSITIVE_INFINITY };
  }

  function triggerReading() {
    if (!canStartReading()) return;

    const button = getSetupDrawButton();
    state.cooldownUntil = performance.now() + DRAW_COOLDOWN_MS;
    state.drawing = true;
    state.progress = 0;
    state.peaks = [];
    updateControl();
    showToast(t("toastDraw"), "draw");

    if (document.activeElement && typeof document.activeElement.blur === "function") {
      document.activeElement.blur();
    }

    if (navigator.vibrate) {
      navigator.vibrate([35, 45, 70]);
    }

    document.dispatchEvent(
      new CustomEvent("qtarot:shake-draw", {
        detail: { requiredShakes: REQUIRED_SHAKES }
      })
    );

    window.setTimeout(() => {
      if (button && button.isConnected && !button.disabled) button.click();
    }, 90);

    window.setTimeout(() => {
      state.drawing = false;
      resetMotionSamples();
      updateControl();
    }, 1600);
  }

  function registerPeak(now) {
    if (now - state.lastPeakAt < MIN_SHAKE_GAP_MS) return;

    state.lastPeakAt = now;
    state.peaks = state.peaks.filter((time) => now - time <= SHAKE_WINDOW_MS);
    state.peaks.push(now);
    state.progress = Math.min(state.peaks.length, REQUIRED_SHAKES);

    if (state.progress < REQUIRED_SHAKES) {
      updateControl();
      showToast(t("toastOne"), "progress");
      return;
    }

    triggerReading();
  }

  function handleMotion(event) {
    if (!state.enabled || state.drawing || !canStartReading()) {
      if (!canStartReading()) resetMotionSamples();
      return;
    }

    const now = performance.now();
    if (now < state.cooldownUntil) return;

    if (state.lastPeakAt && now - state.lastPeakAt > SHAKE_WINDOW_MS) {
      state.peaks = [];
      state.progress = 0;
      updateControl();
    }

    const force = measuredForce(event);
    if (force.value >= force.threshold) registerPeak(now);
  }

  function createControl() {
    const panel = document.querySelector(".setup-stage .oracle-panel");
    const primaryButton = panel && panel.querySelector(".primary-button");
    if (!panel || !primaryButton) return;

    let root = document.getElementById(CONTROL_ID);
    if (!root) {
      root = document.createElement("div");
      root.id = CONTROL_ID;
      root.className = "qtarot-shake-draw";
      root.innerHTML = `
        <button type="button" aria-pressed="false">
          <span class="qtarot-shake-phone" aria-hidden="true"><i></i></span>
          <span class="qtarot-shake-copy"><b></b><small></small></span>
          <span class="qtarot-shake-state" aria-hidden="true"></span>
        </button>`;
      root.querySelector("button").addEventListener("click", toggleShake);
      primaryButton.insertAdjacentElement("beforebegin", root);
    } else if (!root.isConnected || root.parentElement !== panel) {
      primaryButton.insertAdjacentElement("beforebegin", root);
    }

    updateControl();
  }

  function initializePreference() {
    detectSupport();

    if (state.support === "supported") {
      // Android and browsers that do not require a permission prompt are on by default.
      if (safeStorageGet(STORAGE_KEY) === "false") {
        state.enabled = false;
      } else {
        enableWithoutPrompt();
      }
    } else {
      // iPhone/iPad Safari requires a user gesture before requesting permission.
      state.enabled = false;
    }
  }

  initializePreference();

  const observer = new MutationObserver(() => {
    createControl();
    updateControl();
  });

  observer.observe(document.documentElement, {
    childList: true,
    subtree: true,
    characterData: true
  });

  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState !== "visible") resetMotionSamples();
  });

  window.addEventListener("pagehide", detachMotionListener);
  document.addEventListener("DOMContentLoaded", createControl, { once: true });
  window.addEventListener("load", createControl, { once: true });
  window.setTimeout(createControl, 50);
  window.setTimeout(createControl, 250);
  window.setTimeout(createControl, 750);
  window.setTimeout(createControl, 1500);

  // Useful for QA in a desktop browser console without affecting normal users.
  window.qTarotShakeDraw = Object.freeze({
    enable: requestAndEnable,
    disable: disableShake,
    simulatePeak() {
      if (!state.enabled && state.support === "supported") enableWithoutPrompt();
      registerPeak(performance.now());
    },
    status() {
      return {
        support: state.support,
        enabled: state.enabled,
        progress: state.progress,
        requiredShakes: REQUIRED_SHAKES
      };
    }
  });
})();
