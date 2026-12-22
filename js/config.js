/* رحّال العالم — إعدادات عامة. قيم Appwrite هنا عامة بطبيعتها (تظهر في
   كود العميل) وليست أسراراً؛ الأمان في صلاحيات الجداول/الصفوف.
   لا تضع API Key أبداً. المشروع أُنشئ 2026-12-14 وربط في v1.1.1. */
window.RAHHAL_CONFIG = {
  appName: "رحّال العالم",
  appNameEn: "Rahhal World",
  version: "1.6.1",
  /* دخول واتساب: يُفعّل فقط بعد إنشاء رقم أعمال وقالب مصادقة
     وضبط endpoint خادمي (Appwrite Function) يخفي المفاتيح.
     لا تضع أي مفتاح واتساب هنا. انظر docs/الدخول/واتساب-OTP.md */
  whatsapp: { enabled: false, endpoint: "" },
  /* خانة «المشتركين» في لوحة المسؤول فقط: البريد الوحيد المسموح له برؤيتها.
     هذا فحص واجهة فقط؛ الحماية الحقيقية أن الدالة الخادمية (adminApi)
     تعيد التحقق من جلسة هذا البريد قبل إرجاع أي حساب، ولا توجد أي
     بيانات مشتركين في ملفات التطبيق العامة. */
  ownerEmail: "osama.t.alosaimi@gmail.com",
  /* دالة Appwrite الخادمية للمشتركين والحملات: تُفعّل بعد إنشائها في
     الكونسول ووضع مفتاح API داخل بيئتها هي فقط (لا هنا أبداً).
     فارغة = قسم المشتركين يعرض حالة «بانتظار التفعيل» بصدق. */
  adminApi: { endpoint: "https://rahhal-admin.fra.appwrite.run/" },
  appwrite: {
    endpoint: "https://fra.cloud.appwrite.io/v1",
    projectId: "6b1fb727003c2a798840",
    databaseId: "rahhal_world",
    tables: {
      comments: "comments",
      ratings: "ratings",
      hearts: "hearts",
      reports: "reports",
      visits: "visits",
      profiles: "profiles",
      inbox: "inbox",
      adRequests: "ad_requests",
      helpMessages: "help_messages"
    }
  }
};
