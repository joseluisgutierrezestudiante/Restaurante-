(function () {
  "use strict";

  // ---------- Constantes ----------
  const WHATSAPP_PHONE = "573000000000";
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const hasFinePointer = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
  const root = document.documentElement;
  root.classList.add("js");

  // ---------- Loader ----------
  const loader = document.getElementById("loader");
  if (loader) {
    document.body.style.overflow = "hidden";
    const loaderTimer = setTimeout(() => {
      loader.classList.add("is-hidden");
      document.body.style.overflow = "";
      setTimeout(() => {
        if (loader.parentNode) loader.parentNode.removeChild(loader);
      }, 700);
    }, 1400);
    window.addEventListener("load", () => clearTimeout(loaderTimer));
  }

  // ---------- Año ----------
  const yearEl = document.getElementById("year");
  if (yearEl) yearEl.textContent = new Date().getFullYear();

  // ---------- Tema Día / Noche ----------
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

  function getSavedTheme() {
    try { return localStorage.getItem("fa-theme"); } catch (e) { return null; }
  }

  function applyTheme(theme) {
    root.setAttribute("data-theme", theme);
    const isDay = theme === "day";
    themeLabel.textContent = isDay ? "Noche" : "Día";
    themeToggle.setAttribute("aria-pressed", isDay ? "true" : "false");
    themeToggle.setAttribute("aria-label", isDay ? "Cambiar a modo noche" : "Cambiar a modo día");

    const copy = HERO_COPY[theme];
    const heroEyebrow = document.getElementById("heroEyebrow");
    const heroSub = document.getElementById("heroSub");
    if (heroEyebrow) heroEyebrow.textContent = copy.eyebrow;
    if (heroSub) heroSub.textContent = copy.sub;

    const activeTab = document.querySelector(".tab.is-active");
    if (activeTab) {
      const cat = activeTab.getAttribute("data-category");
      if ((cat === "brunch" && !isDay) || (cat === "cocteleria" && isDay)) {
        const entradas = document.querySelector('.tab[data-category="entradas"]');
        if (entradas) entradas.click();
      }
    }
  }

  const savedTheme = getSavedTheme();
  const prefersDay = window.matchMedia("(prefers-color-scheme: light)").matches;
  applyTheme(savedTheme === "day" || (savedTheme === null && prefersDay) ? "day" : "night");

  if (themeToggle) {
    themeToggle.addEventListener("click", () => {
      const next = root.getAttribute("data-theme") === "night" ? "day" : "night";
      const commit = () => {
        applyTheme(next);
        try { localStorage.setItem("fa-theme", next); } catch (e) {}
      };
      if (document.startViewTransition && !reduceMotion) {
        document.startViewTransition(commit);
      } else {
        commit();
      }
    });
  }

  // ---------- Navbar ----------
  const navbar = document.getElementById("header");
  const navToggle = document.getElementById("navToggle");
  const navMenu = document.getElementById("nav");

  function onScroll() {
    if (navbar) navbar.classList.toggle("is-scrolled", window.scrollY > 30);
  }
  window.addEventListener("scroll", onScroll, { passive: true });
  onScroll();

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

  // ---------- WhatsApp flotante ----------
  const waFloat = document.getElementById("waFloat");
  if (waFloat && WHATSAPP_PHONE) {
    waFloat.setAttribute(
      "href",
      `https://wa.me/${WHATSAPP_PHONE}?text=${encodeURIComponent("Hola Fogón Artesano, me gustaría reservar una mesa.")}`
    );
  }

  // ---------- Menú: pestañas ----------
  function activateTab(category) {
    const tab = document.querySelector(`.tab[data-category="${category}"]`);
    if (!tab) return;

    document.querySelectorAll(".tab").forEach((t) => {
      t.classList.remove("is-active");
      t.setAttribute("aria-selected", "false");
      t.tabIndex = -1;
    });
    tab.classList.add("is-active");
    tab.setAttribute("aria-selected", "true");
    tab.tabIndex = 0;

    document.querySelectorAll(".menu-panel").forEach((panel) => {
      panel.classList.remove("is-active");
    });
    const target = document.getElementById(`panel-${category}`);
    if (target) {
      target.classList.add("is-active");
      target.querySelectorAll(".dish").forEach((dish, i) => {
        dish.style.transitionDelay = i * 60 + "ms";
        dish.classList.remove("is-filtered");
      });
    }
  }

  document.querySelectorAll(".tab").forEach((tab) => {
    tab.addEventListener("click", () => {
      if (!tab.classList.contains("is-active")) activateTab(tab.dataset.category);
    });
    tab.addEventListener("keydown", (e) => {
      const list = Array.from(document.querySelectorAll(".tab")).filter((t) => t.offsetParent !== null);
      const pos = list.indexOf(tab);
      if (pos < 0) return;
      let target = null;
      if (e.key === "ArrowRight" || e.key === "ArrowDown") target = list[(pos + 1) % list.length];
      else if (e.key === "ArrowLeft" || e.key === "ArrowUp") target = list[(pos - 1 + list.length) % list.length];
      else if (e.key === "Home") target = list[0];
      else if (e.key === "End") target = list[list.length - 1];
      if (target) {
        e.preventDefault();
        activateTab(target.dataset.category);
        target.focus();
      }
    });
  });

  // ---------- Filtros de alérgenos ----------
  const chips = Array.from(document.querySelectorAll(".diet__chips .chip, .chips .chip"));
  const allDishes = Array.from(document.querySelectorAll(".dish"));
  const dietReset = document.getElementById("dietReset");

  const FILTER_KEYS = { vegan: "vegan", gluten: "gluten", lactose: "lactose", keto: "keto" };

  function activeFilters() {
    return chips
      .filter((chip) => chip.classList.contains("is-active"))
      .map((chip) => FILTER_KEYS[chip.dataset.filter]);
  }

  function applyDietFilter() {
    const filters = activeFilters();
    allDishes.forEach((dish) => {
      const ok = filters.every((key) => dish.getAttribute(`data-${key}`) === "1");
      dish.classList.toggle("is-filtered", filters.length > 0 && !ok);
    });
  }

  chips.forEach((chip) => {
    chip.addEventListener("click", () => {
      chip.classList.toggle("is-active");
      chip.setAttribute("aria-pressed", chip.classList.contains("is-active") ? "true" : "false");
      applyDietFilter();
    });
  });

  if (dietReset) {
    dietReset.addEventListener("click", () => {
      chips.forEach((chip) => {
        chip.classList.remove("is-active");
        chip.setAttribute("aria-pressed", "false");
      });
      applyDietFilter();
    });
  }

  // ---------- Modo lectura de alérgenos ----------
  const readToggle = document.getElementById("readToggle");
  const menuSection = document.getElementById("menu");
  const READ_KEYS = ["gluten", "vegan"];

  function applyReadMode() {
    if (!readToggle || !menuSection) return;
    const on = readToggle.classList.contains("is-active");
    menuSection.classList.toggle("is-reading", on);
    readToggle.setAttribute("aria-pressed", on ? "true" : "false");
    allDishes.forEach((dish) => {
      const apt = READ_KEYS.some((k) => dish.getAttribute(`data-${k}`) === "1");
      dish.classList.toggle("is-apt", on && apt);
    });
  }

  if (readToggle) {
    readToggle.addEventListener("click", () => {
      readToggle.classList.toggle("is-active");
      applyReadMode();
    });
  }

  // ---------- Plano de mesas ----------
  const seats = Array.from(document.querySelectorAll(".seat"));
  const zoneRadios = document.querySelectorAll('input[name="zona"]');
  const pickZone = document.getElementById("pickZone");
  const pickTable = document.getElementById("pickTable");
  const summaryZone = document.getElementById("summaryZone");
  const summaryTable = document.getElementById("summaryTable");
  const bkZona = document.getElementById("bkZona");
  const bkMesa = document.getElementById("bkMesa");
  const bkGuests = document.getElementById("bkGuests");
  let selectedSeat = null;

  const ZONE_LABEL_MAP = {
    "Terraza": "Terraza",
    "Salón principal": "Salón Principal",
    "Barra del Chef": "Barra del Chef"
  };

  const ZONE_VALUE_MAP = {
    "TERRAZA": "Terraza",
    "SALÓN PRINCIPAL": "Salón principal",
    "BARRA DEL CHEF": "Barra del Chef"
  };

  function zoneLabelFor(value) {
    return ZONE_LABEL_MAP[value] || value;
  }

  function checkZone(value) {
    const radio = Array.from(zoneRadios).find((r) => r.value === value);
    if (radio) {
      radio.checked = true;
      radio.dispatchEvent(new Event("change", { bubbles: true }));
    }
  }

  function updateMesaPick(zone, label, capacity) {
    if (pickZone) pickZone.textContent = `Zona: ${zoneLabelFor(zone)}`;
    if (pickTable) pickTable.textContent = `Mesa: ${label}`;
    if (summaryZone) summaryZone.textContent = `Zona: ${zoneLabelFor(zone)}`;
    if (summaryTable) summaryTable.textContent = `Mesa: ${label}`;
    if (bkZona) bkZona.value = zone;
    if (bkMesa) bkMesa.value = label;
    if (bkGuests && capacity) bkGuests.value = capacity;
  }

  function selectSeat(seat) {
    seats.forEach((s) => s.classList.remove("is-selected"));
    seat.classList.add("is-selected");
    selectedSeat = seat;

    const zone = seat.getAttribute("data-zone");
    const label = seat.getAttribute("data-label") || "—";
    const capacity = seat.getAttribute("data-capacity");
    checkZone(zone);
    updateMesaPick(zone, label, capacity);
  }

  function clearSeat() {
    if (selectedSeat) selectedSeat.classList.remove("is-selected");
    selectedSeat = null;
    if (pickTable) pickTable.textContent = "Mesa: —";
    if (summaryTable) summaryTable.textContent = "Mesa: —";
    if (bkMesa) bkMesa.value = "";
  }

  seats.forEach((seat) => {
    const zoneGroup = seat.parentNode;
    const labelEl = zoneGroup.querySelector(".zone__label");
    const zoneName = labelEl ? labelEl.textContent.trim() : "";
    const within = Array.from(zoneGroup.querySelectorAll(".seat")).indexOf(seat) + 1;
    const prefix = { "TERRAZA": "Mesa", "SALÓN PRINCIPAL": "Mesa", "BARRA DEL CHEF": "Taburete" }[zoneName] || "Mesa";
    seat.setAttribute("data-label", `${prefix} ${within}`);
    seat.setAttribute("data-zone", ZONE_VALUE_MAP[zoneName] || zoneName);

    seat.addEventListener("click", (e) => {
      e.stopPropagation();
      if (seat.classList.contains("seat--busy")) return;
      selectSeat(seat);
    });
  });

  document.querySelectorAll(".zone").forEach((zone) => {
    zone.addEventListener("click", () => {
      const labelEl = zone.querySelector(".zone__label");
      const name = labelEl ? labelEl.textContent.trim() : "";
      const value = ZONE_VALUE_MAP[name];
      if (!value) return;
      clearSeat();
      checkZone(value);
      updateMesaPick(value, "—", "");
    });
  });

  if (bkGuests) {
    bkGuests.addEventListener("change", () => {
      if (selectedSeat) clearSeat();
    });
  }

  // ---------- Formulario de reservas ----------
  const bookingForm = document.getElementById("bookingForm");
  const bookingSuccess = document.getElementById("bookingSuccess");
  const resCodeEl = document.getElementById("resCode");
  const resPayEl = document.getElementById("resPay");
  const resOccEl = document.getElementById("resOcc");
  const bkOccasion = document.getElementById("bkOccasion");

  const inputs = {
    bkDate: document.getElementById("bkDate"),
    bkTime: document.getElementById("bkTime"),
    bkGuests: document.getElementById("bkGuests"),
    bkName: document.getElementById("bkName"),
    bkPhone: document.getElementById("bkPhone"),
    bkEmail: document.getElementById("bkEmail")
  };

  function todayISO() {
    const d = new Date();
    d.setMinutes(d.getMinutes() - d.getTimezoneOffset());
    return d.toISOString().slice(0, 10);
  }

  function fieldError(el, elId, message) {
    const small = document.querySelector(`.field__error[data-for="${elId}"]`);
    if (small) small.textContent = message;
    if (el) el.classList.toggle("has-error", !!message);
  }

  function validateField(key) {
    const el = inputs[key];
    let message = "";

    if (key === "bkDate") {
      if (!inputs.bkDate.value) message = "Selecciona una fecha.";
      else if (inputs.bkDate.value < todayISO()) message = "La fecha no puede estar en el pasado.";
    } else if (key === "bkTime") {
      if (!inputs.bkTime.value) message = "Elige una hora.";
    } else if (key === "bkGuests") {
      if (!inputs.bkGuests.value) message = "Elige el número de personas.";
    } else if (key === "bkName") {
      if (inputs.bkName.value.trim().length < 2) message = "Escribe tu nombre completo.";
    } else if (key === "bkPhone") {
      const v = inputs.bkPhone.value.trim();
      if (v && !/^[+0-9 ()-]{6,18}$/.test(v)) message = "Teléfono no válido.";
    } else if (key === "bkEmail") {
      const v = inputs.bkEmail.value.trim();
      if (v && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v)) message = "Correo no válido.";
    } else if (key === "zona") {
      const checked = Array.from(zoneRadios).some((r) => r.checked);
      if (!checked) message = "Elige una zona o mesa en el plano.";
    } else if (key === "pago") {
      const payRadios = document.querySelectorAll('input[name="pago"]');
      const payChecked = Array.from(payRadios).some((r) => r.checked);
      if (!payChecked) message = "Elige un método de pago.";
    }

    fieldError(el, key, message);
    return !message;
  }

  if (bookingForm) {
    Object.keys(inputs).forEach((key) => {
      const el = inputs[key];
      ["input", "change", "blur"].forEach((eventName) => {
        el.addEventListener(eventName, () => validateField(key));
      });
    });

    zoneRadios.forEach((radio) => {
      radio.addEventListener("change", () => validateField("zona"));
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

    bookingForm.addEventListener("submit", (e) => {
      e.preventDefault();
      const keys = ["bkDate", "bkTime", "bkGuests", "bkName", "bkPhone", "bkEmail", "zona", "pago"];
      let firstInvalid = null;
      keys.forEach((key) => {
        if (!validateField(key) && !firstInvalid) firstInvalid = key;
      });
      if (firstInvalid) {
        const focusEl = inputs[firstInvalid];
        if (focusEl && focusEl.focus) focusEl.focus();
        return;
      }

      const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
      let code = "FA-";
      for (let i = 0; i < 4; i++) {
        code += alphabet.charAt(Math.floor(Math.random() * alphabet.length));
      }
      if (resCodeEl) resCodeEl.textContent = code;

      const payRadios = document.querySelectorAll('input[name="pago"]');
      let payChosen = "";
      payRadios.forEach((r) => { if (r.checked) payChosen = r.value; });
      if (resPayEl) resPayEl.textContent = payChosen;
      if (resOccEl) resOccEl.textContent = (bkOccasion && bkOccasion.value) ? bkOccasion.value : "Sin ocasión especial";

      bookingForm.hidden = true;
      bookingSuccess.hidden = false;
      bookingSuccess.scrollIntoView({ behavior: reduceMotion ? "auto" : "smooth", block: "center" });
    });
  }

  // ---------- Galería + Lightbox ----------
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
    lightbox.addEventListener("click", (e) => {
      if (e.target === lightbox) closeLightbox();
    });
    document.addEventListener("keydown", (e) => {
      if (!lightbox.classList.contains("is-open")) return;
      if (e.key === "Escape") closeLightbox();
      if (e.key === "ArrowLeft") step(-1);
      if (e.key === "ArrowRight") step(1);
      if (e.key === "Tab") {
        const focusables = [lightboxClose, lightboxPrev, lightboxNext].filter((el) => el && el.offsetParent !== null);
        if (!focusables.length) return;
        const first = focusables[0];
        const last = focusables[focusables.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    });
  }

  // ---------- Cursor personalizado ----------
  const cursor = document.getElementById("cursor");
  const cursorLabel = document.getElementById("cursorLabel");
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
        const interactive = e.target.closest("a, button, .tab, .chip, .seat, input, select, .occasion-chip, .read-toggle, .pay-option");
        cursor.classList.toggle("is-explore", !!explore);
        cursor.classList.toggle("is-link", !!interactive && !explore);
        if (explore && cursorLabel) cursorLabel.textContent = "Explorar";
        else if (interactive && cursorLabel) cursorLabel.textContent = "Ver";
        else if (cursorLabel) cursorLabel.textContent = "Ver";
      },
      { passive: true }
    );

    function cursorLoop() {
      cursorPos.x += (cursorTarget.x - cursorPos.x) * 0.22;
      cursorPos.y += (cursorTarget.y - cursorPos.y) * 0.22;
      cursor.style.transform = `translate3d(${cursorPos.x}px, ${cursorPos.y}px, 0) translate(-50%, -50%)`;
      cursorRaf = requestAnimationFrame(cursorLoop);
    }
  }

  // ---------- Scroll reveal ----------
  const revealEls = Array.from(document.querySelectorAll(".reveal"));

  if (reduceMotion || !("IntersectionObserver" in window)) {
    revealEls.forEach((el) => el.classList.add("is-visible"));
  } else {
    const revealObserver = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add("is-visible");
            revealObserver.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.14, rootMargin: "0px 0px -60px 0px" }
    );
    revealEls.forEach((el) => revealObserver.observe(el));
  }

  // ---------- GSAP ScrollTrigger ----------
  if (window.gsap && window.ScrollTrigger && !reduceMotion) {
    window.gsap.registerPlugin(window.ScrollTrigger);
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

    const clipEls = Array.from(document.querySelectorAll("[data-clip]"));
    clipEls.forEach((el) => {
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
  }

  // ---------- Sonido ambiente (Web Audio, sin autoplay) ----------
  const audioToggle = document.getElementById("soundToggle");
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
        noise: null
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
    audioPlayer.master.gain.setTargetAtTime(0.06, ctx.currentTime, 0.6);

    audioToggle.setAttribute("aria-pressed", "true");
    audioToggle.setAttribute("aria-label", "Silenciar sonido ambiente");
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

    audioToggle.setAttribute("aria-pressed", "false");
    audioToggle.setAttribute("aria-label", "Activar sonido ambiente");
    if (soundLabel) soundLabel.textContent = "Sonido: off";
  }

  if (audioToggle) {
    audioToggle.addEventListener("click", () => {
      const isPlaying = audioToggle.getAttribute("aria-pressed") === "true";
      if (isPlaying) stopAmbient();
      else startAmbient();
    });
  }

  // ---------- Interacción navbar links suaves ----------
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
})();
