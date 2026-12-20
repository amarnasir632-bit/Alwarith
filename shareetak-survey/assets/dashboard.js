/* لوحة الردود: إحصاءات، فلترة، تصدير، استيراد Google Forms CSV. */
(function () {
  var S = window.ShareetakStore;
  var A = window.TeamAuth;
  if (!A || !A.session()) return; /* بوابة الدخول في auth.js */
  var IS_ADMIN = A.isAdmin();
  if (!IS_ADMIN) document.querySelectorAll(".admin-only").forEach(function (el) {
    el.classList.add("hidden"); });
  function $(id) { return document.getElementById(id); }
  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }
  function val(v) { return Array.isArray(v) ? v.join("؛ ") : (v || ""); }

  var FIELDS = [
    ["createdAt", "التاريخ"], ["source", "المصدر"], ["pharmacy", "الصيدلية"],
    ["neighborhood", "الحي"], ["whatsapp", "واتساب"], ["stockMethod", "إدارة المخزون"],
    ["biggestProblem", "أكبر مشكلة"], ["dailySales", "المبيعات اليومية"],
    ["devices", "الأجهزة"], ["publishConsent", "موافقة النشر"],
    ["publishConditions", "شروط النشر"],
    ["trialReadiness", "استعداد التجربة"], ["contactMethod", "وسيلة التواصل"],
    ["currentSystemStatus", "عندك نظام حاليًا؟"],
    ["currentSystemName", "اسم النظام الحالي"], ["systemSatisfaction", "الرضا عن النظام"],
    ["systemMissing", "الناقص في النظام"], ["switchReason", "سبب التبديل المحتمل"],
    ["currentSystemCost", "تكلفة النظام الحالي"], ["systemProblems", "مشاكل النظام القديم"],
    ["breakdownFrequency", "تكرار التعطل"], ["switchTrigger", "ما يبدّله فورًا"],
    ["currentManagement", "الإدارة الحالية بلا نظام"], ["biggestPainNoSystem", "أكبر وجعة بلا نظام"],
    ["systemFears", "مخاوف من النظام"], ["startEncouragement", "ما يشجعه يبدأ"],
    ["sellUnit", "بيع شريط/علبة"],
    ["creditSales", "بيع بالدين"], ["discounts", "خصومات"], ["alerts", "تنبيهات"],
    ["barcode", "باركود"], ["itemsCount", "عدد الأصناف"], ["staffCount", "العاملون"],
    ["rolesNeeded", "صلاحيات"], ["internetOutage", "انقطاع الإنترنت"],
    ["powerOutage", "انقطاع الكهرباء"], ["backupMethod", "نسخ احتياطي"],
    ["publishPrices", "نشر الأسعار"], ["chronicList", "قائمة مزمنة"],
    ["reports", "تقارير مطلوبة"], ["respondentRole", "صفة المجيب"],
    ["branchesCount", "عدد الفروع"], ["citizenInquiries", "استفسارات المواطنين"],
    ["citizenSearchMethod", "وسيلة بحث المواطن"], ["citizenSearchReason", "سبب وسيلة البحث"],
    ["paymentMethods", "طرق الدفع"], ["receiptPrinting", "طباعة فواتير"],
    ["returnsHandling", "مرتجعات"], ["supplierReceiving", "استلام موردين"],
    ["initialStockSource", "مصدر الإدخال الأولي"], ["publishQuantity", "نشر الكمية"],
    ["medicineReservation", "حجز دواء"], ["expiryAlertLead", "مهلة تنبيه الصلاحية"],
    ["topPriority", "أهم ميزة"]
  ];

  var CORE_COUNT = 13;
  var SRS_KEYS = FIELDS.slice(CORE_COUNT).map(function (f) { return f[0]; });
  function completeness(r) {
    var known = SRS_KEYS.filter(function (k) { return val(r[k]); }).length;
    var extraCount = r.extra ? Object.keys(r.extra).filter(function (k) { return r.extra[k]; }).length : 0;
    if (known >= 20 || extraCount >= 10) return "مكتمل SRS";
    if (known > 0 || extraCount > 0) return "جزئي";
    return "أساسي فقط";
  }
  function filtered() {
    var q = $("fSearch").value.trim(), n = $("fNeighborhood").value,
        p = $("fPublish").value, t = $("fTrial").value, src = $("fSource").value,
        comp = $("fComplete") ? $("fComplete").value : "";
    return S.all().filter(function (r) {
      if (n && r.neighborhood !== n) return false;
      if (p && r.publishConsent !== p) return false;
      if (t && r.trialReadiness !== t) return false;
      if (src && r.source !== src) return false;
      if (comp && completeness(r) !== comp) return false;
      if (q && (r.pharmacy + " " + r.neighborhood + " " + r.whatsapp).indexOf(q) < 0) return false;
      return true;
    }).sort(function (a, b) { return String(b.createdAt).localeCompare(String(a.createdAt)); });
  }

  function pct(list, fn) {
    if (!list.length) return "—";
    return Math.round(list.filter(fn).length / list.length * 100) + "٪";
  }
  function bars(el, list, field) {
    var counts = {};
    list.forEach(function (r) { if (r[field]) counts[r[field]] = (counts[r[field]] || 0) + 1; });
    var max = Math.max.apply(null, Object.values(counts).concat([1]));
    el.innerHTML = Object.keys(counts).length ? Object.keys(counts).map(function (k) {
      return '<div class="bar-row"><span>' + esc(k) + '</span><span class="bar"><i style="width:' +
        (counts[k] / max * 100) + '%"></i></span><span>' + counts[k] + "</span></div>";
    }).join("") : '<p class="empty">لا بيانات بعد</p>';
  }

  function render() {
    var all = S.all(), rows = filtered();
    var real = all.filter(function (r) { return !r.demo; });
    $("stats").innerHTML = [
      [all.length, "كل الردود (منها " + real.length + " حقيقية)"],
      [pct(real, function (r) { return r.publishConsent === "نعم"; }), "موافقة نشر التوفر (حقيقية)"],
      [pct(real, function (r) { return r.trialReadiness === "نعم"; }), "استعداد التجربة (حقيقية)"],
      [real.filter(function (r) { return r.source === "Google Forms"; }).length, "مستوردة من Google Forms"]
    ].map(function (s) {
      return '<div class="stat"><div class="num">' + s[0] + '</div><div class="lbl">' + s[1] + "</div></div>";
    }).join("");
    bars($("barsProblem"), real, "biggestProblem");
    bars($("barsStock"), real, "stockMethod");

    var hoods = Array.from(new Set(all.map(function (r) { return r.neighborhood; }).filter(Boolean)));
    var cur = $("fNeighborhood").value;
    $("fNeighborhood").innerHTML = '<option value="">كل الأحياء</option>' +
      hoods.map(function (h) { return "<option" + (h === cur ? " selected" : "") + ">" + esc(h) + "</option>"; }).join("");

    if (!rows.length) {
      $("tableArea").innerHTML = '<div class="empty">لا توجد ردود مطابقة.<br>امسح الفلاتر أو املأ الاستبيان أولًا.</div>';
      return;
    }
    $("tableArea").innerHTML = "<table><thead><tr>" +
      FIELDS.slice(0, CORE_COUNT).map(function (f) { return "<th>" + f[1] + "</th>"; }).join("") +
      "<th>تفاصيل SRS</th><th></th></tr></thead><tbody>" +
      rows.map(function (r) {
        var srs = FIELDS.slice(CORE_COUNT).filter(function (f) { return val(r[f[0]]); })
          .map(function (f) { return f[1] + ": " + esc(val(r[f[0]])); }).join("<br>");
        if (r.extra) {
          var extraHtml = Object.keys(r.extra).filter(function (k) { return r.extra[k]; })
            .map(function (k) { return esc(k) + ": " + esc(r.extra[k]); }).join("<br>");
          if (extraHtml) srs += (srs ? "<br>" : "") + extraHtml;
        }
        var comp = completeness(r);
        var badge = (r.demo ? ' <span class="badge demo">تجريبي</span>'
          : r.source === "Google Forms" ? ' <span class="badge imported">Google Forms</span>' : "")
          + ' <span class="badge">' + comp + "</span>";
        return "<tr>" + FIELDS.slice(0, CORE_COUNT).map(function (f) {
          var v = f[0] === "createdAt" ? String(r.createdAt || "").slice(0, 10)
            : f[0] === "source" ? esc(r.source) + badge : esc(val(r[f[0]]));
          return '<td data-lbl="' + f[1] + '">' + v + "</td>";
        }).join("") +
        '<td data-lbl="تفاصيل SRS">' + (srs || "—") + "</td>" +
        '<td>' + (comp !== "مكتمل SRS"
            ? '<button class="btn gold small" data-follow="' + esc(r.pharmacy) + '" type="button">رسالة متابعة</button> ' : "")
          + (IS_ADMIN ? '<button class="btn danger small" data-del="' + r.id + '" type="button">حذف</button>' : "") + "</td></tr>";
      }).join("") + "</tbody></table>";
    document.querySelectorAll("[data-follow]").forEach(function (b) {
      b.addEventListener("click", function () {
        var text = $("followTemplate").value.replace("{الصيدلية}", b.dataset.follow);
        navigator.clipboard.writeText(text).then(function () {
          b.textContent = "اتنسخت الرسالة";
          setTimeout(function () { b.textContent = "رسالة متابعة"; }, 2000);
        }).catch(function () { prompt("انسخ الرسالة:", text); });
      });
    });
    document.querySelectorAll("[data-del]").forEach(function (b) {
      b.addEventListener("click", function () {
        if (confirm("حذف هذا الرد نهائيًا؟")) {
          S.remove(b.dataset.del).then(render)
            .catch(function (e) { alert(e); });
        }
      });
    });
  }

  ["fSearch", "fNeighborhood", "fPublish", "fTrial", "fSource", "fComplete"].forEach(function (id) {
    $(id).addEventListener("input", render);
  });
  $("copyTemplateBtn").addEventListener("click", function () {
    navigator.clipboard.writeText($("followTemplate").value).then(function () {
      $("copyTemplateMsg").textContent = "اتنسخ القالب.";
    }).catch(function () { $("followTemplate").select(); document.execCommand("copy");
      $("copyTemplateMsg").textContent = "اتنسخ القالب."; });
  });
  $("deleteDemo").addEventListener("click", function () {
    if (confirm("حذف الردود التجريبية فقط؟ الردود الحقيقية والمستوردة لن تُمس.")) {
      S.removeDemo().then(render).catch(function (e) { alert(e); });
    }
  });

  function download(name, text, type) {
    var a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob(["\ufeff" + text], { type: type }));
    a.download = name; a.click(); URL.revokeObjectURL(a.href);
  }
  $("exportCsv").addEventListener("click", function () {
    var rows = filtered();
    var csv = FIELDS.map(function (f) { return f[1]; }).concat(["كل إجابات النموذج الأصلي"]).join(",") + "\n" + rows.map(function (r) {
      return FIELDS.map(function (f) {
        return '"' + String(val(r[f[0]])).replace(/"/g, '""') + '"';
      }).concat(['"' + JSON.stringify(r.extra || {}).replace(/"/g, '""') + '"']).join(",");
    }).join("\n");
    A.log("تصدير CSV", rows.length + " رد"); download("shareetak-responses.csv", csv, "text/csv;charset=utf-8");
  });
  $("exportJson").addEventListener("click", function () {
    var fr = filtered(); A.log("تصدير JSON", fr.length + " رد"); download("shareetak-responses.json", JSON.stringify(fr, null, 2), "application/json");
  });

  /* --- استيراد CSV من Google Forms --- */
  function parseCsv(text) {
    text = text.replace(/^\ufeff/, "");
    var rows = [], row = [], cell = "", inQ = false;
    for (var i = 0; i < text.length; i++) {
      var c = text[i];
      if (inQ) {
        if (c === '"' && text[i + 1] === '"') { cell += '"'; i++; }
        else if (c === '"') inQ = false;
        else cell += c;
      } else if (c === '"') inQ = true;
      else if (c === ",") { row.push(cell); cell = ""; }
      else if (c === "\n" || c === "\r") {
        if (c === "\r" && text[i + 1] === "\n") i++;
        row.push(cell); cell = "";
        if (row.some(function (x) { return x.trim(); })) rows.push(row);
        row = [];
      } else cell += c;
    }
    row.push(cell);
    if (row.some(function (x) { return x.trim(); })) rows.push(row);
    return rows;
  }
  /* مطابقة عناوين أعمدة النموذج بالكلمات المفتاحية — عدّل هنا إن تغيرت الأسئلة */
  var HEADER_MAP = [
    ["createdAt", /timestamp|طابع|تاريخ|وقت/i],
    ["pharmacy", /اسم الصيدلية|الصيدلية/i],
    ["neighborhood", /الحي|المنطقة|الموقع/i],
    ["contactMethod", /وسيلة التواصل/i],
    ["publishConditions", /شروط.*نشر|شنو شروطك/i],
    ["whatsapp", /واتساب|هاتف|رقم|تواصل/i],
    ["stockMethod", /إدارة المخزون|المخزون حاليًا|طريقة.*مخزون/i],
    ["biggestProblem", /مشكلة/i],
    ["dailySales", /مبيعات.*يوم|يومية/i],
    ["devices", /أجهزة|جهاز|كمبيوتر/i],
    ["publishConsent", /نشر.*توفر|توفر الأدوية/i],
    ["trialReadiness", /تجربة|تجريب/i],
    ["sellUnit", /شريط|علبة/i],
    ["creditSales", /دين/i],
    ["discounts", /خصم/i],
    ["alerts", /تنبيه/i],
    ["barcode", /باركود/i],
    ["itemsCount", /أصناف/i],
    ["staffCount", /عاملين|موظفين/i],
    ["rolesNeeded", /صلاحيات/i],
    ["internetOutage", /إنترنت/i],
    ["powerOutage", /كهرباء/i],
    ["backupMethod", /نسخ احتياطي/i],
    ["publishPrices", /نشر.*أسعار|أسعار/i],
    ["chronicList", /مزمنة/i],
    ["reports", /تقارير/i],
    ["respondentRole", /صفة|وظيفة/i], ["branchesCount", /فروع/i],
    ["citizenInquiries", /استفسارات/i], ["citizenSearchMethod", /وسيلة.*بحث|يبحث عن الدواء/i], ["citizenSearchReason", /سبب.*وسيلة|ليه اخترت/i], ["paymentMethods", /طرق الدفع|بنكك/i],
    ["receiptPrinting", /طباعة|فواتير/i], ["returnsHandling", /مرتجعات|استبدال/i],
    ["supplierReceiving", /موردين|استلام بضاعة/i], ["initialStockSource", /إدخال أولي|قائمة أصناف/i],
    ["publishQuantity", /نشر الكمية/i], ["medicineReservation", /حجز/i],
    ["expiryAlertLead", /مهلة.*صلاحية|تنبيه الصلاحية قبل/i], ["topPriority", /أهم ميزة/i],
    ["currentSystemStatus", /عندك نظام/i], ["currentSystemName", /اسم النظام/i],
    ["systemProblems", /مشاكل النظام/i], ["systemFears", /مخوف|مخاوف/i]
  ];
  $("csvFile").addEventListener("change", function (e) {
    var file = e.target.files[0];
    if (!file) return;
    file.text().then(function (text) {
      var rows = parseCsv(text);
      if (rows.length < 2) { $("importMsg").textContent = "الملف فارغ أو بلا ردود."; return; }
      var headers = rows[0];
      var colField = headers.map(function (h) {
        var hit = HEADER_MAP.find(function (m) { return m[1].test(h); });
        return hit ? hit[0] : null;
      });
      var imported = rows.slice(1).map(function (cells) {
        var r = {};
        cells.forEach(function (c, i) {
          if (colField[i] && c.trim()) r[colField[i]] = c.trim();
        });
        if (r.whatsapp) r.whatsapp = S.normalizePhone(r.whatsapp);
        if (r.createdAt) {
          var d = new Date(r.createdAt);
          r.createdAt = isNaN(d) ? undefined : d.toISOString();
        }
        ["alerts", "reports", "paymentMethods"].forEach(function (f) {
          if (typeof r[f] === "string") r[f] = r[f].split(/[؛;,]/).map(function (x) { return x.trim(); }).filter(Boolean);
        });
        r.contactConsent = true;
        return r;
      });
      S.mergeImported(imported).then(function (res) {
        $("importMsg").textContent = "استُورد " + res.added + " ردًا جديدًا، وتُجوهل " +
          res.skipped + " مكرر/فارغ. لم يُحذف أي رد موجود.";
        e.target.value = "";
        render();
      }).catch(function (err) { $("importMsg").textContent = err; });
    });
  });

  
  /* --- إدارة حسابات الفريق وسجل النشاط (مدير فقط) --- */
  function renderTeam() {
    if (!IS_ADMIN) return;
    var me = A.session().username;
    $("usersArea").innerHTML = "<table><thead><tr><th>الاسم</th><th>المستخدم</th>" +
      "<th>الدور</th><th>الحالة</th><th></th></tr></thead><tbody>" +
      A.users().map(function (u) {
        return "<tr><td>" + esc(u.name) + "</td><td dir=\"ltr\">" + esc(u.username) +
          "</td><td>" + esc(u.role) + "</td><td>" + (u.disabled ? "معطّل" : "فعّال") +
          "</td><td>" + (u.username === me ? "" :
            '<button class="btn ghost small" data-toggle="' + esc(u.username) + '" type="button">' +
            (u.disabled ? "تفعيل" : "تعطيل") + "</button> " +
            '<button class="btn gold small" data-reset="' + esc(u.username) +
            '" type="button">كلمة مؤقتة جديدة</button> ' +
            '<button class="btn danger small" data-delete-account="' + esc(u.username) +
            '" data-delete-name="' + esc(u.name) +
            '" type="button">حذف الحساب</button>') + "</td></tr>";
      }).join("") + "</tbody></table>";
    document.querySelectorAll("[data-toggle]").forEach(function (b) {
      b.addEventListener("click", function () {
        var u = A.users().find(function (x) { return x.username === b.dataset.toggle; });
        A.setDisabled(b.dataset.toggle, !u.disabled)
          .then(function () { renderTeam(); renderLog(); })
          .catch(function (e) { alert(e); });
      });
    });
    document.querySelectorAll("[data-delete-account]").forEach(function (b) {
      b.addEventListener("click", function () {
        var username = b.dataset.deleteAccount, name = b.dataset.deleteName;
        if (!confirm("هل أحذف حساب «" + name + "» (" + username +
          ") نهائيًا؟ ستُحذف جلساته فورًا ولن يقدر على الدخول. لا يمكن التراجع."))
          return;
        A.deleteUser(username).then(function () {
          $("teamMsg").textContent = "حُذف حساب «" + name + "» (" + username + ").";
          renderTeam(); renderLog();
        }).catch(function (e) { alert(e); });
      });
    });
    document.querySelectorAll("[data-reset]").forEach(function (b) {
      b.addEventListener("click", function () {
        A.resetPassword(b.dataset.reset).then(function (pw) {
          $("teamMsg").innerHTML = "كلمة مؤقتة جديدة لـ" + esc(b.dataset.reset) +
            " (مرة واحدة): <strong dir=\"ltr\">" + pw + "</strong>";
          renderLog();
        });
      });
    });
  }
  function renderLog() {
    if (!IS_ADMIN) return;
    var rows = A.activityLog();
    $("logArea").innerHTML = rows.length ? "<table><thead><tr><th>متى</th><th>من</th>" +
      "<th>ماذا</th><th>تفاصيل</th></tr></thead><tbody>" + rows.map(function (r) {
        return "<tr><td>" + esc(String(r.at).replace("T", " ").slice(0, 16)) +
          "</td><td>" + esc(r.user) + "</td><td>" + esc(r.action) +
          "</td><td>" + esc(r.detail) + "</td></tr>";
      }).join("") + "</tbody></table>" : '<p class="empty">لا نشاط بعد</p>';
  }
  if (IS_ADMIN) {
    $("createUserBtn").addEventListener("click", function () {
      A.createUser($("newName").value, $("newUsername").value, $("newRole").value)
        .then(function (pw) {
          $("teamMsg").innerHTML = "تم إنشاء الحساب. كلمة المرور المؤقتة (مرة واحدة، " +
            "سلّمها لصاحبها بنفسك): <strong dir=\"ltr\">" + pw + "</strong>";
          $("newName").value = ""; $("newUsername").value = "";
          renderTeam(); renderLog();
        })
        .catch(function (e) { $("teamMsg").textContent = e; });
    });
    renderTeam(); renderLog();
  }


  /* --- دعوات إدارة برابط (مدير فقط) --- */
  function renderInvites() {
    if (!IS_ADMIN) return;
    S.api("/api/invites").then(function (d) {
      var rows = d.invites || [];
      $("invitesArea").innerHTML = rows.length ?
        "<table><thead><tr><th>الدور</th><th>أنشأها</th><th>تنتهي</th><th></th></tr></thead><tbody>" +
        rows.map(function (r) {
          return "<tr><td>" + esc(r.role) + (r.expired ? " (منتهية)" : "") +
            "</td><td>" + esc(r.created_by) + "</td><td>" +
            esc(String(r.expires_at).replace("T", " ").slice(0, 16)) +
            '</td><td><button class="btn danger small" data-invite-cancel="' +
            esc(r.id) + '" type="button">إلغاء</button></td></tr>';
        }).join("") + "</tbody></table>"
        : '<p class="empty">لا دعوات معلقة</p>';
      document.querySelectorAll("[data-invite-cancel]").forEach(function (b) {
        b.addEventListener("click", function () {
          S.api("/api/invites/" + encodeURIComponent(b.dataset.inviteCancel),
            { method: "DELETE" })
            .then(function () { renderInvites(); A.refreshTeam().then(renderLog); })
            .catch(function (e) { alert(e); });
        });
      });
    }).catch(function () {});
  }
  var ORDINALS = ["الأول", "الثاني", "الثالث", "الرابع", "الخامس", "السادس",
    "السابع", "الثامن", "التاسع", "العاشر", "الحادي عشر", "الثاني عشر",
    "الثالث عشر", "الرابع عشر", "الخامس عشر", "السادس عشر", "السابع عشر",
    "الثامن عشر", "التاسع عشر", "العشرون"];
  function copyText(text, btn) {
    function done() {
      var old = btn.textContent;
      btn.textContent = "تم النسخ";
      setTimeout(function () { btn.textContent = old; }, 1600);
    }
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(done).catch(function () {
        fallbackCopy(text); done();
      });
    } else { fallbackCopy(text); done(); }
  }
  function fallbackCopy(text) {
    var ta = document.createElement("textarea");
    ta.value = text; ta.style.position = "fixed"; ta.style.opacity = "0";
    document.body.appendChild(ta); ta.select();
    try { document.execCommand("copy"); } catch (e) {}
    document.body.removeChild(ta);
  }
  if (IS_ADMIN) {
    $("createInviteBtn").addEventListener("click", function () {
      var count = Math.min(20, Math.max(1, parseInt($("inviteCount").value, 10) || 1));
      $("inviteCount").value = count;
      S.api("/api/invites", { method: "POST", body: {
        role: $("inviteRole").value, days: +$("inviteDays").value, count: count } })
        .then(function (d) {
          var list = (d.invites && d.invites.length) ? d.invites : [{ token: d.token }];
          var links = list.map(function (inv) {
            return location.origin + location.pathname + "?invite=" + inv.token;
          });
          $("inviteLinksArea").innerHTML =
            '<div class="filters" style="margin-top:10px"><strong>روابط الدعوة المولّدة (' +
            links.length + ') — انسخها الآن:</strong>' +
            '<button class="btn primary small" id="copyAllInvitesBtn" type="button">نسخ الكل</button></div>' +
            links.map(function (link, i) {
              return '<div style="margin-top:10px"><strong>الرابط ' +
                (ORDINALS[i] || (i + 1)) + '</strong>' +
                '<div class="filters" style="margin-top:4px">' +
                '<input type="text" readonly dir="ltr" style="text-align:left;flex:1;min-width:220px" value="' +
                esc(link) + '">' +
                '<button class="btn gold small" type="button" data-copy-invite="' + i +
                '">نسخ</button></div></div>';
            }).join("");
          document.querySelectorAll("[data-copy-invite]").forEach(function (b) {
            b.addEventListener("click", function () {
              copyText(links[+b.dataset.copyInvite], b);
            });
          });
          $("copyAllInvitesBtn").addEventListener("click", function () {
            copyText(links.map(function (link, i) {
              return "الرابط " + (ORDINALS[i] || (i + 1)) + "\n" + link;
            }).join("\n\n"), this);
          });
          renderInvites(); A.refreshTeam().then(renderLog);
        })
        .catch(function (e) { $("inviteLinksArea").textContent = e; });
    });
  }

  /* --- التحكم في الاستبيان: فتح/إغلاق وكود دعوة (مدير فقط) --- */
  function renderSurveyControl() {
    if (!IS_ADMIN) return;
    var s = S.getSettings();
    $("surveyStatus").innerHTML = "حالة الاستبيان: <strong>" +
      (s.open ? "مفتوح لاستقبال الردود" : "مغلق — لا تُقبل تعبئة جديدة") +
      "</strong> · كود الدعوة: <strong>" +
      (s.inviteHash ? "مفعّل" : "غير مفعّل") + "</strong>";
    $("toggleSurveyBtn").textContent = s.open ? "إغلاق الاستبيان" : "فتح الاستبيان";
    $("toggleSurveyBtn").className = "btn small " + (s.open ? "danger" : "primary");
  }
  if (IS_ADMIN) {
    $("toggleSurveyBtn").addEventListener("click", function () {
      var next = !S.getSettings().open;
      if (!next && !confirm("إغلاق الاستبيان؟ لن تُقبل تعبئة جديدة حتى تفتحه.")) return;
      S.setSurveyOpen(next).then(function () {
        renderSurveyControl();
        return A.refreshTeam();
      }).then(renderLog).catch(function (e) { alert(e); });
    });
    $("setInviteBtn").addEventListener("click", function () {
      var code = $("inviteCodeSet").value.trim();
      if (code.length < 4) {
        $("inviteMsg").textContent = "الكود 4 أحرف/أرقام على الأقل، أو استخدم زر إلغاء الكود.";
        return;
      }
      S.setInviteCode(code).then(function () {
        $("inviteCodeSet").value = "";
        $("inviteMsg").textContent = "فُعّل كود الدعوة. أرسله لمن تدعوهم مع الرابط أو منفصلًا.";
        renderSurveyControl();
        A.refreshTeam().then(renderLog);
      });
    });
    $("clearInviteBtn").addEventListener("click", function () {
      S.setInviteCode("").then(function () {
        $("inviteCodeSet").value = "";
        $("inviteMsg").textContent = "أُلغي كود الدعوة؛ التعبئة بالرابط المباشر فقط.";
        renderSurveyControl();
        A.refreshTeam().then(renderLog);
      });
    });
    renderSurveyControl();
  }

  $("togglePwBtn").addEventListener("click", function () {
    var box = $("changePwBox"), open = box.classList.toggle("hidden") === false;
    $("togglePwBtn").setAttribute("aria-expanded", open ? "true" : "false");
    if (open) $("curPw").focus();
  });
  $("changePwBtn").addEventListener("click", function () {
    var cur = $("curPw").value, nw = $("newPw").value, cf = $("confirmPw").value;
    if (!cur) { $("changePwMsg").textContent = "أدخل كلمة المرور الحالية أولًا."; return; }
    if (nw.length < 6) { $("changePwMsg").textContent = "كلمة المرور الجديدة 6 أحرف على الأقل، اختر كلمة بسيطة تتذكرها."; return; }
    if (nw !== cf) { $("changePwMsg").textContent = "كلمة المرور الجديدة وتأكيدها غير متطابقين."; return; }
    A.changePassword(cur, nw).then(function () {
      $("curPw").value = ""; $("newPw").value = ""; $("confirmPw").value = "";
      $("changePwMsg").textContent = "تم تغيير كلمة المرور بنجاح. استخدم الجديدة عند الدخول القادم.";
    }).catch(function (e) { $("changePwMsg").textContent = e; });
  });

  /* تحميل الردود والإعدادات وحسابات الفريق من الخادم */
  $("tableArea").innerHTML = '<div class="empty">جارٍ تحميل الردود من الخادم…</div>';
  Promise.all([S.initDashboard(), A.refreshTeam()]).then(function () {
    render(); renderTeam(); renderLog(); renderSurveyControl(); renderInvites();
  }).catch(function (e) {
    $("tableArea").innerHTML = '<div class="empty">تعذر تحميل الردود: ' + esc(e) + "</div>";
  });
})();
