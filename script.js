(function () {
  "use strict";

  // ============================================================
  // 1. TEMA DÍA / NOCHE (persistente + prefers-color-scheme)
  // ============================================================
  const root = document.documentElement;
  const themeToggle = document.getElementById("themeToggle");
  const themeLabel = document.getElementById("themeLabel");

  const HERO_COPY = {
    night: {
      eyebrow: "Fogón Artesano · Cocina de autor · Bucaramanga",
      sub: "Trucha de Berlín, cacao de San Vicente, café de Rionegro y yuca braseada. Servicio solo por reserva."
    },
    day: {
      eyebrow: "Fogón Artesano · Brunch y almuerzos · Bucaramanga",
      sub: "Platos de brasa, producto de Santander y luz natural en cada mesa."
    }
  };

  function applyTheme(theme) {
    root.setAttribute("data-theme", theme);
    const isDay = theme === "day";
    themeLabel.textContent = isDay ? "Noche" : "Día";
    themeToggle.setAttribute("aria-pressed", isDay ? "true" : "false");
    themeToggle.setAttribute("aria-label", isDay ? "Cambiar a modo noche" : "Cambiar a modo día");

    const heroEyebrow = document.getElementById("heroEyebrow");
    const heroSub = document.getElementById("heroSub");
    if (heroEyebrow) heroEyebrow.textContent = HERO_COPY[theme].eyebrow;
    if (heroSub) heroSub.textContent = HERO_COPY[theme].sub;

    try { localStorage.setItem("fa-theme", theme); } catch (e) {}
  }

  const saved = localStorage.getItem("fa-theme");
  const prefersDay = window.matchMedia("(prefers-color-scheme: light)").matches;
  applyTheme(saved === "day" || (saved === null && prefersDay) ? "day" : "night");

  if (themeToggle) {
    themeToggle.addEventListener("click", () => {
      const next = root.getAttribute("data-theme") === "night" ? "day" : "night";
      applyTheme(next);
    });
  }

  // ============================================================
  // 2. ESTADO EN VIVO (hora local de Colombia, America/Bogota)
  // ============================================================
  const statusDot = document.querySelector(".status__dot");
  const statusText = document.getElementById("statusText");
  const statusLive = document.querySelector(".status-live");

  // Horarios: Mar–Jue 18:00–22:30 / Vie–Sáb 12:30–23:00 / Dom–Lun cerrado
  function getBogotaNow() {
    return new Date(new Date().toLocaleString("en-US", { timeZone: "America/Bogota" }));
  }

  function isOpenOn(date) {
    const day = date.getDay(); // 0=Dom, 1=Lun, ..., 6=Sáb
    const h = date.getHours();
    const m = date.getMinutes();
    const time = h * 60 + m;

    if (day === 0 || day === 1) return false; // Dom, Lun cerrado
    if (day >= 2 && day <= 4) { // Mar–Jue
      return time >= 18 * 60 && time <= 22 * 60 + 30;
    }
    if (day === 5 || day === 6) { // Vie–Sáb
      return (time >= 12 * 60 + 30 && time <= 14 * 60) || (time >= 20 * 60 && time <= 23 * 60);
    }
    return false;
  }

  function nextOpening(date) {
    const d = new Date(date);
    for (let i = 0; i < 7; i++) {
      d.setDate(d.getDate() + 1);
      const day = d.getDay();
      if (day >= 2 && day <= 4) {
        d.setHours(18, 0, 0, 0);
        return d;
      }
      if (day === 5 || day === 6) {
        d.setHours(12, 30, 0, 0);
        return d;
      }
    }
    return d;
  }

  function renderStatus() {
    const now = getBogotaNow();
    const open = isOpenOn(now);

    if (statusLive) {
      statusLive.classList.toggle("status--open", open);
    }
    if (statusText) {
      statusText.textContent = open ? "Abierto ahora" : "Próximo turno";
    }
    if (statusDot) {
      // punto parpadeante sutil cuando está abierto
      if (open) statusDot.style.animation = "statusPulse 2s ease-in-out infinite";
      else statusDot.style.animation = "";
    }

    if (!open) {
      const next = nextOpening(now);
      const options = { weekday: "long", hour: "2-digit", minute: "2-digit" };
      const nextStr = next.toLocaleString("es-CO", options);
      if (statusText) statusText.textContent = `Abierto ${nextStr}`;
    }
  }

  // Animación del punto de estado
  const style = document.createElement("style");
  style.textContent = `
    @keyframes statusPulse {
      0%, 100% { opacity: 1; }
      50% { opacity: 0.5; }
    }
  `;
  document.head.appendChild(style);

  renderStatus();
  setInterval(renderStatus, 60000);

  // ============================================================
  // 3. HEADER INTELIGENTE (esconder al bajar, mostrar al subir)
  // ============================================================
  const header = document.getElementById("header");
  const readProgress = document.getElementById("readProgress");
  let lastScrollY = window.scrollY;
  let ticking = false;

  function onScroll() {
    const currentScrollY = window.scrollY;

    // Progreso de lectura
    if (readProgress) {
      const max = document.documentElement.scrollHeight - window.innerHeight;
      const pct = max > 0 ? currentScrollY / max : 0;
      readProgress.style.transform = `scaleX(${pct})`;
    }

    // Header hide/show
    if (header) {
      if (!ticking) {
        window.requestAnimationFrame(() => {
          if (currentScrollY > lastScrollY && currentScrollY > 100) {
            header.classList.add("is-hidden");
          } else {
            header.classList.remove("is-hidden");
          }
          lastScrollY = currentScrollY;
          ticking = false;
        });
        ticking = true;
      }

      // Fondo sólido al hacer scroll
      if (currentScrollY > 30) header.classList.add("is-scrolled");
      else header.classList.remove("is-scrolled");
    }
  }

  window.addEventListener("scroll", onScroll, { passive: true });
  onScroll();

  // ============================================================
  // 4. CURSOR CONTEXTUAL MINIMALISTA
  // ============================================================
  const cursor = document.getElementById("cursor");
  const cursorLabel = document.getElementById("cursorLabel");
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const hasFinePointer = window.matchMedia("(hover: hover) and (pointer: fine)").matches;

  let cursorPos = { x: -100, y: -100 };
  let cursorTarget = { x: -100, y: -100 };
  let cursorRaf = null;

  if (cursor && hasFinePointer && !reduceMotion) {
    document.addEventListener("mousemove", (e) => {
      cursorTarget.x = e.clientX;
      cursorTarget.y = e.clientY;
      cursor.classList.add("is-visible");
      if (cursorRaf === null) cursorLoop();
    });
    document.addEventListener("mouseleave", () => {
      cursor.classList.remove("is-visible");
    });

    document.addEventListener(
      "mouseover",
      (e) => {
        const explore = e.target.closest(".gallery__item");
        const interactive = e.target.closest(
          "a, button, .tab, .chip, .table, input, select, .read-toggle, .pay-option, .nav__link"
        );

        cursor.classList.toggle("is-explore", !!explore);
        cursor.classList.toggle("is-link", !!interactive && !explore);

        if (explore && cursorLabel) cursorLabel.textContent = "Explorar";
        else if (interactive && cursorLabel) {
          if (e.target.closest(".table")) cursorLabel.textContent = "Mesa";
          else if (e.target.closest(".btn")) cursorLabel.textContent = "Reservar";
          else cursorLabel.textContent = "Ver";
        } else if (cursorLabel) {
          cursorLabel.textContent = "Ver";
        }
      },
      { passive: true }
    );

    function cursorLoop() {
      cursorPos.x += (cursorTarget.x - cursorPos.x) * 0.22;
      cursorPos.y += (cursorTarget.y - cursorPos.y) * 0.22;
      cursor.style.transform = `translate3d(${cursorPos.x}px, ${cursorPos.y}px, 0) translate(-50%, -50%)`;
      cursorRaf = window.requestAnimationFrame(cursorLoop);
    }
  }

  // ============================================================
  // 5. SONIDO AMBIENTE (sin autoplay, fade in/out)
  // ============================================================
  const soundToggle = document.getElementById("soundToggle");
  const soundLabel = document.getElementById("soundLabel");
  let audioPlayer = null;

  const CHORDS = [
    [110, 196, 261.63, 329.63],
    [130.81, 196, 261.63, 349.23],
    [164.81, 246.94, 329.63, 392],
    [146.83, 220, 293.66, 349.23]
  ];

  function startAmbient() {
    if (!audioPlayer) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return;
      audioPlayer = {
        ctx: new AudioCtx(),
        activeOscs: [],
        chordTimer: null,
        noise: null,
        master: null
      };
      audioPlayer.master = audioPlayer.ctx.createGain();
      audioPlayer.master.gain.value = 0;
      audioPlayer.master.connect(audioPlayer.ctx.destination);

      const len = audioPlayer.ctx.sampleRate * 2;
      const buffer = audioPlayer.ctx.createBuffer(1, len, audioPlayer.ctx.sampleRate);
      const channel = buffer.getChannelData(0);
      for (let i = 0; i < len; i++) channel[i] = Math.random() * 2 - 1;
      const noiseSrc = audioPlayer.ctx.createBufferSource();
      noiseSrc.buffer = buffer;
      noiseSrc.loop = true;
      const noiseFilter = audioPlayer.ctx.createBiquadFilter();
      noiseFilter.type = "lowpass";
      noiseFilter.frequency.value = 700;
      const noiseGain = audioPlayer.ctx.createGain();
      noiseGain.gain.value = 0.006;
      noiseSrc.connect(noiseFilter).connect(noiseGain).connect(audioPlayer.master);
      noiseSrc.start();
      audioPlayer.noise = noiseSrc;
    }

    const ctx = audioPlayer.ctx;
    if (ctx.state === "suspended") ctx.resume();

    let chordIdx = 0;
    function playChord() {
      const freqs = CHORDS[chordIdx % CHORDS.length];
      chordIdx++;
      freqs.forEach((freq) => {
        const osc = ctx.createOscillator();
        osc.type = "sine";
        osc.frequency.value = freq;
        const gain = ctx.createGain();
        const now = ctx.currentTime;
        gain.gain.setValueAtTime(0.0001, now);
        gain.gain.exponentialRampToValueAtTime(0.014, now + 1.2);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + 5.2);
        osc.connect(gain).connect(audioPlayer.master);
        osc.start(now);
        osc.stop(now + 5.4);
        audioPlayer.activeOscs.push(osc);
      });
    }

    playChord();
    audioPlayer.chordTimer = setInterval(playChord, 5200);
    audioPlayer.master.gain.setTargetAtTime(0.05, ctx.currentTime, 0.6);

    soundToggle.setAttribute("aria-pressed", "true");
    soundToggle.setAttribute("aria-label", "Silenciar sonido ambiente");
    if (soundLabel) soundLabel.textContent = "Sonido: on";
  }

  function stopAmbient() {
    if (!audioPlayer) return;
    audioPlayer.activeOscs.forEach((osc) => {
      try { osc.stop(); } catch (e) {}
    });
    audioPlayer.activeOscs = [];
    clearInterval(audioPlayer.chordTimer);
    if (audioPlayer.noise) {
      try { audioPlayer.noise.stop(); } catch (e) {}
    }
    audioPlayer.master.gain.setTargetAtTime(0.0001, audioPlayer.ctx.currentTime, 0.4);
    const ctx = audioPlayer.ctx;
    setTimeout(() => {
      if (ctx.state === "running") ctx.suspend();
    }, 700);
    audioPlayer = null;

    soundToggle.setAttribute("aria-pressed", "false");
    soundToggle.setAttribute("aria-label", "Activar sonido ambiente");
    if (soundLabel) soundLabel.textContent = "Sonido: off";
  }

  if (soundToggle) {
    soundToggle.addEventListener("click", () => {
      const isPlaying = soundToggle.getAttribute("aria-pressed") === "true";
      if (isPlaying) stopAmbient();
      else startAmbient();
    });
  }

  // ============================================================
  // 6. PLANO DE MESAS
  // ============================================================
  const TABLES = [
    { id: "T1", zone: "Terraza", container: "terraza", capacity: 2, shape: "circle", occupied: false },
    { id: "T2", zone: "Terraza", container: "terraza", capacity: 4, shape: "circle", occupied: false },
    { id: "T3", zone: "Terraza", container: "terraza", capacity: 2, shape: "circle", occupied: true },
    { id: "T4", zone: "Terraza", container: "terraza", capacity: 4, shape: "circle", occupied: false },
    { id: "T5", zone: "Terraza", container: "terraza", capacity: 2, shape: "circle", occupied: false },
    { id: "S1", zone: "Salón Principal", container: "salon", capacity: 2, shape: "rect", occupied: false },
    { id: "S2", zone: "Salón Principal", container: "salon", capacity: 4, shape: "rect", occupied: false },
    { id: "S3", zone: "Salón Principal", container: "salon", capacity: 6, shape: "rect", occupied: true },
    { id: "S4", zone: "Salón Principal", container: "salon", capacity: 4, shape: "rect", occupied: false },
    { id: "S5", zone: "Salón Principal", container: "salon", capacity: 2, shape: "rect", occupied: false },
    { id: "S6", zone: "Salón Principal", container: "salon", capacity: 6, shape: "rect", occupied: false },
    { id: "B1", zone: "Barra del Chef", container: "barra", capacity: 1, shape: "bar", occupied: false },
    { id: "B2", zone: "Barra del Chef", container: "barra", capacity: 2, shape: "bar", occupied: true },
    { id: "B3", zone: "Barra del Chef", container: "barra", capacity: 1, shape: "bar", occupied: false },
    { id: "B4", zone: "Barra del Chef", container: "barra", capacity: 2, shape: "bar", occupied: false }
  ];

  const grid = document.getElementById("mesaGrid");
  const summaryValue = document.getElementById("mesaSummaryValue");
  const clearMesaBtn = document.getElementById("clearMesaBtn");
  const mesaError = document.getElementById("mesaError");
  const inputMesaId = document.getElementById("mesa_id");
  const inputMesaZona = document.getElementById("mesa_zona");
  const inputMesaCap = document.getElementById("mesa_capacidad");
  const personasSelect = document.getElementById("personas-select");
  let selectedTable = null;

  function renderTables() {
    if (!grid) return;
    grid.innerHTML = "";
    const zones = ["Terraza", "Salón Principal", "Barra del Chef"];
    zones.forEach((zoneName) => {
      const zoneEl = document.createElement("div");
      zoneEl.className = "zone";
      zoneEl.setAttribute("aria-label", `Zona ${zoneName}`);
      const title = document.createElement("span");
      title.className = "zone__title";
      title.textContent = zoneName.toUpperCase();
      zoneEl.appendChild(title);
      const mesas = document.createElement("div");
      mesas.className = "zone__mesas";
      TABLES.filter((t) => t.zone === zoneName).forEach((table) => {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = `table table--shape-${table.shape}`;
        btn.setAttribute("role", "gridcell");
        btn.setAttribute("aria-pressed", "false");
        btn.setAttribute("aria-label", `Mesa ${table.id}, ${table.zone}, ${table.capacity} personas`);
        btn.dataset.id = table.id;
        btn.dataset.zone = table.zone;
        btn.dataset.capacity = table.capacity;
        if (table.occupied) {
          btn.classList.add("table--busy");
          btn.setAttribute("aria-disabled", "true");
          btn.disabled = true;
        } else {
          btn.classList.add("table--free");
        }
        const capSpan = document.createElement("span");
        capSpan.className = "table__capacity";
        capSpan.textContent = table.capacity;
        btn.appendChild(capSpan);
        btn.appendChild(document.createTextNode(table.id));
        btn.addEventListener("click", () => selectTable(table.id));
        mesas.appendChild(btn);
      });
      zoneEl.appendChild(mesas);
      grid.appendChild(zoneEl);
    });
  }

  function selectTable(tableId) {
    const table = TABLES.find((t) => t.id === tableId);
    if (!table || table.occupied) return;
    if (selectedTable && selectedTable.id === tableId) { clearSelection(); return; }

    if (selectedTable) {
      const prevBtn = document.querySelector(`.table[data-id="${selectedTable.id}"]`);
      if (prevBtn) prevBtn.setAttribute("aria-pressed", "false");
    }

    selectedTable = table;
    const btn = document.querySelector(`.table[data-id="${tableId}"]`);
    if (btn) btn.setAttribute("aria-pressed", "true");

    if (inputMesaId) inputMesaId.value = table.id;
    if (inputMesaZona) inputMesaZona.value = table.zone;
    if (inputMesaCap) inputMesaCap.value = table.capacity;
    if (summaryValue) summaryValue.textContent = `${table.id} · ${table.zone} (${table.capacity} personas)`;
    if (mesaError) mesaError.textContent = "";

    if (personasSelect) {
      personasSelect.value = String(table.capacity);
      syncGuestsFilter();
    }

    document.dispatchEvent(new CustomEvent("tableSelected", { detail: { ...table }, bubbles: true, cancelable: true }));
  }

  function clearSelection() {
    if (!selectedTable) return;
    const btn = document.querySelector(`.table[data-id="${selectedTable.id}"]`);
    if (btn) btn.setAttribute("aria-pressed", "false");
    selectedTable = null;
    if (inputMesaId) inputMesaId.value = "";
    if (inputMesaZona) inputMesaZona.value = "";
    if (inputMesaCap) inputMesaCap.value = "";
    if (summaryValue) summaryValue.textContent = "—";
    if (mesaError) mesaError.textContent = "";
    if (personasSelect) {
      personasSelect.value = "";
      syncGuestsFilter();
    }
  }

  if (clearMesaBtn) clearMesaBtn.addEventListener("click", clearSelection);

  function syncGuestsFilter() {
    if (!personasSelect) return;
    const needed = parseInt(personasSelect.value, 10) || 0;
    document.querySelectorAll(".table:not(.table--busy)").forEach((btn) => {
      const cap = parseInt(btn.dataset.capacity, 10);
      if (needed && cap < needed) {
        btn.style.opacity = "0.45";
        btn.style.filter = "grayscale(0.6)";
        btn.setAttribute("aria-disabled", "true");
      } else {
        btn.style.opacity = "";
        btn.style.filter = "";
        btn.removeAttribute("aria-disabled");
      }
    });
    if (selectedTable && needed && selectedTable.capacity < needed) {
      if (mesaError) mesaError.textContent = `La mesa ${selectedTable.id} solo tiene capacidad para ${selectedTable.capacity} persona${selectedTable.capacity !== 1 ? "s" : ""}. Selecciona otra mesa.`;
      clearSelection();
    } else if (mesaError) {
      mesaError.textContent = "";
    }
  }

  if (personasSelect) personasSelect.addEventListener("change", syncGuestsFilter);

  // ============================================================
  // 7. FORMULARIO DE RESERVAS + VALIDACIÓN
  // ============================================================
  const bookingForm = document.getElementById("bookingForm");
  const reserveLayout = document.getElementById("reserveLayout") || document.querySelector(".reserve-layout");
  const confirmation = document.getElementById("booking-confirmation");
  const btnNuevaReserva = document.getElementById("btnNuevaReserva");

  const dateInput = document.getElementById("bkDate");
  if (dateInput) {
    const today = new Date();
    today.setMinutes(today.getMinutes() - today.getTimezoneOffset());
    dateInput.setAttribute("min", today.toISOString().slice(0, 10));
  }

  const fields = {
    bkDate: { id: "bkDate", errorId: "error-bkDate" },
    bkTime: { id: "bkTime", errorId: "error-bkTime" },
    bkGuests: { id: "personas-select", errorId: "error-personas" },
    bkName: { id: "bkName", errorId: "error-bkName" },
    bkPhone: { id: "bkPhone", errorId: "error-bkPhone" },
    bkEmail: { id: "bkEmail", errorId: "error-bkEmail" },
    pago: { id: "pago", errorId: "error-pago" }
  };

  function todayISO() {
    const d = new Date();
    d.setMinutes(d.getMinutes() - d.getTimezoneOffset());
    return d.toISOString().slice(0, 10);
  }

  function setError(inputId, errorId, message) {
    const el = document.getElementById(inputId);
    const small = document.getElementById(errorId);
    if (small) small.textContent = message;
    if (el) el.classList.toggle("has-error", !!message);
    return !message;
  }

  function validateField(key) {
    const f = fields[key];
    if (!f) return true;
    const el = document.getElementById(f.id);
    let message = "";
    if (key === "bkDate") {
      if (!el.value) message = "Selecciona una fecha.";
      else if (el.value < todayISO()) message = "La fecha no puede estar en el pasado.";
    } else if (key === "bkTime") {
      if (!el.value) message = "Elige un turno.";
    } else if (key === "bkGuests") {
      if (!el.value) message = "Elige el número de personas.";
    } else if (key === "bkName") {
      if (el.value.trim().length < 2) message = "Escribe tu nombre completo.";
    } else if (key === "bkPhone") {
      const v = el.value.trim();
      if (v && !/^[+0-9 ()-]{6,18}$/.test(v)) message = "Teléfono no válido.";
    } else if (key === "bkEmail") {
      const v = el.value.trim();
      if (v && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v)) message = "Correo no válido.";
    } else if (key === "pago") {
      const radios = document.querySelectorAll('input[name="pago"]');
      const checked = Array.from(radios).some((r) => r.checked);
      if (!checked) message = "Elige un método de pago.";
    }
    return setError(f.id, f.errorId, message);
  }

  function validateMesa() {
    if (!selectedTable) {
      if (mesaError) mesaError.textContent = "Selecciona una mesa en el plano antes de continuar.";
      return false;
    }
    if (mesaError) mesaError.textContent = "";
    return true;
  }

  Object.keys(fields).forEach((key) => {
    const el = document.getElementById(fields[key].id);
    if (!el) return;
    ["input", "change", "blur"].forEach((evt) => {
      el.addEventListener(evt, () => validateField(key));
    });
  });

  document.querySelectorAll('input[name="pago"]').forEach((radio) => {
    radio.addEventListener("change", () => {
      document.querySelectorAll(".pay-option").forEach((label) => label.classList.remove("is-selected"));
      if (radio.checked) {
        const label = radio.closest(".pay-option");
        if (label) label.classList.add("is-selected");
      }
      validateField("pago");
    });
  });

  if (bookingForm) {
    bookingForm.addEventListener("submit", (e) => {
      e.preventDefault();
      let valid = true;
      Object.keys(fields).forEach((key) => { if (!validateField(key)) valid = false; });
      if (!validateMesa()) valid = false;
      if (!valid) return;

      const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
      let code = "FA-";
      for (let i = 0; i < 4; i++) code += alphabet.charAt(Math.floor(Math.random() * alphabet.length));

      const resCode = document.getElementById("resCode");
      const resMesa = document.getElementById("resMesa");
      const resZona = document.getElementById("resZona");
      const resCapacidad = document.getElementById("resCapacidad");
      const resFecha = document.getElementById("resFecha");
      const resHora = document.getElementById("resHora");
      const resPersonas = document.getElementById("resPersonas");
      const resOcasion = document.getElementById("resOcasion");
      const resPago = document.getElementById("resPago");
      const resNombre = document.getElementById("resNombre");
      const resTelefono = document.getElementById("resTelefono");
      const resCorreo = document.getElementById("resCorreo");

      if (resCode) resCode.textContent = code;
      if (resMesa) resMesa.textContent = inputMesaId ? inputMesaId.value : "—";
      if (resZona) resZona.textContent = inputMesaZona ? inputMesaZona.value : "—";
      if (resCapacidad) resCapacidad.textContent = inputMesaCap ? inputMesaCap.value : "—";
      if (resFecha) resFecha.textContent = dateInput ? dateInput.value : "—";
      if (resHora) resHora.textContent = document.getElementById("bkTime") ? document.getElementById("bkTime").value : "—";
      if (resPersonas) resPersonas.textContent = personasSelect ? personasSelect.value : "—";
      if (resOcasion) {
        const occ = document.getElementById("bkOccasion");
        resOcasion.textContent = occ ? occ.value : "—";
      }
      if (resPago) {
        const pay = document.querySelector('input[name="pago"]:checked');
        resPago.textContent = pay ? pay.value : "—";
      }
      if (resNombre) resNombre.textContent = document.getElementById("bkName") ? document.getElementById("bkName").value.trim() : "—";
      if (resTelefono) resTelefono.textContent = document.getElementById("bkPhone") ? document.getElementById("bkPhone").value.trim() : "—";
      if (resCorreo) resCorreo.textContent = document.getElementById("bkEmail") ? document.getElementById("bkEmail").value.trim() : "—";

      if (reserveLayout) reserveLayout.hidden = true;
      if (confirmation) confirmation.hidden = false;
    });
  }

  if (btnNuevaReserva) {
    btnNuevaReserva.addEventListener("click", () => {
      if (confirmation) confirmation.hidden = true;
      if (reserveLayout) reserveLayout.hidden = false;
      if (bookingForm) bookingForm.reset();
      clearSelection();
      document.querySelectorAll(".field__error").forEach((e) => { e.textContent = ""; });
      document.querySelectorAll(".has-error").forEach((e) => { e.classList.remove("has-error"); });
      document.querySelectorAll(".pay-option.is-selected").forEach((e) => { e.classList.remove("is-selected"); });
    });
  }

  // ============================================================
  // 8. GALERÍA + LIGHTBOX
  // ============================================================
  const galleryItems = Array.from(document.querySelectorAll(".gallery__item"));
  const lightbox = document.getElementById("lightbox");
  const lightboxImg = document.getElementById("lightboxImg");
  const lightboxCaption = document.getElementById("lightboxCaption");
  const lightboxClose = document.getElementById("lightboxClose");
  const lightboxPrev = document.getElementById("lightboxPrev");
  const lightboxNext = document.getElementById("lightboxNext");
  let lightboxIndex = 0;
  let lightboxReturnFocus = null;

  if (lightbox && galleryItems.length) {
    function renderLightbox() {
      const item = galleryItems[lightboxIndex];
      const img = item.querySelector("img");
      lightboxImg.src = img.src;
      lightboxImg.alt = img.alt;
      lightboxCaption.textContent = item.getAttribute("data-caption") || "";
    }
    function openLightbox(index) {
      lightboxIndex = index;
      lightboxReturnFocus = galleryItems[index];
      renderLightbox();
      lightbox.hidden = false;
      document.body.style.overflow = "hidden";
      requestAnimationFrame(() => {
        lightbox.classList.add("is-open");
        if (lightboxClose) lightboxClose.focus();
      });
    }
    function closeLightbox() {
      lightbox.classList.remove("is-open");
      document.body.style.overflow = "";
      setTimeout(() => {
        if (!lightbox.classList.contains("is-open")) lightbox.hidden = true;
      }, 380);
      if (lightboxReturnFocus && lightboxReturnFocus.focus) {
        lightboxReturnFocus.focus();
        lightboxReturnFocus = null;
      }
    }
    function step(delta) {
      lightboxIndex = (lightboxIndex + delta + galleryItems.length) % galleryItems.length;
      renderLightbox();
    }
    galleryItems.forEach((item, index) => {
      item.tabIndex = 0;
      item.setAttribute("role", "button");
      const caption = item.getAttribute("data-caption");
      if (caption) item.setAttribute("aria-label", `Ampliar imagen: ${caption}`);
      item.addEventListener("click", () => openLightbox(index));
      item.addEventListener("keydown", (e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          openLightbox(index);
        }
      });
    });
    if (lightboxClose) lightboxClose.addEventListener("click", closeLightbox);
    if (lightboxPrev) lightboxPrev.addEventListener("click", () => step(-1));
    if (lightboxNext) lightboxNext.addEventListener("click", () => step(1));
    lightbox.addEventListener("click", (e) => { if (e.target === lightbox) closeLightbox(); });
    document.addEventListener("keydown", (e) => {
      if (!lightbox.classList.contains("is-open")) return;
      if (e.key === "Escape") closeLightbox();
      if (e.key === "ArrowLeft") step(-1);
      if (e.key === "ArrowRight") step(1);
    });
  }

  // ============================================================
  // 9. GSAP + SCROLLTRIGGER (animaciones sutiles)
  // ============================================================
  if (window.gsap && window.ScrollTrigger && !reduceMotion) {
    window.gsap.registerPlugin(window.ScrollTrigger);

    // Reveals de texto e imagen
    gsap.utils.toArray(".reveal").forEach((el) => {
      gsap.fromTo(
        el,
        { y: 22, opacity: 0 },
        {
          y: 0,
          opacity: 1,
          duration: 0.6,
          ease: "power2.out",
          scrollTrigger: { trigger: el, start: "top 88%", once: true }
        }
      );
    });

    // Clip-path suave en imágenes editoriales
    gsap.utils.toArray("[data-clip]").forEach((el) => {
      gsap.fromTo(
        el,
        { clipPath: "inset(0 100% 0 0)" },
        {
          clipPath: "inset(0 0 0 0)",
          duration: 0.8,
          ease: "power2.out",
          scrollTrigger: { trigger: el, start: "top 86%", once: true }
        }
      );
    });

    // Parallax muy sutil en hero y spread
    gsap.utils.toArray(".hero__img").forEach((el) => {
      gsap.to(el, {
        yPercent: -6,
        ease: "none",
        scrollTrigger: { trigger: ".hero", start: "top bottom", end: "bottom top", scrub: true }
      });
    });
    gsap.utils.toArray(".parallax").forEach((el) => {
      const speed = parseFloat(el.getAttribute("data-speed")) || 0.05;
      gsap.to(el, {
        yPercent: -speed * 40,
        ease: "none",
        scrollTrigger: { trigger: el, start: "top bottom", end: "bottom top", scrub: true }
      });
    });

    // Líneas divisorias: scaleX 0 → 1
    gsap.utils.toArray(".section__head .eyebrow::after").forEach(() => {
      // Pseudo-elementos no se animan directamente; se omite intencionalmente
    });
  }

  // ============================================================
  // 10. NAVEGACIÓN MÓVIL + LINKS SUAVES
  // ============================================================
  const navToggle = document.getElementById("navToggle");
  const navMenu = document.getElementById("nav-menu");

  function closeMenu() {
    if (navMenu) navMenu.classList.remove("is-open");
    if (navToggle) navToggle.setAttribute("aria-expanded", "false");
  }

  if (navToggle && navMenu) {
    navToggle.addEventListener("click", () => {
      const isOpen = navMenu.classList.toggle("is-open");
      navToggle.setAttribute("aria-expanded", isOpen ? "true" : "false");
    });
    navMenu.querySelectorAll("a").forEach((link) => {
      link.addEventListener("click", closeMenu);
    });
    document.addEventListener("click", (e) => {
      if (!navMenu.contains(e.target) && !navToggle.contains(e.target)) closeMenu();
    });
  }

  document.querySelectorAll('a[href^="#"]').forEach((anchor) => {
    anchor.addEventListener("click", (e) => {
      const href = anchor.getAttribute("href");
      if (href && href.length > 1) {
        const target = document.querySelector(href);
        if (target) {
          e.preventDefault();
          target.scrollIntoView({ behavior: "smooth", block: "start" });
        }
      }
    });
  });

  // ============================================================
  // 11. INICIALIZAR
  // ============================================================
  renderTables();
  syncGuestsFilter();
  const yearEl = document.getElementById("year");
  if (yearEl) yearEl.textContent = new Date().getFullYear();
})();
