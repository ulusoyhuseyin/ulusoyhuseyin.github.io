import { TOPICS, TOPIC, make, VERSION } from "./gen.js";

const $ = (s) => document.querySelector(s);
const app = $("#app");
const LV = ["", "Kolay", "Orta", "Zor"];
const STATE_TXT = { yeni: "Başlanmadı", calisiyor: "Çalışılıyor", tamam: "Tamamlandı ✓", tekrar: "Tekrar gerekli" };

// ---------------------------------------------------------------- storage (this device only)
const KEY = "mat6-kesir-ondalik-v1";
let S = load();
function load() {
  try { const s = JSON.parse(localStorage.getItem(KEY)); if (s && s.t) return s; } catch (e) { /* ignore */ }
  return { t: {}, traps: {}, mixBest: null, seen: [] };
}
function save() { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { /* private mode */ } }
const ts = (id) => (S.t[id] ||= { st: "yeni", n: 0, ok: 0 });
function seedFor(topic, level) {
  for (let i = 0; i < 50; i++) {
    const seed = Math.floor(Math.random() * 1e6);
    const id = `${topic}-${level}-${seed}`;
    if (!S.seen.includes(id)) { S.seen.push(id); if (S.seen.length > 800) S.seen.shift(); return seed; }
  }
  return Math.floor(Math.random() * 1e6);
}
const sectionOf = (topic, tag) => TOPIC[topic].sections.find((s) => s.id === tag) || TOPIC[topic].sections[0];

