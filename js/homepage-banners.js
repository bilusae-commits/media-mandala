(function () {
  "use strict";
  const config = window.MANDALA_CONFIG || {};
  const api = String(config.SUPABASE_URL || "").replace(/\/$/, "");
  const key = config.SUPABASE_PUBLISHABLE_KEY || config.SUPABASE_ANON_KEY || "";
  const root = document.getElementById("mandalaPromoStrip");
  const track = document.getElementById("mandalaPromoTrack");
  const proxy = api + "/functions/v1/homepage-cover-image";
  if (!root || !track || !api || !key) {
    console.warn("Banner Beranda: konfigurasi atau elemen banner tidak ditemukan.");
    return;
  }

  let slides = [];
  let activeIndex = 0;
  let timer = null;
  let controls = null;

  function stopAutoplay() {
    if (timer !== null) { window.clearInterval(timer); timer = null; }
  }
  function showSlide(nextIndex) {
    if (!slides.length) return;
    activeIndex = (nextIndex + slides.length) % slides.length;
    track.querySelectorAll(".mandala-promo-slide").forEach((slide, index) => {
      const active = index === activeIndex;
      slide.classList.toggle("is-active", active);
      slide.setAttribute("aria-hidden", String(!active));
      slide.tabIndex = active ? 0 : -1;
    });
    if (controls) controls.querySelectorAll("[data-banner-dot]").forEach((dot, index) => {
      dot.setAttribute("aria-current", String(index === activeIndex));
    });
  }
  function startAutoplay() {
    stopAutoplay();
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const pointerInside = root.matches(":hover");
    const focusInside = root.contains(document.activeElement);
    if (slides.length > 1 && !document.hidden && !reducedMotion &&
        !pointerInside && !focusInside) {
      timer = window.setInterval(() => showSlide(activeIndex + 1), 5000);
    }
  }
  function safeLink(value) {
    const raw = String(value || "").trim();
    if (!raw) return "";
    try {
      const parsed = new URL(raw, window.location.href);
      return parsed.protocol === "https:" || parsed.protocol === "http:" ? parsed.href : "";
    } catch (_) { return ""; }
  }
  function createSlide(item, index) {
    const href = safeLink(item.target_url);
    const slide = document.createElement(href ? "a" : "div");
    slide.className = "mandala-promo-slide" + (index === 0 ? " is-active" : "");
    slide.setAttribute("aria-hidden", String(index !== 0));
    slide.tabIndex = index === 0 ? 0 : -1;
    if (href) {
      slide.href = href;
      if (new URL(href).origin !== window.location.origin) {
        slide.target = "_blank";
        slide.rel = "noopener noreferrer";
      }
      slide.setAttribute("aria-label", "Buka tautan banner " + (index + 1));
    }
    const image = document.createElement("img");
    image.src = proxy + "?url=" + encodeURIComponent(String(item.image_url || "").trim());
    image.alt = "Banner promosi Mandala " + (index + 1);
    image.loading = "eager";
    image.decoding = "async";
    image.draggable = false;
    image.addEventListener("error", () => {
      console.error("Gambar banner gagal dimuat:", image.src);
      slide.classList.add("image-error");
    }, { once: true });
    slide.appendChild(image);
    return slide;
  }
  function buildControls() {
    if (controls) controls.remove();
    controls = null;
    if (slides.length < 2) return;
    controls = document.createElement("div");
    controls.className = "homepage-banner-controls";
    const previous = document.createElement("button");
    previous.type = "button";
    previous.className = "mandala-promo-arrow is-prev";
    previous.setAttribute("aria-label", "Banner sebelumnya");
    previous.textContent = "‹";
    const next = document.createElement("button");
    next.type = "button";
    next.className = "mandala-promo-arrow is-next";
    next.setAttribute("aria-label", "Banner berikutnya");
    next.textContent = "›";
    const dots = document.createElement("div");
    dots.className = "homepage-banner-dots";
    slides.forEach((_, index) => {
      const dot = document.createElement("button");
      dot.type = "button";
      dot.dataset.bannerDot = String(index);
      dot.setAttribute("aria-label", "Tampilkan banner " + (index + 1));
      dot.addEventListener("click", () => { showSlide(index); startAutoplay(); });
      dots.appendChild(dot);
    });
    previous.addEventListener("click", () => { showSlide(activeIndex - 1); startAutoplay(); });
    next.addEventListener("click", () => { showSlide(activeIndex + 1); startAutoplay(); });
    controls.append(previous, dots, next);
    root.appendChild(controls);
  }
  function render() {
    track.replaceChildren();
    if (!slides.length) {
      root.classList.add("has-no-banners");
      if (controls) controls.remove();
      controls = null;
      stopAutoplay();
      return;
    }
    root.classList.remove("has-no-banners");
    slides.forEach((item, index) => track.appendChild(createSlide(item, index)));
    buildControls();
    showSlide(0);
    startAutoplay();
  }

  root.addEventListener("mouseenter", stopAutoplay);
  root.addEventListener("mouseleave", startAutoplay);
  root.addEventListener("focusin", stopAutoplay);
  root.addEventListener("focusout", startAutoplay);
  document.addEventListener("visibilitychange", () => document.hidden ? stopAutoplay() : startAutoplay());

  async function loadBanners() {
    try {
      const endpoint = api + "/rest/v1/homepage_banners?select=id,image_url,target_url,sort_order" +
        "&is_active=eq.true&order=sort_order.asc,created_at.asc";
      const response = await fetch(endpoint, {
        method: "GET",
        headers: { apikey: key, Accept: "application/json" },
        cache: "no-store"
      });
      if (!response.ok) throw new Error("Supabase mengembalikan HTTP " + response.status);
      const rows = await response.json();
      slides = (Array.isArray(rows) ? rows : []).filter(item =>
        /^https:\/\//i.test(String(item.image_url || "").trim())
      );
      render();
    } catch (error) {
      console.error("Banner Beranda gagal dimuat:", error);
      root.classList.add("banner-load-error");
      stopAutoplay();
    }
  }
  loadBanners();
})();