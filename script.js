"use strict";

/* Site mantığı. Eser eklemek için bu dosyaya dokunmaya gerek yok: works.js */

const TEXT = {
  tr: {
    all: "Tümü", prev: "Önceki eser", next: "Sonraki eser", close: "Kapat",
    play: "Oynat", onYouTube: "YouTube'da aç", missing: "Dosya bulunamadı: ",
    local: "YouTube oynatıcısı bilgisayardan açılan sayfada çalışmaz. Videoyu YouTube'da aç.",
    empty: "Henüz eser eklenmedi.",
  },
  en: {
    all: "All", prev: "Previous work", next: "Next work", close: "Close",
    play: "Play", onYouTube: "Open on YouTube", missing: "File not found: ",
    local: "The YouTube player does not run on a page opened from disk. Open the video on YouTube.",
    empty: "No works yet.",
  },
};

const $ = (id) => document.getElementById(id);
const grid = $("grid");
const filters = $("filters");
const lightbox = $("lightbox");
const stage = $("lb-stage");

let lang = "tr";
let category = "all";
let visible = [];  // galeride o an görünen eserler
let playlist = []; // tam ekranda gezilen eserler
let index = 0;
let firstRender = true;

/* ---------- Yardımcılar ---------- */

function el(tag, props = {}, ...children) {
  const node = Object.assign(document.createElement(tag), props);
  node.append(...children);
  return node;
}

// "metin" veya { tr, en } kabul eder
function t(value) {
  if (value && typeof value === "object") return value[lang] || value.tr || value.en || "";
  return value == null ? "" : String(value);
}

function playIcon() {
  const span = el("span", { className: "play" });
  span.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 3l16 9-16 9z"/></svg>';
  return span;
}

function ratioOf(work) {
  const [w, h] = work.size || [];
  return w > 0 && h > 0 ? w / h : work.type === "image" ? 1 : 16 / 9;
}

function youtubeId(src) {
  const match = String(src).match(/(?:[?&]v=|youtu\.be\/|\/embed\/|\/shorts\/|\/live\/)([\w-]{11})/);
  return match ? match[1] : String(src).trim();
}

/* ---------- Kartlar ---------- */

function makeCard(work, onOpen, lazy = true) {
  const card = el("button", { type: "button", className: "card" });
  card.style.setProperty("--r", ratioOf(work));

  const thumb = el("span", { className: "thumb" });
  const cover = work.cover || (work.type === "image" ? work.src : "");
  if (cover) {
    const img = el("img", { alt: "" });
    if (lazy) img.loading = "lazy"; // src'den önce ayarlanmalı
    img.decoding = "async";
    // Gerçek oran her zaman geçerli: size yanlış veya eksik olsa da kırpılmaz
    img.onload = () => {
      if (img.naturalWidth && img.naturalHeight) {
        card.style.setProperty("--r", img.naturalWidth / img.naturalHeight);
      }
    };
    img.onerror = () => img.replaceWith(el("span", { className: "missing" }, TEXT[lang].missing + cover));
    img.src = cover;
    thumb.append(img);
  }
  if (work.type !== "image") thumb.append(playIcon());

  const year = t(work.year);
  card.append(thumb, el("span", { className: "cap" }, el("span", {}, t(work.title)), el("span", {}, year)));
  card.setAttribute("aria-label",
    (work.type === "image" ? "" : TEXT[lang].play + ": ") + t(work.title) + (year ? ", " + year : ""));
  card.addEventListener("click", onOpen);
  return card;
}

function renderFilters() {
  const used = [...new Set(WORKS.map((work) => work.category))];
  const known = CATEGORIES.filter((c) => used.includes(c.id));
  // Listede tanımlı olmayan bir kategori yazıldıysa adıyla göster
  const extra = used.filter((id) => id && !CATEGORIES.some((c) => c.id === id)).map((id) => ({ id, label: id }));

  filters.replaceChildren(...[{ id: "all", label: TEXT[lang].all }, ...known, ...extra].map((c) => {
    const button = el("button", { type: "button" }, t(c.label));
    button.setAttribute("aria-pressed", String(c.id === category));
    button.addEventListener("click", () => {
      category = c.id;
      for (const other of filters.children) other.setAttribute("aria-pressed", String(other === button));
      renderGrid(true);
    });
    return button;
  }));
}

function renderGrid(animate) {
  visible = category === "all" ? [...WORKS] : WORKS.filter((work) => work.category === category);
  grid.replaceChildren(...visible.map((work, i) => makeCard(work, () => openLightbox(visible, i))));
  // Giriş animasyonu açılışta ve filtre değişince; dil değişince değil
  grid.classList.toggle("enter", animate);
  [...grid.children].forEach((card, i) => card.style.setProperty("--i", i));
  if (!visible.length) grid.append(el("p", { className: "notice" }, TEXT[lang].empty));
}

