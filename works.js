/* =====================================================================
   ESERLER: Siteye eser eklemek için yalnızca bu dosyayı düzenle.

   Yeni eser: WORKS dizisindeki bir { ... } bloğunu kopyala, değiştir,
   aralara virgül koymayı unutma. Sıralama dizideki sıradır; en üstteki
   eser galeride ilk görünür.

   ALANLAR
   title        Eserin adı. { tr: "...", en: "..." } ya da tek dil için "..."
   year         Yıl.
   category     Aşağıdaki CATEGORIES listesindeki bir id.
   type         "image"   → çizim / render
                "video"   → assets/videos içindeki .mp4 dosyası
                "youtube" → YouTube videosu
   src          Görsel veya video yolu ("./assets/images/resim.jpg").
                YouTube için video bağlantısı ya da video kimliği.
   cover        Galeride görünen kapak görseli. Video ve YouTube için gerekli.
                Çizimlerde isteğe bağlı: büyük dosyanın küçük kopyası verilebilir.
   size         İsteğe bağlı [genişlik, yükseklik]. Yazılırsa sayfa yüklenirken
                galeri yerinden oynamaz. Dikey YouTube videoları için yaz: [1080, 1920]
   tools        Kullanılan araçlar.
   description  Kısa açıklama. title gibi iki dilli veya tek dilli olabilir.
   ===================================================================== */

/* Filtre düğmeleri. Hiç eseri olmayan kategori sitede gösterilmez. */
const CATEGORIES = [
  { id: "2d", label: { tr: "2D Çizim", en: "2D Drawing" } },
  { id: "3d", label: { tr: "3D / Blender", en: "3D / Blender" } },
  { id: "animation", label: { tr: "Animasyon", en: "Animation" } },
];

/* Üst kısımdaki showreel. Yoksa tamamını şöyle yaz: const SHOWREEL = null; */
const SHOWREEL = {
  title: "Showreel",
  year: 2025,
  type: "video",
  src: "./assets/videos/showreel.mp4",
  cover: "./assets/images/showreel-kapak.svg",
  tools: ["Blender", "Krita"],
  description: {
    tr: "Örnek showreel. Kendi videonla değiştir.",
    en: "Sample showreel. Replace it with your own video.",
  },
};

const WORKS = [
  {
    title: { tr: "Sisli Dağlar", en: "Misty Mountains" },
    year: 2025,
    category: "2d",
    type: "image",
    src: "./assets/images/sisli-daglar.svg",
    size: [1600, 1000],
    tools: ["Krita"],
    description: {
      tr: "Örnek eser, yatay çizim. Katman katman açılan tonlarla derinlik çalışması.",
      en: "Sample work, landscape format. A depth study in gradually lighter layers.",
    },
  },
  {
    title: { tr: "Saksı", en: "Potted Plant" },
    year: 2024,
    category: "2d",
    type: "image",
    src: "./assets/images/saksi.svg",
    size: [1200, 1600],
    tools: ["Krita", "Photoshop"],
    description: {
      tr: "Örnek eser, dikey çizim. Sınırlı renk paletiyle natürmort.",
      en: "Sample work, portrait format. A still life with a limited palette.",
    },
  },
  {
    title: { tr: "İzometrik Şehir", en: "Isometric City" },
    year: 2025,
    category: "3d",
    type: "image",
    src: "./assets/images/izometrik-sehir.svg",
    size: [1200, 1200],
    tools: ["Blender"],
    description: {
      tr: "Örnek eser, kare render. Ortografik kamera ve düz renk malzemeler.",
      en: "Sample work, square render. Orthographic camera with flat materials.",
    },
  },
  {
    title: { tr: "Zıplayan Top", en: "Bouncing Ball" },
    year: 2024,
    category: "animation",
    type: "video",
    src: "./assets/videos/ziplayan-top.mp4",
    cover: "./assets/images/ziplayan-top-kapak.svg",
    size: [1280, 720],
    tools: ["Blender", "Grease Pencil"],
    description: {
      tr: "Örnek yerel video. Ezilme, esneme ve zamanlama alıştırması.",
      en: "Sample local video. A squash, stretch and timing exercise.",
    },
  },
  {
    title: { tr: "Küreler", en: "Spheres" },
    year: 2023,
    category: "3d",
    type: "image",
    src: "./assets/images/kureler.svg",
    size: [1080, 1350],
    tools: ["Blender", "Cycles"],
    description: {
      tr: "Örnek eser, dikey render. Işık ve malzeme çalışması.",
      en: "Sample work, portrait render. A light and material study.",
    },
  },
  {
    title: { tr: "Gece Şehri", en: "Night City" },
    year: 2024,
    category: "2d",
    type: "image",
    src: "./assets/images/gece-sehri.svg",
    size: [2100, 900],
    tools: ["Photoshop"],
    description: {
      tr: "Örnek eser, panoramik çizim. Animasyon arka planı denemesi.",
      en: "Sample work, panoramic format. A background painting for animation.",
    },
  },
  {
    title: { tr: "YouTube Örneği: Big Buck Bunny", en: "YouTube Sample: Big Buck Bunny" },
    year: 2008,
    category: "animation",
    type: "youtube",
    src: "https://www.youtube.com/watch?v=aqz-KE-bpKQ",
    cover: "./assets/images/youtube-kapak.svg",
    size: [1600, 900],
    tools: ["Blender"],
    description: {
      tr: "YouTube kartını denemek için konmuştur. Film Blender Foundation'a aittir; yayınlamadan önce kendi videonla değiştir.",
      en: "Included to test the YouTube card. The film belongs to the Blender Foundation; replace it with your own video before publishing.",
    },
  },
  {
    title: { tr: "Balık", en: "Fish" },
    year: 2023,
    category: "2d",
    type: "image",
    src: "./assets/images/balik.svg",
    size: [1300, 1000],
    tools: ["Krita"],
    description: {
      tr: "Örnek eser. Çocuk kitabı için karakter denemesi.",
      en: "Sample work. A character test for a children's book.",
    },
  },
];
