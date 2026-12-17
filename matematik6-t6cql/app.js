import { TOPICS, TOPIC, make, kindsOf, parseQid, VERSION } from "./gen.js";

const $ = (s) => document.querySelector(s);
const app = $("#app");
const LV = ["", "Kolay", "Orta", "Zor"];
const ABCD = "ABCD";
const rnd = (a) => a[Math.floor(Math.random() * a.length)];
const PRAISE = [["🎉", "Süpersin!"], ["🌟", "Harika!"], ["🚀", "Bravo!"], ["🎯", "Tam isabet!"], ["💪", "Müthiş!"], ["🥳", "Çok iyi!"], ["✨", "Aferin!"], ["🏆", "İşte bu!"]];
const SOFT = ["Olsun, böyle öğreniyoruz!", "Az kaldı! Bak nedenmiş:", "Tuzağa takıldın; artık tanıyorsun 💪", "Hata yapmak öğrenmenin parçası!"];

// ---------------------------------------------------------------- storage (this device only)
const KEY = "mat6-kesir-ondalik-v1";
const fresh = () => ({ t: {}, traps: {}, mixBest: null, seen: [], stars: 0, sound: true });
let S = load();
function load() {
  try { const s = JSON.parse(localStorage.getItem(KEY)); if (s && s.t) return { ...fresh(), ...s }; } catch (e) { /* ignore */ }
  return fresh();
}
function save() { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { /* private mode */ } }
function ts(id) {
  const s = (S.t[id] ||= { st: "yeni", n: 0, ok: 0 });
  s.step ??= 0; s.kd ||= [];
  if (s.st === "tamam" && !s.step && !s.kd.length) { s.step = TOPIC[id].sections.length; s.kd = kindsOf(id).map((k) => k.key); }  // v1 progress
  return s;
}
function seedFor(key) {
  for (let i = 0; i < 50; i++) {
    const seed = Math.floor(Math.random() * 1e6), id = `${key}-${seed}`;
    if (!S.seen.includes(id)) { S.seen.push(id); if (S.seen.length > 800) S.seen.shift(); return seed; }
  }
  return Math.floor(Math.random() * 1e6);
}
const secOf = (topic, tag) => TOPIC[topic].sections.find((s) => s.id === tag) || TOPIC[topic].sections[0];
const secIdx = (topic, tag) => Math.max(0, TOPIC[topic].sections.findIndex((s) => s.id === tag));
const cleanTitle = (s) => s.title.replace(/^Tuzak: /, "");
function noteTrap(topic, tag) { const k = `${topic}|${tag || TOPIC[topic].sections[0].id}`; S.traps[k] = (S.traps[k] || 0) + 1; }

// ---------------------------------------------------------------- fun: sound, confetti, pop-up
let AC = null;
function tones(list, type = "triangle", vol = 0.22) {
  if (!S.sound) return;
  try {
    AC ||= new (window.AudioContext || window.webkitAudioContext)();
    if (AC.state === "suspended") AC.resume();
    list.forEach(([f, t, d]) => {
      const o = AC.createOscillator(), g = AC.createGain(), at = AC.currentTime + t;
      o.type = type; o.frequency.value = f;
      g.gain.setValueAtTime(0.0001, at); g.gain.exponentialRampToValueAtTime(vol, at + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, at + d);
      o.connect(g).connect(AC.destination); o.start(at); o.stop(at + d + 0.05);
    });
  } catch (e) { /* no audio */ }
}
const sndOk = () => tones([[659, 0, 0.18], [988, 0.11, 0.3]]);
const sndBad = () => tones([[330, 0, 0.18], [262, 0.14, 0.28]], "sine", 0.12);
const sndWin = () => tones([[523, 0, 0.2], [659, 0.15, 0.2], [784, 0.3, 0.2], [1047, 0.45, 0.6]]);
const calm = () => window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;
function confetti(n = 50) {
  if (calm()) return;
  const box = document.createElement("div"); box.className = "confetti";
  const cols = ["#ff5d8f", "#ffc93c", "#3ddc97", "#4cc9f0", "#9b5de5", "#ff8c42"];
  for (let i = 0; i < n; i++) {
    const e = document.createElement("i");
    e.style.cssText = `left:${Math.random() * 100}%;background:${rnd(cols)};animation-delay:${Math.random() * 0.35}s;animation-duration:${1.3 + Math.random()}s;--x:${(Math.random() - 0.5) * 160}px;${Math.random() < 0.4 ? "border-radius:50%;" : ""}`;
    box.appendChild(e);
  }
  document.body.appendChild(box); setTimeout(() => box.remove(), 2800);
}
function pop(emoji, text) {
  const e = document.createElement("div"); e.className = "pop"; e.innerHTML = `<span>${emoji}</span><b>${text}</b>`;
  document.body.appendChild(e); setTimeout(() => e.remove(), 1300);
}
function celebrate() {
  const [e, t] = rnd(PRAISE);
  S.stars++; save(); sndOk(); confetti(); pop(e, t);
  if (navigator.vibrate) navigator.vibrate(30);
  const st = $(".stars"); if (st) { st.textContent = `⭐ ${S.stars}`; st.classList.remove("bump"); void st.offsetWidth; st.classList.add("bump"); }
  return `${e} ${t}`;
}
function oops() { sndBad(); const q = $(".card.q"); if (q && !calm()) { q.classList.remove("shake"); void q.offsetWidth; q.classList.add("shake"); } return rnd(SOFT); }

