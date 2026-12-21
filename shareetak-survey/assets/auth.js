/* حسابات فريق اللوحة — مصادقة خادم حقيقية (Worker + D1).
   كلمات المرور مجزأة PBKDF2 بملح على الخادم، جلسات برمز عشوائي
   يُخزّن تجزئته فقط. الأدوار: مدير كامل، مشاهد قراءة وتصدير. */
(function () {
  var S = window.ShareetakStore;
  var usersCache = [], logCache = [];

  function $(id) { return document.getElementById(id); }
  function session() {
    try { return JSON.parse(sessionStorage.getItem("shareetak_session")); }
    catch (e) { return null; }
  }
  function log(action, detail) {
    if (!session()) return;
    S.api("/api/log", { method: "POST",
      body: { action: action, detail: detail || "" } }).catch(function () {});
  }
  function refreshTeam() {
    if (!window.TeamAuth.isAdmin()) return Promise.resolve();
    return Promise.all([
      S.api("/api/users").then(function (d) { usersCache = d.users || []; }),
      S.api("/api/activity").then(function (d) { logCache = d.activity || []; })
    ]);
  }
  function storeSession(d) {
    sessionStorage.setItem("shareetak_token", d.token);
    sessionStorage.setItem("shareetak_session", JSON.stringify(
      { username: d.username, name: d.name, role: d.role }));
  }
  function login(username, password) {
    return S.api("/api/auth/login", { method: "POST",
      body: { username: String(username || "").trim().toLowerCase(),
        /* لوحة مفاتيح الهاتف/الملء التلقائي قد تضيف مسافة طرفية
           غير مرئية؛ كلمات مرور الفريق بسيطة فتُقصّ أطرافها */
        password: String(password || "").trim() } })
      .then(function (d) { storeSession(d); return true; })
      .catch(function (e) {
        /* لا نتهم كلمة المرور عند فشل الشبكة/الخادم */
        if (String(e).indexOf("بيانات الدخول غير صحيحة") === -1)
          throw "تعذر الاتصال بالخادم. تحقق من الإنترنت وحاول مرة أخرى.";
        return false;
      });
  }
  function logout() {
    S.api("/api/auth/logout", { method: "POST", body: {} })
      .catch(function () {})
      .then(function () {
        sessionStorage.removeItem("shareetak_token");
        sessionStorage.removeItem("shareetak_session");
        location.reload();
      });
  }

  window.TeamAuth = {
    users: function () { return usersCache; },
    session: session, log: log,
    activityLog: function () { return logCache; },
    refreshTeam: refreshTeam,
    createUser: function (name, username, role) {
      return S.api("/api/users", { method: "POST",
        body: { name: name, username: username, role: role } })
        .then(function (d) {
          return refreshTeam().then(function () { return d.password; });
        });
    },
    resetPassword: function (username) {
      return S.api("/api/users/" + encodeURIComponent(username) + "/reset",
        { method: "POST", body: {} })
        .then(function (d) {
          return refreshTeam().then(function () { return d.password; });
        });
    },
    deleteUser: function (username) {
      return S.api("/api/users/" + encodeURIComponent(username),
        { method: "DELETE" }).then(refreshTeam);
    },
    setDisabled: function (username, disabled) {
      return S.api("/api/users/" + encodeURIComponent(username) + "/disabled",
        { method: "POST", body: { disabled: !!disabled } })
        .then(refreshTeam);
    },
    changePassword: function (currentPassword, newPassword) {
      return S.api("/api/auth/change-password", { method: "POST",
        body: { currentPassword: currentPassword, newPassword: newPassword } });
    },
    login: login, logout: logout,
    isAdmin: function () { var s = session(); return !!s && s.role === "مدير"; }
  };

  document.addEventListener("DOMContentLoaded", function () {
  // عين إظهار/إخفاء كلمة المرور
  document.querySelectorAll('input[type="password"]').forEach(function (inp) {
    var wrap = document.createElement("div"); wrap.className = "pw-wrap";
    inp.parentNode.insertBefore(wrap, inp); wrap.appendChild(inp);
    var btn = document.createElement("button");
    btn.type = "button"; btn.className = "pw-eye";
    btn.setAttribute("aria-label", "إظهار كلمة المرور");
    btn.setAttribute("aria-pressed", "false");
    btn.innerHTML = '<svg class="eye-on" viewBox="0 0 24 24"><path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7-10-7-10-7Z"/><circle cx="12" cy="12" r="3"/></svg>' +
      '<svg class="eye-off" viewBox="0 0 24 24"><path d="M3 3l18 18"/><path d="M10.6 5.1A9.8 9.8 0 0 1 12 5c6.5 0 10 7 10 7a17.6 17.6 0 0 1-3.2 3.9M6.1 6.9A16.9 16.9 0 0 0 2 12s3.5 7 10 7c1.5 0 2.9-.4 4.1-1"/></svg>';
    btn.addEventListener("click", function () {
      var show = inp.type === "password";
      inp.type = show ? "text" : "password";
      btn.setAttribute("aria-pressed", show ? "true" : "false");
      btn.setAttribute("aria-label", show ? "إخفاء كلمة المرور" : "إظهار كلمة المرور");
      inp.focus();
    });
    wrap.appendChild(btn);
  });

    var gate = $("authGate"), content = $("dashContent");
    if (!gate || !content) return;
    var s = session();
    if (s) {
      gate.classList.add("hidden"); content.classList.remove("hidden");
      $("whoami").textContent = s.name + " (" + s.username + ") — " + s.role;
      $("logoutBtn").addEventListener("click", logout);
      return;
    }
    content.classList.add("hidden"); gate.classList.remove("hidden");
    function stripInvite() {
      var u = new URL(location.href); u.searchParams.delete("invite");
      history.replaceState(null, "", u.pathname + u.search + u.hash);
    }
    /* زر الدخول يعمل دائمًا، حتى مع رابط دعوة في العنوان */
    $("loginBtn").addEventListener("click", function () {
      $("loginMsg").textContent = "";
      login($("loginUsername").value, $("loginPassword").value)
        .then(function (ok) {
          if (ok) { stripInvite(); location.reload(); }
          else {
            $("loginMsg").textContent =
              "اسم المستخدم أو كلمة المرور غير صحيحة. تأكد منهما وحاول مرة أخرى.";
            /* اهتزاز عند خطأ البيانات فقط، لا عند فشل الشبكة (catch أسفل) */
            var box = $("loginBox");
            box.classList.remove("shake"); void box.offsetWidth;
            box.classList.add("shake");
            box.addEventListener("animationend", function () {
              box.classList.remove("shake");
            }, { once: true });
            $("loginPassword").select();
          }
        })
        .catch(function (e) { $("loginMsg").textContent = e; });
    });
    $("loginPassword").addEventListener("keydown", function (e) {
      if (e.key === "Enter") $("loginBtn").click();
    });
    var inviteToken = new URLSearchParams(location.search).get("invite");
    if (inviteToken) {
      S.api("/api/public/invite?token=" + encodeURIComponent(inviteToken))
        .then(function (d) {
          $("inviteAcceptBox").classList.remove("hidden");
          $("loginBox").classList.add("hidden");
          $("inviteAcceptInfo").textContent =
            "دعوة للانضمام لفريق إدارة شريطك بدور: " + d.role +
            ". اختر اسمك واسم المستخدم وكلمة المرور بنفسك.";
        })
        .catch(function () {
          stripInvite();
          $("loginMsg").textContent = "";
          $("loginBox").classList.remove("hidden");
        });
      /* اسم المستخدم: تحقق فوري واقتراح من الاسم الأول */
      var usernameTouched = false;
      function suggestUsername() {
        var first = $("invName").value.trim().split(/\s+/)[0] || "";
        return first.toLowerCase().replace(/[^a-z0-9_.-]/g, "");
      }
      function checkUsername(showEmpty) {
        var v = $("invUsername").value, err = $("invUsernameErr");
        var msg = "";
        if (!v && showEmpty) msg = "اكتب اسم مستخدم قصيرًا بالإنجليزية، مثال: ghaidaa";
        else if (/\s/.test(v)) msg = "اسم المستخدم بدون مسافات — اكتب كلمة واحدة قصيرة، مثال: ghaidaa";
        else if (v && !/^[a-zA-Z0-9_.-]+$/.test(v))
          msg = "حروف إنجليزية وأرقام فقط، بدون علامات خاصة، مثال: ghaidaa";
        else if (v && v.length < 3) msg = "اسم المستخدم 3 أحرف على الأقل.";
        else if (v.length > 30) msg = "اسم المستخدم طويل — اختصره إلى 30 حرفًا أو أقل.";
        err.textContent = msg;
        err.classList.toggle("show", !!msg);
        $("invUsername").setAttribute("aria-invalid", msg ? "true" : "false");
        return !msg && !!v;
      }
      $("invName").addEventListener("input", function () {
        if (usernameTouched) return;
        var sug = suggestUsername();
        if (sug) { $("invUsername").value = sug; checkUsername(false); }
      });
      $("invUsername").addEventListener("input", function () {
        usernameTouched = true;
        checkUsername(false);
      });
      $("inviteAcceptBtn").addEventListener("click", function () {
        if (!checkUsername(true)) { $("invUsername").focus(); return; }
        if ($("invPassword").value.length < 6) {
          $("inviteAcceptMsg").textContent =
            "كلمة المرور 6 أحرف على الأقل، اختر كلمة بسيطة تتذكرها.";
          return;
        }
        S.api("/api/public/invite/accept", { method: "POST", body: {
          token: inviteToken, name: $("invName").value,
          username: $("invUsername").value.trim().toLowerCase(), password: $("invPassword").value } })
          .then(function (d) {
            if (d && d.token) { /* دخول تلقائي مباشرة بعد إنشاء الحساب */
              storeSession(d); stripInvite(); location.reload(); return;
            }
            $("inviteAcceptBox").classList.add("hidden");
            $("loginBox").classList.remove("hidden");
            $("loginMsg").textContent =
              "تم إنشاء حسابك. سجّل الدخول باسم المستخدم وكلمة المرور التي اخترتها.";
          })
          .catch(function (e) { $("inviteAcceptMsg").textContent = e; });
      });
      return;
    }
    S.api("/api/setup-status").then(function (d) {
      $("setupBox").classList.toggle("hidden", !d.needsSetup);
      $("loginBox").classList.toggle("hidden", d.needsSetup);
    }).catch(function () {
      $("loginBox").classList.remove("hidden");
      $("loginMsg").textContent = "تعذر الاتصال بالخادم. تحقق من الإنترنت.";
    });
    $("setupBtn").addEventListener("click", function () {
      S.api("/api/setup", { method: "POST",
        body: { name: $("setupName").value, username: $("setupUsername").value } })
        .then(function (d) {
          $("setupMsg").innerHTML = "تم إنشاء حساب المدير. كلمة المرور المؤقتة " +
            "(تظهر مرة واحدة، انسخها الآن): <strong dir=\"ltr\">" + d.password +
            "</strong><br>أعد تحميل الصفحة وسجّل الدخول بها.";
        })
        .catch(function (e) { $("setupMsg").textContent = e; });
    });
  });
})();
