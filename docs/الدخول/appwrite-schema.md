# مخطط Appwrite الجاهز للصق/التنفيذ في الكونسول

قاعدة بيانات واحدة (الخطة المجانية: قاعدة واحدة/مشروع): الاسم `Rahhal World`،
والمعرّف (Database ID) يُضبط يدوياً عند الإنشاء إلى `rahhal_world` إن سمح
الكونسول، وإلا يُنسخ المعرّف المولّد إلى config.

## الجداول والأعمدة

### comments
| العمود | النوع | الحجم/القيود | إلزامي |
|---|---|---|---|
| placeKey | varchar | 80 | نعم |
| userId | varchar | 36 | نعم |
| displayName | varchar | 60 | نعم |
| body | varchar | 600 | نعم |

فهارس: `placeKey` (key)، و`userId` (key).
الصلاحيات (Table permissions): `read` لأي شخص (Any)، `create` للمستخدمين (Users).
تفعيل **Row security**. (التعديل/الحذف يأتي من صلاحية الصف للمالك فقط.)

### ratings
| placeKey | varchar 80 | نعم |
| userId | varchar 36 | نعم |
| value | integer، min=1، max=5 | نعم |

فهارس: placeKey، userId. الصلاحيات: read=Any، create=Users. Row security مفعّل.

### hearts
| placeKey | varchar 80 | نعم |
| userId | varchar 36 | نعم |

فهارس: placeKey، userId. الصلاحيات: read=Any، create=Users. Row security مفعّل.

### reports
| placeKey | varchar 80 | نعم |
| commentId | varchar 36 | نعم |
| userId | varchar 36 | نعم |
| reason | varchar 200 | لا |

فهارس: commentId. الصلاحيات: create=Users فقط (لا قراءة عامة؛ الإشراف من
الكونسول). Row security مفعّل.

### visits
| placeKey | varchar 80 | نعم |

فهرس: placeKey. الصلاحيات: read=Any، create=Any (الزوار دون حساب).
Row security مفعّل. لا update/delete لأي دور.

## ملاحظات أمان صريحة
- الصلاحيات هي خط الدفاع: لا يستطيع مستخدم حذف/تعديل تعليق غيره لأن
  update/delete ممنوحة على الصف لمالكه فقط، ولا توجد على مستوى الجدول.
- قيد معروف بلا خادم وسيط: حقلا `userId`/`displayName` داخل الصف يكتبها
  العميل، فيستطيع مستخدم مسجّل تقنياً كتابة اسم عرض مضلّل في تعليقه هو
  (لا يستطيع انتحال صلاحيات غيره). التخفيف: الإبلاغ + حذف المشرف من
  الكونسول. الحل الكامل لاحقاً: Appwrite Function عند إنشاء صف تتحقق من
  الجلسة وتصحح الحقلين (الخطة المجانية تسمح بدالتين).
- عدّاد الزيارات صفوف أحداث: لا رقم قابل للتعديل، لكن طلبات مباشرة
  متكررة قد تضخّمه؛ حدود معدل Appwrite تخفف ولا تمنع تماماً.
- متوسط التقييم يُحسب من أحدث 100 تقييم للمكان (حد الاستعلام)؛ عند تجاوز
  ذلك يلزم تجميع خادمي لاحقاً.

### profiles (ملف المشترك الخاص — خانة «المشتركين» لاسامه وحده)
| userId | varchar 36 | نعم |
| displayName | varchar 60 | لا |
| email | varchar 120 | لا |
| phone | varchar 20 | لا |
| country | varchar 2 | لا |
| region | varchar 80 | لا |
| notifConsent | boolean | نعم |
| lastSeen | datetime | لا |

معرّف الصف = userId نفسه. فهارس: country، region، lastSeen.
الصلاحيات: create=Users فقط، **لا قراءة على مستوى الجدول لأي دور**،
Row security مفعّل وصلاحية الصف read/update/delete لصاحبه فقط.
قراءة كل الصفوف لاسامه وحده عبر الدالة الخادمية (`admin-function.js`)
بمفتاح داخل بيئتها، بعد تحققها من بريده بجلسة JWT.

### inbox (إشعارات تسويقية لحساب واحد)
| userId | varchar 36 | نعم |
| title | varchar 80 | نعم |
| body | varchar 300 | لا |
| url | varchar 300 | لا |
| read | boolean | نعم |

فهرس: userId. الصلاحيات: **لا create/read على مستوى الجدول لأي عميل**؛
الدالة الخادمية وحدها تكتب، وصلاحية الصف read/update لصاحبه فقط،
فلا يرى أي مشترك رسائل غيره.