function renderShowreel() {
  const box = $("showreel");
  const reel = typeof SHOWREEL === "undefined" ? null : SHOWREEL;
  box.hidden = !reel;
  if (reel) box.replaceChildren(makeCard(reel, () => openLightbox([reel], 0), false));
}

/* ---------- Tam ekran görünüm ---------- */

// Videoyu gerçekten durdurur: öğeyi yalnızca gizlemek sesi kesmez
function clearStage() {
  for (const video of stage.querySelectorAll("video")) {
    video.pause();
    video.removeAttribute("src");
    video.load();
  }
  stage.replaceChildren(); // iframe kaldırılınca YouTube da susar
}

function makeMedia(work, autoplay) {
  const title = t(work.title);

  if (work.type === "video") {
    const video = el("video", { controls: true, playsInline: true, preload: "metadata", autoplay });
    if (work.cover) video.poster = work.cover;
    video.setAttribute("aria-label", title);
    video.onerror = () => {
      if (video.getAttribute("src")) video.replaceWith(el("p", { className: "notice" }, TEXT[lang].missing + work.src));
    };
    video.src = work.src;
    return video;
  }

  if (work.type === "youtube") {
    const id = youtubeId(work.src);
    // file:// ile açılan sayfada YouTube gömülü oynatıcıyı reddeder (hata 153)
    if (location.protocol === "file:") {
      const link = el("a", { href: "https://www.youtube.com/watch?v=" + id, target: "_blank", rel: "noopener" },
        playIcon(), TEXT[lang].local);
      const box = el("div", { className: "frame" });
      if (work.cover) box.append(el("img", { src: work.cover, alt: "" }));
      box.append(link);
      box.style.setProperty("--r", ratioOf(work));
      return box;
    }
    const frame = el("iframe", {
      className: "frame", title, allowFullscreen: true,
      allow: "autoplay; encrypted-media; picture-in-picture",
      referrerPolicy: "strict-origin-when-cross-origin",
      src: `https://www.youtube-nocookie.com/embed/${encodeURIComponent(id)}?rel=0&playsinline=1${autoplay ? "&autoplay=1" : ""}`,
    });
    frame.style.setProperty("--r", ratioOf(work));
    return frame;
  }

  const img = el("img", { alt: title });
  img.onerror = () => img.replaceWith(el("p", { className: "notice" }, TEXT[lang].missing + work.src));
  img.src = work.src;
  return img;
}

function show(i, autoplay = false) {
  index = (i + playlist.length) % playlist.length;
  const work = playlist[index];
  const hadFocus = stage.contains(document.activeElement);

  clearStage();
  stage.append(makeMedia(work, autoplay));

  $("lb-title").textContent = t(work.title);
  $("lb-meta").textContent = [t(work.year), (work.tools || []).join(", ")].filter(Boolean).join(" · ");
  $("lb-desc").textContent = t(work.description);
  $("lb-count").textContent = `${index + 1} / ${playlist.length}`;
  const link = $("lb-link");
  link.hidden = work.type !== "youtube";
  link.textContent = TEXT[lang].onYouTube;
  if (link.hidden) link.removeAttribute("href");
  else link.href = "https://www.youtube.com/watch?v=" + youtubeId(work.src);
  if (hadFocus) $("lb-title").focus();
}

function openLightbox(list, i) {
  playlist = list;
  document.querySelector(".lb-nav").hidden = list.length < 2;
  document.documentElement.classList.add("locked");
  lightbox.showModal();
  $("lb-title").focus();
  show(i, true);
}

const step = (delta) => { if (playlist.length > 1) show(index + delta); };

// Esc, kapat düğmesi ve dışarı tıklama hep buradan geçer
lightbox.addEventListener("close", () => {
  clearStage();
  document.documentElement.classList.remove("locked");
});

$("lb-close").addEventListener("click", () => lightbox.close());
$("lb-prev").addEventListener("click", () => step(-1));
$("lb-next").addEventListener("click", () => step(1));

let swiped = false;
lightbox.addEventListener("click", (event) => {
  if (swiped) { swiped = false; return; }
  if (event.target === lightbox || event.target === stage) lightbox.close();
});

lightbox.addEventListener("keydown", (event) => {
  if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
  if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
  event.preventDefault(); // odak videodayken sarma yerine eser değiştir
  event.stopPropagation();
  step(event.key === "ArrowRight" ? 1 : -1);
}, true);

// Odak YouTube oynatıcısında kalırsa ok ve Esc tuşları bize ulaşmaz.
// İmleç oynatıcının dışında hareket edince odağı geri al.
lightbox.addEventListener("mousemove", (event) => {
  const active = document.activeElement;
  if (active && active.tagName === "IFRAME" && event.target !== active) $("lb-title").focus();
});