// ---------------------------------------------------------------- share / report
const plain = (h) => h.replace(/<span class="fr"><span>([^<]*)<\/span><span>([^<]*)<\/span><\/span>/g, "$1/$2")
  .replace(/&#8239;/g, " ").replace(/<br>/g, "\n").replace(/<[^>]+>/g, "").replace(/&nbsp;/g, " ");
function share(text) {
  if (navigator.share) navigator.share({ text }).catch(() => {});
  else window.open("https://wa.me/?text=" + encodeURIComponent(text), "_blank");
}
function reportQ(q, chosen) {
  share(`Matematik çalışma sayfası – hata bildirimi\nSoru no: ${q.id}\n\n${plain(q.stem)}\n\n` +
    q.choices.map((c, i) => `${"ABCD"[i]}) ${plain(c.h)}`).join("\n") +
    (chosen != null ? `\n\nBenim seçtiğim: ${"ABCD"[chosen]}` : "") + `\n\nNot: `);
}

// ---------------------------------------------------------------- views
function go(fn, ...a) { fn(...a); window.scrollTo(0, 0); }

function home() {
  const done = TOPICS.filter((t) => ts(t.id).st === "tamam").length;
  const topTraps = Object.entries(S.traps).sort((a, b) => b[1] - a[1]).slice(0, 3);
  app.innerHTML = `
    <header class="hero">
      <h1>Kesirler ve Ondalık Gösterimler</h1>
      <p>6. sınıf matematik · konuyu oku, soruları çöz, tuzakları öğren</p>
      <div class="progress"><div style="width:${done / TOPICS.length * 100}%"></div></div>
      <p class="small">${done} / ${TOPICS.length} konu tamamlandı</p>
    </header>
    <details class="card how"><summary>Nasıl çalışır?</summary>
      <ol>
        <li>Bir konu seç ve kısa konu anlatımını oku.</li>
        <li>Sorular <b>kolaydan zora</b> gelir. Arka arkaya <b>3 soruyu ilk denemede</b> doğru çözersen (sonuncusu zor) konu tamamlanır.</li>
        <li>Yanlış yaparsan, yaptığın hataya özel açıklamayı görürsün ve yeni bir soruyla devam edersin.</li>
        <li>Bütün konular bitince <b>karışık test</b> ile kendini dene.</li>
      </ol>
      <p class="small">Sorular her seferinde yeniden üretilir; aynı soruyu ezberlemen gerekmez.</p>
    </details>
    ${topTraps.length ? `<section class="card traps"><h2>⚠️ Dikkat etmen gereken tuzaklar</h2>
      ${topTraps.map(([k, n]) => { const [tp, tag] = k.split("|"); const sec = sectionOf(tp, tag);
        return `<button class="trap-row" data-topic="${tp}" data-sec="${sec.id}"><span>${sec.title.replace("Tuzak: ", "")}</span><span class="small">${n} kez</span></button>`; }).join("")}
    </section>` : ""}
    <section class="topics">
      ${TOPICS.map((t, i) => { const s = ts(t.id);
        return `<button class="topic ${s.st}" data-topic="${t.id}">
          <span class="num">${i + 1}</span>
          <span class="tt">${t.title}<span class="badge">${STATE_TXT[s.st]}${s.n ? ` · ${s.ok}/${s.n} doğru` : ""}</span></span>
          <span class="arrow">›</span></button>`; }).join("")}
    </section>
    <section class="card mix">
      <h2>Karışık test</h2>
      <p>10 soru, bütün konulardan, orta ve zor seviyede.${S.mixBest != null ? ` En iyi sonucun: <b>${S.mixBest}/10</b>` : ""}</p>
      ${done === TOPICS.length ? `<button class="btn primary" id="mix">Karışık teste başla</button>`
        : `<p class="small">Önce bütün konuları tamamlaman önerilir (${done}/${TOPICS.length}).</p><button class="btn" id="mix">Yine de başla</button>`}
    </section>
    <footer>
      <button class="btn ghost" id="fb">💬 Görüşünü paylaş</button>
      <p class="small">İlerlemen sadece bu cihazda saklanır. Sorular bu site için bilgisayarla üretilmiştir; MEB ile bağlantılı değildir. ${VERSION}</p>
      <button class="link" id="reset">İlerlemeyi sıfırla</button>
    </footer>`;
  app.querySelectorAll(".topic").forEach((b) => b.onclick = () => go(explain, b.dataset.topic));
  app.querySelectorAll(".trap-row").forEach((b) => b.onclick = () => go(explain, b.dataset.topic, b.dataset.sec));
  $("#mix").onclick = () => go(mixStart);
  $("#fb").onclick = () => share("Matematik çalışma sayfası hakkında görüşüm:\n");
  $("#reset").onclick = () => { if (confirm("Bütün ilerleme silinsin mi?")) { S = { t: {}, traps: {}, mixBest: null, seen: [] }; save(); home(); } };
}

function sectionHTML(s) {
  return `<section class="card sec ${s.trap ? "trap" : ""}" id="sec-${s.id}"><h3>${s.trap ? "⚠️ " : ""}${s.title}</h3>${s.html}</section>`;
}

function explain(topic, focus) {
  const t = TOPIC[topic];
  app.innerHTML = `
    <nav class="bar"><button class="back" id="back">‹ Konular</button></nav>
    <h1 class="title">${t.title}</h1>
    <p class="small">Konu anlatımı · ${t.sections.length} kısa bölüm, ⚠️ olanlar tuzaklar</p>
    ${t.sections.map(sectionHTML).join("")}
    <div class="sticky"><button class="btn primary" id="start">Soru çözmeye başla</button></div>`;
  $("#back").onclick = () => go(home);
  $("#start").onclick = () => go(practice, topic);
  if (focus) setTimeout(() => { const el = $("#sec-" + focus); if (el) { el.classList.add("focus"); el.scrollIntoView({ block: "center" }); } }, 50);
}

// ---------------------------------------------------------------- practice (mastery loop)
let P = null;
function practice(topic) {
  const s = ts(topic);
  if (s.st === "yeni") { s.st = "calisiyor"; save(); }
  P = { topic, level: 1, streak: 0, missRow: 0, mastered: s.st === "tamam" };
  nextQ();
}

function nextQ() {
  P.q = make(P.topic, P.level, seedFor(P.topic, P.level));
  P.answered = false;
  renderQ();
}

function qHeader() {
  const dots = [0, 1, 2].map((i) => `<span class="dot ${i < P.streak ? "on" : ""}"></span>`).join("");
  return `<nav class="bar"><button class="back" id="back">‹ Konular</button>
      <span class="lv lv${P.q.level}">${LV[P.q.level]}</span></nav>
    <h1 class="title small-title">${TOPIC[P.topic].title}</h1>
    <div class="streak">${dots}<span class="small">Arka arkaya doğru: ${P.streak}/3${P.mastered ? " · konu tamamlandı ✓" : ""}</span></div>`;
}

function choicesHTML(q, revealed, chosen) {
  return `<div class="choices">${q.choices.map((c, i) => {
    let cls = "";
    if (revealed) cls = i === q.answer ? "right" : (i === chosen ? "wrong" : "dim");
    return `<button class="choice ${cls}" data-i="${i}" ${revealed ? "disabled" : ""}><b>${"ABCD"[i]})</b> <span>${c.h}</span></button>`;
  }).join("")}</div>`;
}

