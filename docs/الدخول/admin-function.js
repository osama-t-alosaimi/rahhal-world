/* رحّال العالم — دالة Appwrite الخادمية (المشتركين + طلبات الإعلان + المساعدة)
   ---------------------------------------------------------------------------
   تُنشر كـ Appwrite Function (Node 18+)، تنفيذها Any، ومتغيرات بيئتها:
     APPWRITE_ENDPOINT=https://fra.cloud.appwrite.io/v1
     APPWRITE_PROJECT_ID=6b1fb727003c2a798840
     APPWRITE_API_KEY (سرّي، داخل بيئة الدالة فقط — لا في العميل/المستودع)
     RAHHAL_OWNER_EMAIL=osama.t.alosaimi@gmail.com
   مفتاح API بصلاحيات rows.read/create/update/delete فقط.

   مسارات المسؤول (ترويسة X-Appwrite-User-JWT، تُرفض 403 لغير اسامه):
     GET  /subscribers        POST /campaign
     GET  /admin/ad-requests  POST /admin/ad-request   {id,status,payStatus,price}
     GET  /admin/help         POST /admin/help/reply   {id,reply}
   مسارات المعلن/الزائر (رمز سري عشوائي يولّده العميل، تُحفظ بصمته فقط):
     POST /ad-request         GET  /ad-request?id&token
     POST /ad-request/update  {id,token,...تعديل أو receiptImage}
     POST /help               GET  /help?id&token
   لا صلاحية قراءة عامة لجداول profiles/inbox/ad_requests/help_messages. */
const sdk = require("node-appwrite");
const crypto = require("crypto");

const CORS = {
  "Access-Control-Allow-Origin": "https://osama-t-alosaimi.github.io",
  "Access-Control-Allow-Methods": "GET,POST,OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type,Authorization,X-Appwrite-User-JWT",
  "Access-Control-Max-Age": "86400"
};
function json(res, code, obj) { return res.json(obj, code, CORS); }
function str(v, max) { return String(v == null ? "" : v).trim().slice(0, max); }
function hashToken(t) { return crypto.createHash("sha256").update(String(t || "")).digest("hex"); }
function tokenOk(row, token) {
  if (!row || !row.tokenHash || !token) return false;
  const a = Buffer.from(row.tokenHash), b = Buffer.from(hashToken(token));
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}
const AD_FIELDS = ["company","whatsapp","title","text","image","url","city","country",
  "slot","currency","packageId","status","payStatus","receiptImage"];
function publicAd(r) {
  const o = { id: r.$id, days: r.days, price: r.price, date: r.$createdAt };
  AD_FIELDS.forEach((k) => { o[k] = r[k] || ""; });
  o.package = r.packageId || "";
  return o;
}
function publicHelp(r) {
  return { id: r.$id, name: r.name, contact: r.contact, message: r.message,
    country: r.country, status: r.status, reply: r.reply || "", date: r.$createdAt };
}

