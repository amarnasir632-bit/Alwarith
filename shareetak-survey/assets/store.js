/* طبقة التخزين — خادم Cloudflare Worker + D1 (نشر خاص معتمد 2026-12-20).
   الردود وحسابات الفريق والإعدادات على الخادم؛ المسودة فقط محلية.
   الإغلاق وكود الدعوة يفرضهما الخادم. */
(function () {
  var API = "https://shareetak-survey-api.am2004arnasir.workers.dev";
  var DRAFT_KEY = "shareetak_survey_draft_v1";
  var cache = [];
  var settings = { open: true, inviteRequired: false };

  function token() { return sessionStorage.getItem("shareetak_token") || ""; }
  function api(path, opts) {
    opts = opts || {};
    var headers = { "Content-Type": "application/json" };
    if (token()) headers.Authorization = "Bearer " + token();
    return fetch(API + path, {
      method: opts.method || "GET", headers: headers,
      body: opts.body ? JSON.stringify(opts.body) : undefined
    }).then(function (res) {
      return res.json().catch(function () { return {}; }).then(function (data) {
        if (!res.ok) throw (data.error || "حدث خطأ في الخادم.");
        return data;
      });
    });
  }

  function normalizePhone(p) {
    /* أرقام عربية مشرقية/فارسية → غربية، حتى لا يُرفض رقم صحيح */
    var d = String(p || "").replace(/[٠-٩]/g, function (c) { return "٠١٢٣٤٥٦٧٨٩".indexOf(c); })
      .replace(/[۰-۹]/g, function (c) { return "۰۱۲۳۴۵۶۷۸۹".indexOf(c); })
      .replace(/[^\d]/g, "");
    /* سوداني 01/09 يحوّل إلى 249...، وغير السوداني يبقى برمز دولته (+/00) أو محليًا كما أُدخل */ if (d.indexOf("00") === 0) d = d.slice(2);
    if (/^249[19]\d{8}$/.test(d)) return d;
    if (/^0[19]\d{8}$/.test(d)) return "249" + d.slice(1);
    if (/^[19]\d{8}$/.test(d)) return "249" + d;
    return d;
  }
  function validSudanesePhone(p) {
    var d = normalizePhone(p); /* سوداني 01/09، أو دولي برمز دولة (8-15 رقمًا)، أو محلي غير سوداني يبدأ بـ0 */ return /^249[19]\d{8}$/.test(d) || /^[1-9]\d{7,14}$/.test(d) || /^0\d{8,14}$/.test(d);
  }
  function refreshResponses() {
    return api("/api/responses").then(function (d) {
      cache = d.responses || []; return cache;
    });
  }
  function refreshSettings() {
    return api(token() ? "/api/settings" : "/api/public/settings")
      .then(function (d) { settings = d; return settings; });
  }

  window.ShareetakStore = {
    API: API, api: api,
    normalizePhone: normalizePhone,
    validSudanesePhone: validSudanesePhone, validPhone: validSudanesePhone,
    seedDemoIfFirstTime: function () {},
    initPublic: refreshSettings,
    initDashboard: function () {
      return Promise.all([refreshResponses(), refreshSettings()]);
    },
    all: function () { return cache; },
    add: function (r, inviteCode, honeypot, ref) {
      return api("/api/public/responses", { method: "POST",
        body: { response: r, inviteCode: inviteCode || "", website: honeypot || "",
          ref: ref || "" } });
    },
    remove: function (id) {
      return api("/api/responses/" + encodeURIComponent(id), { method: "DELETE" })
        .then(refreshResponses);
    },
    removeDemo: function () {
      return api("/api/responses/demo", { method: "DELETE" }).then(refreshResponses);
    },
    mergeImported: function (rows) {
      return api("/api/responses/import", { method: "POST", body: { rows: rows } })
        .then(function (res) { return refreshResponses().then(function () { return res; }); });
    },
    saveDraft: function (d) { localStorage.setItem(DRAFT_KEY, JSON.stringify(d)); },
    loadDraft: function () {
      try { return JSON.parse(localStorage.getItem(DRAFT_KEY)) || {}; }
      catch (e) { return {}; }
    },
    clearDraft: function () { localStorage.removeItem(DRAFT_KEY); },
    getSettings: function () {
      return { open: settings.open,
        inviteHash: settings.inviteRequired ? "server" : "" };
    },
    setSurveyOpen: function (open) {
      return api("/api/settings/open", { method: "POST", body: { open: !!open } })
        .then(refreshSettings);
    },
    setInviteCode: function (code) {
      return api("/api/settings/invite", { method: "POST",
        body: { code: String(code || "").trim() } }).then(refreshSettings);
    },
    verifyInviteCode: function (code) {
      return api("/api/public/verify-invite", { method: "POST",
        body: { inviteCode: String(code || "").trim() } })
        .then(function () { return true; })
        .catch(function () { return false; });
    }
  };
})();