// Dokunmatik ekranda görseli yana kaydırarak geçiş (video çubuğuna karışmaz)
let touch = null;
stage.addEventListener("touchstart", (event) => {
  swiped = false;
  const zoomed = window.visualViewport && window.visualViewport.scale > 1.05;
  touch = event.touches.length === 1 && !zoomed && event.target.tagName !== "VIDEO"
    ? { x: event.touches[0].clientX, y: event.touches[0].clientY } : null;
}, { passive: true });
stage.addEventListener("touchend", (event) => {
  if (!touch) return;
  const dx = event.changedTouches[0].clientX - touch.x;
  const dy = event.changedTouches[0].clientY - touch.y;
  touch = null;
  if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.5) {
    swiped = true;
    step(dx < 0 ? 1 : -1);
  }
}, { passive: true });

/* ---------- Dil ve başlangıç ---------- */

function setLang(next) {
  lang = next;
  document.documentElement.lang = next;
  for (const button of document.querySelectorAll("[data-set-lang]")) {
    button.setAttribute("aria-pressed", String(button.dataset.setLang === next));
  }
  for (const key of ["prev", "next", "close"]) $("lb-" + key).setAttribute("aria-label", TEXT[next][key]);
  if (typeof WORKS === "undefined" || typeof CATEGORIES === "undefined") {
    grid.replaceChildren(el("p", { className: "notice" },
      "works.js okunamadı. Büyük olasılıkla eksik bir virgül, tırnak veya parantez var; son eklediğin eseri kontrol et."));
    return;
  }
  renderShowreel();
  renderFilters();
  renderGrid(firstRender);
  firstRender = false;
}

for (const button of document.querySelectorAll("[data-set-lang]")) {
  button.addEventListener("click", () => {
    setLang(button.dataset.setLang);
    try { localStorage.setItem("lang", lang); } catch { /* depolama kapalıysa sorun değil */ }
  });
}

// Sayfa kayınca üst menü cam görünüme geçer
const header = document.querySelector(".top");
const updateHeader = () => header.classList.toggle("scrolled", window.scrollY > 8);
window.addEventListener("scroll", updateHeader, { passive: true });
updateHeader();

let saved = null;
try { saved = localStorage.getItem("lang"); } catch { /* aynı */ }
$("year").textContent = new Date().getFullYear();
setLang(saved === "en" ? "en" : "tr");

/* ---------- Tema ----------
   Renkler style.css içindeki [data-theme="..."] bloklarında. */

const themeButtons = [...document.querySelectorAll("[data-set-theme]")];

function setTheme(name) {
  const root = document.documentElement;
  root.dataset.theme = name;
  for (const button of themeButtons) {
    button.setAttribute("aria-pressed", String(button.dataset.setTheme === name));
  }
  // Mobil tarayıcının adres çubuğu da temaya uysun
  document.querySelector('meta[name="theme-color"]').content = getComputedStyle(root).getPropertyValue("--bg").trim();
}

for (const button of themeButtons) {
  button.addEventListener("click", () => {
    setTheme(button.dataset.setTheme);
    try { localStorage.setItem("theme", button.dataset.setTheme); } catch { /* depolama kapalıysa sorun değil */ }
  });
}

let savedTheme = null;
try { savedTheme = localStorage.getItem("theme"); } catch { /* aynı */ }
setTheme(themeButtons.some((button) => button.dataset.setTheme === savedTheme) ? savedTheme : "aurora");

/* ---------- Görsel efektler ----------
   Galeri ve lightbox'tan bağımsızdır; bu blok silinse de site çalışır. */
