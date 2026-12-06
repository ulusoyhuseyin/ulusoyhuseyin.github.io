// Pure study logic: no DOM, so it can be tested outside the app.
(function (root) {
  "use strict";

  // Exam rules come from data.js (window.META): 28 knowledge questions, mixed by theme; 80% needed to pass.
  var META = (root && root.META) || {};
  var MIX = META.mix || { P: 8, S: 4, D: 8, H: 5, V: 3 };
  var EXAM_SIZE = Object.keys(MIX).reduce(function (s, k) { return s + MIX[k]; }, 0);
  var PASS_MARK = Math.ceil(EXAM_SIZE * (META.passPct || 80) / 100);
  var BOX_DAYS = [0, 1, 3, 7, 14, 30]; // Leitner boxes: days until a question is due again
  var DAY = 86400000;
  var PINNED = /^(all these choices are correct|none of these)/i;

  function rng(seed) {         // small seeded generator so tests are repeatable
    var s = seed >>> 0 || 1;
    return function () { s ^= s << 13; s ^= s >>> 17; s ^= s << 5; return ((s >>> 0) % 1e9) / 1e9; };
  }

  function shuffled(list, rand) {
    var a = list.slice();
    for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(rand() * (i + 1)); var t = a[i]; a[i] = a[j]; a[j] = t; }
    return a;
  }

  // Answer order for display: shuffle, but keep "All these choices are correct" last.
  // Returns indexes into q.a.
  function answerOrder(q, rand, shuffle) {
    var idx = [0, 1, 2, 3];
    var pinned = idx.filter(function (i) { return PINNED.test(q.a[i]); });
    var free = idx.filter(function (i) { return pinned.indexOf(i) < 0; });
    return shuffled(free, rand).concat(pinned);
  }

  function group(id) { return id.charAt(0); }   // theme letter: P, S, D, H, V
  function sub(id) { return id.charAt(0); }

  // Record an answer. Right moves the question up a box, wrong sends it back to box 0.
  function record(progress, id, correct, now) {
    var p = progress[id] || { box: 0, seen: 0, right: 0, last: 0, wrongLast: false };
    p.seen += 1;
    if (correct) { p.right += 1; p.box = Math.min(p.box + 1, BOX_DAYS.length - 1); p.wrongLast = false; }
    else { p.box = 0; p.wrongLast = true; }
    p.last = now;
    progress[id] = p;
    return p;
  }

  function mastered(p) { return !!p && p.box >= 3; }

  // How much a question needs practice now. Higher comes first.
  function need(p, now, rand) {
    var jitter = rand() * 0.5;
    if (!p) return 2 + jitter;                       // never seen
    if (p.wrongLast) return 3 + jitter;              // missed last time
    var due = p.last + BOX_DAYS[p.box] * DAY;
    if (now >= due) return 2.2 - p.box * 0.2 + jitter;
    return 0.5 - p.box * 0.05 + jitter;              // not due yet
  }

  // Pick n questions, most needed first, spreading over groups.
  function pickSmart(pool, progress, n, now, rand, filter) {
    var cands = pool.filter(function (q) { return !filter || filter(q); })
      .map(function (q) { return { q: q, s: need(progress[q.id], now, rand) }; })
      .sort(function (a, b) { return b.s - a.s; });
    var out = [], perGroup = {};
    var cap = 1;
    while (out.length < Math.min(n, cands.length)) {
      for (var i = 0; i < cands.length && out.length < n; i++) {
        var c = cands[i];
        if (c.used) continue;
        var g = group(c.q.id);
        if ((perGroup[g] || 0) >= cap) continue;
        c.used = true; perGroup[g] = (perGroup[g] || 0) + 1; out.push(c.q);
      }
      cap += 1;
    }
    return out;
  }

  // A mock exam: MIX[theme] random questions from each theme (the real exam's split of knowledge questions).
  function buildExam(pool, rand) {
    var byTheme = {};
    pool.forEach(function (q) { (byTheme[group(q.id)] = byTheme[group(q.id)] || []).push(q); });
    var out = [];
    "PSDHV".split("").forEach(function (t) {
      var list = shuffled(byTheme[t] || [], rand);
      out = out.concat(list.slice(0, MIX[t] || 0));
    });
    return out;
  }

  function groupSort(a, b) { return "PSDHV".indexOf(a) - "PSDHV".indexOf(b); }

  // Expected exam score: per theme, the chance of knowing a random question from it, times the questions it gets.
  // Unseen questions count as a 25% guess; a question answered right last time counts by its box.
  function estimate(pool, progress) {
    var byTheme = {};
    pool.forEach(function (q) {
      var p = progress[q.id], k;
      if (!p) k = 0.25;
      else if (p.wrongLast) k = 0.3;
      else k = Math.min(0.97, 0.6 + p.box * 0.09);
      (byTheme[group(q.id)] = byTheme[group(q.id)] || []).push(k);
    });
    var total = 0;
    Object.keys(byTheme).forEach(function (t) {
      var l = byTheme[t]; total += (MIX[t] || 0) * l.reduce(function (s, x) { return s + x; }, 0) / l.length;
    });
    return total;
  }

  function scoreExam(questions, picks) {
    var right = 0;
    questions.forEach(function (q, i) { if (picks[i] === q.c) right++; });
    return { right: right, total: questions.length, pass: right >= PASS_MARK };
  }

  var api = {
    PASS_MARK: PASS_MARK, EXAM_SIZE: EXAM_SIZE, MIX: MIX, rng: rng, shuffled: shuffled, answerOrder: answerOrder,
    record: record, mastered: mastered, pickSmart: pickSmart, buildExam: buildExam, estimate: estimate,
    scoreExam: scoreExam, group: group, sub: sub, groupSort: groupSort
  };
  if (typeof module !== "undefined" && module.exports) module.exports = api; else root.Study = api;
})(this);
