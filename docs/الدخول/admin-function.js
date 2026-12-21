/* رحّال العالم — دالة Appwrite الخادمية لخانة «المشتركين» (غير منشورة بعد)
   ---------------------------------------------------------------------------
   تُنشر كـ Appwrite Function (Node) وتُضبط متغيرات بيئتها داخل الكونسول:
     APPWRITE_ENDPOINT, APPWRITE_PROJECT_ID, APPWRITE_API_KEY (سرّي، هنا فقط),
     RAHHAL_OWNER_EMAIL=osama.t.alosaimi@gmail.com
   المفتاح لا يوضع في كود العميل ولا في المستودع أبداً.

   المسارات (تستدعيها لوحة المسؤول مع ترويسة X-Appwrite-User-JWT):
     GET  /subscribers  -> {subscribers:[...]} لاسامه وحده
     POST /campaign     -> {sent:n}  {title,body,url,userIds[]}
   كل طلب يُرفض 403 إن لم تكن جلسة JWT لحساب اسامه نفسه.
   الحملة تُكتب صفوف inbox بصلاحية قراءة/تحديث لصاحب كل حساب فقط،
   وتُصفّى خادمياً للموافقين على الإشعارات حصراً مهما أرسل العميل. */
const sdk = require("node-appwrite");

function json(res, code, obj) { return res.json(obj, code); }

module.exports = async ({ req, res, log, error }) => {
  const endpoint = process.env.APPWRITE_ENDPOINT;
  const projectId = process.env.APPWRITE_PROJECT_ID;
  const ownerEmail = String(process.env.RAHHAL_OWNER_EMAIL || "").toLowerCase();
  const jwt = req.headers["x-appwrite-user-jwt"] || "";
  if (!jwt || !ownerEmail) return json(res, 403, { error: "forbidden" });

  /* التحقق من هوية الطالب بجلسة JWT نفسها، لا بادعاء العميل */
  const userClient = new sdk.Client().setEndpoint(endpoint).setProject(projectId).setJWT(jwt);
  let me;
  try { me = await new sdk.Account(userClient).get(); }
  catch (e) { return json(res, 403, { error: "forbidden" }); }
  if (String(me.email || "").toLowerCase() !== ownerEmail) {
    return json(res, 403, { error: "forbidden" });
  }

  const admin = new sdk.Client().setEndpoint(endpoint).setProject(projectId)
    .setKey(process.env.APPWRITE_API_KEY);
  const db = new sdk.TablesDB(admin);
  const DB = "rahhal_world";

  async function listAll(table, queries) {
    const out = []; let cursor = null;
    for (;;) {
      const q = (queries || []).concat([sdk.Query.limit(100)]);
      if (cursor) q.push(sdk.Query.cursorAfter(cursor));
      const page = await db.listRows(DB, table, q);
      out.push(...page.rows);
      if (page.rows.length < 100) break;
      cursor = page.rows[page.rows.length - 1].$id;
    }
    return out;
  }

  try {
    if (req.method === "GET" && req.path === "/subscribers") {
      const rows = await listAll("profiles", [sdk.Query.orderDesc("lastSeen")]);
      return json(res, 200, {
        subscribers: rows.map((r) => ({
          userId: r.userId, displayName: r.displayName, email: r.email,
          phone: r.phone, country: r.country, region: r.region,
          notifConsent: !!r.notifConsent, lastSeen: r.lastSeen
        }))
      });
    }
    if (req.method === "POST" && req.path === "/campaign") {
      const body = typeof req.body === "string" ? JSON.parse(req.body || "{}") : (req.body || {});
      const title = String(body.title || "").trim().slice(0, 80);
      const text = String(body.body || "").trim().slice(0, 300);
      const url = String(body.url || "").trim().slice(0, 300);
      const ids = Array.isArray(body.userIds) ? body.userIds.slice(0, 5000) : [];
      if (!title || !ids.length) return json(res, 400, { error: "bad-request" });
      /* تصفية خادمية: الموافقون على الإشعارات فقط، من المحددين حصراً */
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
    return json(res, 404, { error: "not-found" });
  } catch (e) {
    error(String(e && e.message || e));
    return json(res, 500, { error: "server-error" });
  }
};
