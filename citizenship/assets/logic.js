// Study logic for the US citizenship test. No DOM, so it runs in tests too.
(function (root) {
  "use strict";

  var DAY = 86400000;
  var BOX_DAYS = [0, 1, 3, 7, 14, 30];

  // ------------------------------------------------------------------ text normalisation

  var UNITS = { zero: 0, one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10,
    eleven: 11, twelve: 12, thirteen: 13, fourteen: 14, fifteen: 15, sixteen: 16, seventeen: 17, eighteen: 18, nineteen: 19 };
  var TENS = { twenty: 20, thirty: 30, forty: 40, fifty: 50, sixty: 60, seventy: 70, eighty: 80, ninety: 90 };
  var ORD = { first: 1, second: 2, third: 3, fourth: 4, fifth: 5, sixth: 6, seventh: 7, eighth: 8, ninth: 9, tenth: 10,
    eleventh: 11, twelfth: 12, thirteenth: 13, fourteenth: 14, fifteenth: 15, sixteenth: 16, seventeenth: 17,
    eighteenth: 18, nineteenth: 19, twentieth: 20, thirtieth: 30 };
  // Words that carry no meaning for grading.
  var STOP = {};
  ("a an the of to in on at for from by with and or is are was were be been it its it's they them their there this that these " +
   "those he she his her we our you your i my me as because so if not do does did has have had can could will would should " +
   "um uh oh well yes like just also only very all any some each every about into than then what who which when where why how " +
   "answer think believe maybe mean called name named year years say says said").split(" ").forEach(function (w) { STOP[w] = 1; });
  // Words that mean the same thing for grading. Applied to both sides.
  var SAME = {
    usa: "usa", america: "usa",
    britain: "britain", british: "britain", england: "britain", english: "britain",
    st: "saint", mt: "mount", dr: "doctor", jr: "", mr: "", mrs: "", ms: "",
    president: "president", presidents: "president", "president's": "president",
    senate: "senate", senators: "senator", representatives: "representative",
    govt: "government", gov: "governor", cars: "car", automobiles: "car", automobile: "car"
  };

  function numberWords(words) {
    // "twenty seven" -> "27", "four hundred thirty five" -> "435", "nineteenth" -> "19", "22nd" -> "22"
    var out = [], i = 0;
    while (i < words.length) {
      var w = words[i], m;
      if ((m = /^(\d+)(st|nd|rd|th)$/.exec(w))) { out.push(m[1]); i++; continue; }
      if (ORD[w] !== undefined) { out.push(String(ORD[w])); i++; continue; }
      if (UNITS[w] === undefined && TENS[w] === undefined) {
        // "a hundred" -> 100
        if (w === "hundred") { out.push("100"); i++; continue; }
        out.push(w); i++; continue;
      }
      var total = 0, cur = 0, used = false;
      while (i < words.length) {
        w = words[i];
        if (UNITS[w] !== undefined) { cur += UNITS[w]; used = true; }
        else if (TENS[w] !== undefined) {
          cur += TENS[w]; used = true;
          // "twenty seventh" -> 27
          if (i + 1 < words.length && ORD[words[i + 1]] !== undefined && ORD[words[i + 1]] < 10) { cur += ORD[words[i + 1]]; i++; }
        }
        else if (w === "hundred" && used) { cur = (cur || 1) * 100; }
        else if (w === "and" && used && i + 1 < words.length && (UNITS[words[i + 1]] !== undefined || TENS[words[i + 1]] !== undefined)) { /* "one hundred and five" */ }
        else break;
        i++;
      }
      total += cur;
      out.push(String(total));
    }
    return out;
  }

  function stem(w) {
    if (/^\d+$/.test(w) || w.length <= 3) return w;
    if (/ies$/.test(w) && w.length > 4) return w.slice(0, -3) + "y";
    if (/(ss|us|is)$/.test(w)) return w;
    if (/ing$/.test(w) && w.length > 5) return w.slice(0, -3);
    if (/ed$/.test(w) && w.length > 4) { w = w.slice(0, -2); return w; }
    if (/es$/.test(w) && /(sh|ch|x|z)es$/.test(w)) return w.slice(0, -2);
    if (/s$/.test(w)) w = w.slice(0, -1);
    if (/e$/.test(w) && w.length > 4) w = w.slice(0, -1);   // serve / served -> serv
    return w;
  }

  // Text -> list of meaningful tokens.
  function tokens(text, keepStop) {
    var t = " " + String(text || "").toLowerCase()
      .replace(/[’`]/g, "'")
      .replace(/\bu\.\s?s\.?(?=\s|$|[^a-z])/g, " usa ")
      .replace(/\bunited states( of america)?\b/g, " usa ")
      .replace(/\bwashington,?\s*d\.?\s?c\.?/g, " washingtondc ")
      .replace(/\bd\.\s?c\./g, " dc ")
      // terms that contain another answer but mean something else
      .replace(/\bvice[\s-]+president/g, " vicepresident ")
      .replace(/\bworld war (ii|2|two|second)\b|\bsecond world war\b|\bww ?(ii|2)\b/g, " worldwar2 ")
      .replace(/\bworld war (i|1|one|first)\b|\bfirst world war\b|\bww ?(i|1)\b/g, " worldwar1 ")
      .replace(/(\d),(\d{3})/g, "$1$2")
      .replace(/-/g, " ")
      .replace(/[^a-z0-9' ]+/g, " ") + " ";
    var words = t.split(/\s+/).filter(Boolean).map(function (w) { return w.replace(/^'+|'+$/g, "").replace(/'s$/, ""); });
    words = numberWords(words);
    var out = [];
    words.forEach(function (w) {
      if (!w) return;
      if (SAME[w] !== undefined) w = SAME[w];
      if (!w) return;
      if (!keepStop && (STOP[w] || (w.length === 1 && !/\d/.test(w)))) return;
      out.push(stem(w));
    });
    return out;
  }

  function editDistance(a, b) {
    if (a === b) return 0;
    if (Math.abs(a.length - b.length) > 2) return 3;
    var prev = [], cur, i, j;
    for (j = 0; j <= b.length; j++) prev[j] = j;
    for (i = 1; i <= a.length; i++) {
      cur = [i];
      for (j = 1; j <= b.length; j++) {
        cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
      }
      prev = cur;
    }
    return prev[b.length];
  }

  // Is one expected token present in what the person said? Allows small speech-recognition slips.
  function tokenFound(tok, said, joined) {
    for (var i = 0; i < said.length; i++) {
      var s = said[i];
      if (s === tok) return true;
      if (/^\d+$/.test(tok) || /^\d+$/.test(s)) continue;   // numbers must match exactly
      // one-letter slips in long words only: "Jefferson"/"Jeferson", never "police"/"policy"
      if (tok.length >= 7 && Math.abs(s.length - tok.length) <= 1 && s[0] === tok[0] && s[s.length - 1] === tok[tok.length - 1] && editDistance(s, tok) <= 1) return true;
    }
    // a name heard as two words: "de wine" for "dewine"
    for (var k = 0; k + 1 < said.length; k++) if (stem(said[k] + said[k + 1]) === tok) return true;
    return false;
  }

  // The ways an official answer can be said: words in parentheses are optional, "a/b" means either.
  function answerForms(answer) {
    var forms = [answer.replace(/\([^)]*\)/g, " "), answer.replace(/[()]/g, " ")];
    var out = [];
    forms.forEach(function (f) {
      var m = /(\S+)\/(\S+)/.exec(f);
      if (m) { out.push(f.replace(m[0], m[1])); out.push(f.replace(m[0], m[2])); } else out.push(f);
    });
    return out.map(function (f) { return tokens(f); }).filter(function (t) { return t.length; });
  }

  // Does what the person said contain this answer? Short answers need every key word;
  // long sentence-like answers need most of them.
  function formMatches(form, said, joined) {
    // "of the United States" is optional when the answer has other words: "first president" = "first president of the U.S."
    if (form.length > 1 && form.indexOf("usa") >= 0) form = form.filter(function (t) { return t !== "usa"; });
    var hits = 0, numbersOk = true;
    form.forEach(function (t) {
      var f = tokenFound(t, said, joined);
      if (f) hits++; else if (/^\d+$/.test(t)) numbersOk = false;
    });
    // up to 4 key words: all of them; longer sentence-like answers: all but one in four. Numbers always.
    var need = form.length <= 4 ? form.length : form.length - Math.floor(form.length / 4);
    return numbersOk && hits >= need;
  }

  function matchesAnswer(answer, saidText, reject) {
    var said = tokens(saidText);
    if (!said.length) return false;
    // Words that make an answer wrong even if it contains the right one ("Theodore Roosevelt" for Franklin).
    if (reject && reject.some(function (r) { return said.indexOf(stem(r.toLowerCase())) >= 0; })) return false;
    var joined = said.join("");
    return answerForms(answer).some(function (f) { return formMatches(f, said, joined); });
  }

  // All acceptable answers for a question, given the person's state and the current officials.
  function acceptable(q, ctx) {
    var list = (q.answers || []).concat(q.extra || []);
    if (q.official) list = list.concat(ctx.officials[q.official] || []);
    if (q.state) {
      var st = ctx.states && ctx.states[ctx.state];
      if (st) {
        if (q.state === "senator") st.senators.forEach(function (s) { list = list.concat(s.say); });
        if (q.state === "governor" && st.governor) list = list.concat(st.governor.say);
        if (q.state === "capital" && st.capital) list.push(st.capital);
        if (st.notes && st.notes[q.state]) list = list.concat(dcForms(q.state));
      }
      if (q.state === "representative" && ctx.representative) {
        list.push(ctx.representative);
        var parts = ctx.representative.replace(/,?\s+jr\.?$/i, "").trim().split(/\s+/);
        if (parts.length > 1) list.push(parts[parts.length - 1]);
      }
    }
    return list;
  }

  function dcForms(kind) {
    return {
      senator: ["No senators", "Doesn't have senators", "Has no senators", "None"],
      governor: ["No governor", "Doesn't have a governor", "Does not have a governor", "None"],
      capital: ["Not a state", "No capital", "Doesn't have a capital"],
      representative: ["Nonvoting delegate", "Delegate", "No voting representative"]
    }[kind] || [];
  }

  // Grade a spoken or typed answer. alternatives = several speech-recognition guesses.
  // Returns {ok, found: [matched answers], need}
  function grade(q, alternatives, ctx) {
    if (typeof alternatives === "string") alternatives = [alternatives];
    var list = acceptable(q, ctx), need = q.need || 1, best = [];
    alternatives.forEach(function (text) {
      var found = [];
      list.forEach(function (a) {
        if (matchesAnswer(a, text, q.reject) && !found.some(function (f) { return sameMeaning(f, a); })) found.push(a);
      });
      if (found.length > best.length) best = found;
    });
    return { ok: best.length >= need, found: best, need: need };
  }

  // "Mike Johnson" and "Johnson" are one answer, not two.
  function sameMeaning(a, b) {
    var ta = tokens(a), tb = tokens(b);
    var small = ta.length <= tb.length ? ta : tb, big = small === ta ? tb : ta;
    return small.every(function (t) { return big.indexOf(t) >= 0; });
  }

  // Can this question be practised right now? State questions need a state; the representative needs a name.
  function askable(q, ctx) {
    if (q.state === "representative") return !!ctx.representative || isDC(ctx);
    if (q.state) return !!(ctx.state && ctx.states[ctx.state]);
    return true;
  }
  function isDC(ctx) { return ctx.state === "DC"; }

  // The answer to show or read aloud.
  function displayAnswers(q, ctx) {
    var st = ctx.states && ctx.states[ctx.state];
    if (q.official) return (ctx.officials[q.official] || []).slice(0, 1);
    if (q.state) {
      if (st && st.notes && st.notes[q.state]) return [st.notes[q.state]];
      if (q.state === "senator") return st ? st.senators.map(function (s) { return s.name; }) : [];
      if (q.state === "governor") return st && st.governor ? [st.governor.name] : [];
      if (q.state === "capital") return st ? [st.capital] : [];
      if (q.state === "representative") return ctx.representative ? [ctx.representative] : [];
    }
    return q.answers.map(function (a) { return a; });
  }

  // ------------------------------------------------------------------ interview rules

  function rng(seed) {
    var s = seed >>> 0 || 1;
    return function () { s ^= s << 13; s ^= s >>> 17; s ^= s << 5; return ((s >>> 0) % 1e9) / 1e9; };
  }
  function shuffled(list, rand) {
    var a = list.slice();
    for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(rand() * (i + 1)); var t = a[i]; a[i] = a[j]; a[j] = t; }
    return a;
  }

  // Standard test: up to 20 of 128, pass at 12 right, fail at 9 wrong.
  // 65/20 test: up to 10 of the 20 starred, pass at 6 right, fail at 5 wrong.
  function rules(senior) {
    return senior ? { ask: 10, pass: 6, fail: 5 } : { ask: 20, pass: 12, fail: 9 };
  }

  function buildInterview(civics, ctx, rand, senior) {
    var r = rules(senior);
    var pool = civics.filter(function (q) { return (!senior || q.star) && askable(q, ctx); });
    return shuffled(pool, rand).slice(0, r.ask);
  }

  // After each answer: is the interview over, and how did it end?
  function interviewState(results, senior) {
    var r = rules(senior), right = 0, wrong = 0;
    results.forEach(function (x) { if (x) right++; else wrong++; });
    if (right >= r.pass) return { done: true, pass: true, right: right, wrong: wrong };
    if (wrong >= r.fail) return { done: true, pass: false, right: right, wrong: wrong };
    if (results.length >= r.ask) return { done: true, pass: right >= r.pass, right: right, wrong: wrong };
    return { done: false, right: right, wrong: wrong };
  }

  // ------------------------------------------------------------------ progress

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

  function need(p, now, rand) {
    var jitter = rand() * 0.5;
    if (!p) return 2 + jitter;
    if (p.wrongLast) return 3 + jitter;
    if (now >= p.last + BOX_DAYS[p.box] * DAY) return 2.2 - p.box * 0.2 + jitter;
    return 0.5 - p.box * 0.05 + jitter;
  }

  function pickSmart(civics, progress, n, now, rand, filter) {
    return civics.filter(function (q) { return !filter || filter(q); })
      .map(function (q) { return { q: q, s: need(progress[q.n], now, rand) }; })
      .sort(function (a, b) { return b.s - a.s; })
      .slice(0, n).map(function (x) { return x.q; });
  }

  // Chance of knowing one question, from practice history.
  function known(p) {
    if (!p) return 0.15;               // never practised: an open question, not multiple choice
    if (p.wrongLast) return 0.3;
    return Math.min(0.98, 0.65 + p.box * 0.07);
  }

  // Chance of passing: the officer asks `ask` random questions; pass needs `pass` right.
  function passChance(civics, progress, ctx, senior) {
    var r = rules(senior);
    var pool = civics.filter(function (q) { return (!senior || q.star) && askable(q, ctx); });
    if (!pool.length) return 0;
    var pk = pool.reduce(function (s, q) { return s + known(progress[q.n]); }, 0) / pool.length;
    // binomial tail P(X >= pass), X ~ Bin(ask, pk)
    var total = 0;
    for (var k = r.pass; k <= r.ask; k++) total += choose(r.ask, k) * Math.pow(pk, k) * Math.pow(1 - pk, r.ask - k);
    return total;
  }
  function choose(n, k) { var c = 1; for (var i = 1; i <= k; i++) c = c * (n - k + i) / i; return c; }

  // ------------------------------------------------------------------ reading and writing

  // Reading: compare what was read aloud with the sentence. Needs every content word.
  function gradeReading(sentence, alternatives) {
    if (typeof alternatives === "string") alternatives = [alternatives];
    var want = tokens(sentence, true).filter(function (t) { return t.length > 1 || /\d/.test(t); });
    var best = { ok: false, missing: want };
    alternatives.forEach(function (text) {
      var said = tokens(text, true), joined = said.join("");
      var missing = want.filter(function (t) { return !tokenFound(t, said, joined); });
      if (missing.length < best.missing.length) best = { ok: missing.length === 0, missing: missing };
    });
    return best;
  }

  // Writing: compare a typed sentence with the dictated one, word by word.
  // Capitals and punctuation don't matter; one small typo in a long word is shown but allowed.
  function gradeWriting(sentence, typed) {
    var norm = function (s) {
      return String(s).toLowerCase().replace(/[’`]/g, "'").replace(/\bwashington,?\s*d\.?\s?c\.?/g, "washington dc")
        .replace(/[^a-z0-9' ]+/g, " ").split(/\s+/).filter(Boolean);
    };
    var want = norm(sentence), got = norm(typed);
    // number words and digits are both fine ("fifty" / "50")
    var canon = function (w) { var n = numberWords([w]); return n[0]; };
    var words = [], ok = true, typos = 0, gi = 0;
    want.forEach(function (w) {
      var g = got[gi];
      if (g !== undefined && (g === w || canon(g) === canon(w))) { words.push({ w: w, s: "ok" }); gi++; return; }
      if (g !== undefined && w.length >= 5 && editDistance(g, w) === 1) { words.push({ w: w, s: "typo", got: g }); typos++; gi++; return; }
      // a skipped or wrong word
      if (g !== undefined && got[gi + 1] === w) { gi++; words.push({ w: w, s: "ok" }); gi++; ok = false; return; }
      words.push({ w: w, s: "missing", got: g }); ok = false; if (g !== undefined) gi++;
    });
    if (gi < got.length) ok = false;      // extra words
    return { ok: ok && typos <= 1, words: words, typos: typos, extra: got.slice(gi) };
  }

  var api = {
    tokens: tokens, matchesAnswer: matchesAnswer, grade: grade, acceptable: acceptable, displayAnswers: displayAnswers,
    askable: askable, rules: rules, buildInterview: buildInterview, interviewState: interviewState, record: record,
    mastered: mastered, pickSmart: pickSmart, passChance: passChance, known: known, gradeReading: gradeReading,
    gradeWriting: gradeWriting, shuffled: shuffled, rng: rng, editDistance: editDistance
  };
  if (typeof module !== "undefined" && module.exports) module.exports = api; else root.Study = api;
})(this);