(() => {
  const root = document.documentElement;
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  const mouse = matchMedia("(hover: hover) and (pointer: fine)");

  // Kayan şerit: yarısı diğer yarısının aynısı olunca döngü kesintisiz görünür
  const strip = $("marquee");
  const items = [...strip.children];
  for (let copy = 1; copy < 8; copy++) {
    for (const item of items) {
      const clone = item.cloneNode(true);
      clone.setAttribute("aria-hidden", "true");
      strip.append(clone);
    }
  }
  strip.classList.add("run");

  // Işık parçacıkları: parlak nokta bir kez çizilir, sonra kopyalanır
  const canvas = $("dust");
  const ctx = canvas.getContext("2d");
  const makeSprites = () => ["--glow-a", "--glow-b", "--glow-c"].map((name) => {
    // Temanın rengini beyaza doğru aç: koyu tonlar da ışık gibi görünsün
    const rgb = getComputedStyle(root).getPropertyValue(name).trim().split(/\s+/)
      .map((v) => Math.round(Number(v) + (255 - v) * 0.35)).join(",");
    const sprite = el("canvas", { width: 32, height: 32 });
    const g = sprite.getContext("2d");
    const glow = g.createRadialGradient(16, 16, 0, 16, 16, 16);
    glow.addColorStop(0, "rgba(255,255,255,1)");
    glow.addColorStop(0.16, `rgba(${rgb},.85)`);
    glow.addColorStop(0.45, `rgba(${rgb},.18)`);
    glow.addColorStop(1, `rgba(${rgb},0)`);
    g.fillStyle = glow;
    g.fillRect(0, 0, 32, 32);
    return sprite;
  });
  let sprites = makeSprites();
  let theme = root.dataset.theme;
  const dust = Array.from({ length: mouse.matches ? 80 : 32 }, (_, i) => ({
    x: Math.random(), y: Math.random(),
    size: 6 + Math.random() ** 2 * 16,
    rise: 5 + Math.random() * 11, // piksel/saniye
    sway: 6 + Math.random() * 16,
    phase: Math.random() * 6.28,
    twinkle: 0.5 + Math.random() * 1.3,
    color: i % 3,
  }));
  let width = 0;
  let height = 0;

  function draw(time) {
    ctx.clearRect(0, 0, width, height);
    for (const p of dust) {
      ctx.globalAlpha = 0.5 + 0.42 * Math.sin(time * p.twinkle + p.phase);
      ctx.drawImage(sprites[p.color],
        p.x * width + Math.sin(time * 0.25 + p.phase) * p.sway - p.size / 2,
        p.y * (height + 40) - 20 - p.size / 2, p.size, p.size);
    }
  }

  function resize() {
    const scale = Math.min(devicePixelRatio || 1, 1.5);
    width = canvas.clientWidth;
    height = canvas.clientHeight;
    canvas.width = width * scale;
    canvas.height = height * scale;
    ctx.setTransform(scale, 0, 0, scale, 0, 0);
    draw(clock);
  }

  // Fareyi gecikmeyle izleyen hale
  const spot = $("spot");
  const target = { x: 0, y: 0 };
  const at = { x: 0, y: 0 };

  let clock = 0;
  let last = 0;
  let frame = 0;

  function tick(now) {
    const dt = Math.min((now - last) / 1000, 0.05);
    last = now;
    clock += dt;
    for (const p of dust) {
      p.y -= (p.rise * dt) / (height + 40);
      if (p.y < 0) { p.y += 1; p.x = Math.random(); }
    }
    draw(clock);
    const ease = 1 - Math.exp(-dt * 7);
    at.x += (target.x - at.x) * ease;
    at.y += (target.y - at.y) * ease;
    spot.style.transform = `translate3d(${at.x}px, ${at.y}px, 0)`;
    frame = requestAnimationFrame(tick);
  }

  // Lightbox açıkken ("locked") ve hareket azaltıldığında döngü tamamen durur
  function update() {
    const run = !reduced.matches && !root.classList.contains("locked");
    if (run && !frame) {
      last = performance.now();
      frame = requestAnimationFrame(tick);
    } else if (!run && frame) {
      cancelAnimationFrame(frame);
      frame = 0;
    }
  }

  window.addEventListener("resize", resize);
  new MutationObserver(() => {
    if (root.dataset.theme !== theme) {
      theme = root.dataset.theme;
      sprites = makeSprites();
      draw(clock); // döngü durmuşsa (hareketi azalt) da renk güncellensin
    }
    update();
  }).observe(root, { attributeFilter: ["class", "data-theme"] });
  reduced.addEventListener("change", update);
  resize();
  update();

  document.addEventListener("pointermove", (event) => {
    if (event.pointerType !== "mouse" || !mouse.matches || reduced.matches) return;
    target.x = event.clientX;
    target.y = event.clientY;
    if (!spot.classList.contains("on")) {
      Object.assign(at, target); // ilk harekette köşeden uçarak gelmesin
      spot.classList.add("on");
    }

    const card = event.target.closest(".card");
    if (!card) return;
    // Eğilen görsel değil, yerinde duran kart ölçülür; yoksa eğim titrer
    const box = card.getBoundingClientRect();
    const x = Math.min(Math.max((event.clientX - box.left) / box.width, 0), 1);
    const y = Math.min(Math.max((event.clientY - box.top) / card.firstElementChild.offsetHeight, 0), 1);
    const angle = Math.min(11, 5200 / box.width); // büyük kart daha az eğilir
    card.style.setProperty("--mx", x * 100 + "%");
    card.style.setProperty("--my", y * 100 + "%");
    card.style.setProperty("--rx", (0.5 - y) * 2 * angle + "deg");
    card.style.setProperty("--ry", (x - 0.5) * 2 * angle + "deg");
  }, { passive: true });
  root.addEventListener("pointerleave", () => spot.classList.remove("on"));
})();
