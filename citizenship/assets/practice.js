// Free web practice for the US civics test. Uses the app's own data.js and logic.js (window.DATA, window.Study),
// so answers and grading match the Android app and its 2,446 checks.
(function () {
  "use strict";
  var D = window.DATA, S = window.Study;
  var PLAY = "https://play.google.com/store/apps/details?id=app.uscitizenship.test&referrer=";
  function playLink(campaign) { return PLAY + encodeURIComponent("utm_source=web&utm_campaign=" + campaign); }
  window.citizenPlayLink = playLink;

  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }

  // ---------------------------------------------------------------- speech
  var synth = window.speechSynthesis;
  var Rec = window.SpeechRecognition || window.webkitSpeechRecognition;
  function voice() {
    if (!synth) return null;
    var vs = synth.getVoices().filter(function (v) { return /^en[-_]US/i.test(v.lang); });
    return vs.find(function (v) { return /natural|google|samantha|aria|jenny/i.test(v.name); }) || vs[0] || null;
  }
  function say(text) {
    if (!synth) return;
    synth.cancel();
    var u = new SpeechSynthesisUtterance(text); u.lang = "en-US"; u.rate = 0.95;
    var v = voice(); if (v) u.voice = v;
    synth.speak(u);
  }
  document.addEventListener("click", function (e) {
    var b = e.target.closest && e.target.closest("[data-say]");
    if (b) { e.preventDefault(); say(b.getAttribute("data-say")); }
  });

  // ---------------------------------------------------------------- practice widget
  var root = document.getElementById("practice");
  if (!root || !D || !S) return;
  var KEY = "citizen-web-state";
  var st = {
    state: root.getAttribute("data-state") || localStorage.getItem(KEY) || "",
    senior: root.getAttribute("data-senior") === "1", mode: "quick", qs: [], i: 0, results: [], missed: [], last: null, listening: false
  };
  function ctx() { return { officials: D.officials, states: D.states, state: st.state, representative: "" }; }

  function stateOptions() {
    var codes = Object.keys(D.states).sort(function (a, b) { return D.states[a].name.localeCompare(D.states[b].name); });
    return '<option value="">Choose your state</option>' + codes.map(function (c) {
      return '<option value="' + c + '"' + (c === st.state ? " selected" : "") + ">" + esc(D.states[c].name) + "</option>";
    }).join("");
  }

  function setup() {
    root.innerHTML =
      '<div class="card">' +
      '<label class="field">Your state <select id="p-state">' + stateOptions() + "</select></label>" +
      '<p class="hint">Some answers (your senators, governor and capital) depend on your state.</p>' +
      '<label class="check"><input type="checkbox" id="p-senior"' + (st.senior ? " checked" : "") + "> 65/20: I am 65+ with 20+ years as a permanent resident</label>" +
      '<div class="row">' +
      '<button class="btn primary" data-go="quick">Quick practice: 10 questions</button>' +
      '<button class="btn" data-go="interview">Mock interview: up to 20, like the real test</button>' +
      "</div>" +
      (Rec ? '<p class="hint">You can answer out loud (allow the microphone) or type.</p>' : '<p class="hint">Type your answers. Voice answers work in Chrome, Edge and Safari.</p>') +
      "</div>";
    root.querySelector("#p-state").onchange = function (e) { st.state = e.target.value; localStorage.setItem(KEY, st.state); };
    root.querySelector("#p-senior").onchange = function (e) { st.senior = e.target.checked; };
    Array.prototype.forEach.call(root.querySelectorAll("[data-go]"), function (b) {
      b.onclick = function () { start(b.getAttribute("data-go")); };
    });
  }

  function start(mode) {
    st.mode = mode; st.i = 0; st.results = []; st.missed = []; st.last = null;
    var rand = S.rng(Date.now() & 0x7fffffff);
    var qs = S.buildInterview(D.civics, ctx(), rand, st.senior);
    st.qs = mode === "quick" ? qs.slice(0, 10) : qs;
    ask();
  }

  function progress() {
    var right = st.results.filter(Boolean).length, wrong = st.results.length - right;
    if (st.mode === "interview") {
      var r = S.rules(st.senior);
      return "Question " + (st.i + 1) + " · " + right + " right (need " + r.pass + ") · " + wrong + " wrong (stop at " + r.fail + ")";
    }
    return "Question " + (st.i + 1) + " of " + st.qs.length + " · " + right + " right";
  }

  function ask() {
    var q = st.qs[st.i];
    root.innerHTML =
      '<div class="card">' +
      '<div class="meta">' + esc(progress()) + "</div>" +
      '<h3 class="q">' + esc(q.q) + "</h3>" +
      '<div class="row">' +
      '<button class="btn" data-say="' + esc(q.q) + '">🔊 Listen</button>' +
      (Rec ? '<button class="btn" id="p-mic">🎤 Answer by voice</button>' : "") +
      "</div>" +
      '<form id="p-form" class="row"><input id="p-ans" autocomplete="off" placeholder="Type your answer" aria-label="Your answer">' +
      '<button class="btn primary" type="submit">Check</button></form>' +
      '<button class="link" id="p-skip">I don\'t know</button>' +
      '<div id="p-voice" class="hint" aria-live="polite"></div>' +
      "</div>";
    if (st.mode === "interview") say(q.q);
    var input = root.querySelector("#p-ans");
    root.querySelector("#p-form").onsubmit = function (e) { e.preventDefault(); if (input.value.trim()) answer([input.value]); };
    root.querySelector("#p-skip").onclick = function () { answer([""]); };
    var mic = root.querySelector("#p-mic");
    if (mic) mic.onclick = listen;
  }

  function listen() {
    var out = root.querySelector("#p-voice");
    if (st.listening) return;
    var r = new Rec(); r.lang = "en-US"; r.maxAlternatives = 5; r.interimResults = false;
    st.listening = true; out.textContent = "Listening…";
    r.onresult = function (e) {
      var alts = [], res = e.results[0];
      for (var k = 0; k < res.length; k++) alts.push(res[k].transcript);
      st.listening = false; answer(alts, alts[0]);
    };
    r.onerror = function () { st.listening = false; out.textContent = "I didn't catch that. Try again or type your answer."; };
    r.onend = function () { if (st.listening) { st.listening = false; out.textContent = "I didn't catch that. Try again or type your answer."; } };
    try { if (synth) synth.cancel(); r.start(); } catch (err) { st.listening = false; out.textContent = "The microphone isn't available. Please type."; }
  }

  function answer(alts, heard) {
    var q = st.qs[st.i], g = S.grade(q, alts, ctx());
    st.results.push(g.ok);
    if (!g.ok) st.missed.push(q);
    var shown = S.displayAnswers(q, ctx()).slice(0, 4);
    var needNote = (q.need || 1) > 1 ? " (you need " + q.need + ")" : "";
    root.innerHTML =
      '<div class="card">' +
      '<div class="meta">' + esc(progress()) + "</div>" +
      '<h3 class="q">' + esc(q.q) + "</h3>" +
      (heard ? '<p class="hint">You said: “' + esc(heard) + "”</p>" : "") +
      (g.ok ? '<p class="ok">✓ Correct</p>' : '<p class="bad">✗ Not quite' + esc(needNote) + "</p>") +
      '<p><b>Accepted answers:</b> ' + esc(shown.join(" · ")) + (q.answers.length > 4 ? " …" : "") + "</p>" +
      '<div class="row"><button class="btn" data-say="' + esc(shown[0] || "") + '">🔊 Hear the answer</button>' +
      '<button class="btn primary" id="p-next">Next</button></div>' +
      "</div>";
    var next = root.querySelector("#p-next");
    next.onclick = function () {
      st.i++;
      var done = st.mode === "interview" ? S.interviewState(st.results, st.senior).done : st.i >= st.qs.length;
      if (done || st.i >= st.qs.length) finish(); else ask();
    };
    next.focus();
  }

  function finish() {
    var right = st.results.filter(Boolean).length, total = st.results.length;
    var head;
    if (st.mode === "interview") {
      var s = S.interviewState(st.results, st.senior);
      head = s.pass ? "You passed: " + right + " right out of " + total + "." : "Not yet: " + right + " right, " + (total - right) + " wrong.";
    } else head = right + " of " + total + " right.";
    root.innerHTML =
      '<div class="card">' +
      "<h3>" + esc(head) + "</h3>" +
      (st.missed.length ? "<p><b>Review these:</b></p><ul>" + st.missed.map(function (q) {
        return "<li>" + esc(q.q) + ' <span class="ans">' + esc(S.displayAnswers(q, ctx()).slice(0, 3).join(" · ")) + "</span></li>";
      }).join("") + "</ul>" : "<p>No mistakes. Try the full mock interview next.</p>") +
      '<div class="row"><button class="btn" id="p-again">Practice again</button></div>' +
      '<div class="cta"><p><b>Practice the real interview on your phone.</b> An officer voice asks, you answer out loud, ' +
      "and the app remembers what you missed. It includes the reading and writing tests too.</p>" +
      '<a class="btn primary" href="' + playLink("quiz-end-" + (root.getAttribute("data-campaign") || "web")) + '">Get the free Android app</a></div>' +
      "</div>";
    root.querySelector("#p-again").onclick = setup;
  }

  setup();
})();
