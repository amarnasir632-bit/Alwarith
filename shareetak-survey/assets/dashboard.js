/* لوحة الردود: إحصاءات، فلترة، تصدير، استيراد Google Forms CSV. */
(function () {
  var S = window.ShareetakStore;
  var A = window.TeamAuth;
  if (!A || !A.session()) return; /* بوابة الدخول في auth.js */
  var IS_ADMIN = A.isAdmin();
  if (!IS_ADMIN) document.querySelectorAll(".admin-only").forEach(function (el) {
    el.classList.add("hidden"); });
  function $(id) { return document.getElementById(id); }

  /* تبويبات الأقسام: قسم واحد ظاهر، والمدير فقط يرى تبويبات الإدارة */
  var TAB_NAMES = ["overview", "race", "responses", "team", "settings", "log"];
  var REDUCED = window.matchMedia("(prefers-reduced-motion: reduce)");
  /* مؤشر منزلق خلف التبويب المختار؛ offsetLeft فيزيائي فيعمل في RTL كما هو */
  var tabBar = document.querySelector(".dash-tabs"), tabIndicator = null;
  if (tabBar) {
    tabIndicator = document.createElement("span");
    tabIndicator.className = "tab-indicator";
    tabIndicator.setAttribute("aria-hidden", "true");
    tabBar.appendChild(tabIndicator);
    tabBar.classList.add("has-indicator");
  }
  function moveIndicator() {
    if (!tabIndicator) return;
    var active = tabBar.querySelector('[data-tab][aria-selected="true"]');
    if (!active || active.classList.contains("hidden")) return;
    tabIndicator.style.left = active.offsetLeft + "px";
    tabIndicator.style.width = active.offsetWidth + "px";
  }
  function showTab(name, fromClick) {
    if (TAB_NAMES.indexOf(name) < 0) name = "overview";
    if (!IS_ADMIN && ["team", "settings", "log"].indexOf(name) >= 0) name = "overview";
    document.querySelectorAll("[data-panel]").forEach(function (p) {
      p.classList.toggle("hidden", p.dataset.panel !== name);
    });
    document.querySelectorAll("[data-tab]").forEach(function (b) {
      b.setAttribute("aria-selected", b.dataset.tab === name ? "true" : "false");
    });
    moveIndicator();
    var active = tabBar && tabBar.querySelector('[data-tab][aria-selected="true"]');
    if (active && fromClick) active.scrollIntoView({ block: "nearest", inline: "nearest",
      behavior: REDUCED.matches ? "auto" : "smooth" });
    if (location.hash !== "#" + name)
      history.replaceState(null, "", location.pathname + location.search + "#" + name);
  }
  document.querySelectorAll("[data-tab]").forEach(function (b) {
    b.addEventListener("click", function () { showTab(b.dataset.tab, true); });
  });
  window.addEventListener("resize", moveIndicator);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(moveIndicator);
  /* حذف صف: انزلاق واختفاء بعد نجاح الخادم فقط، ثم إعادة الرسم؛ فوري عند تقليل الحركة */
  function animateOut(el, done) {
    if (!el || REDUCED.matches) { done(); return; }
    el.style.height = el.offsetHeight + "px";
    requestAnimationFrame(function () {
      el.classList.add("row-leaving");
      el.style.height = "0"; el.style.paddingTop = "0"; el.style.paddingBottom = "0";
      el.style.marginTop = "0"; el.style.marginBottom = "0";
    });
    setTimeout(done, 270);
  }
  showTab((location.hash || "").replace("#", "") || "overview");
  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }
  function val(v) { return Array.isArray(v) ? v.join("؛ ") : (v || ""); }
  /* قيم النموذج القديم طويلة («ربما، أحتاج تفاصيل»، «نعم بشرط») —
     تُطبَّع لفئات الاستبيان الحالي حتى لا تسقط من المؤشرات */
  function publishCat(v) {
    v = String(v || "").trim();
    if (!v) return "";
    if (v.indexOf("بشرط") >= 0 || v === "بشروط") return "بشروط";
    if (v.indexOf("ربما") === 0) return "ربما";
    if (v.indexOf("نعم") === 0) return "نعم";
    if (v.indexOf("لا") === 0) return "لا";
    return v;
  }
  function trialCat(v) {
    v = String(v || "").trim();
    if (!v) return "";
    if (v.indexOf("ربما") === 0) return "ربما";
    if (v.indexOf("نعم") === 0) return "نعم";
    if (v.indexOf("لا") === 0) return "لا";
    return v;
  }

  var FIELDS = [
    ["createdAt", "التاريخ"], ["source", "المصدر"],
    ["referredByName", "أُحيل بواسطة"], ["pharmacy", "الصيدلية"],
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
    ["multipleTradeNames", "أكثر من اسم تجاري للدواء"], ["citizenDifferentName", "طلب المواطن باسم مختلف"],
    ["willingScientificName", "إدخال الاسم العلمي والمادة الفعالة"], ["willingArabicEnglish", "إدخال الاسم بالعربي والإنجليزي"],
    ["acceptSharedNames", "قبول اقتراح أسماء من صيدليات أخرى"],
    ["paymentMethods", "طرق الدفع"], ["receiptPrinting", "طباعة فواتير"],
    ["returnsHandling", "مرتجعات"], ["supplierReceiving", "استلام موردين"],
    ["initialStockSource", "مصدر الإدخال الأولي"], ["publishQuantity", "نشر الكمية"],
    ["medicineReservation", "حجز دواء"], ["expiryAlertLead", "مهلة تنبيه الصلاحية"],
    ["topPriority", "أهم ميزة"]
  ];

  var CORE_COUNT = 14;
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
      if (p && publishCat(r.publishConsent) !== p) return false;
      if (t && trialCat(r.trialReadiness) !== t) return false;
      if (src && r.source !== src) return false;
      if (comp && completeness(r) !== comp) return false;
      if (q && (r.pharmacy + " " + r.neighborhood + " " + r.whatsapp).indexOf(q) < 0) return false;
      return true;
    }).sort(function (a, b) { return String(b.createdAt).localeCompare(String(a.createdAt)); });
  }

  var CHART_COLORS = ["#0E7BFF", "#0B2D5B", "#38b6a5", "#f2a541", "#7c5cbf", "#d64560"];
  function pctNum(part, total) { return total ? Math.round(part / total * 100) : 0; }
  function countsOf(list, field) {
    var counts = {};
    list.forEach(function (r) {
      /* اختيار متعدد في النموذج القديم: كل اختيار يُحسب،
         والنسبة من عدد المجيبين لا من عدد الاختيارات */
      val(r[field]).split(/[؛;]/).map(function (x) { return x.trim(); })
        .filter(Boolean).forEach(function (v) {
          counts[v] = (counts[v] || 0) + 1;
        });
    });
    return Object.keys(counts).map(function (k) { return [k, counts[k]]; })
      .sort(function (a, b) { return b[1] - a[1] || a[0].localeCompare(b[0]); });
  }
  function ring(pct) {
    var c = 2 * Math.PI * 30;
    return '<svg class="ring" viewBox="0 0 74 74" role="img" aria-label="' + pct + '٪">' +
      '<circle class="track" cx="37" cy="37" r="30" fill="none" stroke-width="9"/>' +
      '<circle class="arc" cx="37" cy="37" r="30" fill="none" stroke-width="9" ' +
      'stroke-dasharray="' + (c * pct / 100).toFixed(1) + " " + c.toFixed(1) +
      '" transform="rotate(-90 37 37)"/>' +
      '<text x="37" y="43" text-anchor="middle" font-size="17">' + pct + '٪</text></svg>';
  }
  function kpiCard(part, total, label, sub) {
    var pct = pctNum(part, total);
    return '<div class="stat">' + ring(total ? pct : 0) + '<div>' +
      '<div class="num">' + (total ? pct + "٪" : "—") + "</div>" +
      '<div class="lbl">' + esc(label) + "</div>" +
      '<div class="sub">' + esc(sub) + "</div></div></div>";
  }
  function bars(el, list, field, limit) {
    var rows = countsOf(list, field);
    var answered = list.filter(function (r) { return val(r[field]).trim(); }).length;
    if (!answered) {
      el.innerHTML = '<div class="chart-empty">لا بيانات بعد — تظهر هنا عند وصول ردود حقيقية.</div>';
      return;
    }
    var shown = limit ? rows.slice(0, limit) : rows;
    var rest = rows.slice(shown.length).reduce(function (s, r) { return s + r[1]; }, 0);
    if (rest) shown = shown.concat([["أخرى / مناطق إضافية", rest]]);
    var max = shown[0][1];
    el.innerHTML = shown.map(function (r) {
      return '<div class="bar-row"><span class="bar-label">' + esc(r[0]) +
        '</span><span class="bar"><i style="width:' + Math.max(4, r[1] / max * 100) +
        '%"></i></span><span class="bar-val">' + r[1] + " · " +
        pctNum(r[1], answered) + "٪</span></div>";
    }).join("");
  }
  function donut(el, list, field) {
    var rows = countsOf(list, field);
    var answered = rows.reduce(function (s, r) { return s + r[1]; }, 0);
    if (!answered) {
      el.innerHTML = '<div class="chart-empty">لا بيانات بعد — يظهر التوزيع عند إجابة الصيادلة عن سؤال النظام الحالي.</div>';
      return;
    }
    var r = 52, c = 2 * Math.PI * r, offset = 0;
    var arcs = rows.map(function (row, i) {
      var len = c * row[1] / answered;
      var seg = '<circle cx="66" cy="66" r="' + r + '" fill="none" stroke="' +
        CHART_COLORS[i % CHART_COLORS.length] + '" stroke-width="20" stroke-dasharray="' +
        Math.max(0, len - 2).toFixed(1) + " " + (c - Math.max(0, len - 2)).toFixed(1) +
        '" stroke-dashoffset="' + (-offset).toFixed(1) + '" transform="rotate(-90 66 66)"/>';
      offset += len;
      return seg;
    }).join("");
    el.innerHTML = '<div class="donut-wrap"><svg class="donut" viewBox="0 0 132 132" role="img">' +
      arcs + '<text class="center-num" x="66" y="66" text-anchor="middle" font-size="26">' +
      answered + '</text><text class="center-lbl" x="66" y="86" text-anchor="middle" font-size="12">إجابة</text></svg>' +
      '<div class="legend">' + rows.map(function (row, i) {
        return '<div class="legend-row"><span class="dot" style="background:' +
          CHART_COLORS[i % CHART_COLORS.length] + '"></span><span class="legend-name">' +
          esc(row[0]) + '</span><span class="legend-val">' + row[1] + " · " +
          pctNum(row[1], answered) + "٪</span></div>";
      }).join("") + "</div></div>";
  }
  function trend(el, list) {
    var byDay = {};
    list.forEach(function (r) {
      var d = String(r.createdAt || "").slice(0, 10);
      if (/^\d{4}-\d{2}-\d{2}$/.test(d)) byDay[d] = (byDay[d] || 0) + 1;
    });
    var days = Object.keys(byDay).sort().slice(-14);
    if (!days.length) {
      el.innerHTML = '<div class="chart-empty">لا ردود حقيقية بعد — يظهر الاتجاه اليومي هنا.</div>';
      return;
    }
    var max = Math.max.apply(null, days.map(function (d) { return byDay[d]; }));
    el.innerHTML = '<div class="trend">' + days.map(function (d) {
      return '<div class="trend-col" title="' + d + ": " + byDay[d] + ' رد">' +
        '<span class="trend-num">' + byDay[d] + '</span>' +
        '<span class="trend-bar" style="height:' + Math.max(6, byDay[d] / max * 104) + 'px"></span>' +
        '<span class="trend-day">' + d.slice(5) + "</span></div>";
    }).join("") + "</div>";
  }
  function renderAnalytics(all, real) {
    var total = real.length;
    var complete = real.filter(function (r) { return completeness(r) === "مكتمل SRS"; }).length;
    var partial = real.filter(function (r) { return completeness(r) === "جزئي"; }).length;
    var publishYes = real.filter(function (r) { return publishCat(r.publishConsent) === "نعم"; }).length;
    var publishCond = real.filter(function (r) { return publishCat(r.publishConsent) === "بشروط"; }).length;
    var publishMaybe = real.filter(function (r) { return publishCat(r.publishConsent) === "ربما"; }).length;
    var publishNo = real.filter(function (r) { return publishCat(r.publishConsent) === "لا"; }).length;
    var trialYes = real.filter(function (r) { return trialCat(r.trialReadiness) === "نعم"; }).length;
    var trialMaybe = real.filter(function (r) { return trialCat(r.trialReadiness) === "ربما"; }).length;
    var trialNo = real.filter(function (r) { return trialCat(r.trialReadiness) === "لا"; }).length;
    var sysAnswered = real.filter(function (r) { return val(r.currentSystemStatus); }).length;
    var noSystem = real.filter(function (r) {
      return String(r.currentSystemStatus || "").indexOf("ما عندي") >= 0; }).length;
    $("analyticsNote").textContent = total
      ? "من " + total + " ردًا حقيقيًا (من أصل " + all.length + " شاملًا التجريبية) — النسب من الردود الحقيقية فقط."
      : "لا ردود حقيقية بعد — النسب والمخططات تظهر عند وصولها، والتجريبية مستبعدة.";
    $("stats").innerHTML =
      '<div class="stat"><div><div class="num">' + total + "</div>" +
      '<div class="lbl">عدد الردود الحالي</div>' +
      '<div class="sub">رد حقيقي' +
      (all.length !== total ? " · " + all.length + " شاملًا التجريبية" : "") +
      "</div></div></div>" +
      kpiCard(complete, total, "اكتمال SRS",
        complete + " من " + total + " مكتمل" + (partial ? " · " + partial + " جزئي" : "")) +
      kpiCard(publishYes, total, "موافقة نشر التوفر (نعم صريحة)",
        publishYes + " نعم · " + publishCond + " بشروط · " +
        publishMaybe + " ربما · " + publishNo + " لا — من " + total) +
      kpiCard(trialYes, total, "الاستعداد للتجربة (نعم صريحة)",
        trialYes + " نعم · " + trialMaybe + " ربما · " + trialNo +
        " لا — من " + total) +
      kpiCard(noSystem, sysAnswered, "بلا نظام حاليًا",
        sysAnswered ? noSystem + " من " + sysAnswered + " أجابوا عن وضع النظام"
          : "لم يجب أحد بعد عن وضع النظام");
    bars($("barsProblem"), real, "biggestProblem");
    bars($("barsStock"), real, "stockMethod");
    donut($("donutSystem"), real, "currentSystemStatus");
    bars($("barsCitizenSearch"), real, "citizenSearchMethod");
    bars($("barsNeighborhood"), real, "neighborhood", 8);
    trend($("trendDaily"), real);
  }

  /* مسابقة الفريق: رابطي الشخصي + لوحة الترتيب (مدير ومشاهد) */
  var refLoading = false;
  function loadLeaderboard() {
    if (refLoading || !$("leaderboardArea")) return;
    refLoading = true;
    S.api("/api/referral/leaderboard").then(function (d) {
      var link = location.origin +
        location.pathname.replace(/dashboard\.html$/, "") + "?ref=" + d.me.ref;
      $("myRefLink").value = link;
      var medals = ["الأول", "الثاني", "الثالث"];
      var lanes = (d.rows || []).map(function (m) {
        return { rank: m.rank, name: m.name,
          count: m.count, percent: m.percent, mine: m.username === d.me.username };
      });
      lanes.push({ rank: "—", name: "مباشر (بدون رابط عضو)",
        count: d.direct.count, percent: d.direct.percent, direct: true });
      var crown = '<svg width="44" height="34" viewBox="0 0 44 34" aria-hidden="true">' +
        '<path d="M4 28 L2 8 L14 17 L22 4 L30 17 L42 8 L40 28 Z" fill="#f2a541" stroke="#b9770e" stroke-width="2" stroke-linejoin="round"/>' +
        '<rect x="4" y="28" width="36" height="4" rx="2" fill="#b9770e"/></svg>';
      var leaders = (d.rows || []).filter(function (m) { return m.rank === 1 && m.count > 0; });
      var leaderBox = 'style="text-align:center;background:linear-gradient(180deg,#fff8e6,#fff);' +
        'border:2px solid #f2a541;border-radius:16px;padding:16px 12px 12px;margin:12px 0"';
      if ($("raceLeader")) $("raceLeader").innerHTML = leaders.length
        ? '<div ' + leaderBox + ' role="status" aria-label="المتصدر">' + crown +
          '<div style="font-size:13px;color:#b9770e;font-weight:700">' +
          (leaders.length > 1 ? "تعادل في المركز الأول" : "صاحب المركز الأول") + "</div>" +
          '<div style="font-size:26px;font-weight:900;color:#0B2D5B;line-height:1.3">' +
          leaders.map(function (m) {
            return esc(m.name) + (m.username === d.me.username ? ' <span style="background:#d81b60;color:#fff;border-radius:999px;padding:1px 10px;font-size:15px;vertical-align:middle">أنت</span>' : "");
          }).join(" و ") + "</div>" +
          '<div style="font-size:16px;font-weight:700">' + leaders[0].count +
          " رد · " + leaders[0].percent + "٪</div></div>"
        : '<div ' + leaderBox + ' role="status">' + crown +
          '<div style="font-size:20px;font-weight:900;color:#0B2D5B">لا متصدر بعد</div>' +
          '<div class="note">أول رد يصل عبر رابط عضو يتوّج صاحبه هنا.</div></div>';
      var max = Math.max(1, Math.max.apply(null, lanes.map(function (l) { return l.count; })));
      $("leaderboardArea").innerHTML = lanes.map(function (l) {
        var w = Math.round(l.count / max * 100);
        return '<div style="margin-top:14px">' +
          '<div style="display:flex;justify-content:space-between;gap:8px;flex-wrap:wrap">' +
          "<strong>" + (l.rank === "—" ? "" : "المركز " + (l.rank || "—") + " · ") + esc(l.name) +
          (l.mine ? ' <span style="background:#d81b60;color:#fff;border-radius:999px;padding:0 9px;font-size:13px">أنت</span>' : "") +
          (l.count && medals[l.rank - 1] ? " (" + medals[l.rank - 1] + ")" : "") + "</strong>" +
          "<span>" + l.count + " رد · " + l.percent + "٪</span></div>" +
          '<div style="height:22px;border-radius:999px;background:#e8eef6;overflow:hidden;margin-top:5px" ' +
          'role="img" aria-label="' + esc(l.name) + ": " + l.count + ' رد">' +
          '<div style="height:100%;width:' + Math.max(l.count ? 6 : 0, w) + "%;border-radius:999px;" +
          "background:" + (l.direct ? "#94a3b8" : l.mine ? "#f2a541" : "#0E7BFF") +
          ';transition:width .6s"></div></div></div>';
      }).join("") +
        '<p class="note">المجموع ' + d.total +
        " ردًا حقيقيًا. الشريط الأطول هو المتقدم، والنسبة من مجموع الردود الحقيقية.</p>";
    }).catch(function () {
      $("leaderboardArea").innerHTML =
        '<p class="empty">تعذر تحميل الترتيب — حدّث الصفحة.</p>';
    }).then(function () { refLoading = false; });
  }
  if ($("copyRefBtn")) $("copyRefBtn").addEventListener("click", function () {
    copyText($("myRefLink").value, this);
  });

  function render() {
    var all = S.all(), rows = filtered();
    var real = all.filter(function (r) { return !r.demo; });
    renderAnalytics(all, real);
    loadLeaderboard();

    var hoods = Array.from(new Set(all.map(function (r) { return r.neighborhood; }).filter(Boolean)));
    var cur = $("fNeighborhood").value;
    $("fNeighborhood").innerHTML = '<option value="">كل الأحياء</option>' +
      hoods.map(function (h) { return "<option" + (h === cur ? " selected" : "") + ">" + esc(h) + "</option>"; }).join("");

    if (!rows.length) {
      $("tableArea").innerHTML = '<div class="empty">لا توجد ردود مطابقة.<br>امسح الفلاتر أو املأ الاستبيان أولًا.</div>';
      return;
    }
    /* بطاقة رد مقروءة هاتف أولًا: رأس + ملخص + أقسام، والفارغ مخفي */
    var LABEL = {}; FIELDS.forEach(function (f) { LABEL[f[0]] = f[1]; });
    function kvRow(r, key) {
      var v = val(r[key]).trim();
      if (!v) return "";
      return '<div class="kv"><span class="kv-k">' + esc(LABEL[key] || key) +
        '</span><span class="kv-v">' + esc(v) + "</span></div>";
    }
    function section(title, r, keys) {
      var body = keys.map(function (k) { return kvRow(r, k); }).join("");
      return body ? '<section class="resp-sec"><h4>' + title + "</h4>" + body + "</section>" : "";
    }
    var SRS_SECTION_KEYS = FIELDS.slice(CORE_COUNT).map(function (f) { return f[0]; })
      .filter(function (k) { return ["respondentRole", "branchesCount"].indexOf(k) < 0; });
    $("tableArea").innerHTML = '<div class="resp-grid">' + rows.map(function (r) {
      var comp = completeness(r);
      var badges = (r.demo ? '<span class="badge demo">تجريبي</span>' : "")
        + (r.source ? '<span class="badge imported">' + esc(r.source) + "</span>" : "")
        + '<span class="badge">' + comp + "</span>"
        + (r.referredByName ? '<span class="badge ref">أُحيل بواسطة: ' + esc(r.referredByName) + "</span>" : "");
      var facts = [["biggestProblem", "أكبر مشكلة"], ["stockMethod", "إدارة المخزون"],
        ["publishConsent", "نشر التوفر"], ["trialReadiness", "التجربة"],
        ["dailySales", "المبيعات اليومية"], ["devices", "الأجهزة"]]
        .filter(function (f) { return val(r[f[0]]).trim(); }).slice(0, 4);
      var summary = facts.length ? '<div class="resp-summary">' + facts.map(function (f) {
        return '<div class="fact"><span class="fact-k">' + f[1] + '</span>' +
          '<span class="fact-v">' + esc(val(r[f[0]])) + "</span></div>";
      }).join("") + "</div>" : "";
      var srsBody = SRS_SECTION_KEYS.map(function (k) { return kvRow(r, k); }).join("");
      var srsCount = SRS_SECTION_KEYS.filter(function (k) { return val(r[k]).trim(); }).length;
      if (r.extra) {
        var extraRows = Object.keys(r.extra).filter(function (k) { return r.extra[k]; })
          .map(function (k) {
            return '<div class="kv"><span class="kv-k">' + esc(k) +
              '</span><span class="kv-v">' + esc(r.extra[k]) + "</span></div>";
          }).join("");
        if (extraRows) { srsBody += extraRows; srsCount += Object.keys(r.extra).filter(function (k) { return r.extra[k]; }).length; }
      }
      var srs = srsBody
        ? '<details class="resp-srs"><summary>تفاصيل SRS (' + srsCount + ' إجابة) — اضغط للفتح</summary>' + srsBody + "</details>"
        : "";
      var meta = [r.neighborhood, String(r.createdAt || "").slice(0, 10)].filter(Boolean).join(" · ");
      return '<article class="resp-card"><header class="resp-head">' +
        "<h3>" + esc(r.pharmacy || "صيدلية بلا اسم") + "</h3>" +
        (meta ? '<div class="resp-meta">' + esc(meta) + "</div>" : "") +
        '<div class="resp-badges">' + badges + "</div></header>" + summary +
        section("بيانات الصيدلية", r, ["pharmacy", "neighborhood", "whatsapp", "respondentRole", "branchesCount"]) +
        section("التشغيل الحالي", r, ["stockMethod", "biggestProblem", "dailySales", "devices"]) +
        section("الموافقات والتواصل", r, ["publishConsent", "publishConditions", "trialReadiness", "contactMethod", "referredByName"]) +
        srs +
        '<footer class="resp-actions">' +
        (comp !== "مكتمل SRS"
          ? '<button class="btn gold small" data-follow="' + esc(r.pharmacy) + '" type="button">رسالة متابعة</button>' : "") +
        (IS_ADMIN ? '<button class="btn danger small" data-del="' + r.id + '" type="button">حذف الرد</button>' : "") +
        "</footer></article>";
    }).join("") + "</div>";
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
          var card = b.closest(".resp-card");
          S.remove(b.dataset.del)
            .then(function () { animateOut(card, render); })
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
    ["citizenInquiries", /استفسارات/i], ["citizenSearchMethod", /وسيلة.*بحث|يبحث عن الدواء/i], ["citizenSearchReason", /سبب.*وسيلة|ليه اخترت/i],
    ["multipleTradeNames", /أكثر من اسم تجاري/i], ["citizenDifferentName", /باسم مختلف عن الاسم المسجل/i],
    ["willingScientificName", /اسمه العلمي والمادة الفعالة/i], ["willingArabicEnglish", /بالعربي وبالإنجليزي/i],
    ["acceptSharedNames", /يقترحهما عليك|من صيدلية أخرى/i], ["paymentMethods", /طرق الدفع|بنكك/i],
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
        if (r.publishConsent) r.publishConsent = publishCat(r.publishConsent);
        if (r.trialReadiness) r.trialReadiness = trialCat(r.trialReadiness);
        if (r.biggestProblem)
          r.biggestProblem = r.biggestProblem.split(";").map(function (x) {
            return x.trim(); }).filter(Boolean).join("؛ ");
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
        var row = b.closest("tr");
        A.deleteUser(username).then(function () {
          $("teamMsg").textContent = "حُذف حساب «" + name + "» (" + username + ").";
          animateOut(row, function () { renderTeam(); renderLog(); });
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
        "<table><thead><tr><th>العنوان</th><th>الدور</th><th>أنشأها</th><th>تنتهي</th><th></th></tr></thead><tbody>" +
        rows.map(function (r) {
          return "<tr><td>" + esc(r.title || "—") + "</td><td>" + esc(r.role) + (r.expired ? " (منتهية)" : "") +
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
              return '<div style="margin-top:12px">' +
                '<label style="font-weight:800;color:var(--burgundy)">عنوان الرابط ' +
                '<span class="hint" style="font-weight:400;color:var(--muted)">(عدّله كما تريد، يُحفظ مع الدعوة)</span></label>' +
                '<input type="text" data-invite-title="' + i + '" maxlength="80" ' +
                'style="margin-top:4px" value="الرابط ' + (ORDINALS[i] || (i + 1)) + '">' +
                '<div class="filters" style="margin-top:6px">' +
                '<input type="text" readonly dir="ltr" style="text-align:left;flex:1;min-width:220px" value="' +
                esc(link) + '">' +
                '<button class="btn gold small" type="button" data-copy-invite="' + i +
                '">نسخ</button></div></div>';
            }).join("");
          function inviteTitle(i) {
            var input = document.querySelector('[data-invite-title="' + i + '"]');
            var t = input ? input.value.trim() : "";
            return t || ("الرابط " + (ORDINALS[i] || (i + 1)));
          }
          document.querySelectorAll("[data-invite-title]").forEach(function (input) {
            input.addEventListener("change", function () {
              var inv = list[+input.dataset.inviteTitle];
              if (!inv || !inv.id) return;
              S.api("/api/invites/" + encodeURIComponent(inv.id) + "/title",
                { method: "POST", body: { title: input.value.trim() } })
                .then(function () { renderInvites(); })
                .catch(function () {});
            });
          });
          document.querySelectorAll("[data-copy-invite]").forEach(function (b) {
            b.addEventListener("click", function () {
              var i = +b.dataset.copyInvite;
              copyText(inviteTitle(i) + "\n" + links[i], b);
            });
          });
          $("copyAllInvitesBtn").addEventListener("click", function () {
            copyText(links.map(function (link, i) {
              return inviteTitle(i) + "\n" + link;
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
    box.classList.toggle("disclose-in", open);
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
