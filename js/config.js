/* تعديل js/config.js في رحّال العالم — يُستبدل قسم supabase بهذا القسم.
   كل القيم هنا عامة (تظهر في كود العميل بطبيعتها) وليست أسراراً.
   لا تضع API Key أبداً. اترك القيم فارغة حتى يكتمل إنشاء مشروع Appwrite
   واختبار رمز فعلي؛ طالما هي فارغة يبقى الدخول معطّلاً بصدق والتعليقات محلية. */
window.RAHHAL_CONFIG = {
  appName: "رحّال العالم",
  appNameEn: "Rahhal World",
  version: "1.1.0",
  appwrite: {
    endpoint: "",      /* مثال: https://fra.cloud.appwrite.io/v1  (من Settings في المشروع) */
    projectId: "",     /* Project ID من Settings — قيمة عامة */
    databaseId: "",    /* معرّف قاعدة البيانات كما أُنشئت، مثال: rahhal_world */
    tables: {
      comments: "comments",
      ratings: "ratings",
      hearts: "hearts",
      reports: "reports",
      visits: "visits"
    }
  }
};
