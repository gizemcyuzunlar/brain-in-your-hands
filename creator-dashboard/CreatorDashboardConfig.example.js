// Creator Dashboard ayarları (şablon).
// Kopyasını Scriptable klasörüne "CreatorDashboardConfig.js" adıyla kaydet.
// BURAYA ANAHTAR/ŞİFRE YAZMA: Notion anahtarı iPhone Anahtar Zinciri'nde saklanır.

module.exports = {
  account: "@hesap_adin",
  timezone: "Europe/Istanbul",

  followerGoal: 50000,
  weeklyTargets: { reels: 4, carousel: 1 },

  notion: {
    // İçerik veritabanının "data source" kimliği (veritabanı kimliğiyle aynı değildir).
    contentDataSourceId: "",
    // Takipçi hedefinin durduğu sayfa. Günlük özet kod bloğu da bu sayfadan okunur.
    goalPageId: "",
    // Notion'daki alan adları. Notion'da bir alanın adını değiştirirsen burada da değiştir.
    properties: {
      title: "Başlık",
      stage: "Aşama",
      format: "Format",
      planned: "Yayın planı",
      published: "Yayın tarihi",
      dataDate: "Veri tarihi",
      views: "Görüntülenme",
      saves: "Kaydetme",
      shares: "Paylaşım",
      goalCurrent: "Şu an",
    },
    publishedStage: "Yayınlandı",
    reelsFormat: "Reels",
    carouselFormat: "Carousel",
  },

  // "Son dönemin en iyisi" sırayla bu gün aralıklarında aranır.
  bestContentWindows: [30, 90],
  // views | saves | shares
  bestContentMetric: "views",

  // Veri bu kadar günden eskiyse "Eski veri" olarak işaretlenir.
  staleAfterDays: 2,
  // İki ağ isteği arasındaki en kısa süre (dakika, en az 15). iOS daha geç yenileyebilir.
  refreshMinutes: 60,

  // Dokununca açılacak adresler. Boş bırakılan alan dokunulabilir olmaz.
  links: {
    performance: "",
    calendar: "",
    goal: "",
    analytics: "https://app.metricool.com",
  },
};
