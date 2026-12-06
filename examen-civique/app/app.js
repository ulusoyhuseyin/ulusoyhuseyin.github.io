(function () {
  "use strict";

  // Set before release: the public privacy policy page (scripts/release.sh refuses to build while the placeholder is still there).
  var PRIVACY_URL = "https://sites.google.com/view/examen-civique-confidentialit/home";
  var KEY = "civique.v1";
  var S = window.Study;
  var META = window.META;
  var ALL = window.POOL;
  var THEMES = META.themes;
  var byId = {};
  ALL.forEach(function (q) { byId[q.id] = q; });
  var native = window.Android || null;
  var rand = Math.random;
  var app = document.getElementById("app");
  var overlay = document.getElementById("overlay");
  var privacyOptions = false;
  var POOL = ALL;

  // ---------- storage ----------
  var data = load();
  function load() {
    try {
      var d = JSON.parse(localStorage.getItem(KEY) || "null");
      if (d && d.progress) return d;
    } catch (e) { /* storage blocked or corrupt: start fresh */ }
    return { progress: {}, exams: [], sessions: 0, settings: { level: null } };
  }
  function save() {
    try { localStorage.setItem(KEY, JSON.stringify(data)); } catch (e) { /* keep working without saving */ }
  }
  function applyLevel() {
    var lv = data.settings.level;
    POOL = lv && lv !== "all" ? ALL.filter(function (q) { return q.lv.indexOf(lv) >= 0; }) : ALL;
  }
  applyLevel();

  // ---------- helpers ----------
  function esc(s) {
    return String(s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }
  function h(html) { app.innerHTML = html; window.scrollTo(0, 0); }
  function on(sel, fn) {
    Array.prototype.forEach.call(app.querySelectorAll(sel), function (el) { el.addEventListener("click", fn); });
  }
  function banner(show) { if (native) native.setBanner(!!show); }
  function breakPoint(good) { if (!native) return; if (good && native.goodBreak) native.goodBreak(true); else native.breakPoint(); }
  function goodRound(rs) { return rs.length > 0 && rs.filter(function (r) { return r === true || (r && r.ok); }).length / rs.length >= 0.8; }
  function pct(n, d) { return d ? Math.round((100 * n) / d) : 0; }
  function levelName(lv) {
    return lv === "csp" ? "Carte de séjour pluriannuelle (CSP)" : lv === "cr" ? "Carte de résident (CR)" : lv === "nat" ? "Naturalisation" : "Toutes les questions";
  }
  function plural(n, one, many) { return n + " " + (n > 1 ? many : one); }

  // ---------- navigation ----------
  var stack = [];
  function go(screen, args, replace) {
    if (replace) stack.pop();
    stack.push({ screen: screen, args: args || {} });
    render();
  }
  function render() {
    var top = stack[stack.length - 1];
    SCREENS[top.screen](top.args);
  }
  // Called by the Android back gesture. true = handled here.
  window.appBack = function () {
    if (!overlay.hidden) { closeOverlay(); return true; }
    var top = stack[stack.length - 1];
    if (top && top.args.confirmLeave) {
      ask("Quitter l'examen blanc ?", "Vos réponses ne seront pas notées.", "Quitter", function () { stack.pop(); render(); });
      return true;
    }
    if (stack.length > 1) { stack.pop(); render(); return true; }
    return false;
  };
  window.setPrivacyOptions = function (needed) {
    privacyOptions = !!needed;
    var top = stack[stack.length - 1];
    if (top && top.screen === "about") render();
  };

  function ask(title, body, okText, onOk) {
    overlay.innerHTML = '<div class="dialog" role="dialog" aria-modal="true"><h2>' + esc(title) + "</h2><p class=\"muted\">" +
      esc(body) + '</p><div class="row"><button class="secondary" id="no">Annuler</button><button id="yes">' + esc(okText) + "</button></div></div>";
    overlay.hidden = false;
    document.getElementById("no").onclick = closeOverlay;
    document.getElementById("yes").onclick = function () { closeOverlay(); onOk(); };
  }
  function closeOverlay() { overlay.hidden = true; overlay.innerHTML = ""; }
  overlay.addEventListener("click", function (e) { if (e.target === overlay) closeOverlay(); });

  // ---------- stats ----------
  function stats(filter) {
    var total = 0, seen = 0, mastered = 0;
    POOL.forEach(function (q) {
      if (filter && !filter(q)) return;
      total++;
      var p = data.progress[q.id];
      if (p) seen++;
      if (S.mastered(p)) mastered++;
    });
    return { total: total, seen: seen, mastered: mastered };
  }
  function missedIds() {
    return POOL.filter(function (q) { var p = data.progress[q.id]; return p && p.wrongLast; }).map(function (q) { return q.id; });
  }

  // ---------- screens ----------
  var SCREENS = {};

  // First launch: which exam?
  SCREENS.level = function (st) {
    banner(false);
    var first = !data.settings.level;
    var n = function (lv) { return ALL.filter(function (q) { return lv === "all" || q.lv.indexOf(lv) >= 0; }).length; };
    h((first ? "" : '<div class="topbar"><button class="back" id="back">‹ Retour</button><span class="title">Mon examen</span><span style="width:60px"></span></div>') +
      (first ? '<h1>Examen civique</h1><div class="tricolor"></div><p>Préparez l\'examen civique avec les listes officielles de questions de connaissance publiées par le ministère de l\'Intérieur.</p>' : "") +
      '<h2 style="margin-top:14px">Que demandez-vous ?</h2><div class="stack">' +
      '<button class="big secondary choice" data-lv="csp">Carte de séjour pluriannuelle (CSP)<small>' + n("csp") + ' questions officielles</small></button>' +
      '<button class="big secondary choice" data-lv="cr">Carte de résident (CR)<small>' + n("cr") + ' questions officielles</small></button>' +
      '<button class="big secondary choice" data-lv="nat">Naturalisation (nationalité française)<small>' + n("nat") + ' questions officielles</small></button>' +
      '<button class="big secondary choice" data-lv="all">Je ne sais pas encore<small>Toutes les ' + n("all") + ' questions</small></button></div>');
    on("#back", window.appBack);
    on(".choice", function () {
      data.settings.level = this.getAttribute("data-lv"); save(); applyLevel();
      stack.length = 0; go("home");
    });
  };

  SCREENS.home = function () {
    banner(true);
    var st = stats();
    var est = S.estimate(POOL, data.progress);
    var estR = Math.round(est);
    var ready = estR >= S.PASS_MARK;
    var last = data.exams[data.exams.length - 1];
    var missed = missedIds().length;
    h(
      '<h1>Examen civique</h1><div class="tricolor"></div>' +
      '<p class="muted small">' + esc(levelName(data.settings.level)) + " · " + st.total + " questions officielles</p>" +
      '<div class="card"><div class="row spread"><div><div class="muted small">Score estimé à l\'examen blanc</div>' +
      '<div class="stat">' + estR + '<span class="muted" style="font-size:18px"> / ' + S.EXAM_SIZE + '</span></div></div>' +
      '<span class="pill ' + (ready ? "good" : "") + '">' + (ready ? "Prêt·e" : "Il faut " + S.PASS_MARK) + "</span></div>" +
      '<div class="bar' + (ready ? " good" : "") + '" style="margin-top:12px"><i style="width:' + pct(est, S.EXAM_SIZE) + '%"></i></div>' +
      '<p class="muted small" style="margin-top:10px">' + st.mastered + " sur " + st.total + " questions maîtrisées · " + st.seen + " vues" +
      (last ? " · dernier examen blanc " + last.right + "/" + S.EXAM_SIZE : "") + "</p></div>" +
      '<div class="stack">' +
      '<button class="big" id="smart">S\'entraîner (10 questions)<small>Les nouvelles, celles ratées et celles à revoir</small></button>' +
      '<button class="big secondary" id="exam">Examen blanc<small>' + S.EXAM_SIZE + " questions, 80 % pour réussir, correction à la fin</small></button>" +
      '<button class="big secondary" id="topics">Par thème<small>Les 5 thèmes de l\'examen</small></button>' +
      (missed ? '<button class="big secondary" id="missed">Revoir mes erreurs (' + missed + ")<small>Les questions ratées la dernière fois</small></button>" : "") +
      "</div>" +
      '<div class="links"><button class="ghost" id="level">Changer d\'examen</button><button class="ghost" id="about">À propos</button></div>'
    );
    on("#smart", function () { startPractice(S.pickSmart(POOL, data.progress, 10, Date.now(), rand), "Entraînement"); });
    on("#exam", function () { startExam(); });
    on("#topics", function () { go("topics"); });
    on("#missed", function () {
      startPractice(S.shuffled(missedIds(), rand).slice(0, 15).map(function (id) { return byId[id]; }), "Mes erreurs");
    });
    on("#level", function () { go("level"); });
    on("#about", function () { go("about"); });
  };

  SCREENS.topics = function () {
    banner(true);
    var html = '<div class="topbar"><button class="back" id="back">‹ Retour</button><span class="title">Thèmes</span><span style="width:60px"></span></div><div class="card">';
    "PSDHV".split("").forEach(function (t) {
      var st = stats(function (q) { return q.t === t; });
      if (!st.total) return;
      html += '<button class="topic" data-t="' + t + '"><div class="row spread"><span>' + esc(THEMES[t]) +
        '</span><span class="muted small">' + st.mastered + "/" + st.total + '</span></div><div class="bar good"><i style="width:' +
        pct(st.mastered, st.total) + '%"></i></div></button>';
    });
    h(html + "</div>");
    on("#back", window.appBack);
    on(".topic", function () {
      var t = this.getAttribute("data-t");
      startPractice(S.pickSmart(POOL, data.progress, 10, Date.now(), rand, function (q) { return q.t === t; }), THEMES[t]);
    });
  };

  // ----- practice: instant feedback with the official explanation -----
  function startPractice(questions, title) {
    if (!questions.length) return;
    go("practice", { title: title, qs: questions, i: 0, results: [], answered: null,
      orders: questions.map(function (q) { return S.answerOrder(q, rand, true); }) });
  }

  function explainHtml(q) {
    if (!q.x) return "";
    return '<div class="explain">' + esc(q.x) + '<span class="src">' +
      (q.url && q.url.indexOf("formation-civique") >= 0 ? "Fiche officielle : « " + esc(q.src) + " » (formation-civique.interieur.gouv.fr)" : "Source : " + esc(q.src)) +
      "</span></div>";
  }

  SCREENS.practice = function (st) {
    banner(false);
    var q = st.qs[st.i], order = st.orders[st.i], done = st.answered !== null;
    var html = '<div class="topbar"><button class="back" id="back">✕ Fermer</button><span class="title">' + esc(st.title) +
      '</span><span class="muted small">' + (st.i + 1) + " / " + st.qs.length + "</span></div>" +
      '<div class="bar" style="margin:4px 0 14px"><i style="width:' + pct(st.i + (done ? 1 : 0), st.qs.length) + '%"></i></div>' +
      '<div class="qmeta"><span>' + esc(THEMES[q.t]) + "</span></div>" +
      '<p class="question">' + esc(q.q) + '</p><div class="answers">';
    order.forEach(function (ai, pos) {
      var cls = "";
      if (done) { if (ai === q.c) cls = " right"; else if (ai === st.answered) cls = " wrong"; }
      html += '<button class="answer' + cls + '" data-a="' + ai + '"' + (done ? " disabled" : "") + '><span class="letter">' +
        "ABCD"[pos] + "</span><span>" + esc(q.a[ai]) + "</span></button>";
    });
    html += "</div>";
    if (done) {
      var ok = st.answered === q.c;
      html += '<div class="feedback ' + (ok ? "good" : "bad") + '">' + (ok ? "Bonne réponse" : "Pas tout à fait. La bonne réponse est " + "ABCD"[order.indexOf(q.c)] + ".") + "</div>" +
        explainHtml(q) +
        '<div class="footer-actions"><button id="next">' + (st.i + 1 < st.qs.length ? "Question suivante" : "Voir le résultat") + "</button></div>";
    }
    h(html);
    on("#back", function () { stack.pop(); render(); });
    if (!done) on(".answer", function () {
      var a = +this.getAttribute("data-a");
      st.answered = a;
      var ok = a === q.c;
      S.record(data.progress, q.id, ok, Date.now());
      st.results.push({ id: q.id, picked: a, ok: ok });
      save();
      render();
      var fb = app.querySelector(".feedback");
      if (fb && fb.scrollIntoView) fb.scrollIntoView({ block: "nearest" });
    });
    on("#next", function () {
      if (st.i + 1 < st.qs.length) { st.i++; st.answered = null; render(); }
      else {
        data.sessions++; save();
        go("practiceDone", { title: st.title, results: st.results }, true);
        breakPoint(goodRound(st.results));
      }
    });
  };

  function reviewList(items) {
    if (!items.length) return "";
    return '<div class="card"><h2>À revoir</h2>' + items.map(function (r) {
      var q = byId[r.id];
      return '<div class="review-item"><div class="muted small">' + esc(THEMES[q.t]) + "</div><div>" + esc(q.q) + "</div>" +
        (r.picked != null && r.picked >= 0 ? '<div class="yours small">Votre réponse : ' + esc(q.a[r.picked]) + "</div>" : '<div class="yours small">Sans réponse</div>') +
        '<div class="correct small">Bonne réponse : ' + esc(q.a[q.c]) + "</div></div>";
    }).join("") + "</div>";
  }

  SCREENS.practiceDone = function (st) {
    banner(true);
    var right = st.results.filter(function (r) { return r.ok; }).length;
    var wrong = st.results.filter(function (r) { return !r.ok; });
    h('<div class="topbar"><button class="back" id="back">‹ Accueil</button><span class="title">' + esc(st.title) + '</span><span style="width:60px"></span></div>' +
      '<div class="card" style="text-align:center"><div class="result-big">' + right + " / " + st.results.length + "</div>" +
      '<p class="muted" style="margin-top:8px">' + (right === st.results.length ? "Sans faute !" : plural(wrong.length, "question à revoir", "questions à revoir") + ". Elles reviendront plus tôt.") + "</p></div>" +
      '<div class="stack"><button id="more">Encore 10 questions</button><button class="secondary" id="home">Accueil</button></div>' + reviewList(wrong));
    on("#back", function () { stack.length = 1; render(); });
    on("#home", function () { stack.length = 1; render(); });
    on("#more", function () { stack.length = 1; startPractice(S.pickSmart(POOL, data.progress, 10, Date.now(), rand), "Entraînement"); });
  };

  // ----- mock exam: no feedback until the end -----
  function startExam() {
    var qs = S.buildExam(POOL, rand);
    go("exam", { qs: qs, i: 0, picks: qs.map(function () { return -1; }),
      orders: qs.map(function (q) { return S.answerOrder(q, rand, true); }), confirmLeave: true, started: Date.now() });
  }

  SCREENS.exam = function (st) {
    banner(false);
    var q = st.qs[st.i], order = st.orders[st.i], n = st.qs.length;
    var answered = st.picks.filter(function (p) { return p >= 0; }).length;
    var html = '<div class="topbar"><button class="back" id="back">✕ Quitter</button><span class="title">Examen blanc</span><span class="muted small">' +
      answered + " / " + n + "</span></div>" + '<div class="dots">';
    st.qs.forEach(function (_, i) {
      html += '<button class="dot' + (st.picks[i] >= 0 ? " done" : "") + (i === st.i ? " cur" : "") + '" data-i="' + i + '" aria-label="Question ' + (i + 1) + '">' + (i + 1) + "</button>";
    });
    html += '</div><div class="qmeta" style="margin-top:12px"><span>Question ' + (st.i + 1) + " sur " + n + "</span><span>" + esc(THEMES[q.t]) + "</span></div>" +
      '<p class="question">' + esc(q.q) + '</p><div class="answers">';
    order.forEach(function (ai, pos) {
      html += '<button class="answer' + (st.picks[st.i] === ai ? " picked" : "") + '" data-a="' + ai + '"><span class="letter">' + "ABCD"[pos] + "</span><span>" + esc(q.a[ai]) + "</span></button>";
    });
    html += '</div><div class="footer-actions"><button class="secondary" id="prev"' + (st.i === 0 ? " disabled" : "") + ">Précédente</button>" +
      (st.i < n - 1 ? '<button id="nextq">Suivante</button>' : '<button id="finish">Terminer</button>') + "</div>";
    h(html);
    on("#back", window.appBack);
    on(".dot", function () { st.i = +this.getAttribute("data-i"); render(); });
    on(".answer", function () {
      st.picks[st.i] = +this.getAttribute("data-a");
      if (st.i < n - 1) st.i++;
      render();
    });
    on("#prev", function () { if (st.i > 0) { st.i--; render(); } });
    on("#nextq", function () { st.i++; render(); });
    on("#finish", function () {
      var left = st.picks.filter(function (p) { return p < 0; }).length;
      if (left) ask("Terminer maintenant ?", plural(left, "question est sans réponse et comptera", "questions sont sans réponse et compteront") + " comme fausse" + (left > 1 ? "s" : "") + ".", "Terminer", function () { finishExam(st); });
      else finishExam(st);
    });
  };

  function finishExam(st) {
    var res = S.scoreExam(st.qs, st.picks);
    var now = Date.now();
    st.qs.forEach(function (q, i) { if (st.picks[i] >= 0) S.record(data.progress, q.id, st.picks[i] === q.c, now); });
    data.exams.push({ t: now, right: res.right, pass: res.pass, mins: Math.round((now - st.started) / 60000) });
    if (data.exams.length > 50) data.exams = data.exams.slice(-50);
    save();
    var wrong = [], byT = {};
    st.qs.forEach(function (q, i) {
      if (st.picks[i] !== q.c) wrong.push({ id: q.id, picked: st.picks[i] });
      byT[q.t] = byT[q.t] || { r: 0, n: 0 }; byT[q.t].n++; if (st.picks[i] === q.c) byT[q.t].r++;
    });
    go("examDone", { res: res, wrong: wrong, byT: byT }, true);
    breakPoint(res.pass);
  }

  SCREENS.examDone = function (st) {
    banner(true);
    var r = st.res;
    var html = '<div class="topbar"><button class="back" id="back">‹ Accueil</button><span class="title">Résultat</span><span style="width:60px"></span></div>' +
      '<div class="card" style="text-align:center"><span class="pill ' + (r.pass ? "good" : "bad") + '">' + (r.pass ? "RÉUSSI" : "PAS ENCORE") + "</span>" +
      '<div class="result-big" style="margin-top:10px">' + r.right + " / " + r.total + "</div>" +
      '<p class="muted" style="margin-top:8px">' + (r.pass ? "Bravo ! Il faut " + S.PASS_MARK + " bonnes réponses (80 %)." : "Il faut " + S.PASS_MARK + " bonnes réponses (80 %). Encore " + (S.PASS_MARK - r.right) + ".") + "</p></div>" +
      '<div class="card"><h2>Par thème</h2><ul class="list">';
    "PSDHV".split("").forEach(function (t) {
      var b = st.byT[t]; if (!b) return;
      html += '<li class="row spread"><span>' + esc(THEMES[t]) + '</span><span class="' + (b.r === b.n ? "" : "muted") + '">' + b.r + "/" + b.n + "</span></li>";
    });
    html += '</ul><p class="note" style="margin-top:12px">L\'examen réel compte 40 questions : 28 questions de connaissance comme celles-ci, et 12 mises en situation que le ministère ne publie pas.</p></div>' +
      '<div class="stack"><button id="again">Nouvel examen blanc</button><button class="secondary" id="home">Accueil</button></div>' + reviewList(st.wrong);
    h(html);
    on("#back", function () { stack.length = 1; render(); });
    on("#home", function () { stack.length = 1; render(); });
    on("#again", function () { stack.length = 1; startExam(); });
  };

  SCREENS.about = function () {
    banner(true);
    var v = native && native.version ? native.version() : "web";
    h('<div class="topbar"><button class="back" id="back">‹ Retour</button><span class="title">À propos</span><span style="width:60px"></span></div>' +
      '<div class="card"><h2>Les questions</h2><p>Les questions viennent des listes officielles de questions de connaissance de l\'examen civique publiées par le ministère de l\'Intérieur : CSP et CR sur formation-civique.interieur.gouv.fr (Licence Ouverte etalab-2.0) ; naturalisation sur immigration.interieur.gouv.fr (édition du 12 décembre 2025).</p>' +
      "<p>Le ministère ne publie pas les réponses : les propositions de réponse ont été rédigées pour cette application et, quand c'est possible, la bonne réponse est accompagnée d'un extrait des fiches officielles.</p>" +
      '<p class="muted small">Application indépendante, non affiliée au ministère de l\'Intérieur ni à aucun organisme officiel. Le format exact des questions peut varier à l\'examen. Listes consultées le ' + esc(META.fetched || "") + ".</p></div>" +
      '<div class="card"><h2>Vos données</h2><p>Votre progression reste sur ce téléphone. Pas de compte, pas d\'inscription.</p>' +
      '<p class="muted small">L\'application affiche des publicités Google AdMob, qui peuvent utiliser l\'identifiant publicitaire de l\'appareil. Dans l\'UE, votre consentement est demandé d\'abord.</p>' +
      '<div class="stack"><button class="secondary" id="privacy">Politique de confidentialité</button>' +
      (privacyOptions ? '<button class="secondary" id="choices">Choix de confidentialité (publicités)</button>' : "") +
      '<button class="secondary" id="reset">Effacer ma progression</button></div></div>' +
      '<p class="muted small" style="text-align:center">Version ' + esc(v) + "</p>");
    on("#back", window.appBack);
    on("#privacy", function () { if (native) native.open(PRIVACY_URL); else window.open(PRIVACY_URL); });
    on("#choices", function () { if (native) native.showPrivacyOptions(); });
    on("#reset", function () {
      ask("Effacer la progression ?", "Toutes vos réponses et vos examens blancs seront effacés de ce téléphone.", "Effacer", function () {
        data = { progress: {}, exams: [], sessions: 0, settings: data.settings }; save(); stack.length = 1; render();
      });
    });
  };

  go(data.settings.level ? "home" : "level");
})();