module.exports = async ({ req, res, log, error }) => {
  if (req.method === "OPTIONS") return res.text("", 204, CORS);
  const cleanEnv = (v) => String(v || "").trim().replace(/^["']|["']$/g, "").trim();
  const endpoint = cleanEnv(process.env.APPWRITE_ENDPOINT) || "https://fra.cloud.appwrite.io/v1";
  const projectId = cleanEnv(process.env.APPWRITE_PROJECT_ID) || "6b1fb727003c2a798840";
  /* حساب المسؤول المفعّل صراحة بطلب اسامه؛ لا يفتح إلا بجلسة JWT
     يتحقق منها Appwrite ويطابق بريدها هذا الحساب تماماً. */
  const ownerEmail = (cleanEnv(process.env.RAHHAL_OWNER_EMAIL) || "osama.t.alosaimi@gmail.com").toLowerCase();
  if (!process.env.APPWRITE_API_KEY) {
    return json(res, 500, { error: "not-configured" });
  }
  const admin = new sdk.Client().setEndpoint(endpoint).setProject(projectId)
    .setKey(process.env.APPWRITE_API_KEY);
  const db = new sdk.TablesDB(admin);
  const DB = "rahhal_world";
  const body = typeof req.body === "string" ? JSON.parse(req.body || "{}") : (req.body || {});
  const q = req.query || {};

  async function listAll(table, queries) {
    const out = []; let cursor = null;
    for (;;) {
      const qq = (queries || []).concat([sdk.Query.limit(100)]);
      if (cursor) qq.push(sdk.Query.cursorAfter(cursor));
      const page = await db.listRows(DB, table, qq);
      out.push(...page.rows);
      if (page.rows.length < 100) break;
      cursor = page.rows[page.rows.length - 1].$id;
    }
    return out;
  }
  async function requireOwner() {
    const h = req.headers || {};
    /* Authorization أولاً: ترويسات X-Appwrite-* محجوزة للمنصة وقد لا تصل الدالة. */
    const jwt = String(h.authorization || h.Authorization || "").replace(/^Bearer\s+/i, "").trim() ||
      h["x-appwrite-user-jwt"] || h["X-Appwrite-User-JWT"] || "";
    if (!jwt) { log("owner-check: no-jwt"); return "no-jwt"; }
    try {
      const uc = new sdk.Client().setEndpoint(endpoint).setProject(projectId).setJWT(jwt);
      const me = await new sdk.Account(uc).get();
      const ok = [ownerEmail, "osama.t.alosaimi@gmail.com"].includes(String(me.email || "").trim().toLowerCase());
      log("owner-check: " + (ok ? "ok" : "email-mismatch"));
      return ok ? true : "email-mismatch";
    } catch (e) { log("owner-check: jwt-invalid " + String(e && e.message || e)); return "jwt-invalid"; }
  }

  try {
    /* ---------- المعلن ---------- */
    if (req.method === "POST" && req.path === "/ad-request") {
      const company = str(body.company, 120), whatsapp = str(body.whatsapp, 30),
        title = str(body.title, 160), token = str(body.token, 128);
      if (!company || !whatsapp || !title || token.length < 24) return json(res, 400, { error: "bad-request" });
      const days = [7, 30, 90, 365].includes(+body.days) ? +body.days : 30;
      const row = await db.createRow(DB, "ad_requests", sdk.ID.unique(), {
        company, whatsapp, title, text: str(body.text, 600),
        image: str(body.image, 500), url: str(body.url, 500), city: str(body.city, 80),
        country: str(body.country, 2).toLowerCase(), slot: str(body.slot, 40) || "home-banner",
        days, price: Math.max(0, Math.min(1000000, +body.price || 0)),
        currency: str(body.currency, 10) || "SAR", packageId: str(body.package, 40),
        status: "pending", payStatus: "pending", receiptImage: "", tokenHash: hashToken(token)
      }, []);
      return json(res, 201, { request: publicAd(row) });
    }
    if (req.method === "GET" && req.path === "/ad-request") {
      const row = await db.getRow(DB, "ad_requests", str(q.id, 64)).catch(() => null);
      if (!tokenOk(row, q.token)) return json(res, 403, { error: "forbidden" });
      return json(res, 200, { request: publicAd(row) });
    }
    if (req.method === "POST" && req.path === "/ad-request/update") {
      const row = await db.getRow(DB, "ad_requests", str(body.id, 64)).catch(() => null);
      if (!tokenOk(row, body.token)) return json(res, 403, { error: "forbidden" });
      const patch = {};
      if (body.receiptImage) {
        const img = String(body.receiptImage);
        if (!/^data:image\/(jpeg|png|webp);base64,/.test(img) || img.length > 900000) {
          return json(res, 400, { error: "bad-image" });
        }
        patch.receiptImage = img; patch.payStatus = "receipt_sent";
      } else {
        if (row.status !== "pending") return json(res, 409, { error: "locked" });
        ["company","whatsapp","title","text","image","url","city"].forEach((k) => {
          if (body[k] !== undefined) patch[k] = str(body[k], k === "text" ? 600 : 500);
        });
        if ([7, 30, 90, 365].includes(+body.days)) patch.days = +body.days;
        if (body.slot) patch.slot = str(body.slot, 40);
        if (+body.price > 0) patch.price = Math.min(1000000, +body.price);
      }
      const updated = await db.updateRow(DB, "ad_requests", row.$id, patch);
      return json(res, 200, { request: publicAd(updated) });
    }

    /* ---------- المساعدة ---------- */
    if (req.method === "POST" && req.path === "/help") {
      const name = str(body.name, 80), contact = str(body.contact, 120),
        message = str(body.message, 1000), token = str(body.token, 128);
      if (!name || !contact || !message || token.length < 24) return json(res, 400, { error: "bad-request" });
      const row = await db.createRow(DB, "help_messages", sdk.ID.unique(), {
        name, contact, message, country: str(body.country, 2).toLowerCase(),
        status: "pending", reply: "", tokenHash: hashToken(token)
      }, []);
      return json(res, 201, { request: publicHelp(row) });
    }
    if (req.method === "GET" && req.path === "/help") {
      const row = await db.getRow(DB, "help_messages", str(q.id, 64)).catch(() => null);
      if (!tokenOk(row, q.token)) return json(res, 403, { error: "forbidden" });
      return json(res, 200, { request: publicHelp(row) });
    }

    /* ---------- المسؤول وحده ---------- */
    const ownerCheck = await requireOwner();
    if (ownerCheck !== true) return json(res, 403, { error: "forbidden", reason: ownerCheck });

    if (req.method === "GET" && req.path === "/subscribers") {
      const rows = (await listAll("profiles", [])).sort((a,b)=>String(b.lastSeen||"").localeCompare(String(a.lastSeen||"")));
      return json(res, 200, { subscribers: rows.map((r) => ({
        userId: r.userId, displayName: r.displayName, email: r.email, phone: r.phone,
        country: r.country, region: r.region, notifConsent: !!r.notifConsent, lastSeen: r.lastSeen
      })) });
    }
    if (req.method === "POST" && req.path === "/campaign") {
      const title = str(body.title, 80), text = str(body.body, 300), url = str(body.url, 300);
      const ids = Array.isArray(body.userIds) ? body.userIds.slice(0, 5000) : [];
      if (!title || !ids.length) return json(res, 400, { error: "bad-request" });
      const profiles = await listAll("profiles", [sdk.Query.equal("userId", ids)]);
      const targets = profiles.filter((p) => p.notifConsent);
      let sent = 0;
      for (const p of targets) {
        await db.createRow(DB, "inbox", sdk.ID.unique(),
          { userId: p.userId, title, body: text, url, read: false },
          [sdk.Permission.read(sdk.Role.user(p.userId)),
           sdk.Permission.update(sdk.Role.user(p.userId))]);
        sent++;
      }
      log("campaign sent to " + sent + " consenting subscribers");
      return json(res, 200, { sent });
    }
    if (req.method === "GET" && req.path === "/admin/ad-requests") {
      const rows = await listAll("ad_requests", [sdk.Query.orderDesc("$createdAt")]);
      return json(res, 200, { requests: rows.map(publicAd) });
    }
    if (req.method === "POST" && req.path === "/admin/ad-request") {
      const patch = {};
      if (["pending","approved","rejected","stopped"].includes(body.status)) patch.status = body.status;
      if (["pending","requested","receipt_sent","paid","overdue"].includes(body.payStatus)) patch.payStatus = body.payStatus;
      if (+body.price > 0) patch.price = Math.min(1000000, +body.price);
      if (!Object.keys(patch).length) return json(res, 400, { error: "bad-request" });
      const row = await db.updateRow(DB, "ad_requests", str(body.id, 64), patch);
      return json(res, 200, { request: publicAd(row) });
    }
    if (req.method === "GET" && req.path === "/admin/help") {
      const rows = await listAll("help_messages", [sdk.Query.orderDesc("$createdAt")]);
      return json(res, 200, { requests: rows.map(publicHelp) });
    }
    if (req.method === "POST" && req.path === "/admin/help/reply") {
      const reply = str(body.reply, 1000);
      if (!reply) return json(res, 400, { error: "bad-request" });
      const row = await db.updateRow(DB, "help_messages", str(body.id, 64),
        { reply, status: "answered" });
      return json(res, 200, { request: publicHelp(row) });
    }
    return json(res, 404, { error: "not-found" });
  } catch (e) {
    error(String(e && e.message || e));
    return json(res, 500, { error: "server-error" });
  }
};
