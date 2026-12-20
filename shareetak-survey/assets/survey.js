/* منطق صفحة الاستبيان — لتعديل الأسئلة عدّل index.html،
   ولتعديل التحقق عدّل هنا. */
(function () {
  var S = window.ShareetakStore;
  var state = S.loadDraft();
  var step = 1;
  var labels = { 1: "بيانات الصيدلية", 2: "شغلك اليومي", 3: "التجربة والنشر" };
  var settings = { open: true, inviteHash: "" };
  var inviteOk = false;
  var inviteCode = sessionStorage.getItem("shareetak_invite_code") || "";

  function $(id) { return document.getElementById(id); }
  function showErr(field, on) {
    var e = $("err-" + field);
    if (e) e.classList.toggle("show", !!on);
    return !on;
  }
  function saveDraft() {
    ["pharmacy", "neighborhood", "whatsapp"].forEach(function (f) {
      state[f] = $(f).value.trim();
    });
    state.contactConsent = $("contactConsent").checked;
    S.saveDraft(state);
  }
  function goto(n) {
    step = n;
    document.querySelectorAll(".step").forEach(function (s) {
      s.classList.toggle("hidden", +s.dataset.step !== n);
    });
    $("bar").style.width = (n / 3 * 100) + "%";
    $("stepLabel").textContent = "الخطوة " + n + " من 3 — " + labels[n];
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  /* استعادة المسودة */
  ["pharmacy", "neighborhood", "whatsapp"].forEach(function (f) {
    if (state[f]) $(f).value = state[f];
    $(f).addEventListener("input", saveDraft);
  });
  $("contactConsent").checked = !!state.contactConsent;
  $("contactConsent").addEventListener("change", saveDraft);

  /* الرقائق */
  document.querySelectorAll(".chips").forEach(function (group) {
    var field = group.dataset.field, multi = group.dataset.multi;
    group.querySelectorAll(".chip").forEach(function (chip) {
      var val = chip.textContent.trim();
      chip.setAttribute("aria-pressed", multi
        ? (state[field] || []).indexOf(val) >= 0 : state[field] === val);
      chip.addEventListener("click", function () {
        if (multi) {
          var arr = state[field] || [], i = arr.indexOf(val);
          if (i >= 0) arr.splice(i, 1); else arr.push(val);
          state[field] = arr;
          chip.setAttribute("aria-pressed", i < 0);
        } else {
          group.querySelectorAll(".chip").forEach(function (c) {
            c.setAttribute("aria-pressed", c === chip);
          });
          state[field] = val;
        }
        showErr(field, false);
        saveDraft();
      });
    });
  });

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
  var urlInvite = new URLSearchParams(location.search).get("invite");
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

  $("submitBtn").addEventListener("click", function () {
    if (!applyGate()) return; /* أُغلق أو فُعّل كود أثناء التعبئة */
    saveDraft();
    var ok = validChips(["devices", "publishConsent", "trialReadiness"]);
    ok = showErr("contactConsent", !state.contactConsent) && ok;
    if (!ok) return;
    var payload = {
      pharmacy: state.pharmacy, neighborhood: state.neighborhood,
      whatsapp: S.normalizePhone(state.whatsapp),
      stockMethod: state.stockMethod, biggestProblem: state.biggestProblem,
      dailySales: state.dailySales, devices: state.devices,
      publishConsent: state.publishConsent, trialReadiness: state.trialReadiness,
      contactConsent: true,
      /* طبقة SRS الاختيارية — قد تكون فارغة ولا تعيق الإرسال */
      sellUnit: state.sellUnit || "", creditSales: state.creditSales || "",
      discounts: state.discounts || "", alerts: state.alerts || [],
      barcode: state.barcode || "", itemsCount: state.itemsCount || "",
      staffCount: state.staffCount || "", rolesNeeded: state.rolesNeeded || "",
      internetOutage: state.internetOutage || "", powerOutage: state.powerOutage || "",
      backupMethod: state.backupMethod || "", publishPrices: state.publishPrices || "",
      chronicList: state.chronicList || "", reports: state.reports || [],
      respondentRole: state.respondentRole || "", branchesCount: state.branchesCount || "",
      citizenInquiries: state.citizenInquiries || "", paymentMethods: state.paymentMethods || [],
      receiptPrinting: state.receiptPrinting || "", returnsHandling: state.returnsHandling || "",
      supplierReceiving: state.supplierReceiving || "", initialStockSource: state.initialStockSource || "",
      publishQuantity: state.publishQuantity || "", medicineReservation: state.medicineReservation || "",
      expiryAlertLead: state.expiryAlertLead || "", topPriority: state.topPriority || ""
    };
    var btn = $("submitBtn");
    btn.disabled = true; btn.textContent = "جارٍ الإرسال…";
    var hp = $("website") ? $("website").value : "";
    S.add(payload, inviteCode, hp).then(function () {
      S.clearDraft();
      $("formArea").classList.add("hidden");
      $("success").classList.remove("hidden");
      window.scrollTo({ top: 0, behavior: "smooth" });
    }).catch(function (e) {
      btn.disabled = false; btn.textContent = "إرسال الرد";
      alert(typeof e === "string" ? e : "تعذر إرسال الرد. تحقق من الإنترنت وحاول مرة أخرى.");
    });
  });
})();