function renderQ() {
  const q = P.q;
  app.innerHTML = `${qHeader()}
    <article class="card q"><div class="stem">${q.stem}</div>${choicesHTML(q, false)}</article>
    <div id="fb" aria-live="polite"></div>
    <div class="qfoot"><button class="link" id="lesson">📖 Konu anlatımı</button>
      <span class="small">Soru no: ${q.id}</span><button class="link" id="rep">Hata bildir</button></div>`;
  $("#back").onclick = () => go(home);
  $("#lesson").onclick = () => go(explain, P.topic);
  $("#rep").onclick = () => reportQ(q, P.chosen);
  app.querySelectorAll(".choice").forEach((b) => b.onclick = () => answer(+b.dataset.i));
}

function answer(i) {
  if (P.answered) return;
  P.answered = true; P.chosen = i;
  const q = P.q, s = ts(P.topic), ok = i === q.answer;
  s.n++; if (ok) s.ok++;
  app.querySelector(".choices").outerHTML = choicesHTML(q, true, i);
  const fb = $("#fb");
  if (ok) {
    P.streak++; P.missRow = 0;
    if (!P.mastered && P.streak >= 3 && q.level === 3) {
      P.mastered = true; s.st = "tamam"; save();
      const idx = TOPICS.findIndex((t) => t.id === P.topic), nxt = TOPICS[idx + 1];
      fb.innerHTML = `<div class="card ok big">🎉 <b>Harika! Bu konuyu tamamladın.</b><p>Arka arkaya 3 soruyu ilk denemede doğru çözdün, sonuncusu zordu.</p>
        <details><summary>Çözümü gör</summary><p>${q.sol}</p></details>
        <div class="row">${nxt ? `<button class="btn primary" id="nextTopic">Sıradaki konu: ${nxt.title}</button>` : `<button class="btn primary" id="toMix">Karışık teste geç</button>`}
        <button class="btn" id="more">Biraz daha çöz</button></div></div>`;
      if (nxt) $("#nextTopic").onclick = () => go(explain, nxt.id); else $("#toMix").onclick = () => go(mixStart);
      $("#more").onclick = () => { P.streak = 0; nextQ(); window.scrollTo(0, 0); };
    } else {
      if (P.streak > 3) P.streak = 3;
      P.level = Math.min(3, P.level + 1);
      save();
      fb.innerHTML = `<div class="card ok">✅ <b>Doğru!</b>${P.level > q.level ? ` Sıradaki soru: <b>${LV[P.level]}</b>` : ""}
        <details><summary>Çözümü gör</summary><p>${q.sol}</p></details>
        <button class="btn primary" id="next">Sonraki soru</button></div>`;
      $("#next").onclick = () => { nextQ(); window.scrollTo(0, 0); };
    }
  } else {
    P.streak = 0; P.missRow++;
    const tag = q.choices[i].tag;
    const k = `${P.topic}|${tag || sectionOf(P.topic, null).id}`;
    S.traps[k] = (S.traps[k] || 0) + 1;
    save();
    const sec = sectionOf(P.topic, tag);
    let actions = `<button class="btn primary" id="next">Yeni soru</button>`;
    if (P.missRow === 2) actions = `<button class="btn primary" id="worked">Çözümlü örnek gör</button>`;
    if (P.missRow >= 3) actions = `<p>Bu kısım biraz zorladı. İstersen konu anlatımını baştan oku ya da daha kolay bir soruyla devam et.</p>
      <div class="row"><button class="btn primary" id="lesson2">Konu anlatımını aç</button><button class="btn" id="easier">Daha kolay soru</button></div>`;
    fb.innerHTML = `<div class="card bad">❌ <b>Doğru cevap: ${"ABCD"[q.answer]}</b><p>${q.sol}</p></div>
      <div class="hint">Bu hatayı yapmış olabilirsin:</div>${sectionHTML(sec)}
      <div class="card actions">${actions}</div>`;
    const n = $("#next"); if (n) n.onclick = () => { nextQ(); window.scrollTo(0, 0); };
    const w = $("#worked"); if (w) w.onclick = () => go(worked);
    const l2 = $("#lesson2"); if (l2) l2.onclick = () => go(explain, P.topic);
    const e = $("#easier"); if (e) e.onclick = () => { P.level = Math.max(1, P.level - 1); P.missRow = 0; nextQ(); window.scrollTo(0, 0); };
  }
  fb.scrollIntoView({ behavior: "smooth", block: "nearest" });
}

