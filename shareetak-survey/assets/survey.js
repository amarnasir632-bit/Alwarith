/* منطق صفحة الاستبيان — لتعديل الأسئلة عدّل index.html،
   ولتعديل التحقق عدّل هنا. */
(function () {
  var S = window.ShareetakStore;
  var state = S.loadDraft();
  var step = 1;
  var TOTAL_STEPS = 10;
  var labels = { 1: "بيانات الصيدلية", 2: "شغلك اليومي", 3: "التجربة والنشر",
    4: "تفاصيل إضافية اختيارية", 5: "تفاصيل إضافية (1 من 6)",
    6: "تفاصيل إضافية (2 من 6)", 7: "تفاصيل إضافية (3 من 6)",
    8: "تفاصيل إضافية (4 من 6)", 9: "تفاصيل إضافية (5 من 6)",
    10: "تفاصيل إضافية (6 من 6)" };
  /* تفرع SRS حسب وضع الصيدلية الحالي (قرار عمار 2026-12-20) */
  var BRANCHES = {
    "نعم، شغال كويس": { key: "good",
      fields: ["currentSystemName", "systemSatisfaction", "systemMissing",
        "switchReason", "currentSystemCost"] },
    "عندي لكن قديم أو فيه مشاكل": { key: "old",
      fields: ["systemProblems", "breakdownFrequency", "switchTrigger"] },
    "ما عندي نظام": { key: "none",
      fields: ["currentManagement", "biggestPainNoSystem", "systemFears",
        "startEncouragement"] }
  };
  var BRANCH_FIELDS = ["currentSystemName", "systemSatisfaction", "systemMissing",
    "switchReason", "currentSystemCost", "systemProblems", "breakdownFrequency",
    "switchTrigger", "currentManagement", "biggestPainNoSystem", "systemFears",
    "startEncouragement"];
  function branch() { return BRANCHES[state.currentSystemStatus] || null; }
  function relevantSrsFields() {
    var b = branch();
    var fields = ["currentSystemStatus"].concat(b ? b.fields : [], SRS_FIELDS);
    /* من لا نظام له لا يُسأل عن النسخ الاحتياطي */
    if (b && b.key === "none")
      fields = fields.filter(function (f) { return f !== "backupMethod"; });
    return fields;
  }
  var SRS_FIELDS = ["sellUnit","creditSales","discounts","alerts","barcode",
    "itemsCount","staffCount","rolesNeeded","internetOutage","powerOutage",
    "backupMethod","publishPrices","chronicList","respondentRole","branchesCount",
    "citizenInquiries","citizenSearchMethod","citizenSearchReason",
    "multipleTradeNames","citizenDifferentName","willingScientificName",
    "willingArabicEnglish","acceptSharedNames",
    "paymentMethods","receiptPrinting","returnsHandling",
    "supplierReceiving","initialStockSource","publishQuantity",
    "medicineReservation","expiryAlertLead","topPriority","reports"];
  function srsAnswered() {
    return relevantSrsFields().filter(function (f) {
      var v = state[f]; return Array.isArray(v) ? v.length > 0 : !!v;
    }).length;
  }
  function renderSrsProgress() {
    var n = srsAnswered(), total = relevantSrsFields().length;
    if ($("srsProgress")) $("srsProgress").textContent =
      "أجبت على " + n + " من " + total + " سؤالًا إضافيًا — كل إجابة بتفرق، والباقي اختياري.";
    if ($("srsBar")) $("srsBar").style.width = Math.round(n / total * 100) + "%";
  }
  var settings = { open: true, inviteHash: "" };
  var inviteOk = false;
  var inviteCode = sessionStorage.getItem("shareetak_invite_code") || "";

  function $(id) { return document.getElementById(id); }
  function showErr(field, on) {
    var e = $("err-" + field);
    if (e) e.classList.toggle("show", !!on);
    if (on && e) setTimeout(function () {
      e.scrollIntoView({ block: "center", behavior: "smooth" });
    }, 50);
    return !on;
  }
  function saveDraft() {
    ["pharmacy", "neighborhood", "whatsapp", "citizenSearchReason",
     "publishConditions", "currentSystemName"].forEach(function (f) {
      if ($(f)) state[f] = $(f).value.trim();
    });
    state.contactConsent = $("contactConsent").checked;
    S.saveDraft(state);
  }
  function goto(n) {
    step = n;
    document.querySelectorAll(".step").forEach(function (s) {
      s.classList.toggle("hidden", +s.dataset.step !== n);
    });
    $("bar").style.width = (n / TOTAL_STEPS * 100) + "%";
    $("stepLabel").textContent = "الخطوة " + n + " من " + TOTAL_STEPS + " — " + labels[n];
    $("srsProgressWrap").classList.toggle("hidden", n < 5);
    if (n >= 5) renderSrsProgress();
    /* التمرير لبطاقة الخطوة لا لأعلى الصفحة، حتى لا يتكرر البطل والخصوصية كل خطوة */
    var top = $("formArea").getBoundingClientRect().top + window.scrollY - 8;
    window.scrollTo({ top: top, behavior: "smooth" });
  }

  /* استعادة المسودة */
  ["pharmacy", "neighborhood", "whatsapp", "citizenSearchReason",
   "publishConditions", "currentSystemName"].forEach(function (f) {
    if (state[f] && $(f)) $(f).value = state[f];
    if ($(f)) $(f).addEventListener("input", function () { saveDraft(); renderSrsProgress(); });
  });
  $("contactConsent").checked = !!state.contactConsent;
  $("contactConsent").addEventListener("change", saveDraft);

  /* «أخرى» مع إجابة يدوية لكل سؤال رقائق في SRS: تُحفظ الإجابة
     بصيغة «أخرى: النص» داخل الحقل نفسه فتصل اللوحة والتصدير بوضوح */
  document.querySelectorAll(".srs-step .chips").forEach(function (group) {
    var field = group.dataset.field;
    if (field === "currentSystemStatus") return; /* سؤال التفرع بلا «أخرى» */
    var hasOther = Array.from(group.querySelectorAll(".chip")).some(function (c) {
      return c.textContent.trim() === "أخرى"; });
    if (!hasOther) {
      var b = document.createElement("button");
      b.type = "button"; b.className = "chip"; b.textContent = "أخرى";
      group.appendChild(b);
    }
    var wrap = document.createElement("div");
    wrap.className = "other-wrap hidden";
    wrap.innerHTML = '<label for="' + field + 'Other">اكتب إجابتك ' +
      '<span class="hint">(اختياري)</span></label>' +
      '<input type="text" id="' + field + 'Other" placeholder="اكتب هنا بكلماتك">';
    group.parentNode.appendChild(wrap);
  });
  function otherText(field) {
    var v = state[field];
    if (Array.isArray(v)) {
      var hit = v.find(function (x) { return x === "أخرى" || x.indexOf("أخرى: ") === 0; });
      return hit && hit.length > 7 ? hit.slice(7) : "";
    }
    return typeof v === "string" && v.indexOf("أخرى: ") === 0 ? v.slice(7) : "";
  }
  function otherSelected(field) {
    var v = state[field];
    if (Array.isArray(v)) return v.some(function (x) {
      return x === "أخرى" || x.indexOf("أخرى: ") === 0; });
    return v === "أخرى" || (typeof v === "string" && v.indexOf("أخرى: ") === 0);
  }
  function syncOtherWrap(field) {
    var input = $(field + "Other");
    if (!input) return;
    input.parentNode.classList.toggle("hidden", !otherSelected(field));
    if (document.activeElement !== input) input.value = otherText(field);
  }
  document.querySelectorAll(".other-wrap input").forEach(function (input) {
    var field = input.id.replace(/Other$/, "");
    input.addEventListener("input", function () {
      var text = input.value.trim();
      var val = text ? "أخرى: " + text : "أخرى";
      if (Array.isArray(state[field])) {
        state[field] = state[field].filter(function (x) {
          return x !== "أخرى" && x.indexOf("أخرى: ") !== 0; }).concat([val]);
      } else state[field] = val;
      saveDraft(); renderSrsProgress();
    });
  });

  /* إظهار/إخفاء الحقول المشروطة: شروط النشر، ووسيلة التواصل والموافقة */
  function syncConditional() {
    $("publishConditionsWrap").classList.toggle("hidden",
      state.publishConsent !== "بشروط");
    var wantsTrial = state.trialReadiness === "نعم" || state.trialReadiness === "ربما";
    $("contactBlock").classList.toggle("hidden", !wantsTrial);
    if (!wantsTrial) {
      showErr("contactConsent", false); showErr("contactMethod", false);
    }
    var b = branch();
    document.querySelectorAll("[data-branch]").forEach(function (q) {
      q.classList.toggle("hidden", !b || q.dataset.branch !== b.key);
    });
    document.querySelectorAll("[data-hide-branch]").forEach(function (q) {
      q.classList.toggle("hidden", !!b && q.dataset.hideBranch === b.key);
    });
  }

  /* الرقائق */
  document.querySelectorAll(".chips").forEach(function (group) {
    var field = group.dataset.field, multi = group.dataset.multi;
    group.querySelectorAll(".chip").forEach(function (chip) {
      var val = chip.textContent.trim();
      chip.setAttribute("aria-pressed", val === "أخرى" ? otherSelected(field)
        : multi ? (state[field] || []).indexOf(val) >= 0 : state[field] === val);
      chip.addEventListener("click", function () {
        if (multi) {
          var arr = state[field] || [];
          if (val === "أخرى") {
            if (otherSelected(field)) {
              state[field] = arr.filter(function (x) {
                return x !== "أخرى" && x.indexOf("أخرى: ") !== 0; });
              chip.setAttribute("aria-pressed", false);
            } else {
              var t = otherText(field);
              state[field] = arr.concat([t ? "أخرى: " + t : "أخرى"]);
              chip.setAttribute("aria-pressed", true);
            }
          } else {
            var i = arr.indexOf(val);
            if (i >= 0) arr.splice(i, 1); else arr.push(val);
            state[field] = arr;
            chip.setAttribute("aria-pressed", i < 0);
          }
        } else if (val === "أخرى") {
          group.querySelectorAll(".chip").forEach(function (c) {
            c.setAttribute("aria-pressed", c === chip);
          });
          var ot = otherText(field);
          state[field] = ot ? "أخرى: " + ot : "أخرى";
        } else {
          group.querySelectorAll(".chip").forEach(function (c) {
            c.setAttribute("aria-pressed", c === chip);
          });
          state[field] = val;
        }
        showErr(field, false);
        syncOtherWrap(field);
        syncConditional();
        saveDraft();
        renderSrsProgress();
      });
    });
  });

  document.querySelectorAll(".srs-step .chips").forEach(function (g) {
    syncOtherWrap(g.dataset.field); });
  syncConditional();

  /* بوابة الاستبيان الخاص: إغلاق أو كود دعوة قبل التعبئة */
  function applyGate() {
    settings = S.getSettings();
    if (!settings.open) {
      $("closedGate").classList.remove("hidden");
      $("inviteGate").classList.add("hidden");
      $("formArea").classList.add("hidden");
      return false;
    }
    $("closedGate").classList.add("hidden");
    if (settings.inviteHash && !inviteOk) {
      $("inviteGate").classList.remove("hidden");
      $("formArea").classList.add("hidden");
      return false;
    }
    $("inviteGate").classList.add("hidden");
    if ($("success").classList.contains("hidden"))
      $("formArea").classList.remove("hidden");
    return true;
  }
  function tryInvite(code) {
    return S.verifyInviteCode(code).then(function (ok) {
      if (ok) {
        inviteOk = true;
        inviteCode = String(code || "").trim();
        sessionStorage.setItem("shareetak_invite_code", inviteCode);
        showErr("inviteCode", false);
        applyGate();
      } else showErr("inviteCode", true);
      return ok;
    });
  }
  $("inviteBtn").addEventListener("click", function () {
    tryInvite($("inviteCodeInput").value);
  });
  $("inviteCodeInput").addEventListener("keydown", function (e) {
    if (e.key === "Enter") tryInvite($("inviteCodeInput").value);
  });
  var sb=$("startBtn"); if(sb) sb.addEventListener("click",function(){ $("formArea").scrollIntoView({behavior:"smooth"}); var p=$("pharmacy"); if(p) setTimeout(function(){p.focus({preventScroll:true});},400); });
  var urlInvite = new URLSearchParams(location.search).get("invite");
  /* مسابقة الفريق: رابط إحالة شخصي ?ref=username */
  var urlRef = new URLSearchParams(location.search).get("ref");
  if (urlRef) sessionStorage.setItem("shareetak_ref", urlRef.trim().toLowerCase());
  var refCode = sessionStorage.getItem("shareetak_ref") || "";
  /* حالة الإغلاق/الدعوة من الخادم، وهو من يفرضهما عند الإرسال */
  S.initPublic().then(function () {
    settings = S.getSettings();
    if (!settings.inviteHash) { inviteOk = true; applyGate(); return; }
    var code = urlInvite || inviteCode;
    if (code) tryInvite(code); else applyGate();
  }).catch(function () { applyGate(); });

  function validStep1() {
    saveDraft();
    var ok = true;
    ok = showErr("pharmacy", !state.pharmacy) && ok;
    ok = showErr("neighborhood", !state.neighborhood) && ok;
    ok = showErr("whatsapp", !S.validSudanesePhone(state.whatsapp)) && ok;
    return ok;
  }
  function validChips(fields) {
    var ok = true;
    fields.forEach(function (f) { ok = showErr(f, !state[f]) && ok; });
    return ok;
  }

  $("next1").addEventListener("click", function () { if (validStep1()) goto(2); });
  $("next2").addEventListener("click", function () {
    if (validChips(["stockMethod", "biggestProblem", "dailySales"])) goto(3);
  });
  document.querySelectorAll("[data-back]").forEach(function (b) {
    b.addEventListener("click", function () { goto(step - 1); });
  });

  function validStep3() {
    saveDraft();
    var ok = validChips(["devices", "publishConsent", "trialReadiness"]);
    /* الموافقة ووسيلة التواصل فقط لمن قال نعم أو ربما للتجربة */
    if (state.trialReadiness === "نعم" || state.trialReadiness === "ربما") {
      ok = showErr("contactMethod", !state.contactMethod) && ok;
      ok = showErr("contactConsent", !state.contactConsent) && ok;
    }
    return ok;
  }
  $("next3").addEventListener("click", function () { if (validStep3()) goto(4); });
  $("completeSrsBtn").addEventListener("click", function () { goto(5); });
  $("skipSrsBtn").addEventListener("click", function () { submit(); });
  document.querySelectorAll("[data-next-srs]").forEach(function (b) {
    b.addEventListener("click", function () { goto(step + 1); });
  });
  document.querySelectorAll(".submitBtn").forEach(function (b) {
    b.addEventListener("click", function () { submit(); });
  });
  function submit() {
    if (!applyGate()) return; /* أُغلق أو فُعّل كود أثناء التعبئة */
    if (!validStep3()) { goto(3); return; }
    var payload = {
      pharmacy: state.pharmacy, neighborhood: state.neighborhood,
      whatsapp: S.normalizePhone(state.whatsapp),
      stockMethod: state.stockMethod, biggestProblem: state.biggestProblem,
      dailySales: state.dailySales, devices: state.devices,
      publishConsent: state.publishConsent,
      publishConditions: state.publishConsent === "بشروط"
        ? (state.publishConditions || "") : "",
      trialReadiness: state.trialReadiness,
      contactMethod: state.trialReadiness === "لا" ? "" : (state.contactMethod || ""),
      contactConsent: state.trialReadiness !== "لا" && !!state.contactConsent,
      /* طبقة SRS الاختيارية — قد تكون فارغة ولا تعيق الإرسال */
      sellUnit: state.sellUnit || "", creditSales: state.creditSales || "",
      discounts: state.discounts || "", alerts: state.alerts || [],
      barcode: state.barcode || "", itemsCount: state.itemsCount || "",
      staffCount: state.staffCount || "", rolesNeeded: state.rolesNeeded || "",
      internetOutage: state.internetOutage || "", powerOutage: state.powerOutage || "",
      backupMethod: state.backupMethod || "", publishPrices: state.publishPrices || "",
      chronicList: state.chronicList || "", reports: state.reports || [],
      respondentRole: state.respondentRole || "", branchesCount: state.branchesCount || "",
      citizenInquiries: state.citizenInquiries || "", citizenSearchMethod: state.citizenSearchMethod || "", citizenSearchReason: state.citizenSearchReason || "",
      multipleTradeNames: state.multipleTradeNames || "", citizenDifferentName: state.citizenDifferentName || "",
      willingScientificName: state.willingScientificName || "", willingArabicEnglish: state.willingArabicEnglish || "",
      acceptSharedNames: state.acceptSharedNames || "", paymentMethods: state.paymentMethods || [],
      receiptPrinting: state.receiptPrinting || "", returnsHandling: state.returnsHandling || "",
      supplierReceiving: state.supplierReceiving || "", initialStockSource: state.initialStockSource || "",
      publishQuantity: state.publishQuantity || "", medicineReservation: state.medicineReservation || "",
      expiryAlertLead: state.expiryAlertLead || "", topPriority: state.topPriority || "",
      currentSystemStatus: state.currentSystemStatus || "",
      currentSystemName: "", systemSatisfaction: "", systemMissing: [],
      switchReason: "", currentSystemCost: "", systemProblems: [],
      breakdownFrequency: "", switchTrigger: "", currentManagement: "",
      biggestPainNoSystem: [], systemFears: [], startEncouragement: []
    };
    var b = branch();
    if (b) b.fields.forEach(function (f) {
      payload[f] = state[f] || (Array.isArray(payload[f]) ? [] : "");
    });
    if (b && b.key === "none") payload.backupMethod = "";
    var submitBtns = Array.from(document.querySelectorAll(".submitBtn"));
    var skipBtn = $("skipSBtn");
    submitBtns.forEach(function (b) {
      b.dataset.label = b.textContent; b.disabled = true; b.textContent = "جارٍ الإرسال…"; });
    if (skipBtn) { skipBtn.disabled = true; skipBtn.textContent = "جارٍ الإرسال…"; }
    var hp = $("website") ? $("website").value : "";
    var answered = srsAnswered();
    S.add(payload, inviteCode, hp, refCode).then(function () {
      S.clearDraft();
      var contactLine = state.trialReadiness === "لا"
        ? "شكرًا لوقتك، وإجابتك بتساعدنا نبني النظام صح."
        : "حنتواصل معاك خلال أسبوع لعرض تجربة النظام" +
          (state.contactMethod ? " عبر " + state.contactMethod : "") + ".";
      if (answered >= 20) {
        $("successTitle").textContent = "وصل ردك كاملًا، شكرًا ليك";
        $("successText").textContent = "أكملت التفاصيل الإضافية (" + answered +
          " إجابة) — دي بتحدد شكل النظام فعلًا. " + contactLine;
      } else if (answered > 0) {
        $("successTitle").textContent = "وصل ردك، شكرًا ليك";
        $("successText").textContent = "أجبت على " + answered +
          " من الأسئلة الإضافية. " + contactLine;
      } else {
        $("successTitle").textContent = "وصل ردك الأساسي، شكرًا ليك";
        $("successText").textContent = contactLine;
      }
      $("formArea").classList.add("hidden");
      $("success").classList.remove("hidden");
      window.scrollTo({ top: 0, behavior: "smooth" });
    }).catch(function (e) {
      submitBtns.forEach(function (b) {
        b.disabled = false; b.textContent = b.dataset.label || "إرسال الرد"; });
      if (skipBtn) { skipBtn.disabled = false; skipBtn.textContent = "تخطي وإرسال الأساسي فقط"; }
      alert(typeof e === "string" ? e : "تعذر إرسال الرد. تحقق من الإنترنت وحاول مرة أخرى.");
    });
  }
})();
