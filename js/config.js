/* رحّال العالم — إعدادات عامة. قيم Appwrite هنا عامة بطبيعتها (تظهر في
   كود العميل) وليست أسراراً؛ الأمان في صلاحيات الجداول/الصفوف.
   لا تضع API Key أبداً. المشروع أُنشئ 2026-12-14 وربط في v1.1.1. */
window.RAHHAL_CONFIG = {
  appName: "رحّال العالم",
  appNameEn: "Rahhal World",
  version: "1.4.0",
  /* دخول واتساب: يُفعّل فقط بعد إنشاء رقم أعمال وقالب مصادقة
     وضبط endpoint خادمي (Appwrite Function) يخفي المفاتيح.
     لا تضع أي مفتاح واتساب هنا. انظر docs/الدخول/واتساب-OTP.md */
  whatsapp: { enabled: false, endpoint: "" },
  appwrite: {
    endpoint: "https://fra.cloud.appwrite.io/v1",
    projectId: "6b1fb727003c2a798840",
    databaseId: "rahhal_world",
    tables: {
      comments: "comments",
      ratings: "ratings",
      hearts: "hearts",
      reports: "reports",
      visits: "visits"
    }
  }
};