function worked() {
  const q = make(P.topic, P.level, seedFor(P.topic, P.level));
  app.innerHTML = `${qHeader()}
    <div class="hint">Çözümlü örnek: önce sen düşün, sonra çözümü oku.</div>
    <article class="card q"><div class="stem">${q.stem}</div>${choicesHTML(q, false)}</article>
    <details class="card ok"><summary>Çözümü göster</summary><p><b>Doğru cevap: ${"ABCD"[q.answer]}</b></p><p>${q.sol}</p></details>
    <div class="sticky"><button class="btn primary" id="try">Şimdi sen dene</button></div>`;
  $("#back").onclick = () => go(home);
  $("#try").onclick = () => { P.missRow = 0; go(nextQ); };
}

// ---------------------------------------------------------------- mixed test
let M = null;
function mixStart() {
  const ids = TOPICS.map((t) => t.id);
  const list = [...ids, ids[Math.floor(Math.random() * ids.length)], ids[Math.floor(Math.random() * ids.length)]]
    .sort(() => Math.random() - 0.5);
  M = { qs: list.map((tp) => { const L = Math.random() < 0.6 ? 3 : 2; return make(tp, L, seedFor(tp, L)); }), i: 0, score: 0, miss: {} };
  mixQ();
}
function mixQ() {
  const q = M.qs[M.i];
  app.innerHTML = `<nav class="bar"><button class="back" id="back">‹ Çık</button><span class="small">Karışık test · ${M.i + 1}/10</span></nav>
    <div class="progress"><div style="width:${M.i * 10}%"></div></div>
    <p class="small">${TOPIC[q.topic].title} · ${LV[q.level]}</p>
    <article class="card q"><div class="stem">${q.stem}</div>${choicesHTML(q, false)}</article>
    <div id="fb" aria-live="polite"></div>
    <div class="qfoot"><span class="small">Soru no: ${q.id}</span><button class="link" id="rep">Hata bildir</button></div>`;
  $("#back").onclick = () => { if (confirm("Testten çıkılsın mı?")) go(home); };
  $("#rep").onclick = () => reportQ(q, M.chosen);
  app.querySelectorAll(".choice").forEach((b) => b.onclick = () => {
    const i = +b.dataset.i; M.chosen = i;
    const ok = i === q.answer;
    if (ok) M.score++; else {
      M.miss[q.topic] = (M.miss[q.topic] || 0) + 1;
      const tag = q.choices[i].tag; const k = `${q.topic}|${tag || sectionOf(q.topic, null).id}`;
      S.traps[k] = (S.traps[k] || 0) + 1; save();
    }
    app.querySelector(".choices").outerHTML = choicesHTML(q, true, i);
    const last = M.i === 9;
    $("#fb").innerHTML = `<div class="card ${ok ? "ok" : "bad"}">${ok ? "✅ <b>Doğru!</b>" : `❌ <b>Doğru cevap: ${"ABCD"[q.answer]}</b>`}
      <details ${ok ? "" : "open"}><summary>Çözüm</summary><p>${q.sol}</p></details>
      <button class="btn primary" id="next">${last ? "Sonucu gör" : "Sonraki soru"}</button></div>`;
    $("#next").onclick = () => { M.chosen = null; if (last) go(mixEnd); else { M.i++; go(mixQ); } };
    $("#fb").scrollIntoView({ behavior: "smooth", block: "nearest" });
  });
}
function mixEnd() {
  S.mixBest = Math.max(S.mixBest ?? 0, M.score);
  const weak = Object.keys(M.miss);
  weak.forEach((tp) => { if (ts(tp).st === "tamam") ts(tp).st = "tekrar"; });
  save();
  app.innerHTML = `<nav class="bar"><button class="back" id="back">‹ Konular</button></nav>
    <div class="card big center"><h1>${M.score} / 10</h1>
      <p>${M.score >= 8 ? "🎉 Çok iyi! Bu konulara hâkimsin." : M.score >= 5 ? "İyi gidiyorsun. Aşağıdaki konuları bir kez daha çalış." : "Aşağıdaki konuları tekrar çalışalım; her biri birkaç dakika sürer."}</p></div>
    ${weak.length ? `<section class="card"><h2>Tekrar edilecek konular</h2>${weak.map((tp) =>
      `<button class="trap-row" data-topic="${tp}"><span>${TOPIC[tp].title}</span><span class="small">${M.miss[tp]} yanlış</span></button>`).join("")}</section>` : ""}
    <div class="row"><button class="btn primary" id="again">Yeni karışık test</button><button class="btn" id="home">Ana sayfa</button></div>`;
  $("#back").onclick = () => go(home);
  $("#home").onclick = () => go(home);
  $("#again").onclick = () => go(mixStart);
  app.querySelectorAll(".trap-row").forEach((b) => b.onclick = () => go(explain, b.dataset.topic));
}

// ---------------------------------------------------------------- single question link (?q=topic-level-seed)
function single(id) {
  const m = id.match(/^([a-z_]+)-([123])-(\d+)$/);
  if (!m || !TOPIC[m[1]]) return home();
  const q = make(m[1], +m[2], +m[3]);
  app.innerHTML = `<nav class="bar"><button class="back" id="back">‹ Ana sayfa</button><span class="small">Soru no: ${q.id}</span></nav>
    <article class="card q"><div class="stem">${q.stem}</div>${choicesHTML(q, false)}</article><div id="fb"></div>`;
  $("#back").onclick = () => { history.replaceState(null, "", location.pathname); go(home); };
  app.querySelectorAll(".choice").forEach((b) => b.onclick = () => {
    const i = +b.dataset.i;
    app.querySelector(".choices").outerHTML = choicesHTML(q, true, i);
    $("#fb").innerHTML = `<div class="card ${i === q.answer ? "ok" : "bad"}"><b>Doğru cevap: ${"ABCD"[q.answer]}</b><p>${q.sol}</p></div>`;
  });
}

window.__dbg = () => ({ P, M });   // test hook (read-only use)
const qp = new URLSearchParams(location.search).get("q");
if (qp) single(qp); else home();