// ---------------------------------------------------------------- share / report
const plain = (h) => h.replace(/<span class="fr"><span>([^<]*)<\/span><span>([^<]*)<\/span><\/span>/g, "$1/$2")
  .replace(/&#8239;/g, " ").replace(/<br>/g, "\n").replace(/<[^>]+>/g, "").replace(/&nbsp;/g, " ");
function share(text) {
  if (navigator.share) navigator.share({ text }).catch(() => {});
  else window.open("https://wa.me/?text=" + encodeURIComponent(text), "_blank");
}
function reportQ(q, chosen) {
  share(`Matematik çalışma sayfası – hata bildirimi\nSoru no: ${q.id}\n\n${plain(q.stem)}\n\n` +
    q.choices.map((c, i) => `${ABCD[i]}) ${plain(c.h)}`).join("\n") +
    (chosen != null ? `\n\nBenim seçtiğim: ${ABCD[chosen]}` : "") + `\n\nNot: `);
}

// ---------------------------------------------------------------- shared pieces
function go(fn, ...a) { fn(...a); window.scrollTo(0, 0); }
const starsH = () => `<span class="stars">⭐ ${S.stars}</span>`;
const nav = (backTxt, right = starsH()) => `<nav class="bar"><button class="back" id="back">‹ ${backTxt}</button>${right}</nav>`;

// after answering: correct is green; each wrong choice tells which mistake leads to it (traps always, others when chosen)
function choicesHTML(q, revealed, chosen) {
  return `<div class="choices">${q.choices.map((c, i) => {
    let cls = "", note = "";
    if (revealed) {
      cls = i === q.answer ? "right" : (i === chosen ? "wrong" : "dim");
      const sec = c.tag && TOPIC[q.topic].sections.find((s) => s.id === c.tag);
      if (sec && (sec.trap || i === chosen)) note = `<small class="oops ${sec.trap ? "t" : ""}">${sec.trap ? "⚠️ Tuzak: " : "💭 "}${sec.oops}</small>`;
      if (i === q.answer) note = `<small class="oops okn">✔ Doğru cevap</small>`;
    }
    return `<button class="choice ${cls}" data-i="${i}" ${revealed ? "disabled" : ""}><b class="L">${ABCD[i]}</b><span class="cb"><span>${c.h}</span>${note}</span></button>`;
  }).join("")}</div>`;
}
const qCard = (q, revealed = false, chosen = null) => `<article class="card q"><div class="stem">${q.stem}</div>${choicesHTML(q, revealed, chosen)}</article>`;
function reveal(q, chosen) {
  app.querySelector(".choices").outerHTML = choicesHTML(q, true, chosen);
  const k = $(".kname");   // difficulty is shown only after answering, so it does not hint that a question is tricky
  if (k && !k.querySelector(".lv")) k.insertAdjacentHTML("beforeend", ` <span class="lv lv${q.level}">${LV[q.level]} soru</span>`);
}
function badBox(q, i, soft) {
  const c = q.choices[i], sec = c.tag && secOf(q.topic, c.tag);
  return `<div class="card bad"><p class="big">💡 <b>${soft}</b></p>
    ${sec ? `<p>Sen <b>${ABCD[i]}</b> seçeneğini seçtin. ${sec.oops}</p>` : ""}
    <p><b>Doğru cevap: ${ABCD[q.answer]}</b></p><p class="sol">${q.sol}</p></div>`;
}

// ---------------------------------------------------------------- home
function topicProgress(t) {
  const s = ts(t.id), total = t.sections.length + kindsOf(t.id).length + 1;
  return (Math.min(s.step, t.sections.length) + s.kd.length + (s.st === "tamam" ? 1 : 0)) / total;
}
function home() {
  const done = TOPICS.filter((t) => ts(t.id).st === "tamam").length;
  const topTraps = Object.entries(S.traps).sort((a, b) => b[1] - a[1]).slice(0, 3);
  app.innerHTML = `
    <nav class="bar">${starsH()}<button class="iconbtn" id="snd" aria-label="Ses">${S.sound ? "🔊" : "🔇"}</button></nav>
    <header class="hero">
      <div class="mascot">🦉</div>
      <h1>Kesirler ve Ondalık Gösterimler</h1>
      <p>6. sınıf · Öğren, çöz, tuzakları yakala!</p>
      <div class="progress big"><div style="width:${done / TOPICS.length * 100}%"></div></div>
      <p class="small">${done} / ${TOPICS.length} konu tamamlandı ${"🏅".repeat(done)}</p>
    </header>
    <details class="card how"><summary>Nasıl çalışır?</summary>
      <ol>
        <li><b>📖 Öğren:</b> Konu küçük adımlarla anlatılır. Her adımda bir örnek soru var; cevabı açıklamasıyla görürsün.</li>
        <li><b>✏️ Soru türleri:</b> Konudaki her soru türünden birini doğru çöz.</li>
        <li><b>🔥 Final:</b> Arka arkaya 3 soruyu doğru çöz. Konu tamam, madalya senin! 🏅</li>
        <li>Yanlış yaparsan hangi tuzağa düştüğünü gösteririz; sonra yeni bir soruyla devam edersin.</li>
      </ol>
      <p class="small">Sorular her seferinde yeniden üretilir; ezberlemen gerekmez.</p>
    </details>
    ${topTraps.length ? `<section class="card traps"><h2>🕵️ En çok yakalandığın tuzaklar</h2>
      ${topTraps.map(([k, n]) => { const [tp, tag] = k.split("|"); const sec = secOf(tp, tag);
        return `<button class="trap-row" data-topic="${tp}" data-sec="${sec.id}"><span>${TOPIC[tp].emoji} ${cleanTitle(sec)}</span><span class="small">${n} kez ›</span></button>`; }).join("")}
    </section>` : ""}
    <section class="topics">
      ${TOPICS.map((t, i) => { const s = ts(t.id), p = topicProgress(t);
        const badge = s.st === "tamam" ? "🏅 Tamamlandı" : s.st === "tekrar" ? "🔁 Tekrar zamanı" : p > 0 ? "Devam ediyor" : "Başla";
        return `<button class="topic ${s.st}" data-topic="${t.id}" style="--c:${t.color}">
          <span class="temoji">${t.emoji}</span>
          <span class="tt"><span class="tnum">${i + 1}. konu</span>${t.title}
            <span class="mini"><span style="width:${p * 100}%"></span></span><span class="badge">${badge}</span></span>
          <span class="arrow">›</span></button>`; }).join("")}
    </section>
    <section class="card mix">
      <h2>🎲 Karışık test</h2>
      <p>10 soru, bütün konulardan.${S.mixBest != null ? ` En iyi sonucun: <b>${S.mixBest}/10</b>` : ""}</p>
      ${done === TOPICS.length ? `<button class="btn primary" id="mix">Karışık teste başla</button>`
        : `<p class="small">Önce bütün konuları bitirmen önerilir (${done}/${TOPICS.length}).</p><button class="btn" id="mix">Yine de başla</button>`}
    </section>
    <footer>
      <button class="btn ghost" id="fb">💬 Görüşünü paylaş</button>
      <p class="small">İlerlemen sadece bu cihazda saklanır. MEB ile bağlantılı değildir. ${VERSION}</p>
      <button class="link" id="reset">İlerlemeyi sıfırla</button>
    </footer>`;
  app.querySelectorAll(".topic").forEach((b) => b.onclick = () => go(hub, b.dataset.topic));
  app.querySelectorAll(".trap-row").forEach((b) => b.onclick = () => go(lesson, b.dataset.topic, secIdx(b.dataset.topic, b.dataset.sec), () => go(home)));
  $("#mix").onclick = () => go(mixStart);
  $("#snd").onclick = () => { S.sound = !S.sound; save(); $("#snd").textContent = S.sound ? "🔊" : "🔇"; if (S.sound) sndOk(); };
  $("#fb").onclick = () => share("Matematik çalışma sayfası hakkında görüşüm:\n");
  $("#reset").onclick = () => { if (confirm("Bütün ilerleme ve yıldızlar silinsin mi?")) { S = fresh(); save(); home(); } };
}

// ---------------------------------------------------------------- topic hub: 📖 → ✏️ → 🔥
function nextAction(topic) {
  const t = TOPIC[topic], s = ts(topic), kinds = kindsOf(topic);
  if (s.step < t.sections.length) return () => go(lesson, topic, s.step);
  if (kinds.some((k) => !s.kd.includes(k.key))) return () => go(practice, topic, "types");
  return () => go(practice, topic, "final");
}
function hub(topic) {
  const t = TOPIC[topic], s = ts(topic), kinds = kindsOf(topic), n = t.sections.length;
  const lessonDone = s.step >= n, typesDone = kinds.every((k) => s.kd.includes(k.key)), done = s.st === "tamam";
  const cls = (d, cur) => d ? "done" : cur ? "cur" : "";
  app.innerHTML = `${nav("Konular")}
    <header class="thead" style="--c:${t.color}"><span class="temoji big">${t.emoji}</span><h1>${t.title}</h1></header>
    <ol class="path">
      <li class="${cls(lessonDone, !lessonDone)}"><button id="pLesson"><span class="pi">📖</span><span><b>Konuyu öğren</b>
        <span class="small">${Math.min(s.step, n)} / ${n} adım${lessonDone ? " ✓" : ""}</span></span></button>
        <div class="chips">${t.sections.map((x, i) => `<button class="chip ${i < s.step ? "on" : ""} ${x.trap ? "trap" : ""}" data-i="${i}">${x.trap ? "⚠️ " : ""}${cleanTitle(x)}</button>`).join("")}</div></li>
      <li class="${cls(typesDone, lessonDone && !typesDone)}"><button id="pTypes"><span class="pi">✏️</span><span><b>Soru türleri</b>
        <span class="small">${s.kd.length} / ${kinds.length} tür${typesDone ? " ✓" : ""}</span></span></button>
        <div class="chips">${kinds.map((k) => `<span class="chip ${s.kd.includes(k.key) ? "on" : ""}">${s.kd.includes(k.key) ? "✓ " : ""}${k.name}</span>`).join("")}</div></li>
      <li class="${cls(done, typesDone && !done)}"><button id="pFinal"><span class="pi">🔥</span><span><b>Final: arka arkaya 3 doğru</b>
        <span class="small">${done ? "🏅 Madalyayı kazandın!" : s.st === "tekrar" ? "Karışık testte zorlandın; finali bir daha yap." : "Yanlış yaparsan seri sıfırlanır"}</span></span></button></li>
    </ol>
    <div class="sticky"><button class="btn primary" id="go">${done ? "🔁 Tekrar çöz" : (s.step || s.kd.length) ? "Devam et ›" : "Başlayalım! 🚀"}</button></div>`;
  $("#back").onclick = () => go(home);
  $("#pLesson").onclick = () => go(lesson, topic, lessonDone ? 0 : s.step);
  app.querySelectorAll(".chip[data-i]").forEach((b) => b.onclick = () => go(lesson, topic, +b.dataset.i));
  $("#pTypes").onclick = () => go(practice, topic, "types");
  $("#pFinal").onclick = () => go(practice, topic, "final");
  $("#go").onclick = nextAction(topic);
}

// ---------------------------------------------------------------- 📖 lesson: one step per page, each with a sample question
let L = null;
function sampleQ(topic, sec) {
  const kinds = kindsOf(topic);
  const cand = [...kinds.filter((k) => k.sec === sec.id), ...kinds.filter((k) => k.sec !== sec.id)];
  for (const k of cand) for (let i = 0; i < 25; i++) {
    const q = make(topic, k.level, seedFor(`${topic}-${k.key}`), k.gi, sec.id);
    const shows = q.choices.some((c) => c.tag === sec.id);
    if (shows || (k.sec === sec.id && !sec.trap)) return q;
    if (k.sec !== sec.id && i > 4) break;
  }
  return null;
}
// ret: when set, a single step is shown and "Devam" goes back (from practice or the trap list)
function lesson(topic, i, ret = null) {
  const t = TOPIC[topic], sec = t.sections[i], n = t.sections.length;
  L = { topic, i, ret, sec, q: sampleQ(topic, sec), answered: false };
  const q = L.q;
  app.innerHTML = `${nav(ret ? "Geri" : "Konu", `<span class="small">${ret ? "Hatırlatma" : `Adım ${i + 1} / ${n}`}</span>`)}
    ${ret ? "" : `<div class="steps">${t.sections.map((x, j) => `<span class="${j < i ? "on" : j === i ? "cur" : ""}"></span>`).join("")}</div>`}
    <div class="say"><span class="mascot sm">🦉</span><div class="bubble ${sec.trap ? "trap" : ""}"><h2>${sec.trap ? "⚠️ Tuzak! " : ""}${cleanTitle(sec)}</h2></div></div>
    <section class="card sec ${sec.trap ? "trap" : ""}">${sec.html}</section>
    ${q ? `<h3 class="try">🎯 Hadi deneyelim!</h3>
      ${sec.trap ? `<p class="spy">🕵️ Bu soruda bir tuzak saklı. Yakalayabilir misin?</p>` : ""}
      ${qCard(q)}<div id="fb" aria-live="polite"></div>` : ""}
    <div class="sticky"><button class="btn ${q ? "soft" : "primary"}" id="next">${q ? "Soruyu geç ›" : "Anladım, devam ›"}</button></div>`;
  $("#back").onclick = () => ret ? ret() : go(hub, topic);
  $("#next").onclick = lessonNext;
  if (q) app.querySelectorAll(".choice").forEach((b) => b.onclick = () => lessonAnswer(+b.dataset.i));
}
function lessonAnswer(i) {
  if (L.answered) return;
  L.answered = true;
  const q = L.q, ok = i === q.answer, sec = L.sec;
  reveal(q, i);
  const trapL = q.choices.map((c, j) => c.tag === sec.id ? ABCD[j] : "").filter(Boolean);
  const trapW = trapL.length > 1 ? `${trapL.slice(0, -1).join(", ")} ve ${trapL.at(-1)} seçenekleri tuzaktı` : `${trapL[0]} seçeneği tuzaktı`;
  let html;
  if (ok) {
    const msg = celebrate();
    html = `<div class="card ok"><p class="big"><b>${msg}</b></p><p><b>Cevap:</b> ${q.sol}</p>
      ${sec.trap && trapL.length ? `<p class="trapnote">🕵️ Tuzağı yakaladın! <b>${trapW}</b>: ${sec.oops}</p>` : ""}</div>`;
  } else {
    noteTrap(L.topic, q.choices[i].tag); save();
    html = badBox(q, i, oops()) + `<button class="btn" id="again">🔁 Benzer bir soru dene</button>`;
  }
  $("#fb").innerHTML = html;
  const nb = $("#next"); nb.className = "btn primary";
  nb.textContent = L.ret ? "Anladım, geri dön ›" : L.i + 1 < TOPIC[L.topic].sections.length ? "Devam ›" : "Konuyu bitir 🎉";
  const a = $("#again"); if (a) a.onclick = () => go(lesson, L.topic, L.i, L.ret);
  $("#fb").scrollIntoView({ behavior: calm() ? "auto" : "smooth", block: "nearest" });
}
function lessonNext() {
  if (L.ret) return L.ret();
  const s = ts(L.topic), n = TOPIC[L.topic].sections.length;
  s.step = Math.max(s.step, L.i + 1);
  if (s.st === "yeni") s.st = "calisiyor";
  save();
  if (L.i + 1 < n) go(lesson, L.topic, L.i + 1); else go(lessonDone, L.topic);
}
function lessonDone(topic) {
  const k = kindsOf(topic).length;
  confetti(70); sndWin();
  app.innerHTML = `${nav("Konu")}
    <div class="card big center hooray"><div class="huge">📖✅</div><h1>Konu anlatımı bitti!</h1>
      <p>Şimdi <b>${k} soru türünü</b> tek tek çözeceğiz. Her türden <b>1 doğru</b> yeter.</p>
      <p>Sonra <b>🔥 Final:</b> arka arkaya 3 doğru ve madalya senin!</p></div>
    <div class="sticky"><button class="btn primary" id="go">Soru türlerine geç 🚀</button></div>`;
  $("#back").onclick = () => go(hub, topic);
  $("#go").onclick = () => go(practice, topic, "types");
}

// ---------------------------------------------------------------- ✏️ question types, then 🔥 final (3 in a row, last one hard)
let P = null;
function practice(topic, phase) {
  const s = ts(topic);
  if (s.st === "yeni") { s.st = "calisiyor"; save(); }
  P = { topic, phase, streak: 0, missRow: 0, kind: null, prev: null };
  nextQ();
}
function pickKind() {
  const s = ts(P.topic), kinds = kindsOf(P.topic);
  if (P.phase === "types") return kinds.find((k) => !s.kd.includes(k.key)) || null;
  let pool = P.streak === 2 ? kinds.filter((k) => k.level === 3) : kinds.filter((k) => k.level >= 2);
  if (pool.length > 1) pool = pool.filter((k) => k.key !== P.prev);
  return rnd(pool);
}
function nextQ() {
  const k = pickKind();
  if (!k) return go(typesDone, P.topic);
  P.kind = k; P.prev = k.key;
  P.q = make(P.topic, k.level, seedFor(`${P.topic}-${k.key}`), k.gi);
  P.answered = false; P.chosen = null;
  renderQ();
  window.scrollTo(0, 0);
}
function phaseHead() {
  const s = ts(P.topic), kinds = kindsOf(P.topic), t = TOPIC[P.topic];
  if (P.phase === "types") {
    const idx = kinds.findIndex((k) => k.key === P.kind.key) + 1;
    return `<div class="phase" style="--c:${t.color}"><b>✏️ Soru türü ${idx} / ${kinds.length}</b>
      <div class="chips">${kinds.map((k) => `<span class="chip ${s.kd.includes(k.key) ? "on" : ""} ${k.key === P.kind.key ? "cur" : ""}">${s.kd.includes(k.key) ? "✓ " : ""}${k.name}</span>`).join("")}</div></div>`;
  }
  return `<div class="phase fire"><b>🔥 Final</b><div class="flames">${[0, 1, 2].map((i) => `<span class="${i < P.streak ? "on" : ""}">${i < P.streak ? "🔥" : "○"}</span>`).join("")}</div>
    <span class="small">Arka arkaya 3 doğru yap, konu biter!</span></div>`;
}
function renderQ() {
  const q = P.q;
  app.innerHTML = `${nav(TOPIC[P.topic].emoji + " Konu")}${phaseHead()}
    <p class="kname">${P.kind.name}</p>
    ${qCard(q)}
    <div id="fb" aria-live="polite"></div>
    <div class="qfoot"><button class="link" id="lessonBtn">📖 Konuyu hatırla</button>
      <span class="small">Soru no: ${q.id}</span><button class="link" id="rep">Hata bildir</button></div>`;
  $("#back").onclick = () => go(hub, P.topic);
  $("#lessonBtn").onclick = () => go(lesson, P.topic, secIdx(P.topic, P.kind.sec), back2Q);
  $("#rep").onclick = () => reportQ(q, P.chosen);
  app.querySelectorAll(".choice").forEach((b) => b.onclick = () => answer(+b.dataset.i));
}
function back2Q() {   // return from a lesson peek to the same question, keeping what was answered
  renderQ();
  if (P.answered) { reveal(P.q, P.chosen); $("#fb").innerHTML = P.fb; bindFb(); }
  window.scrollTo(0, 0);
}
function answer(i) {
  if (P.answered) return;
  P.answered = true; P.chosen = i;
  const q = P.q, s = ts(P.topic), ok = i === q.answer;
  s.n++; if (ok) s.ok++;
  reveal(q, i);
  if (ok) {
    const msg = celebrate(); P.missRow = 0;
    if (P.phase === "types") {
      if (!s.kd.includes(P.kind.key)) s.kd.push(P.kind.key);
      save();
      const left = kindsOf(P.topic).filter((k) => !s.kd.includes(k.key)).length;
      P.fb = `<div class="card ok"><p class="big"><b>${msg}</b> ✓ <b>${P.kind.name}</b> tamam!</p>
        <details><summary>Çözümü gör</summary><p class="sol">${q.sol}</p></details>
        <button class="btn primary" id="next">${left ? `Sonraki tür › (${left} kaldı)` : "Finale geç 🔥"}</button></div>`;
    } else {
      P.streak++;
      if (P.streak >= 3) { s.st = "tamam"; save(); return setTimeout(() => go(topicDone, P.topic), 700); }
      save();
      P.fb = `<div class="card ok"><p class="big"><b>${msg}</b> 🔥 ${P.streak} / 3</p>
        <details><summary>Çözümü gör</summary><p class="sol">${q.sol}</p></details>
        <button class="btn primary" id="next">${P.streak === 2 ? "Son soru! 🔥" : "Devam ›"}</button></div>`;
    }
  } else {
    const soft = oops(); P.missRow++;
    const lost = P.phase === "final" && P.streak > 0; P.streak = 0;
    const tag = q.choices[i].tag;
    noteTrap(P.topic, tag); save();
    const sec = secOf(P.topic, tag);
    let actions = `<button class="btn primary" id="next">Yeni soru ›</button>`;
    if (P.missRow === 2) actions = `<button class="btn primary" id="worked">👀 Çözümlü örnek gör</button>`;
    if (P.missRow >= 3) actions = `<p>Bu kısım biraz zorladı. Konuyu bir daha okuyalım mı, yoksa yeni bir soru mu?</p>
      <div class="row"><button class="btn primary" id="relearn">📖 Konuyu tekrar oku</button><button class="btn" id="next">Yeni soru ›</button></div>`;
    P.fb = badBox(q, i, soft) + (lost ? `<p class="small center">🔥 Seri sıfırlandı. Sorun değil, yeniden başlıyoruz!</p>` : "") +
      `<details class="card sec ${sec.trap ? "trap" : ""}"><summary>📖 ${cleanTitle(sec)}: kısa hatırlatma</summary>${sec.html}</details>
      <div class="card actions">${actions}</div>`;
  }
  $("#fb").innerHTML = P.fb;
  bindFb();
  $("#fb").scrollIntoView({ behavior: calm() ? "auto" : "smooth", block: "nearest" });
}
function bindFb() {
  const n = $("#next"); if (n) n.onclick = nextQ;
  const w = $("#worked"); if (w) w.onclick = () => go(worked);
  const r = $("#relearn"); if (r) r.onclick = () => { P.missRow = 0; go(lesson, P.topic, secIdx(P.topic, P.kind.sec), () => { nextQ(); }); };
}
function worked() {
  const k = P.kind, q = make(P.topic, k.level, seedFor(`${P.topic}-${k.key}`), k.gi);
  app.innerHTML = `${nav(TOPIC[P.topic].emoji + " Konu")}
    <div class="say"><span class="mascot sm">🦉</span><div class="bubble"><h2>Birlikte çözelim</h2><p>Önce sen düşün, sonra çözümü aç.</p></div></div>
    ${qCard(q)}
    <details class="card ok"><summary>Çözümü göster</summary><p><b>Doğru cevap: ${ABCD[q.answer]}</b></p><p class="sol">${q.sol}</p></details>
    <div class="sticky"><button class="btn primary" id="try">Şimdi sen dene 💪</button></div>`;
  $("#back").onclick = () => go(hub, P.topic);
  $("#try").onclick = () => { P.missRow = 0; nextQ(); };
}
function typesDone(topic) {
  confetti(70); sndWin();
  app.innerHTML = `${nav("Konu")}
    <div class="card big center hooray"><div class="huge">✏️✅</div><h1>Bütün soru türlerini çözdün!</h1>
      <p>Şimdi <b>🔥 Final</b>: arka arkaya <b>3 doğru</b>.</p>
      <p class="small">Yanlış yaparsan seri sıfırlanır, ama istediğin kadar deneyebilirsin.</p></div>
    <div class="sticky"><button class="btn primary" id="go">Finale başla 🔥</button></div>`;
  $("#back").onclick = () => go(hub, topic);
  $("#go").onclick = () => go(practice, topic, "final");
}
function topicDone(topic) {
  const idx = TOPICS.findIndex((t) => t.id === topic), nxt = TOPICS[idx + 1], t = TOPIC[topic], s = ts(topic);
  confetti(140); sndWin(); setTimeout(() => confetti(80), 700);
  app.innerHTML = `${nav("Konular")}
    <div class="card big center hooray"><div class="medal">🏅</div><h1>Konu tamamlandı!</h1>
      <p>${t.emoji} <b>${t.title}</b></p><p>Arka arkaya 3 soruyu doğru çözdün, sonuncusu zordu. Tebrikler!</p>
      <p class="small">Bu konuda ${s.ok} / ${s.n} doğru · Toplam ⭐ ${S.stars}</p></div>
    <div class="row">${nxt ? `<button class="btn primary" id="nx">Sıradaki konu: ${nxt.emoji} ${nxt.title}</button>` : `<button class="btn primary" id="nx">🎲 Karışık teste geç</button>`}
      <button class="btn" id="home">Ana sayfa</button></div>`;
  $("#back").onclick = () => go(home);
  $("#home").onclick = () => go(home);
  $("#nx").onclick = () => nxt ? go(hub, nxt.id) : go(mixStart);
}

// ---------------------------------------------------------------- 🎲 mixed test
let M = null;
function mixStart() {
  const ids = TOPICS.map((t) => t.id);
  const list = [...ids, rnd(ids), rnd(ids)].sort(() => Math.random() - 0.5);
  M = { qs: list.map((tp) => { const L3 = Math.random() < 0.6 ? 3 : 2; return make(tp, L3, seedFor(`${tp}-mix${L3}`)); }), i: 0, score: 0, miss: {} };
  mixQ();
}
function mixQ() {
  const q = M.qs[M.i], t = TOPIC[q.topic];
  app.innerHTML = `${nav("Çık", `<span class="small">🎲 ${M.i + 1} / 10</span>`)}
    <div class="progress"><div style="width:${M.i * 10}%"></div></div>
    <p class="kname">${t.emoji} ${t.title}</p>
    ${qCard(q)}<div id="fb" aria-live="polite"></div>
    <div class="qfoot"><span class="small">Soru no: ${q.id}</span><button class="link" id="rep">Hata bildir</button></div>`;
  $("#back").onclick = () => { if (confirm("Testten çıkılsın mı?")) go(home); };
  $("#rep").onclick = () => reportQ(q, M.chosen);
  app.querySelectorAll(".choice").forEach((b) => b.onclick = () => {
    if (M.chosen != null) return;
    const i = +b.dataset.i; M.chosen = i;
    const ok = i === q.answer;
    reveal(q, i);
    let head;
    if (ok) { M.score++; head = `<p class="big"><b>${celebrate()}</b></p>`; }
    else { M.miss[q.topic] = (M.miss[q.topic] || 0) + 1; noteTrap(q.topic, q.choices[i].tag); save(); head = ""; }
    const last = M.i === 9;
    $("#fb").innerHTML = (ok ? `<div class="card ok">${head}<details><summary>Çözüm</summary><p class="sol">${q.sol}</p></details></div>` : badBox(q, i, oops())) +
      `<div class="row"><button class="btn primary" id="next">${last ? "Sonucu gör 🏁" : "Sonraki soru ›"}</button></div>`;
    $("#next").onclick = () => { M.chosen = null; if (last) go(mixEnd); else { M.i++; go(mixQ); } };
    $("#fb").scrollIntoView({ behavior: calm() ? "auto" : "smooth", block: "nearest" });
  });
}
function mixEnd() {
  S.mixBest = Math.max(S.mixBest ?? 0, M.score);
  const weak = Object.keys(M.miss);
  weak.forEach((tp) => { if (ts(tp).st === "tamam") ts(tp).st = "tekrar"; });
  save();
  if (M.score >= 8) { confetti(140); sndWin(); }
  app.innerHTML = `${nav("Konular")}
    <div class="card big center hooray"><div class="huge">${M.score >= 8 ? "🏆" : M.score >= 5 ? "👍" : "💪"}</div><h1>${M.score} / 10</h1>
      <p>${M.score >= 8 ? "Çok iyi! Bu konulara hâkimsin." : M.score >= 5 ? "İyi gidiyorsun. Aşağıdaki konuları bir kez daha çalış." : "Aşağıdaki konuları tekrar çalışalım; her biri birkaç dakika sürer."}</p></div>
    ${weak.length ? `<section class="card"><h2>Tekrar edilecek konular</h2>${weak.map((tp) =>
      `<button class="trap-row" data-topic="${tp}"><span>${TOPIC[tp].emoji} ${TOPIC[tp].title}</span><span class="small">${M.miss[tp]} yanlış ›</span></button>`).join("")}</section>` : ""}
    <div class="row"><button class="btn primary" id="again">Yeni karışık test</button><button class="btn" id="home">Ana sayfa</button></div>`;
  $("#back").onclick = () => go(home);
  $("#home").onclick = () => go(home);
  $("#again").onclick = () => go(mixStart);
  app.querySelectorAll(".trap-row").forEach((b) => b.onclick = () => go(hub, b.dataset.topic));
}

// ---------------------------------------------------------------- single question link (?q=<question id>)
function single(id) {
  const p = parseQid(id);
  if (!p) return home();
  const q = make(p.topic, p.level, p.seed, p.gi, p.focus);
  app.innerHTML = `${nav("Ana sayfa", `<span class="small">Soru no: ${q.id}</span>`)}${qCard(q)}<div id="fb"></div>`;
  $("#back").onclick = () => { history.replaceState(null, "", location.pathname); go(home); };
  app.querySelectorAll(".choice").forEach((b) => b.onclick = () => {
    const i = +b.dataset.i;
    reveal(q, i);
    $("#fb").innerHTML = `<div class="card ${i === q.answer ? "ok" : "bad"}"><b>Doğru cevap: ${ABCD[q.answer]}</b><p class="sol">${q.sol}</p></div>`;
  });
}

window.__dbg = () => ({ P, M, L });   // test hook (read-only use)
const qp = new URLSearchParams(location.search).get("q");
if (qp) single(qp); else home();
