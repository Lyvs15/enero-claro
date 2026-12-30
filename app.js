/**
 * ============================================================================
 * ENERO CLARO: ESTRUCTURA FLEXIBLE — LÓGICA PRINCIPAL DE LA PWA
 * https://enero.psicologoscercadeti.com
 * ============================================================================
 * - Acceso por código (ENERO14 -> 14 días, ENERO21 -> 21 días) con localStorage
 * - Modo demostración gratuita del Día 1 sin guardar código + modal de compra ($99 / $149)
 * - Aviso preventivo en iOS Safari (no standalone) + Exportar / Importar respaldo Base64/JSON
 * - Onboarding obligatorio de 3 pasos (Instalación iOS/Android, OneSignal v16, Ética)
 * - Ritmo diario anti-maratón ("Disponible mañana") + toggle de Modo libre en Ajustes
 * - Tarjeta de logro compartible 9:16 (1080x1920) con HTML5 Canvas en Días 7, 14 y 21
 * - Resumen de mi Enero con gráfica SVG Día 1 vs Día final y bitácora exportable
 * - Convivencia sin conflictos entre service-worker.js (/) y OneSignalSDKWorker.js (/onesignal/)
 */

(function () {
  "use strict";

  const STORAGE_KEY = "enero_sin_culpa_state_v1";
  const CONFIG = window.APP_CONFIG || {};
  const DAYS = Array.isArray(window.PROGRAM_DAYS) ? window.PROGRAM_DAYS : [];
  const CHECKIN_CONFIG = window.CHECKIN_CONFIG || null;
  const NOTAS_CONSULTORIO = window.NOTAS_CONSULTORIO || {};
  const MILESTONE_DAYS = [7, 14, 21];

  function buildWhatsAppTopicUrl(topicText) {
    const base = CONFIG.ENLACE_CONSULTA_WHATSAPP || "#";
    if (!topicText || base === "#") return base;
    try {
      const url = new URL(base);
      url.searchParams.set("text", topicText);
      return url.toString();
    } catch {
      return base;
    }
  }

  const ENERGY_RESPONSES = {
    baja: "Hoy ve directo a tu versión mínima de 2 minutos. Cumplir en días pesados vale doble.",
    estable: "Buen punto de partida. Elige una micro-acción concreta y sostenla con calma, sin prisa.",
    impulso: "Aprovecha tu energía sin saturarte: haz tu paso de hoy y deja listo el entorno para mañana."
  };

  const SCHEDULE_OPTIONS = [
    {
      id: "manana_08",
      label: "Mañana · 8:00 AM",
      desc: "Inicia tu día con intención y calma"
    },
    {
      id: "mediodia_13",
      label: "Mediodía · 1:00 PM",
      desc: "Pausa breve para recalibrar tu ritmo"
    },
    {
      id: "noche_20",
      label: "Noche · 8:00 PM",
      desc: "Cierre sereno y micro-acción del día"
    }
  ];

  // Estado persistido en localStorage (caché rápida offline + sincronización en D1)
  const DEFAULT_STATE = {
    plan: null, // null | 14 | 21
    accessCode: null, // Ej. "EC-7K4M"
    deviceToken: null, // Token único de este dispositivo (máx. 2 en D1)
    onboardingCompleted: false,
    onboardingStep: 1,
    currentDay: 1,
    activeView: "day", // "day" | "map" | "summary"
    freeMode: false, // false = ritmo diario (1 día calendario), true = todos los días del plan
    notificationSchedule: "manana_08",
    notificationsEnabled: false,
    entries: {}, // { "1": { scale: 6, microAction: "...", energy: "estable", completed: true, completedAt: "...", completedDate: "YYYY-MM-DD" } }
    drafts: {} // { "1": { scale: 6, microAction: "...", energy: "estable" } }
  };

  let state = loadState();

  // Estado efímero de demostración (NO se guarda código en localStorage)
  let demoMode = false;
  let demoEntry = null;
  let demoDraft = { scale: 5, microAction: "", energy: null };

  // Estado de autenticación 2 pasos (código + PIN)
  let pendingAuth = { code: null, mode: null, planDays: null }; // mode: "activate" | "login"
  let pendingMpClaim = null;

  // Estado de sonido ambiental de cascada (Web Audio API)
  let audioCtx = null;
  let waterfallGain = null;
  let waterfallNodes = [];
  let waterfallPlaying = false;

  let deferredInstallPrompt = null;
  let oneSignalReady = false;
  let oneSignalInstance = null;
  let toastTimer = null;
  let sosTimers = [];
  let cloudSyncTimer = null;

  // ==========================================================================
  // UTILIDADES
  // ==========================================================================
  function loadState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return cloneDefaultState();
      const parsed = JSON.parse(raw);
      return {
        ...cloneDefaultState(),
        ...parsed,
        entries: parsed.entries || {},
        drafts: parsed.drafts || {}
      };
    } catch {
      return cloneDefaultState();
    }
  }

  function cloneDefaultState() {
    return JSON.parse(JSON.stringify(DEFAULT_STATE));
  }

  function saveState(skipCloudSync = false) {
    if (demoMode) return; // Nunca persistir código ni datos de demo
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch (err) {
      console.warn("No se pudo guardar en localStorage:", err);
    }
    if (!skipCloudSync && state.accessCode && state.deviceToken) {
      scheduleCloudSync();
    }
  }

  function scheduleCloudSync() {
    clearTimeout(cloudSyncTimer);
    cloudSyncTimer = setTimeout(async () => {
      if (!state.accessCode || !state.deviceToken || demoMode) return;
      try {
        await fetch("/api/progress", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            code: state.accessCode,
            deviceToken: state.deviceToken,
            progress: {
              onboardingCompleted: state.onboardingCompleted,
              currentDay: state.currentDay,
              freeMode: state.freeMode,
              notificationSchedule: state.notificationSchedule,
              entries: state.entries
            }
          })
        });
      } catch {
        // Silencioso si está sin conexión: localStorage conserva todo
      }
    }, 700);
  }

  function getTimeGreeting() {
    const h = new Date().getHours();
    if (h >= 5 && h < 12) return "Buenos días";
    if (h >= 12 && h < 19) return "Buenas tardes";
    return "Buenas noches";
  }

  // ==========================================================================
  // SONIDO AMBIENTAL DE CASCADA (100% WEB AUDIO API, CERO MP3 EXTERNOS)
  // ==========================================================================
  function updateAudioButtons() {
    document.querySelectorAll("[data-waterfall-toggle]").forEach((btn) => {
      btn.classList.toggle("is-playing", waterfallPlaying);
      btn.setAttribute("aria-pressed", String(waterfallPlaying));
      const lbl = btn.querySelector("[data-waterfall-label]");
      if (lbl) {
        lbl.textContent = waterfallPlaying ? "Cascada activa" : "Sonido de cascada";
      }
    });
  }

  function startWaterfallAudio() {
    try {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) {
        showToast("Tu navegador no admite audio ambiental.");
        return;
      }

      if (!audioCtx) {
        audioCtx = new AudioCtx();
      }
      if (audioCtx.state === "suspended") {
        audioCtx.resume();
      }

      // Buffer de 4 segundos de ruido marrón/rosa orgánico
      const sampleRate = audioCtx.sampleRate;
      const length = sampleRate * 4;
      const buffer = audioCtx.createBuffer(2, length, sampleRate);
      for (let ch = 0; ch < 2; ch++) {
        const data = buffer.getChannelData(ch);
        let lastOut = 0;
        for (let i = 0; i < length; i++) {
          const white = Math.random() * 2 - 1;
          lastOut = (lastOut + 0.035 * white) / 1.035;
          data[i] = lastOut * 2.6;
        }
      }

      const source = audioCtx.createBufferSource();
      source.buffer = buffer;
      source.loop = true;

      // Filtro 1: cuerpo cálido de agua cayendo (lowpass 420 Hz)
      const bodyFilter = audioCtx.createBiquadFilter();
      bodyFilter.type = "lowpass";
      bodyFilter.frequency.value = 420;
      bodyFilter.Q.value = 0.7;

      // Filtro 2: bruma suave de cascada (bandpass 1100 Hz)
      const mistFilter = audioCtx.createBiquadFilter();
      mistFilter.type = "bandpass";
      mistFilter.frequency.value = 1100;
      mistFilter.Q.value = 0.75;

      const mistGain = audioCtx.createGain();
      mistGain.gain.value = 0.22;

      // Modulación lenta tipo caudal natural (0.14 Hz)
      const lfo = audioCtx.createOscillator();
      lfo.type = "sine";
      lfo.frequency.value = 0.14;
      const lfoGain = audioCtx.createGain();
      lfoGain.gain.value = 95;
      lfo.connect(lfoGain);
      lfoGain.connect(bodyFilter.frequency);

      // Ganancia maestra con fade-in suave de 0.8s
      waterfallGain = audioCtx.createGain();
      const now = audioCtx.currentTime;
      waterfallGain.gain.setValueAtTime(0.0001, now);
      waterfallGain.gain.linearRampToValueAtTime(0.16, now + 0.8);

      source.connect(bodyFilter);
      source.connect(mistFilter);
      bodyFilter.connect(waterfallGain);
      mistFilter.connect(mistGain);
      mistGain.connect(waterfallGain);
      waterfallGain.connect(audioCtx.destination);

      source.start(now);
      lfo.start(now);

      waterfallNodes = [source, lfo];
      waterfallPlaying = true;
      updateAudioButtons();
    } catch {
      waterfallPlaying = false;
      updateAudioButtons();
      showToast("No se pudo iniciar el sonido ambiental.");
    }
  }

  function stopWaterfallAudio() {
    if (!waterfallPlaying) return;
    waterfallPlaying = false;
    updateAudioButtons();

    try {
      if (audioCtx && waterfallGain) {
        const now = audioCtx.currentTime;
        waterfallGain.gain.cancelScheduledValues(now);
        waterfallGain.gain.setValueAtTime(Math.max(waterfallGain.gain.value, 0.0001), now);
        waterfallGain.gain.linearRampToValueAtTime(0.0001, now + 0.5);
        const nodesToStop = waterfallNodes.slice();
        waterfallNodes = [];
        setTimeout(() => {
          nodesToStop.forEach((n) => {
            try { n.stop(); } catch {}
          });
        }, 550);
      }
    } catch {
      waterfallNodes = [];
    }
  }

  function toggleWaterfallAudio() {
    if (waterfallPlaying) {
      stopWaterfallAudio();
    } else {
      startWaterfallAudio();
    }
  }

  function getTodayLocalDate() {
    const now = new Date();
    const y = now.getFullYear();
    const m = String(now.getMonth() + 1).padStart(2, "0");
    const d = String(now.getDate()).padStart(2, "0");
    return `${y}-${m}-${d}`;
  }

  function escapeHtml(str) {
    return String(str ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function showToast(message) {
    const el = document.getElementById("toast");
    if (!el) return;
    el.textContent = message;
    el.classList.remove("hidden");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      el.classList.add("hidden");
    }, 3200);
  }

  function detectPlatform() {
    const ua = navigator.userAgent || "";
    const isIOS =
      /iPad|iPhone|iPod/.test(ua) ||
      (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
    const isAndroid = /Android/i.test(ua);
    const isStandalone =
      window.matchMedia("(display-mode: standalone)").matches ||
      window.navigator.standalone === true;

    return {
      isIOS,
      isAndroid,
      isStandalone,
      osKey: isIOS ? "ios" : "android",
      label: isIOS
        ? "iPhone / iPad (Safari)"
        : isAndroid
        ? "Android (Chrome)"
        : "Navegador móvil / escritorio"
    };
  }

  function getScaleLabel(value) {
    const num = Number(value);
    if (num <= 2) return "Sobrecarga · Un paso muy suave hoy";
    if (num <= 4) return "En ajuste · Construyendo margen";
    if (num <= 6) return "Equilibrio en construcción";
    if (num <= 8) return "Ritmo claro y sostenible";
    return "Calma, claridad y constancia";
  }

  function getPlanMaxDay() {
    if (demoMode) return 1;
    return state.plan === 21 ? 21 : 14;
  }

  function getCompletedDaysCount() {
    if (demoMode) return demoEntry?.completed ? 1 : 0;
    const maxDay = getPlanMaxDay();
    let count = 0;
    for (let d = 1; d <= maxDay; d++) {
      if (state.entries[String(d)]?.completed) count++;
    }
    return count;
  }

  function isFinalDayCompleted() {
    if (demoMode) return false;
    const maxDay = getPlanMaxDay();
    return Boolean(state.entries[String(maxDay)]?.completed);
  }

  function isOneSignalConfigured() {
    const appId = (CONFIG.ONESIGNAL_APP_ID || "").trim();
    return Boolean(appId) && !appId.includes("TU_ONESIGNAL_APP_ID");
  }

  /**
   * Evalúa si un día está disponible según:
   * - Modo demo (solo Día 1)
   * - Plan activo (14 vs 21)
   * - Ritmo diario anti-maratón (1 día calendario tras completar el anterior) o Modo libre
   */
  function getDayAccessStatus(dayNum) {
    if (demoMode) {
      return dayNum === 1 ? { status: "available" } : { status: "demo_locked" };
    }

    const maxDay = getPlanMaxDay();
    if (dayNum > maxDay) {
      return { status: "plan_locked" };
    }

    if (state.freeMode || dayNum === 1) {
      return { status: "available" };
    }

    // Si ya lo completó antes, siempre puede revisarlo
    if (state.entries[String(dayNum)]?.completed) {
      return { status: "available" };
    }

    const prevEntry = state.entries[String(dayNum - 1)];
    if (!prevEntry?.completed) {
      return { status: "prev_required", prevDay: dayNum - 1 };
    }

    // Verificar día calendario siguiente
    const today = getTodayLocalDate();
    if (prevEntry.completedDate && prevEntry.completedDate >= today) {
      return { status: "tomorrow" };
    }

    return { status: "available" };
  }

  // ==========================================================================
  // REGISTRO DE SERVICE WORKER DE LA PWA (SCOPE "/")
  // ==========================================================================
  function registerPwaServiceWorker() {
    if (!("serviceWorker" in navigator)) return;
    window.addEventListener("load", () => {
      navigator.serviceWorker
        .register("/service-worker.js", { scope: "/" })
        .catch((err) => {
          console.warn("Error registrando service-worker.js:", err);
        });
    });
  }

  window.addEventListener("beforeinstallprompt", (event) => {
    event.preventDefault();
    deferredInstallPrompt = event;
    renderInstallGuide("onboarding-install-container");
    renderInstallGuide("modal-install-container");
  });

  window.addEventListener("appinstalled", () => {
    deferredInstallPrompt = null;
    showToast("App instalada en tu pantalla de inicio");
    renderInstallGuide("onboarding-install-container");
    renderInstallGuide("modal-install-container");
  });

  // ==========================================================================
  // INTEGRACIÓN ONESIGNAL WEB SDK v16 (SCOPE AISLADO "/onesignal/")
  // ==========================================================================
  function initOneSignal() {
    if (!isOneSignalConfigured()) {
      return;
    }

    window.OneSignalDeferred = window.OneSignalDeferred || [];
    window.OneSignalDeferred.push(async function (OneSignal) {
      try {
        await OneSignal.init({
          appId: CONFIG.ONESIGNAL_APP_ID.trim(),
          serviceWorkerPath: "OneSignalSDKWorker.js",
          serviceWorkerParam: { scope: "/onesignal/" },
          allowLocalhostAsSecureOrigin: true,
          notifyButton: { enable: false }
        });

        oneSignalInstance = OneSignal;
        oneSignalReady = true;

        const hasPermission = Boolean(OneSignal.Notifications?.permission);
        if (hasPermission !== state.notificationsEnabled) {
          state.notificationsEnabled = hasPermission;
          saveState();
        }

        if (hasPermission && state.notificationSchedule) {
          await syncOneSignalTags(state.notificationSchedule);
        }

        if (OneSignal.Notifications?.addEventListener) {
          OneSignal.Notifications.addEventListener("permissionChange", (granted) => {
            state.notificationsEnabled = Boolean(granted);
            saveState();
            if (granted) {
              syncOneSignalTags(state.notificationSchedule);
            }
            renderNotifControls("onboarding-notif-container");
            renderNotifControls("modal-notif-container");
          });
        }
      } catch (err) {
        console.warn("OneSignal no pudo inicializarse:", err);
      }
    });
  }

  async function syncOneSignalTags(scheduleId) {
    if (!oneSignalReady || !oneSignalInstance?.User) return false;
    try {
      await oneSignalInstance.User.addTag("horario_recordatorio", scheduleId);
      if (state.plan) {
        await oneSignalInstance.User.addTag("plan_activo", `plan_${state.plan}`);
      }
      return true;
    } catch (err) {
      console.warn("Error guardando tag en OneSignal:", err);
      return false;
    }
  }

  async function handleActivateNotifications(containerId) {
    const platform = detectPlatform();
    const selectedSchedule = state.notificationSchedule || "manana_08";

    if (platform.isIOS && !platform.isStandalone) {
      renderNotifControls(containerId, {
        type: "warn",
        text: "En iPhone/iPad, primero agrega esta app a tu Pantalla de Inicio (Compartir → Agregar a inicio) y ábrela desde el ícono para activar notificaciones."
      });
      return;
    }

    if (!isOneSignalConfigured()) {
      state.notificationsEnabled = true;
      saveState();
      renderNotifControls(containerId, {
        type: "warn",
        text: `Horario guardado (${getScheduleLabel(selectedSchedule)}). Para activar envíos reales, pega tu ONESIGNAL_APP_ID en config.js (ver README.md).`
      });
      showToast("Preferencia de horario guardada");
      return;
    }

    try {
      if (!oneSignalReady || !oneSignalInstance) {
        renderNotifControls(containerId, {
          type: "warn",
          text: "Cargando servicio de notificaciones... intenta de nuevo en un segundo."
        });
        return;
      }

      if (
        typeof oneSignalInstance.Notifications?.isPushSupported === "function" &&
        !oneSignalInstance.Notifications.isPushSupported()
      ) {
        renderNotifControls(containerId, {
          type: "warn",
          text: "Este navegador no admite notificaciones push web. Puedes seguir usando tu guía normalmente."
        });
        return;
      }

      await oneSignalInstance.Notifications.requestPermission();
      const granted = Boolean(oneSignalInstance.Notifications.permission);

      if (granted) {
        state.notificationsEnabled = true;
        saveState();
        await syncOneSignalTags(selectedSchedule);
        renderNotifControls(containerId, {
          type: "active",
          text: `Recordatorio diario activado para: ${getScheduleLabel(selectedSchedule)}.`
        });
        showToast("Recordatorio diario activado");
      } else {
        state.notificationsEnabled = false;
        saveState();
        renderNotifControls(containerId, {
          type: "warn",
          text: "No se otorgó permiso de notificaciones. Puedes habilitarlo desde los ajustes de tu navegador cuando quieras."
        });
      }
    } catch (err) {
      console.warn("Error solicitando permiso OneSignal:", err);
      renderNotifControls(containerId, {
        type: "warn",
        text: "No se pudo completar la activación en este navegador. Tu preferencia quedó guardada."
      });
    }
  }

  function getScheduleLabel(scheduleId) {
    const match = SCHEDULE_OPTIONS.find((item) => item.id === scheduleId);
    return match ? match.label : "Mañana · 8:00 AM";
  }

  // ==========================================================================
  // COMPONENTES REUTILIZABLES (GUÍA INSTALACIÓN + NOTIFICACIONES)
  // ==========================================================================
  function renderInstallGuide(containerId, forcedOs) {
    const container = document.getElementById(containerId);
    if (!container) return;

    const platform = detectPlatform();
    const activeOs = forcedOs || container.dataset.activeOs || platform.osKey;
    container.dataset.activeOs = activeOs;

    const iosSteps = `
      <div class="card install-steps-card">
        <div class="install-step-row">
          <span class="install-step-num">1</span>
          <div class="install-step-content">
            <p class="install-step-title">Toca el botón Compartir en Safari</p>
            <p class="install-step-desc">
              Está en la barra inferior de tu pantalla:
              <span class="inline-visual-chip">
                <svg class="icon icon-xs" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 12v8a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-8"/><polyline points="16 6 12 2 8 6"/><line x1="12" x2="12" y1="2" y2="15"/></svg>
                Compartir
              </span>
            </p>
          </div>
        </div>
        <div class="install-step-row">
          <span class="install-step-num">2</span>
          <div class="install-step-content">
            <p class="install-step-title">Elige «Agregar a inicio»</p>
            <p class="install-step-desc">
              Desliza hacia abajo, selecciona
              <span class="inline-visual-chip">
                <svg class="icon icon-xs" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect width="18" height="18" x="3" y="3" rx="3"/><path d="M12 8v8"/><path d="M8 12h8"/></svg>
                Agregar a inicio
              </span>
              y confirma arriba a la derecha en <strong>Agregar</strong>.
            </p>
          </div>
        </div>
      </div>
    `;

    const androidSteps = `
      <div class="card install-steps-card">
        <div class="install-step-row">
          <span class="install-step-num">1</span>
          <div class="install-step-content">
            <p class="install-step-title">Abre el menú de Chrome</p>
            <p class="install-step-desc">
              Toca los tres puntos en la esquina superior derecha:
              <span class="inline-visual-chip">
                <svg class="icon icon-xs" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="5" r="1"/><circle cx="12" cy="12" r="1"/><circle cx="12" cy="19" r="1"/></svg>
                Menú
              </span>
            </p>
          </div>
        </div>
        <div class="install-step-row">
          <span class="install-step-num">2</span>
          <div class="install-step-content">
            <p class="install-step-title">Toca «Agregar a la pantalla principal»</p>
            <p class="install-step-desc">
              Selecciona
              <span class="inline-visual-chip">Instalar app</span>
              o <strong>Agregar a la pantalla principal</strong> y confirma.
            </p>
          </div>
        </div>
      </div>
    `;

    const standaloneBadge = platform.isStandalone
      ? `<div class="os-detected-note">
           <svg class="icon icon-xs" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M20 6 9 17l-5-5"/></svg>
           Ya estás usando la app instalada
         </div>`
      : `<div class="os-detected-note">
           Dispositivo detectado: ${escapeHtml(platform.label)}
         </div>`;

    const nativePromptHtml = deferredInstallPrompt
      ? `<div class="native-install-box">
           <p>Tu navegador permite instalar la app en un solo toque:</p>
           <button type="button" class="btn btn-primary btn-sm" data-native-install-btn>
             Instalar app ahora
           </button>
         </div>`
      : "";

    container.innerHTML = `
      ${standaloneBadge}
      <div class="os-switcher" role="tablist" aria-label="Sistema operativo">
        <button type="button" class="os-tab ${activeOs === "ios" ? "active" : ""}" data-os-tab="ios">
          iPhone / iPad (Safari)
        </button>
        <button type="button" class="os-tab ${activeOs === "android" ? "active" : ""}" data-os-tab="android">
          Android (Chrome)
        </button>
      </div>
      ${activeOs === "ios" ? iosSteps : androidSteps}
      ${nativePromptHtml}
    `;

    container.querySelectorAll("[data-os-tab]").forEach((btn) => {
      btn.addEventListener("click", () => {
        renderInstallGuide(containerId, btn.dataset.osTab);
      });
    });

    const nativeBtn = container.querySelector("[data-native-install-btn]");
    if (nativeBtn && deferredInstallPrompt) {
      nativeBtn.addEventListener("click", async () => {
        deferredInstallPrompt.prompt();
        await deferredInstallPrompt.userChoice;
        deferredInstallPrompt = null;
        renderInstallGuide(containerId, activeOs);
      });
    }
  }

  function renderNotifControls(containerId, customMessage) {
    const container = document.getElementById(containerId);
    if (!container) return;

    const current = state.notificationSchedule || "manana_08";

    const optionsHtml = SCHEDULE_OPTIONS.map((opt) => {
      const isSelected = opt.id === current;
      return `
        <button type="button" class="schedule-option ${isSelected ? "selected" : ""}" data-schedule-id="${opt.id}" aria-pressed="${isSelected}">
          <span class="schedule-info">
            <span class="schedule-title">${escapeHtml(opt.label)}</span>
            <span class="schedule-desc">${escapeHtml(opt.desc)}</span>
          </span>
          <span class="schedule-radio" aria-hidden="true"></span>
        </button>
      `;
    }).join("");

    let statusHtml = "";
    if (customMessage) {
      const cls =
        customMessage.type === "active"
          ? "is-active"
          : customMessage.type === "warn"
          ? "is-warn"
          : "";
      statusHtml = `<div class="notif-status-box ${cls}">${escapeHtml(customMessage.text)}</div>`;
    } else if (state.notificationsEnabled) {
      statusHtml = `<div class="notif-status-box is-active">
        Recordatorio configurado: ${escapeHtml(getScheduleLabel(current))}. Puedes cambiar el horario cuando quieras.
      </div>`;
    }

    container.innerHTML = `
      <div class="schedule-list" role="radiogroup" aria-label="Horario preferido de recordatorio">
        ${optionsHtml}
      </div>
      <button type="button" class="btn btn-primary btn-full btn-lg" data-activate-notif>
        <svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9"/><path d="M10.3 21a1.94 1.94 0 0 0 3.4 0"/></svg>
        <span>${state.notificationsEnabled ? "Actualizar recordatorio diario" : "Activar recordatorio diario"}</span>
      </button>
      ${statusHtml}
    `;

    container.querySelectorAll("[data-schedule-id]").forEach((btn) => {
      btn.addEventListener("click", async () => {
        state.notificationSchedule = btn.dataset.scheduleId;
        saveState();
        if (state.notificationsEnabled && oneSignalReady) {
          await syncOneSignalTags(state.notificationSchedule);
          showToast(`Horario actualizado: ${getScheduleLabel(state.notificationSchedule)}`);
        }
        renderNotifControls(containerId);
      });
    });

    const activateBtn = container.querySelector("[data-activate-notif]");
    if (activateBtn) {
      activateBtn.addEventListener("click", () => handleActivateNotifications(containerId));
    }
  }

  // ==========================================================================
  // GENERADOR DE TARJETA DE LOGRO 9:16 (HTML5 CANVAS — INSTAGRAM STORIES)
  // ==========================================================================
  async function downloadAchievementCard(dayNumber) {
    try {
      if (document.fonts && document.fonts.ready) {
        await document.fonts.ready;
      }
    } catch {
      // Continuar con fuentes disponibles
    }

    const W = 1080;
    const H = 1920;
    const canvas = document.createElement("canvas");
    canvas.width = W;
    canvas.height = H;
    const ctx = canvas.getContext("2d");

    // 1. Fondo cálido editorial #F8F7F4
    ctx.fillStyle = "#F8F7F4";
    ctx.fillRect(0, 0, W, H);

    // 2. Halo cálido sutil terracota arriba y abajo
    const topGlow = ctx.createRadialGradient(W * 0.82, H * 0.14, 20, W * 0.82, H * 0.14, 620);
    topGlow.addColorStop(0, "rgba(216, 140, 106, 0.18)");
    topGlow.addColorStop(1, "rgba(216, 140, 106, 0)");
    ctx.fillStyle = topGlow;
    ctx.fillRect(0, 0, W, H);

    const botGlow = ctx.createRadialGradient(W * 0.18, H * 0.86, 20, W * 0.18, H * 0.86, 560);
    botGlow.addColorStop(0, "rgba(216, 140, 106, 0.13)");
    botGlow.addColorStop(1, "rgba(216, 140, 106, 0)");
    ctx.fillStyle = botGlow;
    ctx.fillRect(0, 0, W, H);

    // 3. Marco editorial fino
    const pad = 74;
    ctx.strokeStyle = "rgba(30, 30, 30, 0.10)";
    ctx.lineWidth = 2.5;
    roundRectPath(ctx, pad, pad, W - pad * 2, H - pad * 2, 48);
    ctx.stroke();

    // 4. Emblema minimalista (arco terracota)
    const cx = W / 2;
    const emblemY = 470;

    ctx.beginPath();
    ctx.arc(cx, emblemY, 108, 0, Math.PI * 2);
    ctx.fillStyle = "rgba(216, 140, 106, 0.14)";
    ctx.fill();

    ctx.beginPath();
    ctx.strokeStyle = "#D88C6A";
    ctx.lineWidth = 18;
    ctx.lineCap = "round";
    ctx.arc(cx, emblemY + 6, 72, Math.PI, 0, false);
    ctx.moveTo(cx - 72, emblemY + 6);
    ctx.lineTo(cx - 72, emblemY + 78);
    ctx.moveTo(cx + 72, emblemY + 6);
    ctx.lineTo(cx + 72, emblemY + 78);
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(cx, emblemY + 12, 18, 0, Math.PI * 2);
    ctx.fillStyle = "#D88C6A";
    ctx.fill();

    ctx.beginPath();
    ctx.strokeStyle = "rgba(30, 30, 30, 0.78)";
    ctx.lineWidth = 10;
    ctx.moveTo(cx - 46, emblemY + 78);
    ctx.lineTo(cx + 46, emblemY + 78);
    ctx.stroke();

    // 5. Etiqueta superior
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillStyle = "#BF7352";
    ctx.font = '700 28px "Plus Jakarta Sans", -apple-system, sans-serif';
    ctx.fillText(`HITO ALCANZADO  ·  DÍA ${dayNumber}`, cx, 690);

    // 6. Titular principal (exactamente lo pedido, sin datos privados)
    ctx.fillStyle = "#1E1E1E";
    ctx.font = '500 84px "Fraunces", Georgia, serif';
    ctx.fillText(`Completé el Día ${dayNumber}`, cx, 845);
    ctx.fillText("de Enero Claro", cx, 955);

    // 7. Separador terracota y subtítulo
    ctx.beginPath();
    ctx.strokeStyle = "#D88C6A";
    ctx.lineWidth = 5;
    ctx.lineCap = "round";
    ctx.moveTo(cx - 70, 1055);
    ctx.lineTo(cx + 70, 1055);
    ctx.stroke();

    ctx.fillStyle = "#5A554F";
    ctx.font = '400 50px "Fraunces", Georgia, serif';
    ctx.fillText("Estructura Flexible", cx, 1140);

    // 8. Píldora clínica serena (ancho calculado dinámicamente para margen perfecto)
    const pillText = "Constancia amable basada en evidencia";
    ctx.font = '600 28px "Plus Jakarta Sans", -apple-system, sans-serif';
    const pillW = Math.ceil(ctx.measureText(pillText).width) + 96;
    const pillH = 74;
    ctx.fillStyle = "rgba(79, 114, 93, 0.12)";
    roundRectPath(ctx, cx - pillW / 2, 1245, pillW, pillH, 37);
    ctx.fill();

    ctx.fillStyle = "#4F725D";
    ctx.fillText(pillText, cx, 1245 + pillH / 2 + 1);

    // 9. Pie de marca solicitado
    ctx.beginPath();
    ctx.strokeStyle = "rgba(30, 30, 30, 0.08)";
    ctx.lineWidth = 2;
    ctx.moveTo(pad + 90, 1610);
    ctx.lineTo(W - pad - 90, 1610);
    ctx.stroke();

    const handleText = CONFIG.FIRMA_TARJETA_LOGRO || "@luisyael.psicólogo · psicologoscercadeti.com";
    ctx.fillStyle = "#1E1E1E";
    ctx.font = '600 32px "Plus Jakarta Sans", -apple-system, sans-serif';
    ctx.fillText(handleText, cx, 1690);

    const footerSig = CONFIG.FIRMA_FOOTER || "Psic. Luis Yael Valencia · Psicólogos Cerca de Ti";
    ctx.fillStyle = "#847D75";
    ctx.font = '500 24px "Plus Jakarta Sans", -apple-system, sans-serif';
    ctx.fillText(footerSig, cx, 1748);

    // 10. Descargar PNG
    const dataUrl = canvas.toDataURL("image/png");
    const link = document.createElement("a");
    link.href = dataUrl;
    link.download = `enero-claro-dia-${dayNumber}.png`;
    document.body.appendChild(link);
    link.click();
    link.remove();

    showToast(`Tarjeta del Día ${dayNumber} descargada (9:16)`);
  }

  function roundRectPath(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.lineTo(x + w - r, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + r);
    ctx.lineTo(x + w, y + h - r);
    ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    ctx.lineTo(x + r, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - r);
    ctx.lineTo(x, y + r);
    ctx.quadraticCurveTo(x, y, x + r, y);
    ctx.closePath();
  }

  // ==========================================================================
  // EXPORTAR / IMPORTAR RESPALDO (BASE64 / JSON)
  // ==========================================================================
  function generateBackupCode() {
    const payload = {
      v: 1,
      app: "enero-claro",
      exportedAt: new Date().toISOString(),
      plan: state.plan,
      onboardingCompleted: state.onboardingCompleted,
      currentDay: state.currentDay,
      freeMode: Boolean(state.freeMode),
      notificationSchedule: state.notificationSchedule,
      entries: state.entries
    };
    const json = JSON.stringify(payload);
    return btoa(unescape(encodeURIComponent(json)));
  }

  function parseBackupCode(rawInput) {
    const trimmed = String(rawInput || "").trim();
    if (!trimmed) throw new Error("Pega primero tu código de respaldo.");

    let jsonText = trimmed;
    if (!trimmed.startsWith("{")) {
      try {
        jsonText = decodeURIComponent(escape(atob(trimmed)));
      } catch {
        throw new Error("El código de respaldo no tiene un formato válido.");
      }
    }

    let parsed;
    try {
      parsed = JSON.parse(jsonText);
    } catch {
      throw new Error("No se pudo leer el contenido del respaldo.");
    }

    if (!parsed || (parsed.plan !== 14 && parsed.plan !== 21) || typeof parsed.entries !== "object") {
      throw new Error("El respaldo no corresponde a un plan válido de Enero Claro.");
    }

    return parsed;
  }

  // ==========================================================================
  // NAVEGACIÓN PRINCIPAL Y RENDERIZADO DE VISTAS
  // ==========================================================================
  function renderApp() {
    const welcomeEl = document.getElementById("view-welcome");
    const onboardingEl = document.getElementById("view-onboarding");
    const shellEl = document.getElementById("app-shell");

    // Firma en footer
    const footerEl = document.getElementById("app-footer");
    if (footerEl && CONFIG.FIRMA_FOOTER) {
      footerEl.textContent = CONFIG.FIRMA_FOOTER;
    }

    welcomeEl.classList.add("hidden");
    onboardingEl.classList.add("hidden");
    shellEl.classList.add("hidden");

    if (!state.plan && !demoMode) {
      renderWelcome();
      welcomeEl.classList.remove("hidden");
      return;
    }

    if (!demoMode && !state.onboardingCompleted) {
      renderOnboarding();
      onboardingEl.classList.remove("hidden");
      return;
    }

    shellEl.classList.remove("hidden");
    renderHeader();

    const dayView = document.getElementById("view-day");
    const mapView = document.getElementById("view-map");
    const summaryView = document.getElementById("view-summary");

    dayView.classList.add("hidden");
    mapView.classList.add("hidden");
    summaryView.classList.add("hidden");

    document.getElementById("btn-toggle-map").classList.toggle("is-active", state.activeView === "map");

    if (state.activeView === "map") {
      renderMapView();
      mapView.classList.remove("hidden");
    } else if (!demoMode && state.activeView === "summary") {
      renderSummaryView();
      summaryView.classList.remove("hidden");
    } else {
      renderDayView(demoMode ? 1 : state.currentDay);
      dayView.classList.remove("hidden");
    }

    window.scrollTo({ top: 0, behavior: "instant" });
  }

  function updatePreviewSliderVisuals(val) {
    const num = Number(val);
    const pct = ((num - 1) / 9) * 100;
    const slider = document.getElementById("preview-scale-slider");
    if (!slider) return;
    slider.style.setProperty("--slider-pct", `${pct}%`);
    const valEl = document.getElementById("preview-scale-val");
    const labelEl = document.getElementById("preview-scale-label");
    if (valEl) valEl.textContent = String(num);
    if (labelEl) labelEl.textContent = getScaleLabel(num);
  }

  function renderWelcome() {
    const profEl = document.getElementById("welcome-professional");
    if (profEl && CONFIG.NOMBRE_PROFESIONAL) {
      profEl.textContent = CONFIG.NOMBRE_PROFESIONAL;
    }

    // Poblar enlaces y precios de la mini-landing
    const price14 = CONFIG.PRECIOS?.PLAN_14 || "$99 MXN";
    const price21 = CONFIG.PRECIOS?.PLAN_21 || "$149 MXN";
    const lp14 = document.getElementById("landing-price-14");
    const lp21 = document.getElementById("landing-price-21");
    const lb14 = document.getElementById("landing-buy-14");
    const lb21 = document.getElementById("landing-buy-21");
    const lwa = document.getElementById("landing-patient-whatsapp");

    if (lp14) lp14.textContent = price14;
    if (lp21) lp21.textContent = price21;
    if (lb14) {
      lb14.href = CONFIG.ENLACE_COMPRA_14_DIAS || "#";
      lb14.textContent = `Comenzar 14 días · ${price14}`;
    }
    if (lb21) {
      lb21.href = CONFIG.ENLACE_COMPRA_21_DIAS || CONFIG.ENLACE_UPGRADE_21_DIAS || "#";
      lb21.textContent = `Comenzar 21 días · ${price21}`;
    }
    if (lwa) {
      lwa.href = CONFIG.ENLACE_CONSULTA_WHATSAPP || "#";
    }

    // Inicializar deslizador de vista previa interactiva
    const previewSlider = document.getElementById("preview-scale-slider");
    if (previewSlider) {
      updatePreviewSliderVisuals(previewSlider.value || 6);
    }

    // Aviso preventivo en iOS Safari (cuando aún no está instalada como PWA)
    const platform = detectPlatform();
    const iosWarn = document.getElementById("ios-install-warning");
    if (iosWarn) {
      iosWarn.classList.toggle("hidden", !(platform.isIOS && !platform.isStandalone));
    }
  }

  function renderOnboarding() {
    const step = Math.min(3, Math.max(1, state.onboardingStep || 1));
    document.getElementById("onboarding-plan-badge").textContent = `Plan de ${state.plan} días activado`;
    document.getElementById("onboarding-step-counter").textContent = `Paso ${step} de 3`;
    document.getElementById("onboarding-progress-bar").setAttribute("aria-valuenow", String(step));
    document.getElementById("onboarding-progress-fill").style.width = `${(step / 3) * 100}%`;

    [1, 2, 3].forEach((n) => {
      document.getElementById(`onboarding-step-${n}`).classList.toggle("hidden", n !== step);
    });

    if (step === 1) {
      renderInstallGuide("onboarding-install-container");
    } else if (step === 2) {
      renderNotifControls("onboarding-notif-container");
    }
  }

  function renderHeader() {
    if (demoMode) {
      document.getElementById("header-plan-label").textContent = "Prueba gratis";
      document.getElementById("progress-day-label").textContent = "Día 1 · Demostración";
      document.getElementById("progress-completed-label").textContent = demoEntry?.completed
        ? "Días logrados: 1 / 1"
        : "Días logrados: 0 / 1";
      const pct = demoEntry?.completed ? 100 : 0;
      document.getElementById("main-progress-bar").setAttribute("aria-valuenow", String(pct));
      document.getElementById("main-progress-fill").style.width = `${pct}%`;
      return;
    }

    const maxDay = getPlanMaxDay();
    const completed = getCompletedDaysCount();
    const pct = Math.round((completed / maxDay) * 100);

    document.getElementById("header-plan-label").textContent = `Plan ${maxDay} días`;
    document.getElementById("progress-day-label").textContent =
      state.activeView === "summary"
        ? `Plan de ${maxDay} días completado`
        : `Día ${Math.min(state.currentDay, maxDay)} de ${maxDay}`;
    document.getElementById("progress-completed-label").textContent = `Días logrados: ${completed} / ${maxDay}`;
    document.getElementById("main-progress-bar").setAttribute("aria-valuenow", String(pct));
    document.getElementById("main-progress-fill").style.width = `${pct}%`;
  }

  function renderEnergyCheckin(selectedEnergy) {
    document.querySelectorAll(".energy-pill").forEach((pill) => {
      const active = pill.dataset.energy === selectedEnergy;
      pill.classList.toggle("is-selected", active);
      pill.setAttribute("aria-pressed", String(active));
    });

    const respEl = document.getElementById("energy-micro-response");
    if (!respEl) return;
    if (selectedEnergy && ENERGY_RESPONSES[selectedEnergy]) {
      respEl.textContent = ENERGY_RESPONSES[selectedEnergy];
      respEl.classList.remove("hidden");
    } else {
      respEl.classList.add("hidden");
    }
  }

  function renderPrevDayCheckin(safeDay, selectedOptionId, forceExpanded) {
    const energyCard = document.getElementById("energy-checkin-card");
    const prevCard = document.getElementById("prev-day-checkin-card");
    if (!prevCard) return;

    const showPrevCheckin = !demoMode && safeDay >= 2 && Boolean(CHECKIN_CONFIG);
    if (energyCard) {
      energyCard.classList.toggle("hidden", showPrevCheckin);
    }
    prevCard.classList.toggle("hidden", !showPrevCheckin);
    if (!showPrevCheckin) return;

    const headingEl = document.getElementById("prev-checkin-heading");
    const optionsEl = document.getElementById("prev-checkin-options");
    const expandedEl = document.getElementById("prev-checkin-expanded");
    const compactEl = document.getElementById("prev-checkin-compact");
    const badgeEl = document.getElementById("prev-checkin-selected-badge");
    const respEl = document.getElementById("prev-checkin-response");

    if (headingEl && CHECKIN_CONFIG.pregunta) {
      headingEl.textContent = CHECKIN_CONFIG.pregunta;
    }

    const opciones = Array.isArray(CHECKIN_CONFIG.opciones) ? CHECKIN_CONFIG.opciones : [];
    if (optionsEl) {
      optionsEl.innerHTML = opciones
        .map((opt) => {
          const active = opt.id === selectedOptionId;
          return `<button type="button" class="prev-checkin-pill ${active ? "is-selected" : ""}" data-prev-checkin="${escapeHtml(opt.id)}" aria-pressed="${active}">${escapeHtml(opt.label)}</button>`;
        })
        .join("");

      optionsEl.querySelectorAll("[data-prev-checkin]").forEach((btn) => {
        btn.addEventListener("click", () => {
          const chosen = btn.dataset.prevCheckin;
          const key = String(safeDay);
          if (state.entries[key]) {
            state.entries[key].prevCheckin = chosen;
          } else {
            state.drafts[key] = { ...(state.drafts[key] || {}), prevCheckin: chosen };
          }
          saveState();
          renderPrevDayCheckin(safeDay, chosen, false);
        });
      });
    }

    const selectedObj = opciones.find((o) => o.id === selectedOptionId);
    const isAnswered = Boolean(selectedObj) && !forceExpanded;

    if (expandedEl) expandedEl.classList.toggle("hidden", isAnswered);
    if (compactEl) compactEl.classList.toggle("hidden", !isAnswered);

    if (isAnswered) {
      if (badgeEl) badgeEl.textContent = `Ayer: ${selectedObj.label}`;
      const list = CHECKIN_CONFIG.respuestas?.[selectedOptionId] || [];
      const phrase = list.length > 0 ? list[(safeDay - 2) % list.length] : "";
      if (respEl) respEl.textContent = phrase;
    }
  }

  // ==========================================================================
  // VISTA DIARIA
  // ==========================================================================
  function renderDayView(dayNumber) {
    const maxDay = getPlanMaxDay();
    const safeDay = demoMode ? 1 : Math.min(maxDay, Math.max(1, Number(dayNumber) || 1));

    if (!demoMode) {
      state.currentDay = safeDay;
      saveState();
    }

    const dayData = DAYS.find((d) => d.dia === safeDay) || DAYS[0];
    if (!dayData) return;

    const key = String(safeDay);
    const savedEntry = demoMode ? demoEntry : state.entries[key];
    const draft = demoMode ? demoDraft : state.drafts[key];

    // Saludo dinámico según la hora del día y estado del sonido
    const greetingEl = document.getElementById("dynamic-greeting");
    if (greetingEl) {
      greetingEl.textContent = getTimeGreeting();
    }
    updateAudioButtons();

    // Check-in de energía (Día 1) o Check-in del día anterior (Día 2+)
    renderEnergyCheckin(savedEntry?.energy ?? draft?.energy ?? null);
    renderPrevDayCheckin(safeDay, savedEntry?.prevCheckin ?? draft?.prevCheckin ?? null, false);

    // Banner de demo
    document.getElementById("demo-banner").classList.toggle("hidden", !demoMode);

    // Navegación superior del día
    const prevBtn = document.getElementById("btn-prev-day");
    const nextBtn = document.getElementById("btn-next-day");

    document.getElementById("day-strip-label").textContent = demoMode
      ? "Día 1 · Demo"
      : `Día ${safeDay} de ${maxDay}`;
    prevBtn.disabled = demoMode || safeDay <= 1;

    if (demoMode) {
      nextBtn.disabled = false;
      nextBtn.querySelector("span").textContent = "Día 2";
    } else if (safeDay >= maxDay) {
      nextBtn.disabled = true;
      nextBtn.querySelector("span").textContent = "Siguiente";
    } else {
      const nextAccess = getDayAccessStatus(safeDay + 1);
      nextBtn.disabled = false;
      nextBtn.querySelector("span").textContent =
        nextAccess.status === "tomorrow" ? "Mañana" : "Siguiente";
    }

    // 1. Encabezado del día
    document.getElementById("day-phase").textContent = dayData.fase;
    document.getElementById("day-time-text").textContent = dayData.tiempoEstimado || "3 min";
    document.getElementById("day-title").textContent = dayData.titulo;
    document.getElementById("day-completed-pill").classList.toggle("hidden", !savedEntry?.completed);

    // 2. Lectura breve y práctica
    const readingContainer = document.getElementById("day-reading");
    const paragraphs = Array.isArray(dayData.lectura)
      ? dayData.lectura
      : String(dayData.lectura || "")
          .split(/\n\s*\n/)
          .map((p) => p.trim());
    readingContainer.innerHTML = paragraphs
      .filter(Boolean)
      .map((p) => `<p>${escapeHtml(p)}</p>`)
      .join("");

    // 3. Acordeón Base Clínica (fluido con grid-template-rows)
    const accTrigger = document.getElementById("clinical-accordion-trigger");
    const accPanel = document.getElementById("clinical-accordion-panel");
    accTrigger.setAttribute("aria-expanded", "false");
    accPanel.classList.remove("is-open");
    accPanel.setAttribute("aria-hidden", "true");

    const bc = dayData.baseClinica || {};
    document.getElementById("clinical-technique").textContent = bc.tecnica || "";
    document.getElementById("clinical-authors").textContent = bc.autores || "";
    document.getElementById("clinical-explanation").textContent = bc.explicacion || "";

    // 4. Pregunta de escala interactiva + etiquetas min/max del día
    document.getElementById("scale-heading").textContent = dayData.preguntaEscala;
    const minTickEl = document.getElementById("scale-tick-min");
    const maxTickEl = document.getElementById("scale-tick-max");
    if (minTickEl) {
      minTickEl.textContent = dayData.escala?.min ? `1 · ${dayData.escala.min}` : "1 · Difícil";
    }
    if (maxTickEl) {
      maxTickEl.textContent = dayData.escala?.max ? `10 · ${dayData.escala.max}` : "10 · Muy claro";
    }
    const initialScale = savedEntry?.scale ?? draft?.scale ?? 5;
    const slider = document.getElementById("scale-slider");
    slider.value = String(initialScale);
    updateSliderVisuals(initialScale);

    // 5. Micro-acción + Plan B (30 seg)
    document.getElementById("microaction-heading").textContent = dayData.microAccion;
    const planBWrap = document.getElementById("plan-b-wrap");
    const planBToggle = document.getElementById("btn-toggle-plan-b");
    const planBPanel = document.getElementById("plan-b-panel");
    const planBText = document.getElementById("plan-b-text");
    const planBUseBtn = document.getElementById("btn-use-plan-b");
    const isPlanBActive = Boolean(savedEntry?.usedPlanB ?? draft?.usedPlanB);

    if (planBWrap) {
      const hasPlanB = Boolean(dayData.planB);
      planBWrap.classList.toggle("hidden", !hasPlanB);
      if (hasPlanB) {
        if (planBText) planBText.textContent = dayData.planB;
        if (planBToggle) planBToggle.setAttribute("aria-expanded", "false");
        if (planBPanel) {
          planBPanel.classList.remove("is-open");
          planBPanel.setAttribute("aria-hidden", "true");
        }
        if (planBUseBtn) {
          planBUseBtn.classList.toggle("is-active", isPlanBActive);
          planBUseBtn.textContent = isPlanBActive ? "Plan B activo para hoy" : "Usar mi Plan B hoy";
        }
      }
    }

    const textarea = document.getElementById("microaction-input");
    const initialText = savedEntry?.microAction ?? draft?.microAction ?? "";
    textarea.value = initialText;
    document.getElementById("microaction-count").textContent = `${initialText.length} / 400`;
    document.getElementById("microaction-error").classList.add("hidden");
    document.getElementById("draft-status").textContent = demoMode
      ? "Modo demo temporal (no guarda código)"
      : "Se guarda automáticamente en este dispositivo";

    // 6. Botón de cierre táctil + feedback + nota de consultorio + puente clínico + tarjeta de logro
    const completeLabelEl = document.getElementById("btn-complete-label");
    const completeBtn = document.getElementById("btn-complete-day");
    completeBtn.classList.remove("is-holding", "is-completing");

    const feedbackBox = document.getElementById("day-completion-feedback");
    const feedbackNextBtn = document.getElementById("btn-feedback-next");

    if (savedEntry?.completed) {
      if (completeLabelEl) completeLabelEl.textContent = `Guardar cambios del Día ${safeDay}`;
      feedbackBox.classList.remove("hidden");

      if (demoMode) {
        document.getElementById("feedback-title").textContent = "¡Completaste la prueba del Día 1!";
        document.getElementById("feedback-subtitle").textContent =
          "Desbloquea el recorrido completo de 14 o 21 días para continuar mañana con el Día 2.";
        feedbackNextBtn.textContent = "Desbloquear Día 2 y plan completo";
      } else if (safeDay === maxDay) {
        document.getElementById("feedback-title").textContent = `Día ${safeDay} completado.`;
        document.getElementById("feedback-subtitle").textContent =
          "Completaste tu recorrido. Ya puedes ver tu Resumen de Enero.";
        feedbackNextBtn.textContent = "Ver Resumen de mi Enero";
      } else {
        const nextAccess = getDayAccessStatus(safeDay + 1);
        document.getElementById("feedback-title").textContent = `Día ${safeDay} completado.`;
        if (nextAccess.status === "tomorrow") {
          document.getElementById("feedback-subtitle").textContent =
            `Día ${safeDay + 1} disponible mañana. Así integras el cambio sin saturarte.`;
          feedbackNextBtn.textContent = "Disponible mañana · Ver mapa";
        } else {
          document.getElementById("feedback-subtitle").textContent =
            "Puedes avanzar al siguiente día o ajustar tu nota cuando gustes.";
          feedbackNextBtn.textContent = `Ir al Día ${safeDay + 1}`;
        }
      }
    } else {
      if (completeLabelEl) completeLabelEl.textContent = `Mantén para completar el Día ${safeDay}`;
      feedbackBox.classList.add("hidden");
    }

    // Nota de consultorio en días clave (2, 11, 13, 16, 19)
    const officeNote = !demoMode ? NOTAS_CONSULTORIO[safeDay] || NOTAS_CONSULTORIO[String(safeDay)] || null : null;
    const officeCard = document.getElementById("office-note-card");
    if (officeCard) {
      officeCard.classList.toggle("hidden", !officeNote);
      if (officeNote) {
        const labelEl = document.getElementById("office-note-label");
        const textEl = document.getElementById("office-note-text");
        const ctaTextEl = document.getElementById("office-note-cta-text");
        const ctaBtn = document.getElementById("btn-office-note-cta");
        if (labelEl) labelEl.textContent = officeNote.etiqueta || "Nota de consultorio";
        if (textEl) textEl.textContent = officeNote.texto || "";
        if (ctaTextEl) ctaTextEl.textContent = officeNote.ctaTexto || "Conocer cómo trabajamos en consulta";
        if (ctaBtn) ctaBtn.href = buildWhatsAppTopicUrl(officeNote.whatsappTopic);
      }
    }

    // Puente clínico inteligente (solo si escala <= 3 y NO existe Nota de consultorio en este día)
    const bridgeCard = document.getElementById("clinical-bridge-card");
    const bridgeBtn = document.getElementById("btn-clinical-bridge");
    const showBridge = Boolean(!officeNote && savedEntry?.completed && Number(savedEntry.scale) <= 3);
    if (bridgeCard) {
      bridgeCard.classList.toggle("hidden", !showBridge);
    }
    if (bridgeBtn) {
      bridgeBtn.href = CONFIG.ENLACE_CONSULTA_WHATSAPP || "#";
    }

    // Mostrar botón "Descargar tarjeta de logro" en los días 7, 14 y 21
    const milestoneBox = document.getElementById("milestone-card-box");
    const isMilestone = !demoMode && MILESTONE_DAYS.includes(safeDay);
    milestoneBox.classList.toggle("hidden", !isMilestone);
    if (isMilestone) {
      document.getElementById("milestone-card-desc").textContent =
        `Comparte tu avance del Día ${safeDay} en Instagram Stories (formato 9:16, sin incluir tus respuestas privadas).`;
    }

    renderHeader();
  }

  function updateSliderVisuals(val) {
    const num = Number(val);
    const pct = ((num - 1) / 9) * 100;
    const slider = document.getElementById("scale-slider");
    slider.style.setProperty("--slider-pct", `${pct}%`);
    document.getElementById("scale-value").textContent = String(num);
    document.getElementById("scale-dynamic-label").textContent = getScaleLabel(num);
  }

  function handleCompleteCurrentDay() {
    const safeDay = demoMode ? 1 : state.currentDay;
    const maxDay = getPlanMaxDay();
    const dayData = DAYS.find((d) => d.dia === safeDay) || DAYS[0];
    const scaleVal = Number(document.getElementById("scale-slider").value);
    const microInput = document.getElementById("microaction-input");
    const errorEl = document.getElementById("microaction-error");
    const key = String(safeDay);
    const existing = demoMode ? demoEntry : state.entries[key];
    const draftObj = demoMode ? demoDraft : state.drafts[key];
    const usedPlanB = Boolean(draftObj?.usedPlanB ?? existing?.usedPlanB);
    let text = microInput.value.trim();

    if (!text && usedPlanB && dayData?.planB) {
      text = `Plan B (30 seg): ${dayData.planB}`;
      microInput.value = text;
    }

    if (!text) {
      errorEl.textContent = "Escribe tu micro-acción del día (o activa tu Plan B de 30 seg) antes de completar.";
      errorEl.classList.remove("hidden");
      microInput.focus();
      return false;
    }

    errorEl.classList.add("hidden");
    navigator.vibrate?.(20);

    if (demoMode) {
      demoEntry = {
        scale: scaleVal,
        microAction: text,
        energy: demoDraft.energy || null,
        usedPlanB,
        completed: true,
        completedAt: new Date().toISOString(),
        completedDate: getTodayLocalDate()
      };
      showToast("Día 1 de demostración completado");
      renderDayView(1);
      return true;
    }

    const draftEnergy = state.drafts[key]?.energy ?? existing?.energy ?? null;
    const draftPrevCheckin = state.drafts[key]?.prevCheckin ?? existing?.prevCheckin ?? null;

    state.entries[key] = {
      scale: scaleVal,
      microAction: text,
      energy: draftEnergy,
      prevCheckin: draftPrevCheckin,
      usedPlanB,
      completed: true,
      completedAt: existing?.completedAt || new Date().toISOString(),
      completedDate: existing?.completedDate || getTodayLocalDate()
    };
    delete state.drafts[key];
    saveState();

    if (safeDay === maxDay) {
      showToast("¡Completaste tu recorrido! Generando tu resumen...");
      state.activeView = "summary";
      saveState();
      renderApp();
      return true;
    }

    const nextAccess = getDayAccessStatus(safeDay + 1);
    showToast(
      nextAccess.status === "tomorrow"
        ? `Día ${safeDay} logrado · Día ${safeDay + 1} disponible mañana`
        : `Día ${safeDay} logrado`
    );
    renderDayView(safeDay);
    return true;
  }

  // ==========================================================================
  // VISTA MAPA DE 21 DÍAS
  // ==========================================================================
  function renderMapView() {
    const maxDay = getPlanMaxDay();
    const container = document.getElementById("map-phases-container");
    const summaryBanner = document.getElementById("map-summary-banner");
    const mapSubtitle = document.getElementById("map-subtitle");

    summaryBanner.classList.toggle("hidden", !isFinalDayCompleted());

    if (demoMode) {
      mapSubtitle.textContent =
        "Estás en la prueba gratuita del Día 1. Adquiere tu plan para desbloquear el recorrido completo.";
    } else if (state.freeMode) {
      mapSubtitle.textContent =
        "Modo libre activo: todos los días de tu plan están disponibles para avanzar a tu ritmo.";
    } else {
      mapSubtitle.textContent =
        "Ritmo diario activo: al completar un día, el siguiente se habilita mañana. Puedes cambiar a Modo libre en Ajustes.";
    }

    const phases = [];
    const seen = new Map();
    DAYS.forEach((day) => {
      if (!seen.has(day.fase)) {
        const group = { name: day.fase, days: [] };
        seen.set(day.fase, group);
        phases.push(group);
      }
      seen.get(day.fase).days.push(day);
    });

    const upgradeUrl = CONFIG.ENLACE_UPGRADE_21_DIAS || "#";

    container.innerHTML = phases
      .map((phase) => {
        const isLockedPhase = !demoMode && phase.days.every((d) => d.dia > maxDay);

        const cardsHtml = phase.days
          .map((d) => {
            const access = getDayAccessStatus(d.dia);
            const entry = demoMode
              ? d.dia === 1
                ? demoEntry
                : null
              : state.entries[String(d.dia)];
            const completed = Boolean(entry?.completed);
            const isCurrent = access.status === "available" && d.dia === (demoMode ? 1 : state.currentDay);
            const isLocked = access.status !== "available";
            const isTomorrow = access.status === "tomorrow";

            const classes = [
              "map-day-card",
              completed ? "is-completed" : "",
              isCurrent ? "is-current" : "",
              isTomorrow ? "is-tomorrow" : isLocked ? "is-locked" : ""
            ]
              .filter(Boolean)
              .join(" ");

            let statusHtml = "";
            let metaText = "";

            if (access.status === "demo_locked") {
              statusHtml = `<svg class="icon icon-sm" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-label="Bloqueado"><rect width="18" height="11" x="3" y="11" rx="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/></svg>`;
              metaText = "Desbloquea tu plan para continuar";
            } else if (access.status === "plan_locked") {
              statusHtml = `<svg class="icon icon-sm" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-label="Bloqueado"><rect width="18" height="11" x="3" y="11" rx="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/></svg>`;
              metaText = "Incluido en Plan 21 días";
            } else if (access.status === "tomorrow") {
              statusHtml = `<span class="map-tomorrow-badge">Disponible mañana</span>`;
              metaText = "Ritmo diario · Se habilita mañana";
            } else if (access.status === "prev_required") {
              statusHtml = `<svg class="icon icon-sm" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-label="Pendiente"><rect width="18" height="11" x="3" y="11" rx="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/></svg>`;
              metaText = `Completa el Día ${access.prevDay} primero`;
            } else if (completed) {
              statusHtml = `<span class="map-score-badge">${entry.scale}/10</span>
                <svg class="icon icon-sm" style="color: var(--sage)" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-label="Completado"><path d="M20 6 9 17l-5-5"/></svg>`;
              metaText = "Completado · Toca para revisar";
            } else {
              statusHtml = `<svg class="icon icon-sm" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m9 18 6-6-6-6"/></svg>`;
              metaText = `${d.tiempoEstimado || "3 min"} · Disponible`;
            }

            const rowClasses = [
              "timeline-row",
              completed ? "is-completed" : "",
              isCurrent ? "is-current" : "",
              isTomorrow ? "is-tomorrow" : isLocked ? "is-locked" : ""
            ]
              .filter(Boolean)
              .join(" ");

            const nodeContent = completed
              ? `<svg class="icon icon-xs" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 6 9 17l-5-5"/></svg>`
              : isTomorrow
              ? `<svg class="icon icon-xs" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><polyline points="12 7 12 12 15 14"/></svg>`
              : isLocked
              ? `<svg class="icon icon-xs" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect width="14" height="10" x="5" y="11" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/></svg>`
              : `${d.dia}`;

            return `
              <div class="${rowClasses}">
                <div class="timeline-rail" aria-hidden="true">
                  <span class="timeline-line"></span>
                  <span class="timeline-node">${nodeContent}</span>
                </div>
                <div class="timeline-card-wrap">
                  <button
                    type="button"
                    class="${classes}"
                    data-map-day="${d.dia}"
                    ${isLocked ? 'aria-disabled="true"' : ""}
                  >
                    <span class="map-day-info">
                      <p class="map-day-title">Día ${d.dia} · ${escapeHtml(d.titulo)}</p>
                      <p class="map-day-meta">${escapeHtml(metaText)}</p>
                    </span>
                    <span class="map-day-status">${statusHtml}</span>
                  </button>
                </div>
              </div>
            `;
          })
          .join("");

        const lockBannerHtml = isLockedPhase
          ? `<div class="consolidation-unlock-box">
               <p>
                 Tu plan actual incluye los <strong>Días 1 al 14</strong>. Si deseas continuar una semana más para consolidar tu autonomía y prevenir recaídas:
               </p>
               <a href="${escapeHtml(upgradeUrl)}" target="_blank" rel="noopener noreferrer" class="btn btn-secondary btn-full">
                 Desbloquear semana de consolidación (Días 15–21)
               </a>
               <button type="button" class="link-subtle" data-open-upgrade-code>
                 ¿Ya tienes el código ENERO21? Actívalo aquí
               </button>
             </div>`
          : "";

        return `
          <section class="phase-group">
            <div class="phase-group-header">
              <h2 class="phase-group-title">${escapeHtml(phase.name)}</h2>
              ${
                isLockedPhase
                  ? `<span class="phase-lock-tag">
                       <svg class="icon icon-xs" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect width="18" height="11" x="3" y="11" rx="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/></svg>
                       Plan 21 días
                     </span>`
                  : ""
              }
            </div>
            <div class="timeline-list">${cardsHtml}</div>
            ${lockBannerHtml}
          </section>
        `;
      })
      .join("");

    container.querySelectorAll("[data-map-day]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const dayNum = Number(btn.dataset.mapDay);
        const access = getDayAccessStatus(dayNum);

        if (access.status === "demo_locked") {
          openPurchaseModal("Te gustó el Día 1. Desbloquea el Plan de 14 o 21 días para continuar con el Día 2.");
          return;
        }
        if (access.status === "plan_locked") {
          showToast("Desbloquea los Días 15–21 para acceder a la semana de consolidación");
          return;
        }
        if (access.status === "tomorrow") {
          showToast(`El Día ${dayNum} estará disponible mañana. Puedes activar Modo libre en Ajustes.`);
          return;
        }
        if (access.status === "prev_required") {
          showToast(`Completa el Día ${access.prevDay} primero (o activa Modo libre en Ajustes).`);
          return;
        }

        state.currentDay = dayNum;
        state.activeView = "day";
        saveState();
        renderApp();
      });
    });

    const openUpgradeCodeBtn = container.querySelector("[data-open-upgrade-code]");
    if (openUpgradeCodeBtn) {
      openUpgradeCodeBtn.addEventListener("click", () => openModal("modal-settings"));
    }
  }

  // ==========================================================================
  // VISTA FINAL: RESUMEN DE MI ENERO
  // ==========================================================================
  function renderSummaryView() {
    const maxDay = getPlanMaxDay();
    const day1Entry = state.entries["1"];
    const finalEntry = state.entries[String(maxDay)];

    const day1Score = day1Entry?.scale ?? null;
    const finalScore = finalEntry?.scale ?? null;

    document.getElementById("summary-plan-eyebrow").textContent = `Plan de ${maxDay} días completado`;
    document.getElementById("summary-final-label").textContent = `Día ${maxDay} · Cierre`;
    document.getElementById("summary-day1-score").textContent = day1Score !== null ? `${day1Score}/10` : "—";
    document.getElementById("summary-final-score").textContent = finalScore !== null ? `${finalScore}/10` : "—";

    const deltaBadge = document.getElementById("summary-delta-badge");
    const evolutionNote = document.getElementById("summary-evolution-note");

    if (day1Score !== null && finalScore !== null) {
      const diff = finalScore - day1Score;
      if (diff > 0) {
        deltaBadge.textContent = `+${diff} ${diff === 1 ? "punto" : "puntos"} de avance`;
        deltaBadge.classList.remove("is-neutral");
        evolutionNote.textContent = `Pasaste de ${day1Score}/10 en el Día 1 a ${finalScore}/10 en el Día ${maxDay}. Tus pequeños ajustes diarios se tradujeron en mayor claridad y ritmo sostenible.`;
      } else if (diff === 0) {
        deltaBadge.textContent = "Ritmo sostenido";
        deltaBadge.classList.add("is-neutral");
        evolutionNote.textContent = `Te mantuviste estable en ${finalScore}/10 del Día 1 al Día ${maxDay}. Sostener tu equilibrio en un mes exigente también es un logro clínico valioso.`;
      } else {
        deltaBadge.textContent = "Registro honesto";
        deltaBadge.classList.add("is-neutral");
        evolutionNote.textContent = `Tu escala pasó de ${day1Score}/10 a ${finalScore}/10. Notar con honestidad cuándo bajó tu energía —y seguir presentándote sin culpa— es exactamente de lo que trata la estructura flexible.`;
      }
    } else {
      deltaBadge.textContent = `${getCompletedDaysCount()} días registrados`;
      deltaBadge.classList.add("is-neutral");
      evolutionNote.textContent =
        "Completa el Día 1 y tu Día final para ver la comparación directa entre tu punto de partida y tu cierre.";
    }

    const points = [];
    for (let d = 1; d <= maxDay; d++) {
      const entry = state.entries[String(d)];
      if (entry?.completed) {
        points.push({ day: d, scale: Number(entry.scale), microAction: entry.microAction });
      }
    }

    const avg =
      points.length > 0
        ? (points.reduce((acc, p) => acc + p.scale, 0) / points.length).toFixed(1)
        : "—";
    document.getElementById("summary-avg-label").textContent = `Promedio: ${avg}/10`;

    renderEvolutionChart("summary-chart-container", points, maxDay);

    const listEl = document.getElementById("summary-microactions-list");
    if (points.length === 0) {
      listEl.innerHTML = `<p class="card-caption">Aún no hay micro-acciones guardadas.</p>`;
    } else {
      listEl.innerHTML = points
        .map((p) => {
          const dayInfo = DAYS.find((item) => item.dia === p.day);
          const title = dayInfo ? dayInfo.titulo : `Día ${p.day}`;
          return `
            <div class="journal-entry">
              <div class="journal-entry-top">
                <span class="journal-day-tag">Día ${p.day} · ${escapeHtml(title)}</span>
                <span class="journal-scale-tag">Escala ${p.scale}/10</span>
              </div>
              <p class="journal-action-text">${escapeHtml(p.microAction)}</p>
            </div>
          `;
        })
        .join("");
    }

    const upgradeCard = document.getElementById("summary-upgrade-card");
    const upgradeLink = document.getElementById("summary-upgrade-link");
    upgradeLink.href = CONFIG.ENLACE_UPGRADE_21_DIAS || "#";
    upgradeCard.classList.toggle("hidden", state.plan !== 14);

    const therapyBtn = document.getElementById("btn-book-therapy");
    therapyBtn.href = CONFIG.ENLACE_CONSULTA_WHATSAPP || "#";
  }

  function renderEvolutionChart(containerId, points, maxDay) {
    const container = document.getElementById(containerId);
    if (!container) return;

    const width = 420;
    const height = 188;
    const padL = 28;
    const padR = 18;
    const padT = 20;
    const padB = 30;
    const innerW = width - padL - padR;
    const innerH = height - padT - padB;

    const xForDay = (d) =>
      maxDay <= 1 ? padL + innerW / 2 : padL + ((d - 1) / (maxDay - 1)) * innerW;
    const yForScale = (s) => padT + ((10 - s) / 9) * innerH;

    const gridLines = [1, 5, 10]
      .map((val) => {
        const y = yForScale(val).toFixed(1);
        return `
          <line x1="${padL}" y1="${y}" x2="${width - padR}" y2="${y}" stroke="rgba(30,30,30,0.08)" stroke-dasharray="${val === 5 ? "3 3" : "0"}" />
          <text x="${padL - 8}" y="${Number(y) + 4}" text-anchor="end" font-size="10" fill="#847D75" font-family="Plus Jakarta Sans, sans-serif">${val}</text>
        `;
      })
      .join("");

    const midDay = Math.ceil(maxDay / 2);
    const xTicks = [1, midDay, maxDay]
      .map((d) => {
        const x = xForDay(d).toFixed(1);
        return `<text x="${x}" y="${height - 8}" text-anchor="middle" font-size="10" fill="#847D75" font-family="Plus Jakarta Sans, sans-serif">Día ${d}</text>`;
      })
      .join("");

    let pathHtml = "";
    let areaHtml = "";
    let dotsHtml = "";

    if (points.length > 0) {
      const coords = points.map((p) => ({
        ...p,
        x: xForDay(p.day),
        y: yForScale(p.scale)
      }));

      if (coords.length >= 2) {
        const lineD = coords
          .map((c, idx) => `${idx === 0 ? "M" : "L"} ${c.x.toFixed(1)} ${c.y.toFixed(1)}`)
          .join(" ");
        const baseY = (padT + innerH).toFixed(1);
        const areaD = `${lineD} L ${coords[coords.length - 1].x.toFixed(1)} ${baseY} L ${coords[0].x.toFixed(1)} ${baseY} Z`;

        areaHtml = `<path d="${areaD}" fill="url(#terracottaFade)" />`;
        pathHtml = `<path d="${lineD}" fill="none" stroke="#D88C6A" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" />`;
      }

      dotsHtml = coords
        .map((c, idx) => {
          const isEndpoint = idx === 0 || idx === coords.length - 1;
          const r = isEndpoint ? 5.2 : 3.4;
          const fill = isEndpoint ? "#D88C6A" : "#FFFFFF";
          const stroke = "#D88C6A";
          const label = isEndpoint
            ? `<text x="${c.x.toFixed(1)}" y="${(c.y - 10).toFixed(1)}" text-anchor="middle" font-size="10.5" font-weight="700" fill="#1E1E1E" font-family="Plus Jakarta Sans, sans-serif">${c.scale}</text>`
            : "";
          return `
            <circle cx="${c.x.toFixed(1)}" cy="${c.y.toFixed(1)}" r="${r}" fill="${fill}" stroke="${stroke}" stroke-width="2">
              <title>Día ${c.day}: ${c.scale}/10</title>
            </circle>
            ${label}
          `;
        })
        .join("");
    }

    container.innerHTML = `
      <svg viewBox="0 0 ${width} ${height}" role="img" aria-label="Gráfica de evolución de escala del Día 1 al Día ${maxDay}">
        <defs>
          <linearGradient id="terracottaFade" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="#D88C6A" stop-opacity="0.24" />
            <stop offset="100%" stop-color="#D88C6A" stop-opacity="0.01" />
          </linearGradient>
        </defs>
        ${gridLines}
        ${areaHtml}
        ${pathHtml}
        ${dotsHtml}
        ${xTicks}
      </svg>
    `;
  }

  async function copySummaryToClipboard() {
    const maxDay = getPlanMaxDay();
    const lines = [
      `RESUMEN DE MI ENERO — Enero Claro: Estructura Flexible (Plan ${maxDay} días)`,
      ""
    ];
    for (let d = 1; d <= maxDay; d++) {
      const e = state.entries[String(d)];
      if (e?.completed) {
        lines.push(`Día ${d} (Escala ${e.scale}/10): ${e.microAction}`);
      }
    }

    try {
      await navigator.clipboard.writeText(lines.join("\n"));
      showToast("Resumen copiado al portapapeles");
    } catch {
      showToast("No se pudo copiar automáticamente");
    }
  }

  // ==========================================================================
  // MODALES (GUÍA RÁPIDA, AJUSTES Y COMPRA)
  // ==========================================================================
  function setGuideTab(target) {
    document.querySelectorAll("[data-guide-tab]").forEach((b) => {
      const active = b.dataset.guideTab === target;
      b.classList.toggle("active", active);
      b.setAttribute("aria-selected", String(active));
    });
    document.getElementById("modal-tab-notif").classList.toggle("hidden", target !== "notif");
    document.getElementById("modal-tab-install").classList.toggle("hidden", target !== "install");
  }

  function openPurchaseModal(customLead) {
    const leadEl = document.getElementById("purchase-modal-lead");
    if (leadEl) {
      leadEl.textContent =
        customLead ||
        "Elige tu plan para desbloquear el recorrido completo y recibir tu código de acceso de inmediato.";
    }

    const price14 = CONFIG.PRECIOS?.PLAN_14 || "$99 MXN";
    const price21 = CONFIG.PRECIOS?.PLAN_21 || "$149 MXN";
    document.getElementById("price-plan-14").textContent = price14;
    document.getElementById("price-plan-21").textContent = price21;

    const link14 = document.getElementById("link-buy-14");
    const link21 = document.getElementById("link-buy-21");
    link14.href = CONFIG.ENLACE_COMPRA_14_DIAS || "#";
    link21.href = CONFIG.ENLACE_COMPRA_21_DIAS || CONFIG.ENLACE_UPGRADE_21_DIAS || "#";
    link14.textContent = `Comenzar 14 días · ${price14}`;
    link21.textContent = `Comenzar 21 días · ${price21}`;

    const patientWa = document.getElementById("link-patient-whatsapp");
    if (patientWa) {
      patientWa.href = CONFIG.ENLACE_CONSULTA_WHATSAPP || "#";
    }

    openModal("modal-purchase");
  }

  function clearSosTimers() {
    sosTimers.forEach((id) => clearTimeout(id));
    sosTimers = [];
  }

  function startSosBreathing() {
    clearSosTimers();
    const ring = document.getElementById("sos-breath-ring");
    const phaseEl = document.getElementById("sos-breath-phase");
    const countEl = document.getElementById("sos-breath-count");
    if (!ring || !phaseEl || !countEl) return;

    ring.classList.remove("is-breathing");
    void ring.offsetWidth; // Reiniciar animación CSS suavemente
    ring.classList.add("is-breathing");

    const schedule = [
      { ms: 0, phase: "Inhala", count: "1 de 3 · 4s" },
      { ms: 4000, phase: "Exhala", count: "1 de 3 · 4s" },
      { ms: 8000, phase: "Inhala", count: "2 de 3 · 4s" },
      { ms: 12000, phase: "Exhala", count: "2 de 3 · 4s" },
      { ms: 16000, phase: "Inhala", count: "3 de 3 · 4s" },
      { ms: 20000, phase: "Exhala", count: "3 de 3 · 4s" },
      { ms: 24000, phase: "Listo", count: "3 de 3" }
    ];

    schedule.forEach((step) => {
      const id = setTimeout(() => {
        phaseEl.textContent = step.phase;
        countEl.textContent = step.count;
      }, step.ms);
      sosTimers.push(id);
    });
  }

  function openSosModal() {
    const labelEl = document.getElementById("sos-planb-label");
    const textEl = document.getElementById("sos-planb-text");
    const day10PlanB = !demoMode ? state.entries["10"]?.microAction?.trim() : "";

    if (day10PlanB) {
      if (labelEl) labelEl.textContent = "Tu Plan B (guardado en tu Día 10)";
      if (textEl) textEl.textContent = day10PlanB;
    } else {
      if (labelEl) labelEl.textContent = "Tu Mínimo Viable (2 minutos)";
      if (textEl) {
        textEl.textContent =
          "Hoy no necesitas hacerlo perfecto ni completo. Elige la versión de 2 minutos de tu hábito (ej. leer 1 página, tomar un vaso de agua o respirar 2 minutos sin pantalla) y date el día por bien ganado.";
      }
    }

    openModal("modal-sos");
    startSosBreathing();
  }

  function openPaymentConfirmedModal(planDays, unlockedCode, needsPinSetup = false) {
    const descEl = document.getElementById("payment-plan-desc");
    const codeEl = document.getElementById("payment-unlocked-code");
    const btnContinue = document.getElementById("btn-payment-continue");

    if (descEl) {
      descEl.textContent = needsPinSetup
        ? `Tu Plan de ${planDays} días está listo. Guarda tu código único y crea tu PIN de 4 dígitos para proteger tu espacio.`
        : `Tu Plan de ${planDays} días quedó desbloqueado automáticamente en este dispositivo.`;
    }
    if (codeEl) {
      codeEl.textContent = unlockedCode;
    }
    if (btnContinue) {
      btnContinue.textContent = needsPinSetup
        ? "Crear mi PIN de 4 dígitos y empezar"
        : "Continuar a mi plan";
    }
    pendingMpClaim = needsPinSetup ? { code: unlockedCode, planDays } : null;
    openModal("modal-payment-confirmed");
  }

  function showCodeModalStep(step) {
    const step1 = document.getElementById("unlock-form");
    const step2 = document.getElementById("pin-form");
    const titleEl = document.getElementById("modal-code-title");
    if (!step1 || !step2) return;

    if (step === 2) {
      step1.classList.add("hidden");
      step2.classList.remove("hidden");
      document.getElementById("pin-code-display").textContent = pendingAuth.code || "";
      document.getElementById("pin-input").value = "";
      document.getElementById("pin-error").classList.add("hidden");

      if (pendingAuth.mode === "activate") {
        if (titleEl) titleEl.textContent = "Crea tu PIN personal";
        document.getElementById("pin-instruction").textContent =
          `Plan ${pendingAuth.planDays} días listo. Crea un PIN de 4 dígitos para proteger tu bitácora y sincronizarla en hasta 2 dispositivos.`;
        document.getElementById("btn-submit-pin").querySelector("span").textContent = "Crear PIN y empezar";
      } else {
        if (titleEl) titleEl.textContent = "Ingresa tu PIN";
        document.getElementById("pin-instruction").textContent =
          "Este código ya está activo. Ingresa tu PIN de 4 dígitos para recuperar tu progreso desde la nube.";
        document.getElementById("btn-submit-pin").querySelector("span").textContent = "Recuperar mi progreso";
      }
      setTimeout(() => document.getElementById("pin-input")?.focus(), 100);
    } else {
      step2.classList.add("hidden");
      step1.classList.remove("hidden");
      if (titleEl) titleEl.textContent = "Ingresa tu código";
      document.getElementById("code-error").classList.add("hidden");
      setTimeout(() => document.getElementById("code-input")?.focus(), 100);
    }
  }

  async function startMercadoPagoCheckout(planDays, triggerEl) {
    if (triggerEl?.dataset.loading === "true") return;
    const originalText = triggerEl ? triggerEl.textContent : "";

    if (triggerEl) {
      triggerEl.dataset.loading = "true";
      triggerEl.setAttribute("aria-busy", "true");
      triggerEl.textContent = "Abriendo pago seguro...";
    }

    try {
      const res = await fetch("/api/mp/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ planDays: Number(planDays) })
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.ok || !data.init_point) {
        throw new Error(data.error || "No se pudo abrir Mercado Pago. Intenta de nuevo.");
      }
      window.location.href = data.init_point;
    } catch (err) {
      if (triggerEl) {
        triggerEl.dataset.loading = "false";
        triggerEl.removeAttribute("aria-busy");
        triggerEl.textContent = originalText;
      }
      showToast(err.message || "Error al conectar con Mercado Pago.");
    }
  }

  /**
   * Revisa retornos automáticos de Mercado Pago:
   *  1) ?paid=14|21 & payment_id (o collection_id) -> /api/mp/claim (verifica directo en API de Mercado Pago)
   *  2) ?unlock=ENERO14|ENERO21 (compatibilidad directa)
   */
  async function handleAutoUnlockFromUrl() {
    try {
      const url = new URL(window.location.href);

      // Flujo 1: Retorno Mercado Pago -> verifica pago real con MP_ACCESS_TOKEN y emite código único en D1
      const paidPlan = Number(url.searchParams.get("paid"));
      const paymentId = url.searchParams.get("payment_id") || url.searchParams.get("collection_id");
      const mpStatus = (
        url.searchParams.get("status") ||
        url.searchParams.get("collection_status") ||
        ""
      ).toLowerCase();

      if ((paidPlan === 14 || paidPlan === 21) && paymentId && mpStatus !== "rejected") {
        ["paid", "payment_id", "collection_id", "status", "collection_status", "preference_id", "merchant_order_id", "payment_type", "site_id", "processing_mode", "merchant_account_id"].forEach(
          (k) => url.searchParams.delete(k)
        );
        const cleanPath =
          url.pathname +
          (url.searchParams.toString() ? `?${url.searchParams.toString()}` : "") +
          url.hash;
        window.history.replaceState({}, document.title, cleanPath);

        const res = await fetch("/api/mp/claim", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ planDays: paidPlan, paymentId })
        });
        const data = await res.json().catch(() => ({}));
        if (res.ok && data.ok && data.code) {
          return { plan: data.planDays, code: data.code, needsPinSetup: true };
        }
        showToast(data.error || "No se pudo validar tu pago automáticamente.");
        return null;
      }

      // Flujo 2: Compatibilidad ?unlock=ENERO14|ENERO21
      const rawParam = url.searchParams.get("unlock");
      if (!rawParam) return null;

      const entered = rawParam.trim().toUpperCase();
      const code14 = (CONFIG.CODIGOS?.PLAN_14 || "ENERO14").toUpperCase();
      const code21 = (CONFIG.CODIGOS?.PLAN_21 || "ENERO21").toUpperCase();

      let targetPlan = null;
      let matchedCode = null;
      if (entered === code14) {
        targetPlan = 14;
        matchedCode = code14;
      } else if (entered === code21) {
        targetPlan = 21;
        matchedCode = code21;
      }

      if (!targetPlan) return null;

      const hadExistingPlan = Boolean(state.plan);
      demoMode = false;
      state.plan = targetPlan;
      if (!hadExistingPlan) {
        state.onboardingCompleted = false;
        state.onboardingStep = 1;
        state.currentDay = 1;
        state.activeView = "day";
      }
      saveState();

      url.searchParams.delete("unlock");
      const cleanPath =
        url.pathname +
        (url.searchParams.toString() ? `?${url.searchParams.toString()}` : "") +
        url.hash;
      window.history.replaceState({}, document.title, cleanPath);

      return { plan: targetPlan, code: matchedCode, needsPinSetup: false };
    } catch {
      return null;
    }
  }

  function refreshSettingsModalContent() {
    if (demoMode) {
      document.getElementById("settings-plan-name").textContent = "Prueba gratuita (Día 1)";
      document.getElementById("settings-progress-summary").textContent =
        "Sin código activo. Ingresa tu código para guardar tu avance.";
      document.getElementById("settings-rhythm-box").classList.add("hidden");
      document.getElementById("settings-upgrade-box").classList.add("hidden");
      document.getElementById("settings-backup-box").classList.add("hidden");
      document.getElementById("btn-settings-open-summary").classList.add("hidden");
      return;
    }

    const maxDay = getPlanMaxDay();
    document.getElementById("settings-plan-name").textContent = `Plan de ${maxDay} días`;
    document.getElementById("settings-progress-summary").textContent =
      `${getCompletedDaysCount()} de ${maxDay} días completados.`;

    // Bloque Ritmo diario / Modo libre
    document.getElementById("settings-rhythm-box").classList.remove("hidden");
    const freeStatusEl = document.getElementById("free-mode-status-text");
    const freeToggleBtn = document.getElementById("btn-toggle-free-mode");
    if (state.freeMode) {
      freeStatusEl.textContent =
        "Modo libre activo: todos los días de tu plan están desbloqueados para avanzar a tu ritmo.";
      freeToggleBtn.textContent = "Volver al ritmo diario (1 día por día)";
    } else {
      freeStatusEl.textContent =
        "Ritmo diario activo: al completar un día, el siguiente se habilita mañana para evitar el maratón.";
      freeToggleBtn.textContent = "Modo libre (desbloquear todos los días de mi plan)";
    }

    document.getElementById("settings-upgrade-box").classList.toggle("hidden", state.plan === 21);
    document.getElementById("settings-backup-box").classList.remove("hidden");
    document
      .getElementById("btn-settings-open-summary")
      .classList.toggle("hidden", !isFinalDayCompleted());

    document.getElementById("upgrade-code-msg").classList.add("hidden");
    document.getElementById("upgrade-code-input").value = "";
    document.getElementById("backup-msg").classList.add("hidden");
    document.getElementById("backup-export-output").classList.add("hidden");
  }

  function openModal(modalId, options) {
    const modal = document.getElementById(modalId);
    if (!modal) return;

    const sheet = modal.querySelector(".modal-sheet");
    if (sheet) {
      sheet.classList.remove("is-dragging", "is-settling");
      sheet.style.transform = "";
    }

    if (modalId === "modal-guide") {
      renderNotifControls("modal-notif-container");
      renderInstallGuide("modal-install-container");
      if (options?.tab) setGuideTab(options.tab);
    } else if (modalId === "modal-settings") {
      refreshSettingsModalContent();
    } else if (modalId === "modal-code") {
      const err = document.getElementById("code-error");
      if (err) err.classList.add("hidden");
      setTimeout(() => document.getElementById("code-input")?.focus(), 120);
    }

    modal.classList.remove("hidden");
    document.body.style.overflow = "hidden";
  }

  function closeModal(modalId) {
    const modal = document.getElementById(modalId);
    if (!modal) return;
    if (modalId === "modal-sos") {
      clearSosTimers();
      document.getElementById("sos-breath-ring")?.classList.remove("is-breathing");
    }
    const sheet = modal.querySelector(".modal-sheet");
    if (sheet) {
      sheet.classList.remove("is-dragging", "is-settling");
      sheet.style.transform = "";
    }
    modal.classList.add("hidden");
    document.body.style.overflow = "";
  }

  /**
   * Patrón open-ui: Bottom sheets arrastrables hacia abajo en móvil.
   * Separa el seguimiento 1:1 del gesto de la animación de liberación.
   */
  function initBottomSheetGestures() {
    document.querySelectorAll(".modal-overlay").forEach((overlay) => {
      const sheet = overlay.querySelector(".modal-sheet");
      const handle = overlay.querySelector(".sheet-handle-bar");
      if (!sheet || !handle) return;

      let startY = 0;
      let currentDy = 0;
      let dragging = false;

      handle.addEventListener("pointerdown", (e) => {
        dragging = true;
        startY = e.clientY;
        currentDy = 0;
        sheet.classList.remove("is-settling");
        sheet.classList.add("is-dragging");
        handle.setPointerCapture?.(e.pointerId);
      });

      handle.addEventListener("pointermove", (e) => {
        if (!dragging) return;
        const dy = Math.max(0, e.clientY - startY);
        currentDy = dy;
        sheet.style.transform = `translateY(${dy}px)`;
      });

      const endDrag = () => {
        if (!dragging) return;
        dragging = false;
        sheet.classList.remove("is-dragging");
        if (currentDy > 90) {
          closeModal(overlay.id);
        } else {
          sheet.classList.add("is-settling");
          sheet.style.transform = "translateY(0)";
          setTimeout(() => {
            sheet.classList.remove("is-settling");
            sheet.style.transform = "";
          }, 260);
        }
      };

      handle.addEventListener("pointerup", endDrag);
      handle.addEventListener("pointercancel", endDrag);
    });
  }

  function toggleFluidAccordion(triggerId, panelId) {
    const trigger = document.getElementById(triggerId);
    const panel = document.getElementById(panelId);
    if (!trigger || !panel) return;
    const expanded = trigger.getAttribute("aria-expanded") === "true";
    const next = !expanded;
    trigger.setAttribute("aria-expanded", String(next));
    panel.classList.toggle("is-open", next);
    panel.setAttribute("aria-hidden", String(!next));
  }

  // ==========================================================================
  // MANEJADORES DE EVENTOS
  // ==========================================================================
  function bindEvents() {
    // 1. Mini-landing, audio de cascada, Checkout Pro y bottom sheet "Ya tengo código"
    document.querySelectorAll("[data-waterfall-toggle]").forEach((btn) => {
      btn.addEventListener("click", toggleWaterfallAudio);
    });

    [
      { id: "landing-buy-14", plan: 14 },
      { id: "landing-buy-21", plan: 21 },
      { id: "link-buy-14", plan: 14 },
      { id: "link-buy-21", plan: 21 },
      { id: "summary-upgrade-link", plan: 21 }
    ].forEach(({ id, plan }) => {
      const el = document.getElementById(id);
      if (el) {
        el.removeAttribute("target");
        el.addEventListener("click", (e) => {
          e.preventDefault();
          startMercadoPagoCheckout(plan, el);
        });
      }
    });

    document.getElementById("btn-open-code-sheet")?.addEventListener("click", () => {
      showCodeModalStep(1);
      openModal("modal-code");
    });

    document.getElementById("btn-code-see-plans")?.addEventListener("click", () => {
      closeModal("modal-code");
      document.getElementById("landing-plans")?.scrollIntoView({ behavior: "smooth" });
    });

    document.getElementById("btn-pin-back")?.addEventListener("click", () => {
      showCodeModalStep(1);
    });

    // Paso 1: Verificar código único contra D1 (/api/auth/check)
    document.getElementById("unlock-form").addEventListener("submit", async (e) => {
      e.preventDefault();
      const input = document.getElementById("code-input");
      const errorEl = document.getElementById("code-error");
      const submitBtn = document.getElementById("btn-check-code");
      const entered = input.value.trim().toUpperCase().replace(/\s+/g, "");

      if (!entered) {
        errorEl.textContent = "Ingresa tu código de acceso.";
        errorEl.classList.remove("hidden");
        input.focus();
        return;
      }

      errorEl.classList.add("hidden");
      if (submitBtn) submitBtn.disabled = true;

      const code14 = (CONFIG.CODIGOS?.PLAN_14 || "ENERO14").toUpperCase();
      const code21 = (CONFIG.CODIGOS?.PLAN_21 || "ENERO21").toUpperCase();

      try {
        const res = await fetch("/api/auth/check", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ code: entered })
        });

        // Si estamos en un servidor estático sin Pages Functions (404 HTML o 501), permitir códigos locales ENERO14/ENERO21
        const ctype = res.headers.get("content-type") || "";
        if (!ctype.includes("application/json")) {
          if (entered === code14 || entered === code21) {
            demoMode = false;
            closeModal("modal-code");
            state.plan = entered === code21 ? 21 : 14;
            state.onboardingCompleted = false;
            state.onboardingStep = 1;
            state.currentDay = 1;
            state.activeView = "day";
            saveState(true);
            renderApp();
            return;
          }
          throw new Error("Servicio de códigos no disponible en vista local.");
        }

        const data = await res.json();
        if (!res.ok || !data.ok) {
          // Fallback opcional para códigos legacy si aún se usan en pruebas
          if (entered === code14 || entered === code21) {
            demoMode = false;
            closeModal("modal-code");
            state.plan = entered === code21 ? 21 : 14;
            state.onboardingCompleted = false;
            state.onboardingStep = 1;
            state.currentDay = 1;
            state.activeView = "day";
            saveState(true);
            renderApp();
            return;
          }
          throw new Error(data.error || "Código no encontrado.");
        }

        pendingAuth = {
          code: data.code,
          planDays: data.planDays,
          mode: data.status === "unused" ? "activate" : "login"
        };
        showCodeModalStep(2);
      } catch (err) {
        errorEl.textContent = err.message || "No se pudo verificar tu código.";
        errorEl.classList.remove("hidden");
        input.focus();
      } finally {
        if (submitBtn) submitBtn.disabled = false;
      }
    });

    // Paso 2: Activar con PIN nuevo (/api/auth/activate) o recuperar progreso (/api/auth/login)
    document.getElementById("pin-form")?.addEventListener("submit", async (e) => {
      e.preventDefault();
      const pinInput = document.getElementById("pin-input");
      const errEl = document.getElementById("pin-error");
      const submitBtn = document.getElementById("btn-submit-pin");
      const pin = pinInput.value.trim();

      if (!/^\d{4}$/.test(pin)) {
        errEl.textContent = "Ingresa exactamente 4 números.";
        errEl.classList.remove("hidden");
        pinInput.focus();
        return;
      }

      errEl.classList.add("hidden");
      if (submitBtn) submitBtn.disabled = true;

      try {
        const endpoint =
          pendingAuth.mode === "activate" ? "/api/auth/activate" : "/api/auth/login";
        const res = await fetch(endpoint, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            code: pendingAuth.code,
            pin,
            deviceToken: state.deviceToken || undefined
          })
        });
        const data = await res.json().catch(() => ({}));
        if (!res.ok || !data.ok) {
          if (data.alreadyActive) {
            pendingAuth.mode = "login";
            showCodeModalStep(2);
          }
          throw new Error(data.error || "No se pudo completar el acceso.");
        }

        const remoteProgress = data.progress && typeof data.progress === "object" ? data.progress : {};
        const hasRemoteEntries =
          remoteProgress.entries && Object.keys(remoteProgress.entries).length > 0;

        demoMode = false;
        state = {
          ...cloneDefaultState(),
          plan: data.planDays,
          accessCode: data.code,
          deviceToken: data.deviceToken,
          onboardingCompleted:
            pendingAuth.mode === "login"
              ? Boolean(remoteProgress.onboardingCompleted ?? hasRemoteEntries)
              : false,
          onboardingStep: 1,
          currentDay: Number(remoteProgress.currentDay) || 1,
          freeMode: Boolean(remoteProgress.freeMode),
          notificationSchedule: remoteProgress.notificationSchedule || "manana_08",
          entries: remoteProgress.entries || {},
          activeView: "day"
        };

        saveState(true);
        closeModal("modal-code");
        renderApp();
        showToast(
          pendingAuth.mode === "activate"
            ? `Espacio activado · Plan ${data.planDays} días`
            : "Progreso recuperado desde la nube"
        );
      } catch (err) {
        errEl.textContent = err.message || "Error al validar tu PIN.";
        errEl.classList.remove("hidden");
        pinInput.focus();
      } finally {
        if (submitBtn) submitBtn.disabled = false;
      }
    });

    // Probar Día 1 gratis (modo demo sin guardar código)
    document.getElementById("btn-try-demo").addEventListener("click", () => {
      demoMode = true;
      state.activeView = "day";
      renderApp();
    });

    // Enlace "Ver cómo hacerlo en 2 pasos" del aviso iOS
    document.getElementById("btn-ios-how").addEventListener("click", () => {
      openModal("modal-guide", { tab: "install" });
      renderInstallGuide("modal-install-container", "ios");
    });

    // Salir de demo para ingresar código
    document.getElementById("btn-demo-enter-code").addEventListener("click", () => {
      demoMode = false;
      renderApp();
      openModal("modal-code");
    });

    document.getElementById("btn-purchase-have-code").addEventListener("click", () => {
      closeModal("modal-purchase");
      demoMode = false;
      if (!state.plan) {
        renderApp();
      }
      openModal("modal-code");
    });

    // 2. Onboarding (3 pasos)
    document.getElementById("btn-ob-step1-next").addEventListener("click", () => {
      state.onboardingStep = 2;
      saveState();
      renderOnboarding();
      window.scrollTo({ top: 0, behavior: "smooth" });
    });

    document.getElementById("btn-ob-step2-back").addEventListener("click", () => {
      state.onboardingStep = 1;
      saveState();
      renderOnboarding();
    });

    document.getElementById("btn-ob-step2-next").addEventListener("click", () => {
      state.onboardingStep = 3;
      saveState();
      renderOnboarding();
      window.scrollTo({ top: 0, behavior: "smooth" });
    });

    document.getElementById("btn-ob-step3-back").addEventListener("click", () => {
      state.onboardingStep = 2;
      saveState();
      renderOnboarding();
    });

    document.getElementById("btn-ob-start-day1").addEventListener("click", () => {
      state.onboardingCompleted = true;
      state.activeView = "day";
      saveState();
      renderApp();
    });

    // 3. Navegación superior
    document.getElementById("btn-brand-home").addEventListener("click", () => {
      state.activeView = state.activeView === "map" ? "day" : "map";
      saveState();
      renderApp();
    });

    document.getElementById("btn-toggle-map").addEventListener("click", () => {
      state.activeView = state.activeView === "map" ? "day" : "map";
      saveState();
      renderApp();
    });

    document.getElementById("btn-open-sos")?.addEventListener("click", openSosModal);
    document.getElementById("btn-sos-restart")?.addEventListener("click", startSosBreathing);
    document.getElementById("btn-open-guide").addEventListener("click", () => openModal("modal-guide"));
    document.getElementById("btn-open-settings").addEventListener("click", () => openModal("modal-settings"));

    // Check-in de energía en 1 toque
    document.querySelectorAll(".energy-pill").forEach((pill) => {
      pill.addEventListener("click", () => {
        const energy = pill.dataset.energy;
        renderEnergyCheckin(energy);
        if (demoMode) {
          demoDraft.energy = energy;
          if (demoEntry) demoEntry.energy = energy;
          return;
        }
        const key = String(state.currentDay);
        if (state.entries[key]) {
          state.entries[key].energy = energy;
        } else {
          state.drafts[key] = { ...(state.drafts[key] || {}), energy };
        }
        saveState();
      });
    });

    // 4. Navegación dentro del Día
    document.getElementById("btn-prev-day").addEventListener("click", () => {
      if (!demoMode && state.currentDay > 1) {
        renderDayView(state.currentDay - 1);
        window.scrollTo({ top: 0, behavior: "smooth" });
      }
    });

    document.getElementById("btn-next-day").addEventListener("click", () => {
      if (demoMode) {
        openPurchaseModal(
          "El Día 2 forma parte del programa completo. Elige tu plan de 14 o 21 días para continuar tu recorrido."
        );
        return;
      }

      const nextDay = state.currentDay + 1;
      if (nextDay > getPlanMaxDay()) return;

      const access = getDayAccessStatus(nextDay);
      if (access.status === "tomorrow") {
        showToast(`El Día ${nextDay} estará disponible mañana. Puedes activar Modo libre en Ajustes.`);
        return;
      }
      if (access.status === "prev_required") {
        showToast(`Completa el Día ${access.prevDay} primero (o activa Modo libre en Ajustes).`);
        return;
      }

      renderDayView(nextDay);
      window.scrollTo({ top: 0, behavior: "smooth" });
    });

    document.getElementById("btn-day-map-pill").addEventListener("click", () => {
      state.activeView = "map";
      saveState();
      renderApp();
    });

    // Acordeón fluido de base clínica
    document.getElementById("clinical-accordion-trigger").addEventListener("click", () => {
      toggleFluidAccordion("clinical-accordion-trigger", "clinical-accordion-panel");
    });

    // Botón "Cambiar" del check-in del día anterior
    document.getElementById("btn-prev-checkin-change")?.addEventListener("click", () => {
      const key = String(state.currentDay);
      const currentVal = state.entries[key]?.prevCheckin ?? state.drafts[key]?.prevCheckin ?? null;
      renderPrevDayCheckin(state.currentDay, currentVal, true);
    });

    // Toggle Plan B (30 seg) para días pesados
    document.getElementById("btn-toggle-plan-b")?.addEventListener("click", () => {
      toggleFluidAccordion("btn-toggle-plan-b", "plan-b-panel");
    });

    // Activar Plan B (30 seg) y permitir guardar el día sin culpa
    document.getElementById("btn-use-plan-b")?.addEventListener("click", () => {
      const safeDay = demoMode ? 1 : state.currentDay;
      const dayData = DAYS.find((d) => d.dia === safeDay) || DAYS[0];
      const textarea = document.getElementById("microaction-input");
      const useBtn = document.getElementById("btn-use-plan-b");
      const planBPrefill = dayData?.planB ? `Plan B (30 seg): ${dayData.planB}` : "Plan B (30 seg) completado";

      if (textarea && !textarea.value.trim()) {
        textarea.value = planBPrefill;
        document.getElementById("microaction-count").textContent = `${planBPrefill.length} / 400`;
        document.getElementById("microaction-error").classList.add("hidden");
      }

      if (demoMode) {
        demoDraft.usedPlanB = true;
        if (textarea) demoDraft.microAction = textarea.value;
      } else {
        const key = String(safeDay);
        if (state.entries[key]) {
          state.entries[key].usedPlanB = true;
          if (textarea && textarea.value.trim()) state.entries[key].microAction = textarea.value.trim();
        } else {
          state.drafts[key] = {
            ...(state.drafts[key] || {}),
            usedPlanB: true,
            microAction: textarea ? textarea.value : planBPrefill
          };
        }
        saveState();
      }

      if (useBtn) {
        useBtn.classList.add("is-active");
        useBtn.textContent = "Plan B activo para hoy";
      }
      showToast("Plan B (30 seg) listo para guardar sin culpa");
    });

    // Slider de escala
    document.getElementById("scale-slider").addEventListener("input", (e) => {
      const val = Number(e.target.value);
      updateSliderVisuals(val);
      if (demoMode) {
        demoDraft.scale = val;
        return;
      }
      const key = String(state.currentDay);
      state.drafts[key] = {
        ...(state.drafts[key] || {}),
        scale: val
      };
      saveState();
    });

    // Micro-acción textarea
    document.getElementById("microaction-input").addEventListener("input", (e) => {
      const text = e.target.value;
      document.getElementById("microaction-count").textContent = `${text.length} / 400`;
      document.getElementById("microaction-error").classList.add("hidden");
      if (demoMode) {
        demoDraft.microAction = text;
        return;
      }
      const key = String(state.currentDay);
      state.drafts[key] = {
        ...(state.drafts[key] || {}),
        microAction: text
      };
      saveState();
    });

    // Botón de cierre táctil ("Mantén para completar tu día" — funciona con hold 0.6s o clic simple)
    const completeBtn = document.getElementById("btn-complete-day");
    let holdTimer = null;
    let completedByHold = false;
    let isAnimatingClick = false;

    const resetHoldVisual = () => {
      clearTimeout(holdTimer);
      holdTimer = null;
      completeBtn.classList.remove("is-holding", "is-completing");
    };

    completeBtn.addEventListener("pointerdown", (e) => {
      if (e.button !== 0 || isAnimatingClick) return;
      const microText = document.getElementById("microaction-input")?.value?.trim();
      if (!microText) return; // Dejar que el click muestre el mensaje de validación al instante

      completedByHold = false;
      completeBtn.classList.remove("is-completing");
      completeBtn.classList.add("is-holding");

      holdTimer = setTimeout(() => {
        completedByHold = true;
        completeBtn.classList.remove("is-holding");
        handleCompleteCurrentDay();
      }, 600);
    });

    completeBtn.addEventListener("pointercancel", resetHoldVisual);
    completeBtn.addEventListener("pointerleave", () => {
      if (holdTimer) resetHoldVisual();
    });

    completeBtn.addEventListener("click", () => {
      if (completedByHold) {
        completedByHold = false;
        return;
      }
      if (isAnimatingClick) return;

      clearTimeout(holdTimer);
      holdTimer = null;

      const microText = document.getElementById("microaction-input")?.value?.trim();
      if (!microText) {
        resetHoldVisual();
        handleCompleteCurrentDay();
        return;
      }

      // Clic simple (desktop o toque rápido): llena la barra suavemente y completa sin fricción
      isAnimatingClick = true;
      completeBtn.classList.remove("is-holding");
      completeBtn.classList.add("is-completing");
      setTimeout(() => {
        completeBtn.classList.remove("is-completing");
        isAnimatingClick = false;
        handleCompleteCurrentDay();
      }, 420);
    });

    // Botón siguiente en el feedback tras completar día
    document.getElementById("btn-feedback-next").addEventListener("click", () => {
      if (demoMode) {
        openPurchaseModal(
          "¡Excelente primer paso! Elige tu plan de 14 o 21 días para desbloquear el Día 2 y recibir tu código de acceso."
        );
        return;
      }

      const maxDay = getPlanMaxDay();
      if (state.currentDay >= maxDay) {
        state.activeView = "summary";
        saveState();
        renderApp();
        return;
      }

      const nextDay = state.currentDay + 1;
      const access = getDayAccessStatus(nextDay);
      if (access.status === "tomorrow") {
        state.activeView = "map";
        saveState();
        renderApp();
        return;
      }

      renderDayView(nextDay);
      window.scrollTo({ top: 0, behavior: "smooth" });
    });

    // Descargar tarjeta de logro (Días 7, 14 y 21 + Resumen)
    document.getElementById("btn-download-achievement").addEventListener("click", () => {
      downloadAchievementCard(state.currentDay);
    });

    document.getElementById("btn-summary-download-card").addEventListener("click", () => {
      downloadAchievementCard(getPlanMaxDay());
    });

    // 5. Mapa y Resumen
    document.getElementById("btn-map-open-summary").addEventListener("click", () => {
      state.activeView = "summary";
      saveState();
      renderApp();
    });

    document.getElementById("btn-summary-back-map").addEventListener("click", () => {
      state.activeView = "map";
      saveState();
      renderApp();
    });

    document.getElementById("btn-copy-summary").addEventListener("click", copySummaryToClipboard);

    // 6. Modales: cerrar y pestañas
    document.querySelectorAll("[data-close-modal]").forEach((btn) => {
      btn.addEventListener("click", () => closeModal(btn.dataset.closeModal));
    });

    document.querySelectorAll(".modal-overlay").forEach((overlay) => {
      overlay.addEventListener("click", (e) => {
        if (e.target === overlay) closeModal(overlay.id);
      });
    });

    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape") {
        closeModal("modal-guide");
        closeModal("modal-settings");
        closeModal("modal-purchase");
        closeModal("modal-payment-confirmed");
        closeModal("modal-code");
        closeModal("modal-sos");
      }
    });

    initBottomSheetGestures();

    // Botones del modal de confirmación de pago (?unlock=...)
    document.getElementById("btn-copy-unlocked-code").addEventListener("click", async () => {
      const code = document.getElementById("payment-unlocked-code")?.textContent?.trim() || "";
      if (!code) return;
      try {
        await navigator.clipboard.writeText(code);
        showToast(`Código ${code} copiado`);
      } catch {
        showToast(`Tu código es: ${code}`);
      }
    });

    document.getElementById("btn-payment-continue").addEventListener("click", () => {
      closeModal("modal-payment-confirmed");
      if (pendingMpClaim) {
        pendingAuth = {
          code: pendingMpClaim.code,
          planDays: pendingMpClaim.planDays,
          mode: "activate"
        };
        pendingMpClaim = null;
        showCodeModalStep(2);
        openModal("modal-code");
      }
    });

    document.querySelectorAll("[data-guide-tab]").forEach((btn) => {
      btn.addEventListener("click", () => setGuideTab(btn.dataset.guideTab));
    });

    // Toggle Modo libre (desbloquear todos los días del plan)
    document.getElementById("btn-toggle-free-mode").addEventListener("click", () => {
      state.freeMode = !state.freeMode;
      saveState();
      refreshSettingsModalContent();
      showToast(
        state.freeMode
          ? "Modo libre activado: todos los días de tu plan están desbloqueados"
          : "Ritmo diario reactivado (1 día por día)"
      );
      renderApp();
    });

    // Exportar respaldo Base64
    document.getElementById("btn-export-backup").addEventListener("click", async () => {
      const code = generateBackupCode();
      const out = document.getElementById("backup-export-output");
      const msg = document.getElementById("backup-msg");

      out.value = code;
      out.classList.remove("hidden");
      out.select();

      try {
        await navigator.clipboard.writeText(code);
        msg.textContent = "Código de respaldo copiado al portapapeles. Guárdalo en tus notas o correo.";
      } catch {
        msg.textContent = "Código generado arriba. Selecciónalo y cópialo para guardarlo.";
      }
      msg.className = "form-feedback is-success";
      msg.classList.remove("hidden");
    });

    // Importar respaldo Base64 / JSON
    document.getElementById("btn-import-backup").addEventListener("click", () => {
      const input = document.getElementById("backup-import-input");
      const msg = document.getElementById("backup-msg");

      try {
        const restored = parseBackupCode(input.value);
        state = {
          ...cloneDefaultState(),
          plan: restored.plan,
          onboardingCompleted: Boolean(restored.onboardingCompleted ?? true),
          currentDay: Number(restored.currentDay) || 1,
          freeMode: Boolean(restored.freeMode),
          notificationSchedule: restored.notificationSchedule || "manana_08",
          entries: restored.entries || {},
          activeView: "map"
        };
        demoMode = false;
        saveState();

        msg.textContent = "¡Respaldo restaurado correctamente! Tu bitácora y progreso están de vuelta.";
        msg.className = "form-feedback is-success";
        msg.classList.remove("hidden");
        input.value = "";
        showToast("Respaldo importado con éxito");

        setTimeout(() => {
          closeModal("modal-settings");
          renderApp();
        }, 800);
      } catch (err) {
        msg.textContent = err.message || "No se pudo importar el respaldo.";
        msg.className = "form-feedback is-error";
        msg.classList.remove("hidden");
      }
    });

    // Upgrade por código ENERO21 desde ajustes
    document.getElementById("upgrade-code-form").addEventListener("submit", (e) => {
      e.preventDefault();
      const input = document.getElementById("upgrade-code-input");
      const msgEl = document.getElementById("upgrade-code-msg");
      const code21 = (CONFIG.CODIGOS?.PLAN_21 || "ENERO21").toUpperCase();

      if (input.value.trim().toUpperCase() === code21) {
        state.plan = 21;
        saveState();
        if (state.notificationsEnabled && oneSignalReady) {
          syncOneSignalTags(state.notificationSchedule);
        }
        msgEl.textContent = "¡Semana de consolidación (Días 15–21) desbloqueada! Todo tu progreso se conservó.";
        msgEl.className = "form-feedback is-success";
        msgEl.classList.remove("hidden");
        showToast("Plan de 21 días activado");
        setTimeout(() => {
          closeModal("modal-settings");
          renderApp();
        }, 900);
      } else {
        msgEl.textContent = `Código no válido para el upgrade. Ingresa ${code21}.`;
        msgEl.className = "form-feedback is-error";
        msgEl.classList.remove("hidden");
      }
    });

    document.getElementById("btn-settings-open-summary").addEventListener("click", () => {
      closeModal("modal-settings");
      state.activeView = "summary";
      saveState();
      renderApp();
    });

    document.getElementById("btn-settings-open-onboarding").addEventListener("click", () => {
      closeModal("modal-settings");
      if (demoMode) {
        openModal("modal-guide", { tab: "install" });
        return;
      }
      state.onboardingCompleted = false;
      state.onboardingStep = 3;
      saveState();
      renderApp();
    });

    document.getElementById("btn-reset-app").addEventListener("click", () => {
      if (demoMode) {
        demoMode = false;
        demoEntry = null;
        demoDraft = { scale: 5, microAction: "" };
        closeModal("modal-settings");
        renderApp();
        return;
      }
      const ok = window.confirm(
        "¿Seguro que deseas reiniciar tu progreso y volver a la pantalla de código? Esta acción borrará tus notas guardadas en este dispositivo."
      );
      if (!ok) return;
      state = cloneDefaultState();
      saveState();
      closeModal("modal-settings");
      renderApp();
      showToast("Progreso reiniciado");
    });
  }

  // ==========================================================================
  // INICIALIZACIÓN
  // ==========================================================================
  registerPwaServiceWorker();
  initOneSignal();
  bindEvents();
  renderApp();
  handleAutoUnlockFromUrl().then((autoUnlocked) => {
    if (autoUnlocked) {
      renderApp();
      openPaymentConfirmedModal(
        autoUnlocked.plan,
        autoUnlocked.code,
        Boolean(autoUnlocked.needsPinSetup)
      );
    }
  });
})();
