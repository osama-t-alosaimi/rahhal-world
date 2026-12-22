/* رحّال العالم — وحدة الدخول والتفاعل المشترك (Appwrite Cloud، خطة مجانية)
   ---------------------------------------------------------------------------
   ملف مستقل يُحمَّل بعد js/config.js وقبل js/app.js.
   لا يحتوي أي سر: endpoint وprojectId ومعرّفات الجداول قيم عامة،
   والأمان الحقيقي في صلاحيات الجداول/الصفوف داخل Appwrite.
   ممنوع وضع API Key هنا أبداً.

   حالات الصدق:
   - config فارغ  => enabled=false، ولا تُرسل أي طلبات، والواجهة تبقى محلية.
   - config ممتلئ => طلبات حقيقية فقط؛ أي فشل يرجع خطأً صريحاً للواجهة.
*/
(function () {
  "use strict";
  var CFG = (window.RAHHAL_CONFIG && window.RAHHAL_CONFIG.appwrite) || {};
  var enabled = !!(CFG.endpoint && CFG.projectId && CFG.databaseId);
  var TABLES = CFG.tables || {};
  var LS_FALLBACK = "rahhal-world:appwrite-fallback";
  var LS_VISIT = "rahhal-world:visit-day:";
  var listeners = [];
  var currentUser = null;
  var pending = null; /* {tokenId, email, expiresAt} أثناء انتظار الرمز */

  function emit() { listeners.forEach(function (fn) { try { fn(currentUser); } catch (e) {} }); }
  function onChange(fn) { listeners.push(fn); return function () { listeners = listeners.filter(function (f) { return f !== fn; }); }; }

  function headers() {
    var h = { "Content-Type": "application/json", "X-Appwrite-Project": CFG.projectId };
    try {
      var fb = localStorage.getItem(LS_FALLBACK);
      if (fb) h["X-Fallback-Cookies"] = fb;
    } catch (e) {}
    return h;
  }

  function api(method, path, body) {
    if (!enabled) return Promise.reject(new Error("auth-not-configured"));
    var url = CFG.endpoint.replace(/\/$/, "") + path;
    return fetch(url, {
      method: method,
      headers: headers(),
      credentials: "include",
      body: body == null ? undefined : JSON.stringify(body)
    }).then(function (res) {
      var fb = res.headers.get("x-fallback-cookies");
      if (fb) { try { localStorage.setItem(LS_FALLBACK, fb); } catch (e) {} }
      if (res.status === 204) return null;
      return res.text().then(function (txt) {
        var data = null;
        try { data = txt ? JSON.parse(txt) : null; } catch (e) {}
        if (!res.ok) {
          var err = new Error((data && data.message) || ("http-" + res.status));
          err.code = res.status;
          err.type = data && data.type;
          throw err;
        }
        return data;
      });
    });
  }

  function rowsPath(table, rowId, queries) {
    var p = "/tablesdb/" + encodeURIComponent(CFG.databaseId) +
            "/tables/" + encodeURIComponent(TABLES[table] || table) + "/rows";
    if (rowId) p += "/" + encodeURIComponent(rowId);
    if (queries && queries.length) {
      p += "?" + queries.map(function (q) { return "queries[]=" + encodeURIComponent(JSON.stringify(q)); }).join("&");
    }
    return p;
  }
  var Q = {
    equal: function (attr, val) { return { method: "equal", attribute: attr, values: [val] }; },
    orderDesc: function (attr) { return { method: "orderDesc", attribute: attr }; },
    limit: function (n) { return { method: "limit", values: [n] }; }
  };
  function listRows(table, queries) { return api("GET", rowsPath(table, null, queries)); }
  function createRow(table, rowId, data, permissions) {
    return api("POST", rowsPath(table), { rowId: rowId, data: data, permissions: permissions || [] });
  }
  function updateRow(table, rowId, data, permissions) {
    var body = { data: data };
    if (permissions) body.permissions = permissions;
    return api("PATCH", rowsPath(table, rowId), body);
  }
  function deleteRow(table, rowId) { return api("DELETE", rowsPath(table, rowId)); }

  function uniqueId() {
    var s = Date.now().toString(36);
    var r = "";
    var chars = "abcdefghijklmnopqrstuvwxyz0123456789";
    for (var i = 0; i < 12; i++) r += chars[Math.floor(Math.random() * chars.length)];
    return (s + r).slice(0, 36);
  }
  /* معرّف صف حتمي لكل (مستخدم+مكان): يمنع تكرار التقييم/القلب */
  function deterministicId(prefix, userId, placeKey) {
    var input = prefix + "|" + userId + "|" + placeKey;
    if (window.crypto && crypto.subtle && crypto.subtle.digest) {
      return crypto.subtle.digest("SHA-256", new TextEncoder().encode(input)).then(function (buf) {
        var hex = Array.prototype.map.call(new Uint8Array(buf), function (b) {
          return ("0" + b.toString(16)).slice(-2);
        }).join("");
        return (prefix + hex).slice(0, 36);
      });
    }
    var h1 = 0xdeadbeef, h2 = 0x41c6ce57;
    for (var i = 0; i < input.length; i++) {
      var ch = input.charCodeAt(i);
      h1 = Math.imul(h1 ^ ch, 2654435761); h2 = Math.imul(h2 ^ ch, 1597334677);
    }
    return Promise.resolve((prefix + (h2 >>> 0).toString(16) + (h1 >>> 0).toString(16)).slice(0, 36));
  }

  function ownerPerms(userId, publicRead) {
    var p = [];
    if (publicRead) p.push('read("any")');
    p.push('read("user:' + userId + '")');
    p.push('update("user:' + userId + '")');
    p.push('delete("user:' + userId + '")');
    return p;
  }
  function requireUser() {
    if (!currentUser) throw new Error("login-required");
    return currentUser;
  }
  function displayName() {
    if (!currentUser) return "";
    return (currentUser.name || "").trim() || String(currentUser.email || "").split("@")[0];
  }

  /* ---------------- الجلسة ---------------- */
  function refreshUser() {
    if (!enabled) { currentUser = null; emit(); return Promise.resolve(null); }
    return api("GET", "/account").then(function (u) {
      currentUser = u; emit(); return u;
    }).catch(function (e) {
      if (e.code === 401) { currentUser = null; emit(); return null; }
      throw e; /* خطأ شبكة/مشروع متوقف: لا ندّعي تسجيل خروج */
    });
  }

  /* إرسال رمز بريد (6 أرقام، صالح 15 دقيقة في Appwrite).
     إن كان البريد جديداً يُنشأ الحساب تلقائياً عند تأكيد الرمز. */
  function sendCode(email) {
    email = String(email || "").trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return Promise.reject(new Error("invalid-email"));
    return api("POST", "/account/tokens/email", { userId: uniqueId(), email: email }).then(function (token) {
      pending = { tokenId: token.$id, email: email, expiresAt: Date.now() + 15 * 60 * 1000 };
      return { email: email, expiresInMinutes: 15 };
    });
  }

  /* دخول واتساب: الواجهة جاهزة، والإرسال الفعلي عبر endpoint خادمي
     (Appwrite Function) يحمل مفاتيح WhatsApp Business ولا يظهر في العميل.
     حتى يضبط المالك الرقم والقالب يرجع خطأ صريحاً ولا يدّعي إرسالاً. */
  var WA = (window.RAHHAL_CONFIG && window.RAHHAL_CONFIG.whatsapp) || {};
  var pendingWa = null;
  function whatsappEnabled() { return !!(WA.enabled && WA.endpoint); }
  function sendWhatsAppCode(phoneE164) {
    phoneE164 = String(phoneE164 || "").replace(/[^+\d]/g, "");
    if (!/^\+[1-9]\d{7,14}$/.test(phoneE164)) return Promise.reject(new Error("invalid-phone"));
    if (!whatsappEnabled()) return Promise.reject(new Error("whatsapp-not-active"));
    return fetch(WA.endpoint.replace(/\/$/, "") + "/send", {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ phone: phoneE164 })
    }).then(function (res) {
      if (!res.ok) throw new Error("whatsapp-send-failed");
      pendingWa = { phone: phoneE164, expiresAt: Date.now() + 10 * 60 * 1000 };
      return { phone: phoneE164, expiresInMinutes: 10 };
    });
  }
  function verifyWhatsAppCode(code) {
    code = String(code || "").replace(/\D/g, "");
    if (!pendingWa) return Promise.reject(new Error("no-pending-code"));
    if (Date.now() > pendingWa.expiresAt) { pendingWa = null; return Promise.reject(new Error("code-expired")); }
    if (code.length !== 6) return Promise.reject(new Error("invalid-code"));
    if (!whatsappEnabled()) return Promise.reject(new Error("whatsapp-not-active"));
    return fetch(WA.endpoint.replace(/\/$/, "") + "/verify", {
      method: "POST", headers: { "Content-Type": "application/json" },
      credentials: "include",
      body: JSON.stringify({ phone: pendingWa.phone, code: code })
    }).then(function (res) {
      if (!res.ok) throw new Error("invalid-code");
      pendingWa = null; return refreshUser();
    });
  }

  function verifyCode(code) {
    code = String(code || "").replace(/\D/g, "");
    if (!pending) return Promise.reject(new Error("no-pending-code"));
    if (Date.now() > pending.expiresAt) { pending = null; return Promise.reject(new Error("code-expired")); }
    if (code.length !== 6) return Promise.reject(new Error("invalid-code"));
    return api("POST", "/account/sessions/token", { userId: pending.tokenId, secret: code })
      .then(function () { pending = null; return refreshUser(); });
  }

  function setName(name) {
    requireUser();
    name = String(name || "").trim().slice(0, 60);
    if (!name) return Promise.reject(new Error("invalid-name"));
    return api("PATCH", "/account/name", { name: name }).then(function (u) {
      currentUser = u; emit(); return u;
    });
  }

  function logout() {
    return api("DELETE", "/account/sessions/current").catch(function () {}).then(function () {
      currentUser = null;
      try { localStorage.removeItem(LS_FALLBACK); } catch (e) {}
      emit();
    });
  }

  /* حذف الحساب: نحذف محتوى المستخدم أولاً ثم نغلق الحساب.
     ملاحظة صدق: DELETE /account في Appwrite يحظر الحساب نهائياً ولا يحرّر
     البريد لإعادة الاستخدام؛ الحذف الفيزيائي الكامل من لوحة التحكم فقط. */
  function deleteMyRows(table) {
    var uid = currentUser.$id;
    return listRows(table, [Q.equal("userId", uid), Q.limit(100)]).then(function (res) {
      var rows = (res && res.rows) || [];
      return rows.reduce(function (chain, row) {
        return chain.then(function () { return deleteRow(table, row.$id).catch(function () {}); });
      }, Promise.resolve()).then(function () {
        if (res && res.total > rows.length) return deleteMyRows(table);
      });
    });
  }
  function deleteAccount() {
    requireUser();
    return ["comments", "ratings", "hearts", "reports", "profiles", "inbox"].reduce(function (chain, table) {
      return chain.then(function () { return deleteMyRows(table); });
    }, Promise.resolve()).then(function () {
      return api("DELETE", "/account");
    }).then(function () {
      currentUser = null;
      try { localStorage.removeItem(LS_FALLBACK); } catch (e) {}
      emit();
    });
  }

  /* ---------------- التفاعل المشترك ---------------- */
  function getPlaceSocial(placeKey) {
    var uid = currentUser && currentUser.$id;
    return Promise.all([
      listRows("comments", [Q.equal("placeKey", placeKey), Q.orderDesc("$createdAt"), Q.limit(50)]),
      listRows("ratings", [Q.equal("placeKey", placeKey), Q.limit(100)]),
      listRows("hearts", [Q.equal("placeKey", placeKey), Q.limit(1)]),
      listRows("visits", [Q.equal("placeKey", placeKey), Q.limit(1)])
    ]).then(function (r) {
      var ratings = (r[1] && r[1].rows) || [];
      var sum = ratings.reduce(function (a, x) { return a + (Number(x.value) || 0); }, 0);
      var mine = uid ? ratings.filter(function (x) { return x.userId === uid; })[0] : null;
      return {
        comments: ((r[0] && r[0].rows) || []).map(function (c) {
          return { id: c.$id, name: c.displayName, text: c.body, date: c.$createdAt, mine: !!uid && c.userId === uid };
        }),
        commentsTotal: (r[0] && r[0].total) || 0,
        ratingAverage: ratings.length ? Math.round((sum / ratings.length) * 10) / 10 : 0,
        ratingCount: (r[1] && r[1].total) || 0,
        ratingSampled: ratings.length, /* المتوسط من أحدث 100 تقييم كحد أقصى */
        myRating: mine ? Number(mine.value) : 0,
        hearts: (r[2] && r[2].total) || 0,
        visits: (r[3] && r[3].total) || 0
      };
    }).then(function (social) {
      if (!uid) { social.myHeart = false; return social; }
      return deterministicId("h", uid, placeKey).then(function (id) {
        return api("GET", rowsPath("hearts", id)).then(function () { social.myHeart = true; return social; })
          .catch(function (e) { if (e.code === 404) { social.myHeart = false; return social; } throw e; });
      });
    });
  }

  function postComment(placeKey, text) {
    var u = requireUser();
    text = String(text || "").trim().slice(0, 600);
    if (!text) return Promise.reject(new Error("empty-comment"));
    return createRow("comments", uniqueId(), {
      placeKey: placeKey, userId: u.$id, displayName: displayName().slice(0, 60), body: text
    }, ownerPerms(u.$id, true));
  }
  function deleteComment(commentId) { requireUser(); return deleteRow("comments", commentId); }
  function reportComment(placeKey, commentId, reason) {
    var u = requireUser();
    return createRow("reports", uniqueId(), {
      placeKey: placeKey, commentId: commentId, userId: u.$id,
      reason: String(reason || "").trim().slice(0, 200)
    }, ownerPerms(u.$id, false));
  }

  function setRating(placeKey, value) {
    var u = requireUser();
    value = Math.max(1, Math.min(5, Math.round(Number(value) || 0)));
    return deterministicId("r", u.$id, placeKey).then(function (id) {
      var data = { placeKey: placeKey, userId: u.$id, value: value };
      return createRow("ratings", id, data, ownerPerms(u.$id, true)).catch(function (e) {
        if (e.code === 409) return updateRow("ratings", id, data, ownerPerms(u.$id, true));
        throw e;
      });
    });
  }

  function toggleHeart(placeKey) {
    var u = requireUser();
    return deterministicId("h", u.$id, placeKey).then(function (id) {
      return api("GET", rowsPath("hearts", id)).then(function () {
        return deleteRow("hearts", id).then(function () { return false; });
      }).catch(function (e) {
        if (e.code !== 404) throw e;
        return createRow("hearts", id, { placeKey: placeKey, userId: u.$id }, ownerPerms(u.$id, true))
          .then(function () { return true; });
      });
    });
  }

  /* عدّاد زيارات: صف حدث لكل جهاز/مكان/يوم (منع محلي للتكرار).
     لا يوجد تحديث لصف عدّاد، فلا يستطيع زائر تضخيم رقم جاهز؛
     يبقى احتمال إغراق بطلبات مباشرة محدوداً بحدود Appwrite. */
  function recordVisit(placeKey) {
    if (!enabled) return Promise.resolve(false);
    var today = new Date().toISOString().slice(0, 10);
    var key = LS_VISIT + placeKey;
    try { if (localStorage.getItem(key) === today) return Promise.resolve(false); } catch (e) {}
    return createRow("visits", uniqueId(), { placeKey: placeKey }, ['read("any")'])
      .then(function () {
        try { localStorage.setItem(key, today); } catch (e) {}
        return true;
      }).catch(function () { return false; }); /* العدّاد لا يكسر الصفحة أبداً */
  }

  /* عدّ تثبيت مجهول مرة واحدة لكل جهاز داخل تطبيق أندرويد فقط:
     صف حدث بمفتاح __install__ في جدول visits، بلا أي بيانات شخصية.
     العلم المحلي يمنع التكرار على الجهاز نفسه؛ إعادة التثبيت بعد حذف
     البيانات قد تُحسب من جديد، ولا يشمل تثبيتات قبل تفعيل العدّ. */
  function recordInstall() {
    if (!enabled) return Promise.resolve(false);
    var key = "rw-install-counted-v1";
    try { if (localStorage.getItem(key)) return Promise.resolve(false); } catch (e) {}
    return createRow("visits", uniqueId(), { placeKey: "__install__" }, ['read("any")'])
      .then(function () {
        try { localStorage.setItem(key, "1"); } catch (e) {}
        return true;
      }).catch(function () { return false; });
  }

  /* عدّ تنزيل/تثبيت PWA مرة واحدة لكل جهاز: صف حدث __download__
     في جدول visits، مجهول تماماً، والعلم المحلي يمنع التكرار. */
  function recordDownload() {
    if (!enabled) return Promise.resolve(false);
    var key = "rw-download-counted-v1";
    try { if (localStorage.getItem(key)) return Promise.resolve(false); } catch (e) {}
    return createRow("visits", uniqueId(), { placeKey: "__download__" }, ['read("any")'])
      .then(function () {
        try { localStorage.setItem(key, "1"); } catch (e) {}
        return true;
      }).catch(function () { return false; });
  }

  /* ---------------- ملف المشترك الخاص ----------------
     صف واحد لكل حساب مسجّل، صلاحيته لصاحبه فقط (لا read("any") أبداً):
     لا يراه زائر آخر ولا يظهر في أي بيانات عامة. قراءة كل المشتركين
     لاسامه وحده تتم خادمياً عبر دالة تتحقق من بريده (انظر config).
     يُكتب فقط ما يلزم للتخصيص: الحساب/الجوال، دولة الزائر ومنطقته
     (بلا إحداثيات)، موافقته على الإشعارات، وآخر دخول. */
  function syncProfile(extra) {
    if (!enabled || !currentUser) return Promise.resolve(false);
    extra = extra || {};
    var u = currentUser;
    var data = {
      userId: u.$id,
      displayName: displayName().slice(0, 60),
      email: String(u.email || "").slice(0, 120),
      phone: String(u.phone || extra.phone || "").slice(0, 20),
      country: String(extra.country || "").toLowerCase().slice(0, 2),
      region: String(extra.region || "").slice(0, 80),
      notifConsent: !!extra.notifConsent,
      lastSeen: new Date().toISOString()
    };
    var perms = ownerPerms(u.$id, false); /* خاص بصاحبه فقط */
    return createRow("profiles", u.$id, data, perms).then(function () { return true; })
      .catch(function (e) {
        if (e.code === 409) return updateRow("profiles", u.$id, data, perms).then(function () { return true; });
        return false; /* جدول غير منشأ بعد/شبكة: لا نكسر التصفح ولا ندّعي حفظاً */
      });
  }
  /* صندوق إشعاراتي: صفوف كتبتها الدالة الخادمية لحسابي أنا فقط،
     وصلاحية قراءتها لصاحبها فقط؛ لا أستطيع رؤية رسائل غيري. */
  function fetchInbox() {
    if (!enabled || !currentUser) return Promise.resolve([]);
    return listRows("inbox", [Q.equal("userId", currentUser.$id), Q.orderDesc("$createdAt"), Q.limit(20)])
      .then(function (res) {
        return ((res && res.rows) || []).map(function (r) {
          return { id: r.$id, title: r.title, body: r.body, url: r.url || "", read: !!r.read, date: r.$createdAt };
        });
      }).catch(function () { return []; });
  }
  function markInboxRead(id) {
    if (!enabled || !currentUser) return Promise.resolve(false);
    return updateRow("inbox", id, { read: true }).then(function () { return true; })
      .catch(function () { return false; });
  }

  /* ---- دالة المسؤول الخادمية: طلبات إعلان ومساعدة بلا كشف بيانات ----
     المعلن/طالب المساعدة قد لا يكون مسجلاً؛ يولّد العميل رمزاً سرياً
     عشوائياً يحفظه محلياً، والدالة تحفظ بصمته فقط وتتحقق منه عند
     قراءة الحالة/رفع الحوالة/التعديل. لا صلاحية قراءة عامة للجدولين. */
  var ADMIN_API = String(((window.RAHHAL_CONFIG || {}).adminApi || {}).endpoint || "").replace(/\/$/, "");
  function adminApiEnabled() { return !!ADMIN_API; }
  function adminApi(path, method, body) {
    if (!ADMIN_API) return Promise.reject(new Error("admin-api-not-active"));
    return fetch(ADMIN_API + path, {
      method: method || "GET",
      headers: { "Content-Type": "application/json" },
      body: body == null ? undefined : JSON.stringify(body)
    }).then(function (res) {
      return res.text().then(function (txt) {
        var data = null; try { data = txt ? JSON.parse(txt) : null; } catch (e) {}
        if (!res.ok) { var err = new Error((data && data.error) || ("http-" + res.status)); err.code = res.status; throw err; }
        return data;
      });
    });
  }
  function clientToken() {
    var a = new Uint8Array(24);
    if (window.crypto && crypto.getRandomValues) crypto.getRandomValues(a);
    else for (var i = 0; i < a.length; i++) a[i] = Math.floor(Math.random() * 256);
    return Array.prototype.map.call(a, function (b) { return ("0" + b.toString(16)).slice(-2); }).join("");
  }

  window.RahhalAuth = {
    enabled: enabled,
    provider: "appwrite",
    user: function () { return currentUser; },
    displayName: displayName,
    onChange: onChange,
    refreshUser: refreshUser,
    sendCode: sendCode,
    verifyCode: verifyCode,
    whatsappEnabled: whatsappEnabled,
    sendWhatsAppCode: sendWhatsAppCode,
    verifyWhatsAppCode: verifyWhatsAppCode,
    setName: setName,
    logout: logout,
    deleteAccount: deleteAccount,
    getPlaceSocial: getPlaceSocial,
    postComment: postComment,
    deleteComment: deleteComment,
    reportComment: reportComment,
    setRating: setRating,
    toggleHeart: toggleHeart,
    recordVisit: recordVisit,
    recordInstall: recordInstall,
    recordDownload: recordDownload,
    /* رمز جلسة قصير تمرره اللوحة للدالة الخادمية لتتحقق أن الطالب
       هو اسامه نفسه قبل إرجاع أي حساب مشترك. */
    createJWT: function () {
      requireUser();
      return api("POST", "/account/jwts", {}).then(function (d) { if (!d || !d.jwt) throw new Error("jwt-empty"); return d.jwt; });
    },
    syncProfile: syncProfile,
    fetchInbox: fetchInbox,
    markInboxRead: markInboxRead,
    adminApiEnabled: adminApiEnabled,
    clientToken: clientToken,
    submitAdRequest: function (req) { return adminApi("/ad-request", "POST", req); },
    fetchAdRequest: function (id, token) {
      return adminApi("/ad-request?id=" + encodeURIComponent(id) + "&token=" + encodeURIComponent(token));
    },
    updateAdRequest: function (id, token, patch) {
      return adminApi("/ad-request/update", "POST", Object.assign({ id: id, token: token }, patch || {}));
    },
    submitHelpMessage: function (req) { return adminApi("/help", "POST", req); },
    fetchHelpMessage: function (id, token) {
      return adminApi("/help?id=" + encodeURIComponent(id) + "&token=" + encodeURIComponent(token));
    }
  };
})();
