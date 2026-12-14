/* إعدادات رحّال العالم
   Supabase: اترك url و anonKey فارغين حتى يُنشأ مشروع Supabase مستقل لهذا التطبيق.
   طالما هما فارغان: تسجيل الدخول غير مفعّل، والتقييمات والتعليقات محلية على الجهاز فقط.
   عند الربط لاحقاً ضع Project URL والمفتاح العام (anon/publishable) هنا فقط،
   ولا تضع أبداً مفتاح service_role في الواجهة. */
window.RAHHAL_CONFIG = {
  appName: "رحّال العالم",
  appNameEn: "Rahhal World",
  version: "1.0.1",
  supabase: {
    url: "",
    anonKey: ""
  }
};
