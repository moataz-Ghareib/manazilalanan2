/* Manazil Al Anan — project 117 site. Plain JS, no dependencies. Data comes from data.js. */
(() => {
  "use strict";

  const P = window.P117 || { units: {}, whatsapp: "966530970370" };
  const UNITS = P.units;
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const $ = (s, root = document) => root.querySelector(s);
  const $$ = (s, root = document) => [...root.querySelectorAll(s)];
  const fmt = (n) => Math.round(n).toLocaleString("en-US");
  const waUrl = (text) => `https://wa.me/${P.whatsapp}?text=${encodeURIComponent(text)}`;
  const unitMsg = (u) => `السلام عليكم، أرغب في حجز معاينة لـ ${u.name} في مشروع 117 بحي الروضة.`;

  /* ----------------------------------------------- header, progress, menu */
  const header = $("[data-header]");
  const progress = $("[data-progress]");
  const menuBtn = $("[data-menu-toggle]");
  const menu = $("[data-menu]");
  let lastY = window.scrollY;
  let menuOpen = false;

  const onScroll = () => {
    const y = window.scrollY;
    if (header) {
      header.toggleAttribute("data-solid", y > 40);
      if (!menuOpen) header.toggleAttribute("data-hidden", y > 400 && y > lastY + 2);
      if (y < lastY - 2) header.removeAttribute("data-hidden");
    }
    if (progress) {
      const max = document.documentElement.scrollHeight - window.innerHeight;
      progress.style.setProperty("--p", max > 0 ? String(y / max) : "0");
    }
    lastY = y;
  };
  onScroll();
  window.addEventListener("scroll", onScroll, { passive: true });

  if (menuBtn && menu) {
    const legacy = !menu.classList.contains("mobile-menu");
    const setOpen = (open) => {
      menuOpen = open;
      menuBtn.setAttribute("aria-expanded", String(open));
      menu.toggleAttribute("data-open", open);
      if (legacy) menu.hidden = !open;
      document.body.style.overflow = open ? "hidden" : "";
      if (open) header?.removeAttribute("data-hidden");
    };
    menuBtn.addEventListener("click", () => setOpen(!menuOpen));
    menu.addEventListener("click", (e) => e.target.closest("a") && setOpen(false));
    document.addEventListener("keydown", (e) => e.key === "Escape" && menuOpen && setOpen(false));
  }

  /* ------------------------------------------------------------- reveals */
  $$("[data-stagger]").forEach((list) => {
    [...list.children].forEach((child, i) => {
      if (!child.hasAttribute("data-reveal")) child.setAttribute("data-reveal", "");
      child.style.setProperty("--d", `${i * 90}ms`);
    });
  });

  const counters = new Set($$("[data-count]"));
  const countUp = (el) => {
    counters.delete(el);
    const target = Number(el.dataset.count);
    if (reduceMotion || !target) return;
    const start = performance.now();
    const dur = 1600;
    const tick = (t) => {
      const k = Math.min(1, (t - start) / dur);
      el.textContent = fmt(target * (1 - Math.pow(1 - k, 4)));
      if (k < 1) requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  };

  const targets = $$("[data-reveal], [data-lines], [data-draw], [data-count]");
  const show = (el) => {
    el.classList.add("is-in");
    if (el.hasAttribute("data-draw")) el.classList.add("is-drawn");
    if (counters.has(el)) countUp(el);
    $$("[data-count]", el).forEach((c) => counters.has(c) && countUp(c));
  };
  if ("IntersectionObserver" in window && !reduceMotion) {
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (e.isIntersecting) {
            show(e.target);
            io.unobserve(e.target);
          }
        }
      },
      { rootMargin: "0px 0px -12% 0px" },
    );
    targets.forEach((el) => io.observe(el));
  } else {
    targets.forEach((el) => {
      el.classList.add("is-in", "is-drawn");
    });
  }

  /* ------------------------------------------------------------ parallax */
  const layers = $$("[data-parallax]");
  if (layers.length && !reduceMotion) {
    let ticking = false;
    const update = () => {
      ticking = false;
      const vh = window.innerHeight;
      for (const el of layers) {
        const r = el.parentElement.getBoundingClientRect();
        if (r.bottom < -100 || r.top > vh + 100) continue;
        const offset = (r.top + r.height / 2 - vh / 2) * Number(el.dataset.parallax);
        el.style.transform = `translate3d(0, ${(-offset).toFixed(1)}px, 0) scale(1.08)`;
      }
    };
    window.addEventListener("scroll", () => !ticking && (ticking = requestAnimationFrame(update)), { passive: true });
    update();
  }

  /* ---------------------------------------------------------- hero video */
  const video = $("[data-hero-video]");
  const videoBtn = $("[data-video-toggle]");
  if (video) {
    const conn = navigator.connection;
    const skip = reduceMotion || (conn && (conn.saveData || /2g/.test(conn.effectiveType || "")));
    const start = () => {
      const tall = window.matchMedia("(max-aspect-ratio: 4/5)").matches;
      video.src = tall ? "/assets/video/hero-towers-tall.mp4" : "/assets/video/hero-towers-wide.mp4";
      video.play().then(() => videoBtn && (videoBtn.hidden = false), () => {});
    };
    if (!skip) {
      if (document.readyState === "complete") start();
      else window.addEventListener("load", start, { once: true });
    }
    videoBtn?.addEventListener("click", () => {
      const paused = video.paused;
      paused ? video.play() : video.pause();
      videoBtn.setAttribute("aria-pressed", String(!paused));
      videoBtn.setAttribute("aria-label", paused ? "إيقاف الفيديو" : "تشغيل الفيديو");
      $("[data-icon-pause]", videoBtn).hidden = !paused;
      $("[data-icon-play]", videoBtn).hidden = paused;
    });
    if ("IntersectionObserver" in window) {
      new IntersectionObserver(([e]) => {
        if (!video.src || videoBtn?.getAttribute("aria-pressed") === "true") return;
        e.isIntersecting ? video.play().catch(() => {}) : video.pause();
      }).observe(video);
    }
  }

  /* ---------------------------------------------------------- floor plan */
  const panel = $("[data-unit-panel]");
  const unitButtons = $$("[data-unit]");
  const levelTabs = $$("[data-level]");
  const levels = $$("[data-level-view]");

  const showLevel = (level) => {
    levelTabs.forEach((t) => t.setAttribute("aria-selected", String(t.dataset.level === level)));
    levels.forEach((v) => (v.hidden = v.dataset.levelView !== level));
  };
  const field = (name) => panel && $(`[data-f=${name}]`, panel);

  const selectUnit = (id, animate = true) => {
    const u = UNITS[id];
    if (!u || !panel) return;
    unitButtons.forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.unit === id)));
    showLevel(id === "R" ? "roof" : "floor");
    const fill = () => {
      field("name").textContent = u.name;
      field("price").textContent = `${fmt(u.price)} ر.س.`;
      field("area").textContent = u.area;
      field("rooms").textContent = u.rooms;
      field("baths").textContent = u.baths;
      field("entrances").textContent = u.entrances;
      field("extras").replaceChildren(
        ...u.extras.map((x) => {
          const li = document.createElement("li");
          li.className = "rounded-full border border-bone/15 px-3 py-1 text-xs text-bone/80";
          li.textContent = x;
          return li;
        }),
      );
      field("wa").href = waUrl(unitMsg(u));
      if (field("link")) field("link").href = u.url;
      panel.classList.remove("is-swapping");
    };
    if (animate && !reduceMotion) {
      panel.classList.add("is-swapping");
      setTimeout(fill, 220);
    } else fill();
  };

  unitButtons.forEach((b) => {
    b.addEventListener("click", () => selectUnit(b.dataset.unit));
    b.addEventListener("keydown", (e) => {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        selectUnit(b.dataset.unit);
      }
    });
  });
  levelTabs.forEach((t) => t.addEventListener("click", () => selectUnit(t.dataset.level === "roof" ? "R" : "A")));
  if (panel) selectUnit("A", false);

  /* -------------------------------------------------------- WhatsApp links */
  $$("[data-wa-unit]").forEach((a) => {
    const u = UNITS[a.dataset.waUnit];
    if (u) a.href = waUrl(unitMsg(u));
  });
  $$("[data-wa-general]").forEach((a) => {
    a.href = waUrl("السلام عليكم، أرغب في معرفة تفاصيل مشروع 117 بحي الروضة.");
  });

  /* ---------------------------------------------------------- calculator */
  $$("[data-calc]").forEach((calc) => {
    const unit = $("[name=unit]", calc);
    const years = $("[name=years]", calc);
    const rate = $("[name=rate]", calc);
    const out = (k) => $(`[data-out=${k}]`, calc);
    const link = $("[data-calc-wa]", calc);
    let shown = 0;
    let anim = 0;

    const paint = (range) => {
      const pct = ((range.value - range.min) / (range.max - range.min)) * 100;
      range.style.setProperty("--fill", `${pct}%`);
    };
    const update = () => {
      const price = Number(unit.selectedOptions[0].dataset.price);
      const n = Number(years.value) * 12;
      const r = Number(rate.value) / 100 / 12;
      const monthly = r ? (price * r) / (1 - Math.pow(1 + r, -n)) : price / n;
      out("years").textContent = `${years.value} سنة`;
      out("rate").textContent = `${Number(rate.value).toFixed(1)}%`;
      out("price").textContent = `${fmt(price)} ر.س.`;
      paint(years);
      paint(rate);
      const u = UNITS[unit.value];
      link.href = waUrl(
        `السلام عليكم، أرغب في معرفة خيارات التمويل لـ ${u.name} في مشروع 117 (${fmt(price)} ر.س.)، لمدة ${years.value} سنة.`,
      );
      cancelAnimationFrame(anim);
      const from = shown;
      const startT = performance.now();
      const step = (t) => {
        const k = reduceMotion ? 1 : Math.min(1, (t - startT) / 600);
        shown = from + (monthly - from) * (1 - Math.pow(1 - k, 3));
        out("monthly").textContent = fmt(shown);
        if (k < 1) anim = requestAnimationFrame(step);
      };
      anim = requestAnimationFrame(step);
    };
    [unit, years, rate].forEach((el) => el.addEventListener("input", update));
    update();
  });

  /* ------------------------------------------------------- booking form */
  const form = $("[data-booking]");
  if (form) {
    const preset = new URLSearchParams(location.search).get("unit");
    if (preset && UNITS[preset]) form.elements.unit.value = preset;
    const error = $("[data-error]", form);
    const showError = (msg, name) => {
      error.textContent = msg;
      error.hidden = false;
      form.elements[name]?.focus();
    };
    form.addEventListener("submit", (e) => {
      e.preventDefault();
      const d = new FormData(form);
      const name = String(d.get("name") || "").trim();
      const phone = String(d.get("phone") || "").replace(/[\s-]/g, "");
      const u = UNITS[String(d.get("unit"))];
      const finance = String(d.get("finance") || "");
      const time = String(d.get("time") || "").trim();
      if (name.length < 2) return showError("اكتب اسمك.", "name");
      if (!/^(\+?966|0)?5\d{8}$/.test(phone)) return showError("اكتب رقم جوال سعودي صحيح، مثل 05xxxxxxxx.", "phone");
      error.hidden = true;
      const lines = [
        "السلام عليكم، أرغب في الحجز في مشروع 117 بحي الروضة.",
        `الاسم: ${name}`,
        `الجوال: ${phone}`,
        u ? `الشقة: ${u.name} (${fmt(u.price)} ر.س.)` : "الشقة: لم أحدد بعد",
        finance && `طريقة الشراء: ${finance}`,
        time && `الوقت المناسب للمعاينة: ${time}`,
      ].filter(Boolean);
      window.open(waUrl(lines.join("\n")), "_blank", "noopener");
    });
  }

  const year = $("[data-year]");
  if (year) year.textContent = String(new Date().getFullYear());
})();
