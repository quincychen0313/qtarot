(() => {
  "use strict";

  const HINT_ID = "qtarot-shake-hint";
  const ENABLED_STORAGE_KEY = "qtarot-shake-enabled";
  const PERMISSION_STORAGE_KEY = "qtarot-motion-permission";
  const TEST_MODE = window.QTAROT_SHAKE_TEST_MODE === true;

  const REQUIRED_SHAKES = 2;
  const SHAKE_WINDOW_MS = 1400;
  const MIN_SHAKE_GAP_MS = 220;
  const DRAW_COOLDOWN_MS = 3200;
  const LINEAR_FORCE_THRESHOLD = 10.5;
  const GRAVITY_DELTA_THRESHOLD = 12.5;

  const copy = {
    zh: "搖兩下也可以抽牌",
    en: "Shake twice to draw"
  };

  const state = {
    support: "checking",
    enabled: true,
    permission: "unknown",
    permissionRequestInFlight: false,
    listenerAttached: false,
    drawing: false,
    progress: 0,
    peaks: [],
    lastPeakAt: 0,
    cooldownUntil: 0,
    lastGravity: null,
    motionSeen: false
  };

  function saveDefaultOn() {
    try {
      localStorage.setItem(ENABLED_STORAGE_KEY, "true");
    } catch {}
  }

  function rememberPermission(value) {
    state.permission = value;
    try {
      localStorage.setItem(PERMISSION_STORAGE_KEY, value);
    } catch {}
  }

  function language() {
    const lang = String(document.documentElement.lang || "").toLowerCase();
    if (lang.startsWith("zh")) return "zh";
    const oldLocale = document.querySelector(".locale-button.liquid-button");
    if (oldLocale && (oldLocale.textContent || "").trim() === "EN") return "zh";
    return "en";
  }

  function hintText() {
    return copy[language()];
  }

  function motionConstructor() {
    return window.DeviceMotionEvent;
  }

  function needsExplicitPermission() {
    const Motion = motionConstructor();
    return Boolean(Motion && typeof Motion.requestPermission === "function");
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
    state.support = "supported";
  }

  function getDrawButton() {
    return document.querySelector(".setup-stage .primary-button");
  }

  function canStartReading() {
    const button = getDrawButton();
    return Boolean(
      button &&
      button.isConnected &&
      !button.disabled &&
      document.visibilityState === "visible" &&
      !document.querySelector(".shuffle-stage")
    );
  }

  function resetSamples() {
    state.peaks = [];
    state.lastPeakAt = 0;
    state.lastGravity = null;
    state.progress = 0;
  }

  function visualMode() {
    if (state.drawing) return "drawing";
    if (state.progress === 1) return "progress";
    return "ready";
  }

  function updateHint() {
    const hint = document.getElementById(HINT_ID);
    if (!hint) return;

    const unavailable = state.support === "unsupported" || state.support === "insecure";
    hint.hidden = unavailable;
    if (unavailable) return;

    const text = hintText();
    const label = hint.querySelector(".qtarot-shake-hint-text");
    hint.dataset.mode = visualMode();
    hint.title = text;
    hint.setAttribute("aria-label", text);
    if (label && label.textContent !== text) label.textContent = text;
  }

  function attachListener() {
    if (state.listenerAttached || state.support !== "supported") return;
    window.addEventListener("devicemotion", handleMotion, { passive: true });
    state.listenerAttached = true;
  }

  function detachListener() {
    if (!state.listenerAttached) return;
    window.removeEventListener("devicemotion", handleMotion);
    state.listenerAttached = false;
  }

  async function requestMotionPermission(fromUserGesture) {
    if (
      state.support !== "supported" ||
      !needsExplicitPermission() ||
      state.permissionRequestInFlight ||
      state.permission === "granted" ||
      state.permission === "denied"
    ) {
      return state.permission === "granted";
    }

    state.permissionRequestInFlight = true;

    try {
      const result = await motionConstructor().requestPermission();
      state.permissionRequestInFlight = false;

      if (result === "granted") {
        rememberPermission("granted");
        attachListener();
        return true;
      }

      rememberPermission("denied");
      return false;
    } catch (error) {
      state.permissionRequestInFlight = false;

      /*
        Safari requires a user gesture only while the permission state is
        still "prompt". If permission was already decided in the current
        browsing session, this call can resolve automatically on page load.
      */
      const name = error && typeof error === "object" ? error.name : "";
      if (!fromUserGesture && name === "NotAllowedError") {
        state.permission = "needs-gesture";
        return false;
      }

      state.permission = "needs-gesture";
      return false;
    }
  }

  function bootstrapPermissionFromGesture(event) {
    if (
      state.support !== "supported" ||
      !needsExplicitPermission() ||
      state.permission === "granted" ||
      state.permission === "denied" ||
      state.permissionRequestInFlight
    ) {
      return;
    }

    if (!TEST_MODE && event && event.isTrusted === false) return;
    void requestMotionPermission(true);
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

    if (document.activeElement && typeof document.activeElement.blur === "function") {
      document.activeElement.blur();
    }

    if (navigator.vibrate) navigator.vibrate([35, 45, 70]);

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
    state.motionSeen = true;
    if (state.permission !== "granted") rememberPermission("granted");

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

  function createHint() {
    const button = getDrawButton();
    if (!button) return;

    let hint = document.getElementById(HINT_ID);
    if (!hint) {
      hint = document.createElement("div");
      hint.id = HINT_ID;
      hint.className = "qtarot-shake-hint";
      hint.setAttribute("role", "status");
      hint.setAttribute("aria-live", "polite");
      hint.innerHTML =
        '<span class="qtarot-shake-mini-phone" aria-hidden="true"><i></i></span>' +
        '<span class="qtarot-shake-hint-text"></span>';
      button.insertAdjacentElement("afterend", hint);
    } else if (hint.previousElementSibling !== button) {
      button.insertAdjacentElement("afterend", hint);
    }

    updateHint();
  }

  detectSupport();
  saveDefaultOn();

  if (state.support === "supported") {
    state.enabled = true;

    /*
      Arm the feature immediately on every visit. WebKit dispatches motion
      events automatically when this origin was already granted access in
      the current browsing session. A first-time Safari permission prompt
      can only be requested from a real user gesture, so the first ordinary
      click anywhere in the app handles that platform requirement.
    */
    attachListener();

    if (!needsExplicitPermission()) {
      rememberPermission("granted");
    }
  }

  document.addEventListener("click", bootstrapPermissionFromGesture, true);
  document.addEventListener(
    "keydown",
    (event) => {
      if (event.key === "Enter" || event.key === " ") {
        bootstrapPermissionFromGesture(event);
      }
    },
    true
  );

  const observer = new MutationObserver(() => {
    createHint();
    updateHint();
  });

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

  window.addEventListener("pagehide", detachListener);
  window.addEventListener("pageshow", () => {
    if (state.support === "supported") attachListener();
    createHint();
  });

  document.addEventListener("DOMContentLoaded", createHint, { once: true });
  window.addEventListener("load", createHint, { once: true });
  [50, 250, 750, 1500].forEach((delay) => window.setTimeout(createHint, delay));

  window.qTarotShakeDraw = Object.freeze({
    enable() {
      return requestMotionPermission(true);
    },
    simulatePeak() {
      state.enabled = true;
      registerPeak(performance.now());
    },
    simulateDoubleShake() {
      state.enabled = true;
      registerPeak(performance.now());
      window.setTimeout(
        () => registerPeak(performance.now()),
        MIN_SHAKE_GAP_MS + 40
      );
    },
    status() {
      return {
        support: state.support,
        enabled: state.enabled,
        defaultEnabled: true,
        permission: state.permission,
        motionSeen: state.motionSeen,
        progress: state.progress,
        requiredShakes: REQUIRED_SHAKES,
        hint: hintText()
      };
    }
  });
})();
