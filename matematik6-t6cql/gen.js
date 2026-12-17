// 6. sınıf: kesirler ve ondalık gösterimler — soru üreticileri ve konu anlatımları.
// Every generator returns {stem, correct, wrong[], sol, p}; every wrong choice carries a mistake tag
// that points to a section of the topic explanation. check(p) recomputes the answer another way.

export const VERSION = "v2.1 · 17.12.2026";

// ---------------------------------------------------------------- random
export function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const ri = (r, lo, hi) => lo + Math.floor(r() * (hi - lo + 1));
const pick = (r, a) => a[Math.floor(r() * a.length)];
function shuffle(r, a) {
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}
const RETRY = new Error("retry");
const need = (c) => { if (!c) throw RETRY; };

// ---------------------------------------------------------------- fractions
const gcd = (a, b) => { a = Math.abs(a); b = Math.abs(b); while (b) [a, b] = [b, a % b]; return a; };
export const F = (n, d = 1) => { if (d < 0) { n = -n; d = -d; } const g = gcd(n, d) || 1; return { n: n / g, d: d / g }; };
const add = (x, y) => F(x.n * y.d + y.n * x.d, x.d * y.d);
const sub = (x, y) => F(x.n * y.d - y.n * x.d, x.d * y.d);
const mul = (x, y) => F(x.n * y.n, x.d * y.d);
const div = (x, y) => F(x.n * y.d, x.d * y.n);
const key = (x) => x.n + "/" + x.d;
const val = (x) => x.n / x.d;

export const fr = (n, d) => `<span class="fr"><span>${n}</span><span>${d}</span></span>`;
const mixedH = (w, n, d) => `${w}&#8239;${fr(n, d)}`;
function fracH(x, mixed = false) {
  if (x.d === 1) return String(x.n);
  if (mixed && x.n > x.d) return mixedH(Math.floor(x.n / x.d), x.n % x.d, x.d);
  return fr(x.n, x.d);
}
// decimal text with Turkish comma; x must have a denominator dividing a power of ten
function decS(x, minDig = 0) {
  let k = 0;
  while (Math.pow(10, k) % x.d !== 0) { k++; if (k > 7) throw new Error("not decimal " + key(x)); }
  k = Math.max(k, minDig);
  const scaled = Math.round(x.n * Math.pow(10, k) / x.d);
  const p = Math.pow(10, k);
  const ip = Math.floor(scaled / p), fp = String(scaled % p).padStart(k, "0");
  return k ? `${ip},${fp}` : `${ip}`;
}
const D = (v, s) => F(v, Math.pow(10, s));           // integer v scaled by 10^s
const ds = (v, s, minDig) => decS(D(v, s), minDig ?? 0);

// choices
const cF = (x, tag, mixed = false) => ({ h: fracH(x, mixed), k: key(x), v: val(x), tag });
const cM = (w, n, d, tag) => { const x = F(w * d + n, d); return { h: mixedH(w, n, d), k: key(x), v: val(x), tag }; };
const cD = (x, tag, minDig = 0) => ({ h: decS(x, minDig), k: key(x), v: val(x), tag });
const cT = (t, tag) => ({ h: t, k: "t:" + t, tag });

// ---------------------------------------------------------------- Turkish suffixes after numbers
const ONES = ["", "bir", "iki", "üç", "dört", "beş", "altı", "yedi", "sekiz", "dokuz"];
const TENS = ["", "on", "yirmi", "otuz", "kırk", "elli", "altmış", "yetmiş", "seksen", "doksan"];
const VOW = "aeıioöuü";
function lastWord(n) {
  n = Math.abs(n);
  if (n === 0) return "sıfır";
  if (n % 10) return ONES[n % 10];
  if (n % 100) return TENS[Math.floor(n / 10) % 10];
  if (n % 1000) return "yüz";
  return "bin";
}
const lastV = (w) => [...w].reverse().find((c) => VOW.includes(c));
const H4 = { a: "ı", ı: "ı", o: "u", u: "u", e: "i", i: "i", ö: "ü", ü: "ü" };
// possessive after a fraction, by its numerator: 3/4'ü, 2/5'si, 1/3'i
export const poss = (n) => { const w = lastWord(n); return (VOW.includes(w.at(-1)) ? "s" : "") + H4[lastV(w)]; };
// possessive + accusative: 1/3'ini, 2/5'sini, 3/4'ünü
export const possAcc = (n) => { const p = poss(n); return p + "n" + p.at(-1); };
const frP = (n, d) => `${fr(n, d)}'${poss(n)}`;
const frPA = (n, d) => `${fr(n, d)}'${possAcc(n)}`;

// ---------------------------------------------------------------- topics
const PLACE = { 1: "10", 0: "1", "-1": "0,1", "-2": "0,01", "-3": "0,001" };
const PLACE_NAME = { 0: "birler", 1: "onda birler", 2: "yüzde birler", 3: "binde birler" };

export const TOPICS = [];
const T = (t) => { TOPICS.push(t); return t; };

// =====================================================================
T({
  id: "ond_coz", title: "Ondalık gösterimleri çözümleme",
  sections: [
    { id: "basamak", title: "Basamaklar ve basamak değeri", html:
      `<p>Virgülün solunda <b>birler, onlar, yüzler</b>; sağında <b>onda birler (0,1)</b>, <b>yüzde birler (0,01)</b> ve <b>binde birler (0,001)</b> basamakları vardır.</p>
       <p class="ex">25,384 sayısında: 2 onluk, 5 birlik, 3 onda bir, 8 yüzde bir, 4 binde bir vardır.<br>8 rakamının basamak değeri 8 × 0,01 = <b>0,08</b>'dir.</p>` },
    { id: "cozumleme", title: "Çözümleme nedir?", html:
      `<p>Sayıyı, her rakamın basamak değerlerinin toplamı olarak yazmaktır.</p>
       <p class="ex">25,384 = 2 × 10 + 5 × 1 + 3 × 0,1 + 8 × 0,01 + 4 × 0,001</p>
       <p>0,1 yerine ${fr(1, 10)}, 0,01 yerine ${fr(1, 100)} de yazılabilir.</p>` },
    { id: "sifir", trap: true, title: "Tuzak: Boş basamak", html:
      `<p>Çözümlemede olmayan bir basamak varsa o basamağa <b>0</b> yazılır.</p>
       <p class="ex">4 × 1 + 6 × 0,01 = <b>4,06</b> ✔ &nbsp; (4,6 değil ✘)<br>Onda birler basamağı boş kaldığı için oraya 0 gelir.</p>` },
    { id: "sira", trap: true, title: "Tuzak: Karışık sırada verilen çözümleme", html:
      `<p>Terimler karışık sırada verilebilir. Rakamları göründükleri sırayla yan yana yazma; her rakamı <b>kendi basamağına</b> yerleştir.</p>
       <p class="ex">3 × 0,01 + 5 × 10 + 2 × 0,1 → onlar: 5, birler: 0, onda birler: 2, yüzde birler: 3 → <b>50,23</b></p>` },
  ],
  levels: [
    [{
      gen(r) {
        const dg = shuffle(r, [1, 2, 3, 4, 5, 6, 7, 8, 9]).slice(0, 4);
        const pos = ri(r, 1, 3), d = dg[pos];
        const num = `${dg[0]},${dg[1]}${dg[2]}${dg[3]}`;
        const others = [1, 2, 3].filter((x) => x !== pos);
        return {
          stem: `<b>${num}</b> sayısındaki <b>${d}</b> rakamının basamak değeri kaçtır?`,
          correct: cD(F(d, 10 ** pos), null),
          wrong: [cD(F(d, 10 ** others[0]), "basamak"), cD(F(d, 10 ** others[1]), "basamak"), cD(F(d, 1), "basamak")],
          sol: `${d} rakamı ${PLACE_NAME[pos]} basamağındadır. Basamak değeri: ${d} × ${PLACE[-pos]} = ${decS(F(d, 10 ** pos))}.`,
          p: { num, d },
        };
      },
      check(p) { const i = p.num.indexOf(String(p.d)) - p.num.indexOf(","); return p.d / 10 ** i; },
    }, {
      gen(r) {
        const a = ri(r, 1, 9), b = ri(r, 1, 9), c = ri(r, 1, 9), d = ri(r, 1, 9);
        need(b !== c && c !== d && b !== d);
        const t = (x, y, z, w) => `${a} × ${x} + ${b} × ${y} + ${c} × ${z} + ${d} × ${w}`;
        return {
          stem: `<b>${a},${b}${c}${d}</b> sayısının çözümlenmiş biçimi aşağıdakilerden hangisidir?`,
          correct: cT(t("1", "0,1", "0,01", "0,001"), null),
          wrong: [cT(t("10", "1", "0,1", "0,01"), "basamak"), cT(t("1", "0,01", "0,1", "0,001"), "cozumleme"),
                  cT(t("1", "0,1", "0,001", "0,01"), "cozumleme")],
          sol: `${a} birler, ${b} onda birler, ${c} yüzde birler, ${d} binde birler basamağındadır: ${t("1", "0,1", "0,01", "0,001")}.`,
          p: { s: `${a},${b}${c}${d}` },
        };
      },
      check(p) {
        const [ip, fp] = p.s.split(",");
        return "t:" + [`${ip} × 1`, ...[...fp].map((ch, i) => `${ch} × ${PLACE[-(i + 1)]}`)].join(" + ");
      },
    }],
    [composeGen(false)],
    [composeGen(true)],
  ],
});

function composeGen(shuffled) {
  return {
    gen(r) {
      const exps = shuffle(r, [1, 0, -1, -2, -3]).slice(0, 3).sort((x, y) => y - x);
      const gap = exps[0] - exps[2] > 2;          // a missing place between the highest and lowest
      need(gap && exps[2] < 0);
      const terms = exps.map((e) => ({ e, d: ri(r, 1, 9) }));
      const shown = shuffled ? shuffle(r, terms.slice()) : terms;
      need(!shuffled || shown.some((t, i) => t !== terms[i]));
      const v = terms.reduce((s, t) => s + t.d * 10 ** (t.e + 3), 0);
      const minDig = -exps[2];
      const correct = cD(D(v, 3), null, minDig);
      // mistake: gap ignored → digits written side by side
      const ip = terms.filter((t) => t.e >= 0).map((t) => t.d).join("") || "0";
      const fp = terms.filter((t) => t.e < 0).map((t) => t.d).join("");
      const noGap = cD(F(parseInt(ip + fp), 10 ** fp.length), "sifir", fp.length);
      const wrong = [noGap, cD(F(v * 10, 1000), "sifir", Math.max(0, minDig - 1)), cD(F(v, 10000), "sifir", minDig + 1)];
      if (shuffled) {
        const k = terms.filter((t) => t.e >= 0).length;
        const seq = shown.map((t) => t.d).join("");
        const ord = cD(F(parseInt(seq), 10 ** (seq.length - k)), "sira", seq.length - k);
        wrong.unshift(ord);
      }
      const expr = shown.map((t) => `${t.d} × ${PLACE[t.e]}`).join(" + ");
      const places = terms.map((t) => `${t.d} → ${t.e >= 0 ? (t.e === 1 ? "onlar" : "birler") : PLACE_NAME[-t.e]}`).join(", ");
      return {
        stem: `<b>${expr}</b><br>çözümlemesi verilen sayı aşağıdakilerden hangisidir?`,
        correct, wrong,
        sol: `Her rakamı kendi basamağına yerleştir: ${places}. Boş kalan basamaklara 0 yazılır: <b>${correct.h}</b>.`,
        p: { terms },
      };
    },
    check(p) { return p.terms.reduce((s, t) => s + t.d * Math.pow(10, t.e), 0); },
  };
}

// =====================================================================
const roundS = (v, s, places) => { const u = 10 ** (s - places); return Math.floor((v + u / 2) / u); };   // → scaled 10^places
const truncS = (v, s, places) => Math.floor(v / 10 ** (s - places));
const PLACE_ASK = { 0: "en yakın tam sayıya (birler basamağına)", 1: "onda birler basamağına", 2: "yüzde birler basamağına" };
const roundCheck = (x, places) => Math.round(x * 10 ** places + 1e-7) / 10 ** places;

T({
  id: "ond_yuv", title: "Ondalık gösterimleri yuvarlama",
  sections: [
    { id: "kural", title: "Yuvarlama kuralı", html:
      `<p>Hangi basamağa yuvarlıyorsan, <b>onun hemen sağındaki rakama</b> bak:</p>
       <ul><li>5, 6, 7, 8 veya 9 ise yuvarladığın basamağı <b>1 artır</b>.</li><li>0, 1, 2, 3 veya 4 ise o basamak <b>aynı kalır</b>.</li></ul>
       <p>Sağdaki basamaklar atılır.</p>
       <p class="ex">3,46 → onda birlere: sağdaki rakam 6 → <b>3,5</b><br>3,44 → onda birlere: sağdaki rakam 4 → <b>3,4</b></p>` },
    { id: "basamak_sec", title: "Hangi basamağa yuvarlıyoruz?", html:
      `<p>En yakın tam sayıya = birler basamağına; onda birlere = virgülden sonra 1 basamak; yüzde birlere = virgülden sonra 2 basamak kalır.</p>
       <p class="ex">7,836 → tam sayıya: <b>8</b> · onda birlere: <b>7,8</b> · yüzde birlere: <b>7,84</b></p>` },
    { id: "kesme", trap: true, title: "Tuzak: Silmek yuvarlamak değildir", html:
      `<p>Fazla basamakları sadece silersen yuvarlamış olmazsın; önce sağdaki rakama bakmalısın.</p>
       <p class="ex">2,78 → onda birlere: <b>2,8</b> ✔ &nbsp; (2,7 ✘)</p>` },
    { id: "elde", trap: true, title: "Tuzak: 9'u bir artırmak", html:
      `<p>Yuvarladığın basamakta 9 varsa ve 1 artırman gerekiyorsa 9 + 1 = 10 olur: o basamağa 0 yazılır, soldaki basamak 1 artar.</p>
       <p class="ex">4,96 → onda birlere: <b>5,0</b> ✔ &nbsp; (4,10 ✘ · 4,0 ✘)<br>3,497 → yüzde birlere: <b>3,50</b> ✔ &nbsp; (3,410 ✘)</p>` },
    { id: "olamaz", trap: true, title: "Tuzak: \"Hangisi olamaz?\"", html:
      `<p>Önce hangi sayıların o sonuca yuvarlandığını bul, sonra <b>dört seçeneğin hepsini</b> tek tek kontrol et.</p>
       <p class="ex">Onda birlere yuvarlanınca 6,3 olan sayılar: 6,25 ve 6,25'ten büyük, 6,35'ten küçük sayılar.<br>6,25 → 6,3 ✔ · 6,34 → 6,3 ✔ · 6,35 → 6,4 ✘ · 6,24 → 6,2 ✘</p>` },
  ],
  levels: [
    [{
      gen(r) {
        const places = ri(r, 0, 2);
        const v = ri(r, 1, 49) * 1000 + ri(r, 1, 999);
        need(v % 10 !== 0);
        const rd = roundS(v, 3, places), tr = truncS(v, 3, places);
        need(rd % 10 !== 0 || places === 0);
        need(Math.floor(rd / 10) === Math.floor(tr / 10) || places === 0);   // no 9-carry at level 1
        const other = places === 1 ? pick(r, [0, 2]) : 1;
        const ctx = pick(r, [null, ["Bir koşucu 100 metreyi", "saniyede koşmuştur", "saniye"], ["Bir paketin kütlesi", "kilogramdır", "kilogram"]]);
        const n = ds(v, 3);
        const stem = ctx
          ? `${ctx[0]} <b>${n}</b> ${ctx[1]}. Bu değer ${PLACE_ASK[places]} yuvarlanırsa kaç ${ctx[2]} olur?`
          : `<b>${n}</b> sayısı ${PLACE_ASK[places]} yuvarlanırsa hangi sayı elde edilir?`;
        return {
          stem,
          correct: cD(D(rd, places), null, places),
          wrong: [cD(D(tr, places), "kesme", places), cD(D(roundS(v, 3, other), other), "basamak_sec", other),
                  cD(D(rd + 1, places), "kural", places), cD(D(rd - 1, places), "kural", places)],
          sol: (() => { const dig = +String(v % 1000).padStart(3, "0")[places];
            return `${["Birler", "Onda birler", "Yüzde birler"][places]} basamağına yuvarlarken hemen sağındaki rakama bakılır: ${dig}. ${dig >= 5 ? "5 veya daha büyük olduğu için yuvarlanan basamak 1 artar" : "5'ten küçük olduğu için yuvarlanan basamak aynı kalır"} → <b>${ds(rd, places, places)}</b>.`; })(),
          p: { x: v / 1000, places },
        };
      },
      check(p) { return roundCheck(p.x, p.places); },
    }],
    [{
      gen(r) {
        const places = ri(r, 1, 2), a = ri(r, 1, 30);
        let v;
        if (places === 1) v = a * 1000 + 900 + ri(r, 5, 9) * 10 + ri(r, 0, 9);
        else v = a * 1000 + ri(r, 1, 8) * 100 + 90 + ri(r, 5, 9);
        const rd = roundS(v, 3, places), tr = truncS(v, 3, places);
        const wrong = places === 1
          ? [cD(F(a * 100 + 10, 100), "elde", 2), cD(F(a * 10, 10), "elde", 1), cD(D(tr, 1), "kesme", 1), cD(F((a + 1) * 10 + 1, 10), "kural", 1)]
          : [cD(D(Math.floor(tr / 10) * 100 + 10, 3), "elde", 3), cD(D(Math.floor(tr / 10) * 10, 2), "elde", 2), cD(D(tr, 2), "kesme", 2)];
        return {
          stem: `<b>${ds(v, 3)}</b> sayısı ${PLACE_ASK[places]} yuvarlanırsa hangi sayı elde edilir?`,
          correct: cD(D(rd, places), null, places), wrong,
          sol: `Yuvarlanacak basamakta 9 var ve sağındaki rakam 5 veya daha büyük. 9 + 1 = 10 olur: o basamağa 0 yazılır, soldaki basamak 1 artar → <b>${ds(rd, places, places)}</b>.`,
          p: { x: v / 1000, places },
        };
      },
      check(p) { return roundCheck(p.x, p.places); },
    }],
    [{
      gen(r) {
        const t = ri(r, 2, 19) * 10 + ri(r, 1, 8);          // scaled by 10
        const lo = t * 10 - 5, hi = t * 10 + 5;             // scaled by 100: [lo, hi)
        const pool = [];
        for (let x = lo; x < hi; x++) if (x % 10 !== 0) pool.push(x);
        const ok = shuffle(r, pool).slice(0, 3);
        if (r() < 0.5 && !ok.includes(lo)) ok[0] = lo;     // the boundary that DOES round to t
        const bad = pick(r, [hi, hi + 1, lo - 1, lo - 2, hi + ri(r, 2, 4)]);
        need(bad % 10 !== 0);
        const ctx = pick(r, [["sayı", ""], ["paketin kilogram cinsinden kütlesi", ""], ["koşucunun saniye cinsinden derecesi", ""]]);
        return {
          stem: `Onda birler basamağına yuvarlandığında <b>${ds(t, 1)}</b> olan bir ${ctx[0]} aşağıdakilerden hangisi <u>olamaz</u>?`,
          correct: cD(D(bad, 2), null, 2),
          wrong: ok.map((x) => cD(D(x, 2), "olamaz", 2)),
          sol: `Onda birlere yuvarlanınca ${ds(t, 1)} olan sayılar ${ds(lo, 2)} ile ${ds(hi, 2)} arasındadır (${ds(lo, 2)} dahil, ${ds(hi, 2)} hariç). ${ds(bad, 2)} yuvarlanınca ${ds(roundS(bad, 2, 1), 1, 1)} olur; bu yüzden <b>${ds(bad, 2)}</b> olamaz.`,
          p: { t: t / 10, xs: [bad, ...ok].map((x) => x / 100) },
        };
      },
      check(p) {
        const outs = p.xs.filter((x) => Math.abs(roundCheck(x, 1) - p.t) > 1e-9);
        if (outs.length !== 1) throw new Error("olamaz not unique");
        return outs[0];
      },
    }],
  ],
});

// =====================================================================
T({
  id: "bol_kes", title: "Bölme işlemi ile kesir ilişkisi",
  sections: [
    { id: "iliski", title: "Bölme bir kesirdir", html:
      `<p>a ÷ b işleminin sonucu ${fr("a", "b")} kesridir. <b>Bölünen paya</b>, <b>bölen paydaya</b> yazılır.</p>
       <p class="ex">3 ÷ 4 = ${fr(3, 4)} &nbsp;·&nbsp; 3 pizza 4 kişiye eşit paylaştırılırsa her kişiye ${fr(3, 4)} pizza düşer.</p>` },
    { id: "ters", trap: true, title: "Tuzak: Pay ile paydayı karıştırmak", html:
      `<p>Paylaştırılan şey paya, kaç parçaya/kişiye paylaştırıldığı paydaya yazılır.</p>
       <p class="ex">5 elma 2 kişiye → kişi başı ${fr(5, 2)} elma ✔ &nbsp; (${fr(2, 5)} ✘)</p>` },
    { id: "tamsayili", title: "Tam sayılı kesre çevirme", html:
      `<p>Bölmeyi yap: <b>bölüm</b> tam kısım, <b>kalan</b> pay, <b>bölen</b> payda olur.</p>
       <p class="ex">17 ÷ 5 → bölüm 3, kalan 2 → ${mixedH(3, 2, 5)}</p>` },
    { id: "kalan", trap: true, title: "Tuzak: Kalanın ve bölenin yeri", html:
      `<p>Kalan <b>paya</b> yazılır; payda <b>bölen</b> olur, bölünen değil.</p>
       <p class="ex">17 ÷ 5 = ${mixedH(3, 2, 5)} ✔ &nbsp; (${mixedH(3, 2, 17)} ✘ · ${mixedH(3, 5, 2)} ✘ · ${mixedH(2, 3, 5)} ✘)</p>` },
  ],
  levels: [
    [{
      gen(r) {
        const a = ri(r, 1, 12), b = ri(r, 2, 12);
        need(a !== b && gcd(a, b) === 1);
        return {
          stem: `<b>${a} ÷ ${b}</b> işleminin sonucu aşağıdaki kesirlerden hangisine eşittir?`,
          correct: cF(F(a, b), null),
          wrong: [cF(F(b, a), "ters"), cF(F(a, a + b), "iliski"), cF(F(1, b), "iliski"), cF(F(Math.abs(b - a), b), "iliski")],
          sol: `Bölünen (${a}) paya, bölen (${b}) paydaya yazılır: ${a} ÷ ${b} = ${fr(a, b)}.`,
          p: { a, b },
        };
      },
      check(p) { return p.a / p.b; },
    }],
    [{
      gen(r) {
        const k = ri(r, 1, 9), n = ri(r, 2, 9);
        need(k !== n && gcd(k, n) === 1);
        const it = pick(r, [["pizza", "arkadaşa", "arkadaşa"], ["karpuz", "aileye", "aileye"], ["metre kurdele", "öğrenciye", "öğrenciye"], ["litre limonata", "bardağa", "bardağa"]]);
        return {
          stem: `${k} ${it[0]} ${n} ${it[1]} eşit olarak paylaştırılıyor.<br>Buna göre her ${it[2]} kaç ${it[0]} düşer?`,
          correct: cF(F(k, n), null),
          wrong: [cF(F(n, k), "ters"), cF(F(1, n), "iliski"), cF(F(k, n + k), "iliski"), cF(F(1, k), "ters")],
          sol: `Paylaştırılan miktar (${k}) paya, kaç eşit parçaya bölündüğü (${n}) paydaya yazılır: ${k} ÷ ${n} = ${fr(k, n)}.`,
          p: { a: k, b: n },
        };
      },
      check(p) { return p.a / p.b; },
    }],
    [{
      gen(r) {
        const b = ri(r, 3, 9), q = ri(r, 2, 9), rem = ri(r, 1, b - 1);
        const a = q * b + rem;
        const ctx = pick(r, [null, ["metre kumaş", "eşit parçaya ayrılıyor", "Her parça kaç metredir?"],
                             ["kilogram fındık", "eşit pakete konuyor", "Her pakette kaç kilogram fındık vardır?"]]);
        const stem = ctx
          ? `${a} ${ctx[0]} ${b} ${ctx[1]}. ${ctx[2]} (Sonucu tam sayılı kesir olarak düşününüz.)`
          : `<b>${a} ÷ ${b}</b> işleminin sonucu tam sayılı kesir olarak aşağıdakilerden hangisidir?`;
        return {
          stem,
          correct: cM(q, rem, b, null),
          wrong: [cM(q, rem, a, "kalan"), cM(q, b, rem, "kalan"), cM(q - 1, rem, b, "tamsayili"), cM(q + 1, rem, b, "tamsayili"), cM(rem, q, b, "tamsayili")],
          sol: `${a} ÷ ${b}: bölüm ${q}, kalan ${rem}. Bölüm tam kısım, kalan pay, bölen payda olur: ${mixedH(q, rem, b)}.`,
          p: { a, b },
        };
      },
      check(p) { return p.a / p.b; },
    }],
  ],
});

// =====================================================================
T({
  id: "kes_top", title: "Kesirlerle toplama ve çıkarma",
  sections: [
    { id: "esit_payda", title: "Paydalar eşitse", html:
      `<p>Paylar toplanır (veya çıkarılır), <b>payda aynı kalır</b>.</p><p class="ex">${fr(2, 7)} + ${fr(3, 7)} = ${fr(5, 7)}</p>` },
    { id: "payda_esitle", title: "Paydalar farklıysa", html:
      `<p>Önce paydalar eşitlenir: kesirler genişletilir. Genişletirken <b>pay da payda da</b> aynı sayıyla çarpılır.</p>
       <p class="ex">${fr(1, 4)} + ${fr(2, 3)} = ${fr(3, 12)} + ${fr(8, 12)} = ${fr(11, 12)}</p>` },
    { id: "payda_toplama", trap: true, title: "Tuzak: Paydalar toplanmaz", html:
      `<p>Toplamada sadece paylar toplanır.</p><p class="ex">${fr(2, 7)} + ${fr(3, 7)} = ${fr(5, 7)} ✔ &nbsp; (${fr(5, 14)} ✘)</p>` },
    { id: "tamsayili_cikarma", trap: true, title: "Tuzak: Tam sayılı kesirlerde çıkarma", html:
      `<p>Kesir kısmı yetmiyorsa ya kesirleri bileşik kesre çevir ya da tam kısımdan 1 ödünç al. "Büyükten küçüğü çıkarayım" deyip kesirlerin yerini değiştirmek yanlıştır.</p>
       <p class="ex">${mixedH(3, 1, 4)} − ${mixedH(1, 2, 3)} = ${fr(13, 4)} − ${fr(5, 3)} = ${fr(39, 12)} − ${fr(20, 12)} = ${fr(19, 12)} = ${mixedH(1, 7, 12)} ✔<br>(${mixedH(2, 5, 12)} ✘: ${fr(2, 3)} − ${fr(1, 4)} yapılmış)</p>` },
    { id: "sadelestir", title: "Sonucu sadeleştir", html:
      `<p>Sonucun payını ve paydasını aynı sayıya böl: ${fr(6, 8)} = ${fr(3, 4)}. Seçeneklerde genelde sade hâli bulunur.</p>` },
  ],
  levels: [
    [{
      gen(r) {
        const n = ri(r, 5, 15), a = ri(r, 1, n - 1), b = ri(r, 1, n - 1);
        const res = F(a + b, n);
        return {
          stem: `<b>${fr(a, n)} + ${fr(b, n)}</b> işleminin sonucu kaçtır?`,
          correct: cF(res, null, true),
          wrong: [cF(F(a + b, 2 * n), "payda_toplama", true), cF(F(a + b, n * n), "payda_toplama", true), cF(F(a * b, n), "esit_payda", true), cF(F(a + b + 1, n), "esit_payda", true)],
          sol: `Paydalar eşit: paylar toplanır, payda aynı kalır: ${fr(a + b, n)}${res.d !== n || res.n > res.d ? " = " + fracH(res, true) : ""}.`,
          p: { a, b, n },
        };
      },
      check(p) { return (p.a + p.b) / p.n; },
    }],
    [{
      gen(r) {
        const b = ri(r, 2, 9), d = ri(r, 2, 9);
        need(b !== d);
        const a = ri(r, 1, b - 1), c = ri(r, 1, d - 1);
        const op = pick(r, ["+", "−"]);
        const x = F(a, b), y = F(c, d);
        need(op === "+" || val(x) > val(y));
        const res = op === "+" ? add(x, y) : sub(x, y);
        const s = op === "+" ? 1 : -1;
        const wrong = [cF(F(Math.abs(a + s * c) || 1, b + d), "payda_toplama", true), cF(F(Math.abs(a + s * c) || 1, b * d), "payda_esitle", true)];
        if (a * d + s * c > 0) wrong.push(cF(F(a * d + s * c, b * d), "payda_esitle", true));
        wrong.push(cF(op === "+" ? sub(F(Math.max(a * d, c * b), b * d), F(Math.min(a * d, c * b), b * d)) : add(x, y), "esit_payda", true));
        const L = b * d / gcd(b, d);
        return {
          stem: `<b>${fr(a, b)} ${op} ${fr(c, d)}</b> işleminin sonucu kaçtır?`,
          correct: cF(res, null, true), wrong,
          sol: (() => { const nn = a * L / b + s * c * L / d;
            return `Paydaları ${L}'${ekLoc(L)} eşitle: ${fr(a * L / b, L)} ${op} ${fr(c * L / d, L)} = ${fr(nn, L)}${(res.d !== L || res.n > res.d) ? " = " + fracH(res, true) : ""}.`; })(),
          p: { a, b, c, d, s },
        };
      },
      check(p) { return p.a / p.b + p.s * p.c / p.d; },
    }],
    [{
      gen(r) {
        const q1 = ri(r, 2, 6), q2 = ri(r, 2, 6);
        const p1 = ri(r, 1, q1 - 1), p2 = ri(r, 1, q2 - 1);
        need(p1 / q1 < p2 / q2);
        const A = ri(r, 3, 9), B = ri(r, 1, A - 1);
        const X = F(A * q1 + p1, q1), Y = F(B * q2 + p2, q2), res = sub(X, Y);
        const flip = add(F(A - B, 1), sub(F(p2, q2), F(p1, q1)));
        const ctx = pick(r, [["Bir pastanede", "kg un vardı", "kg'ı kullanıldı", "Geriye kaç kilogram un kalmıştır?"],
                             ["Bir depoda", "litre su vardı", "litresi kullanıldı", "Depoda kaç litre su kalmıştır?"],
                             ["Bir terzide", "metre kumaş vardı", "metresi satıldı", "Geriye kaç metre kumaş kalmıştır?"]]);
        return {
          stem: `${ctx[0]} ${mixedH(A, p1, q1)} ${ctx[1]}. Bunun ${mixedH(B, p2, q2)} ${ctx[2]}.<br>${ctx[3]}`,
          correct: cF(res, null, true),
          wrong: [cF(flip, "tamsayili_cikarma", true), cF(add(res, F(1)), "tamsayili_cikarma", true), cF(add(X, Y), "esit_payda", true),
                  cF(sub(flip, F(1)), "tamsayili_cikarma", true)],
          sol: `Bileşik kesre çevir: ${fracH(X)} − ${fracH(Y)} = ${fracH(res)}${res.n > res.d ? " = " + fracH(res, true) : ""}. (${fr(p1, q1)}'${possAblFix(p1)} ${fr(p2, q2)} çıkarılamaz; bu yüzden kesirlerin yerini değiştirmek yanlış olur.)`,
          p: { A, p1, q1, B, p2, q2 },
        };
      },
      check(p) { return (p.A + p.p1 / p.q1) - (p.B + p.p2 / p.q2); },
    }],
  ],
});
// "1/4'ten" — ablative after the numerator word of a fraction (dörtte bir-den)
function possAblFix(n) { const w = lastWord(n); const hard = "pçtkfhsş".includes(w.at(-1)); const back = "aıou".includes(lastV(w)); return (hard ? "t" : "d") + (back ? "an" : "en"); }
function ekLoc(n) { const w = lastWord(n); const hard = "pçtkfhsş".includes(w.at(-1)); const back = "aıou".includes(lastV(w)); return (hard ? "t" : "d") + (back ? "a" : "e"); }

// =====================================================================
T({
  id: "kes_cb", title: "Kesirlerle çarpma ve bölme",
  sections: [
    { id: "carpma", title: "Kesirlerle çarpma", html:
      `<p>Pay ile pay, payda ile payda çarpılır. Önce sadeleştirmek işi kolaylaştırır.</p><p class="ex">${fr(2, 3)} × ${fr(4, 5)} = ${fr(8, 15)}</p>` },
    { id: "bolme", title: "Kesirlerle bölme", html:
      `<p>Birinci kesir aynen yazılır, <b>ikinci kesir ters çevrilir</b> ve çarpılır.</p>
       <p class="ex">${fr(2, 3)} ÷ ${fr(4, 5)} = ${fr(2, 3)} × ${fr(5, 4)} = ${fr(10, 12)} = ${fr(5, 6)}</p>` },
    { id: "ters_cevir", trap: true, title: "Tuzak: Hangi kesir ters çevrilir?", html:
      `<p>Sadece <b>bölen</b> (ikinci kesir) ters çevrilir. Birinciyi ters çevirirsen sonucun tersini bulursun.</p>
       <p class="ex">${fr(2, 3)} ÷ ${fr(4, 5)} = ${fr(5, 6)} ✔ &nbsp; (${fr(6, 5)} ✘)</p>` },
    { id: "capraz", trap: true, title: "Tuzak: Çarpmada çapraz çarpım yok", html:
      `<p>Çarpmada çapraz çarpılmaz; pay paya, payda paydaya.</p><p class="ex">${fr(2, 3)} × ${fr(4, 5)} = ${fr(8, 15)} ✔ &nbsp; (${fr(10, 12)} ✘)</p>` },
    { id: "tamsayili", trap: true, title: "Tuzak: Tam sayılı kesirlerle çarpma ve bölme", html:
      `<p>Önce <b>bileşik kesre çevir</b>. Tam kısımları ayrı, kesirleri ayrı çarpmak (veya bölmek) yanlıştır.</p>
       <p class="ex">${mixedH(2, 1, 2)} × ${mixedH(1, 1, 3)} = ${fr(5, 2)} × ${fr(4, 3)} = ${fr(20, 6)} = ${mixedH(3, 1, 3)} ✔<br>(2 × 1 + ${fr(1, 2)} × ${fr(1, 3)} = ${mixedH(2, 1, 6)} ✘)</p>` },
  ],
  levels: [
    [{
      gen(r) {
        const b = ri(r, 2, 9), d = ri(r, 2, 9), a = ri(r, 1, b - 1), c = ri(r, 1, d - 1);
        need(b !== d || a !== c);
        return {
          stem: `<b>${fr(a, b)} × ${fr(c, d)}</b> işleminin sonucu kaçtır?`,
          correct: cF(F(a * c, b * d), null),
          wrong: [cF(F(a * d, b * c), "capraz"), cF(F(a * c, b + d), "carpma"), cF(F(a + c, b + d), "carpma"), cF(F(b * c, a * d), "capraz")],
          sol: `Pay ile pay, payda ile payda çarpılır: ${fr(a * c, b * d)}${key(F(a * c, b * d)) !== `${a * c}/${b * d}` ? " = " + fracH(F(a * c, b * d)) : ""}.`,
          p: { a, b, c, d },
        };
      },
      check(p) { return (p.a / p.b) * (p.c / p.d); },
    }],
    [{
      gen(r) {
        const b = ri(r, 2, 9), d = ri(r, 2, 9), a = ri(r, 1, b - 1), c = ri(r, 1, d - 1);
        need(a * d !== b * c);
        const res = F(a * d, b * c);
        return {
          stem: `<b>${fr(a, b)} ÷ ${fr(c, d)}</b> işleminin sonucu kaçtır?`,
          correct: cF(res, null, true),
          wrong: [cF(F(a * c, b * d), "bolme", true), cF(F(b * c, a * d), "ters_cevir", true), cF(F(b * d, a * c), "ters_cevir", true)],
          sol: `İkinci kesri ters çevirip çarp: ${fr(a, b)} × ${fr(d, c)} = ${fr(a * d, b * c)}${key(res) !== `${a * d}/${b * c}` || res.n > res.d ? " = " + fracH(res, true) : ""}.`,
          p: { a, b, c, d },
        };
      },
      check(p) { return (p.a / p.b) / (p.c / p.d); },
    }],
    [{
      gen(r) {
        const A = ri(r, 1, 4), q = ri(r, 2, 5), p = ri(r, 1, q - 1);
        const X = F(A * q + p, q);
        if (r() < 0.5) {
          const B = ri(r, 1, 3), s = ri(r, 2, 5), t = ri(r, 1, s - 1);
          const Y = F(B * s + t, s), res = mul(X, Y);
          const bad = add(F(A * B), mul(F(p, q), F(t, s)));
          return {
            stem: `Kenar uzunlukları ${mixedH(A, p, q)} m ve ${mixedH(B, t, s)} m olan dikdörtgen biçimindeki bir halının alanı kaç metrekaredir?`,
            correct: cF(res, null, true),
            wrong: [cF(bad, "tamsayili", true), cF(mul(F(2), add(X, Y)), "carpma", true), cF(add(X, Y), "carpma", true), cF(add(bad, F(1)), "tamsayili", true)],
            sol: `Alan = uzun kenar × kısa kenar. Bileşik kesre çevir: ${fracH(X)} × ${fracH(Y)} = ${fr(X.n * Y.n, X.d * Y.d)} = <b>${fracH(res, true)}</b>.`,
            p: { x: val(X), y: val(Y), op: "x" },
          };
        }
        const d = ri(r, 2, 6), c = ri(r, 1, d - 1);
        const Y = F(c, d), res = div(X, Y);
        need(key(res) !== key(X));
        return {
          stem: `<b>${mixedH(A, p, q)} ÷ ${fr(c, d)}</b> işleminin sonucu kaçtır?`,
          correct: cF(res, null, true),
          wrong: [cF(add(F(A), div(F(p, q), Y)), "tamsayili", true), cF(mul(X, Y), "bolme", true), cF(div(Y, X), "ters_cevir", true), cF(add(F(A * d, c), F(p, q)), "tamsayili", true)],
          sol: `Bileşik kesre çevir, ikinciyi ters çevirip çarp: ${fracH(X)} × ${fr(d, c)} = ${fr(X.n * d, X.d * c)} = <b>${fracH(res, true)}</b>.`,
          p: { x: val(X), y: val(Y), op: "/" },
        };
      },
      check(p) { return p.op === "x" ? p.x * p.y : p.x / p.y; },
    }],
  ],
});

// =====================================================================
const NAMES = ["Elif", "Zeynep", "Defne", "Ece", "Mert", "Can", "Emir", "Ada", "Kerem", "Asya"];
T({
  id: "kes_prob", title: "Kesir problemleri",
  sections: [
    { id: "kesir_kadar", title: "Bir çokluğun kesri kadarı", html:
      `<p>Önce paydaya böl (bir parçayı bul), sonra payla çarp.</p><p class="ex">24'ün ${frP(3, 4)}: 24 ÷ 4 = 6, 6 × 3 = <b>18</b></p>` },
    { id: "tamami", title: "Kesri verilen çokluğun tamamı", html:
      `<p>Önce paya böl (bir parçayı bul), sonra paydayla çarp.</p><p class="ex">${frP(3, 5)} 24 olan sayı: 24 ÷ 3 = 8 (${frP(1, 5)}), 8 × 5 = <b>40</b></p>` },
    { id: "kalanin", trap: true, title: "Tuzak: \"Kalanın\" kelimesi", html:
      `<p>"Kalanın ${frP(1, 4)}" demek, bütünün değil, <b>geriye kalan kısmın</b> kesridir.</p>
       <p class="ex">120 TL'nin ${frP(1, 3)} 40 TL → kalan 80 TL → kalanın ${frP(1, 4)} 20 TL → geriye <b>60 TL</b> kalır.<br>(${fr(1, 3)} + ${fr(1, 4)} toplayıp bütünden çıkarmak ✘)</p>` },
    { id: "ne_soruluyor", trap: true, title: "Tuzak: Ne soruluyor?", html:
      `<p>Harcanan mı, kalan mı, tamamı mı soruluyor? Son cümleyi iki kez oku ve bulduğun sayının soruya cevap olup olmadığını kontrol et.</p>` },
  ],
  levels: [
    [{
      gen(r) {
        const b = ri(r, 3, 9), a = ri(r, 1, b - 1);
        need(gcd(a, b) === 1);
        const x = b * ri(r, 3, 25);
        const ctx = pick(r, [["Bir kütüphanede", "kitap vardır. Kitapların", "romandır. Kütüphanede kaç roman vardır?"],
                             ["Bir okulda", "öğrenci vardır. Öğrencilerin", "servisle gelmektedir. Servisle gelen kaç öğrenci vardır?"],
                             ["Bir bahçede", "ağaç vardır. Ağaçların", "elma ağacıdır. Bahçede kaç elma ağacı vardır?"]]);
        return {
          stem: `${ctx[0]} ${x} ${ctx[1]} ${frP(a, b)} ${ctx[2]}`,
          correct: cF(F(x * a / b), null),
          wrong: [cF(F(x / b), "kesir_kadar"), cF(F(x * a), "kesir_kadar"), cF(F(x - x * a / b), "ne_soruluyor"), cF(F(x / b + a), "kesir_kadar")],
          sol: `${x} ÷ ${b} = ${x / b} (bir parça), ${x / b} × ${a} = <b>${x * a / b}</b>.`,
          p: { x, a, b },
        };
      },
      check(p) { return p.x * p.a / p.b; },
    }],
    [{
      gen(r) {
        const b = ri(r, 3, 9), a = ri(r, 2, b - 1);
        need(gcd(a, b) === 1);
        const x = b * ri(r, 3, 12), y = x * a / b;
        const ctx = pick(r, [["Bir sınıftaki öğrencilerin", "kızdır. Sınıftaki kız öğrenci sayısı", "Bu sınıfta kaç öğrenci vardır?"],
                             ["Bir otoparktaki araçların", "beyazdır. Beyaz araç sayısı", "Otoparkta kaç araç vardır?"],
                             ["Bir çiftlikteki hayvanların", "tavuktur. Tavuk sayısı", "Çiftlikte kaç hayvan vardır?"]]);
        return {
          stem: `${ctx[0]} ${frP(a, b)} ${ctx[1]} ${y}'${poss2(y)}. ${ctx[2]}`,
          correct: cF(F(x), null),
          wrong: [cF(F(y * b), "tamami"), cF(F(y / a), "tamami"), cF(F(x - y), "ne_soruluyor"), cF(F(y * a), "tamami")],
          sol: `${frP(a, b)} ${y} ise ${frP(1, b)} ${y} ÷ ${a} = ${y / a}. Tamamı: ${y / a} × ${b} = <b>${x}</b>.`,
          p: { y, a, b },
        };
      },
      check(p) { return p.y / p.a * p.b; },
    }],
    [{
      gen(r) {
        const q1 = ri(r, 2, 6), q2 = ri(r, 2, 6), p1 = ri(r, 1, q1 - 1), p2 = ri(r, 1, q2 - 1);
        need(gcd(p1, q1) === 1 && gcd(p2, q2) === 1);
        const T0 = q1 * q2 * ri(r, 2, 10) * 5;
        const s1 = T0 * p1 / q1, rest = T0 - s1, s2 = rest * p2 / q2, R = rest - s2;
        need(Number.isInteger(s2) && T0 <= 1000);
        const name = pick(r, NAMES);
        const wrong = [cF(F(s1 + s2), "ne_soruluyor"), cF(F(R * q2), "tamami"), cF(F(R * q1), "tamami"), cF(F(T0 + R), "ne_soruluyor")];
        const restFrac = 1 - p1 / q1 - p2 / q2;
        if (restFrac > 0 && Number.isInteger(Math.round(R / restFrac * 1e6) / 1e6)) wrong.unshift(cF(F(Math.round(R / restFrac)), "kalanin"));
        return {
          stem: `${name} harçlığının ${frPA(p1, q1)} kitaba, kalan paranın ${frPA(p2, q2)} sinemaya harcamıştır. Geriye ${R} TL parası kalmıştır.<br>Buna göre harçlığı kaç TL'dir?`,
          correct: cF(F(T0), null), wrong,
          sol: `Kitaptan sonra harçlığın ${fr(q1 - p1, q1)}'${poss(q1 - p1)} kalır. Sinemaya bu kalanın ${frP(p2, q2)} gider, geriye kalanın ${fr(q2 - p2, q2)}'${poss(q2 - p2)} kalır: ${R} TL. Kalan para = ${R} ÷ ${q2 - p2} × ${q2} = ${rest} TL. Harçlık = ${rest} ÷ ${q1 - p1} × ${q1} = <b>${T0} TL</b>.`,
          p: { p1, q1, p2, q2, R },
        };
      },
      check(p) { return p.R / (1 - p.p2 / p.q2) / (1 - p.p1 / p.q1); },
    }],
  ],
});
function poss2(n) { // "… sayısı 12'dir" (copula: -dir/-dır/-dur/-dür, -tir after hard consonant)
  const w = lastWord(n); const hard = "pçtkfhsş".includes(w.at(-1));
  return (hard ? "t" : "d") + H4[lastV(w)] + "r";
}

// =====================================================================
T({
  id: "ond_top", title: "Ondalık gösterimlerle toplama ve çıkarma",
  sections: [
    { id: "virgul_hizala", title: "Virgüller alt alta", html:
      `<p>Sayılar <b>virgülleri alt alta</b> gelecek şekilde yazılır. Eksik basamaklara 0 yazabilirsin.</p>
       <p class="ex">12,5 + 3,47 → 12,50 + 3,47 = <b>15,97</b></p>` },
    { id: "hizalama", trap: true, title: "Tuzak: Sağdan hizalamak", html:
      `<p>Tam sayılardaki gibi sayıları sağa yaslarsan basamaklar kayar.</p>
       <p class="ex">12,5 + 3,47 = 15,97 ✔ &nbsp; (sağa yaslayınca 4,72 ✘)</p>` },
    { id: "odunc", trap: true, title: "Tuzak: Tam sayıdan ondalık çıkarma", html:
      `<p>Tam sayıyı virgülle ve sıfırlarla yaz, sonra basamak basamak çıkar.</p>
       <p class="ex">7 − 2,35 → 7,00 − 2,35 = <b>4,65</b> ✔ &nbsp; (5,35 ✘ · 4,75 ✘)</p>` },
    { id: "tahmin", title: "Sonucu tahminle kontrol et", html:
      `<p>Sayıları yuvarlayıp tahmin yap: 12,5 + 3,47 ≈ 13 + 3 = 16. Sonucun 16'ya yakın olmalı. Ayrıca soruda ne istendiğini (toplam mı, para üstü mü?) kontrol et.</p>` },
  ],
  levels: [
    [{
      gen(r) {
        const a = ri(r, 10, 99) * 10 + ri(r, 1, 9);          // x,y   (scaled 10)
        const b = ri(r, 1, 9) * 100 + ri(r, 1, 99);          // x,yz  (scaled 100)
        need(b % 10 !== 0);
        const first = r() < 0.5;
        const sum = a * 10 + b;
        const rightAligned = F(a + b, 100);                  // digits right-aligned, comma after 2 places
        return {
          stem: `<b>${first ? ds(a, 1) + " + " + ds(b, 2) : ds(b, 2) + " + " + ds(a, 1)}</b> işleminin sonucu kaçtır?`,
          correct: cD(D(sum, 2), null),
          wrong: [cD(rightAligned, "hizalama"), cD(D(sum + 10, 2), "virgul_hizala"), cD(D(sum - 10, 2), "virgul_hizala"), cD(D(sum + 100, 2), "tahmin")],
          sol: `Virgüller alt alta: ${ds(a, 1, 2)} + ${ds(b, 2)} = <b>${ds(sum, 2)}</b>. Tahmin: ${Math.round(a / 10)} + ${Math.round(b / 100)} ≈ ${Math.round(a / 10) + Math.round(b / 100)}.`,
          p: { x: a / 10, y: b / 100 },
        };
      },
      check(p) { return Math.round((p.x + p.y) * 100) / 100; },
    }],
    [{
      gen(r) {
        const W = ri(r, 3, 20), x = ri(r, 1, W - 1), y = ri(r, 1, 9), z = ri(r, 1, 9);
        const d = x * 100 + y * 10 + z, res = W * 100 - d;
        const keepDec = (W - x) * 100 + y * 10 + z;                       // 7 − 2,35 → 5,35
        const colErr = (W - x - 1) * 100 + (10 - y) * 10 + (10 - z);       // each column from 10 → 4,75
        return {
          stem: `<b>${W} − ${ds(d, 2)}</b> işleminin sonucu kaçtır?`,
          correct: cD(D(res, 2), null, 2),
          wrong: [cD(D(keepDec, 2), "odunc", 2), cD(D(colErr, 2), "odunc", 2), cD(D(res + 100, 2), "odunc", 2), cD(D(res - 10, 2), "odunc", 2)],
          sol: `${W} sayısını ${W},00 yaz: ${W},00 − ${ds(d, 2)} = <b>${ds(res, 2, 2)}</b>.`,
          p: { W, d: d / 100 },
        };
      },
      check(p) { return Math.round((p.W - p.d) * 100) / 100; },
    }],
    [{
      gen(r) {
        const B = pick(r, [50, 100, 200]);
        const p1 = ri(r, 5, B / 2 - 5) * 100 + ri(r, 1, 99), p2 = ri(r, 2, 20) * 10 + ri(r, 1, 9);
        need(p1 % 10 !== 0);
        const res = B * 100 - p1 - p2 * 10;
        need(res > 0);
        const name = pick(r, NAMES);
        const it = pick(r, [["bir kitap", "bir kalem"], ["bir defter", "bir silgi"], ["bir top", "bir su şişesi"]]);
        return {
          stem: `${name}, ${B} TL ile ${ds(p1, 2)} TL'lik ${it[0]} ve ${ds(p2, 1)} TL'lik ${it[1]} almıştır.<br>Buna göre ${name} kaç TL para üstü almıştır?`.replace(`Buna göre ${name}`, `Buna göre ${name}`),
          correct: cD(D(res, 2), null, 2),
          wrong: [cD(D(B * 100 - p1 - p2, 2), "hizalama", 2), cD(D(p1 + p2 * 10, 2), "tahmin", 2), cD(D(B * 100 - p1, 2), "tahmin", 2), cD(D(res + 100, 2), "odunc", 2)],
          sol: `Harcanan: ${ds(p1, 2)} + ${ds(p2 * 10, 2)} = ${ds(p1 + p2 * 10, 2)} TL. Para üstü: ${B},00 − ${ds(p1 + p2 * 10, 2)} = <b>${ds(res, 2, 2)} TL</b>.`,
          p: { B, a: p1 / 100, b: p2 / 10 },
        };
      },
      check(p) { return Math.round((p.B - p.a - p.b) * 100) / 100; },
    }],
  ],
});

// =====================================================================
T({
  id: "ond_carp", title: "Ondalık gösterimlerle çarpma",
  sections: [
    { id: "virgulsuz", title: "Virgülleri yok say, çarp, sonra yerleştir", html:
      `<p>Sayıları virgül yokmuş gibi çarp. Sonra çarpanlarda virgülden sonra <b>toplam kaç basamak</b> varsa, sonuçta da sağdan o kadar basamak ayır.</p>
       <p class="ex">2,4 × 1,3 → 24 × 13 = 312 → 1 + 1 = 2 basamak → <b>3,12</b></p>` },
    { id: "basamak_say", trap: true, title: "Tuzak: Basamakları saymak", html:
      `<p>Virgülden sonraki basamak sayılarını <b>topla</b>. Sondaki sıfırı silmeden önce virgülü yerleştir.</p>
       <p class="ex">1,5 × 0,4 → 15 × 4 = 60 → 2 basamak → 0,60 = <b>0,6</b> ✔ &nbsp; (0,06 ✘ · 6 ✘)</p>` },
    { id: "on_yuz", title: "10, 100, 1000 ile çarpma", html:
      `<p>Virgül sağa 1, 2 veya 3 basamak kayar.</p><p class="ex">3,75 × 10 = 37,5 · 3,75 × 100 = 375</p>` },
    { id: "kucuk_carpan", trap: true, title: "Tuzak: Çarpınca her zaman büyümez", html:
      `<p>1'den küçük bir sayıyla çarpınca sonuç küçülür. Tam kısımları ve ondalık kısımları ayrı ayrı çarpmak da yanlıştır.</p>
       <p class="ex">45 × 0,6 = 27 (45'ten küçük) · 2,5 × 1,2 = 3 ✔ &nbsp; (2 × 1 + 0,5 × 0,2 = 2,1 ✘)</p>` },
  ],
  levels: [
    [{
      gen(r) {
        const A = ri(r, 1, 9), b = ri(r, 1, 9), n = ri(r, 2, 9);
        const x = A * 10 + b, res = x * n;
        const parts = b * n >= 10 ? F(A * n * 100 + b * n, 100) : F(A * n * 10 + b * n, 10);
        return {
          stem: `<b>${ds(x, 1)} × ${n}</b> işleminin sonucu kaçtır?`,
          correct: cD(D(res, 1), null),
          wrong: [cD(D(res, 2), "basamak_say"), cD(F(res), "virgulsuz"), cD(parts, "kucuk_carpan"), cD(D(res + 10, 1), "virgulsuz")],
          sol: `${x} × ${n} = ${res}. Çarpanlarda virgülden sonra 1 basamak var → <b>${ds(res, 1)}</b>.`,
          p: { x: x / 10, n },
        };
      },
      check(p) { return Math.round(p.x * p.n * 10) / 10; },
    }, {
      gen(r) {
        const s = ri(r, 1, 3), x = ri(r, 11, 999), k = ri(r, 1, 3), m = 10 ** k;
        need(x % 10 !== 0 && x >= 10 ** s / 10 * 1.1);
        const pad = k > s;
        return {
          stem: `<b>${ds(x, s)} × ${m}</b> işleminin sonucu kaçtır?`,
          correct: cD(D(x * m, s), null),
          wrong: [cD(D(x * 10 ** (k - 1), s), "on_yuz"), cD(D(x * 10 ** (k + 1), s), "on_yuz"), cD(D(x, s + k), "on_yuz"), cD(D(x, s), "on_yuz")],
          sol: `${m} ile çarpınca virgül sağa ${k} basamak kayar${pad ? "; basamak yetmezse sağa 0 eklenir" : ""}: ${ds(x, s)} × ${m} = <b>${ds(x * m, s)}</b>.`,
          p: { x: x / 10 ** s, m },
        };
      },
      check(p) { return Math.round(p.x * p.m * 1e6) / 1e6; },
    }],
    [{
      gen(r) {
        const x = ri(r, 2, 99), y = ri(r, 2, 99);
        need(x % 10 !== 0 && y % 10 !== 0);
        const sx = 1, sy = ri(r, 1, 2);
        const res = x * y, s = sx + sy;
        return {
          stem: `<b>${ds(x, sx, sx)} × ${ds(y, sy, sy)}</b> işleminin sonucu kaçtır?`,
          correct: cD(D(res, s), null),
          wrong: [cD(D(res, s + 1), "basamak_say"), cD(D(res, s - 1), "basamak_say"), cD(D(res, Math.max(0, s - 2)), "virgulsuz")],
          sol: `${x} × ${y} = ${res}. Virgülden sonra toplam ${sx} + ${sy} = ${s} basamak → <b>${ds(res, s)}</b>.`,
          p: { x: x / 10 ** sx, y: y / 10 ** sy },
        };
      },
      check(p) { return Math.round(p.x * p.y * 1e4) / 1e4; },
    }, {
      gen(r) {
        const N = ri(r, 12, 90), a = ri(r, 1, 9), b = ri(r, 11, 19), c = ri(r, 1, 9), k = ri(r, 2, 5);
        const t = (x) => `${N} × ${x}`;
        return {
          stem: `Aşağıdaki işlemlerden hangisinin sonucu <b>${N}</b>'${possAblFix(N)} küçüktür?`,
          correct: cT(t(ds(a, 1)), null),
          wrong: [cT(t(ds(b, 1)), "kucuk_carpan"), cT(t("1"), "kucuk_carpan"), cT(`${N} + ${ds(c, 1)}`, "kucuk_carpan"), cT(t(String(k)), "kucuk_carpan")],
          sol: `1'den küçük bir sayıyla çarpınca sonuç küçülür: ${N} × ${ds(a, 1)} = <b>${ds(N * a, 1)}</b>. Bu, ${N}'${possAblFix(N)} küçüktür. Diğer işlemlerin sonucu ${N} veya daha büyüktür.`,
          p: { N, opts: [t(ds(a, 1)), t(ds(b, 1)), t("1"), `${N} + ${ds(c, 1)}`, t(String(k))] },
        };
      },
      check(p) {
        const ev = (e) => { const [x, op, y] = e.split(" "); const A = +x, B = +y.replace(",", "."); return op === "×" ? A * B : A + B; };
        const less = p.opts.filter((e) => ev(e) < p.N - 1e-9);
        if (less.length !== 1) throw new Error("kucuk not unique");
        return "t:" + less[0];
      },
    }],
    [{
      gen(r) {
        const pr = pick(r, [125, 375, 250, 450, 175, 625, 1250, 2250, 850]);   // price scaled 100 → 1,25 3,75 …
        const w = ri(r, 2, 39);                                                // weight scaled 10
        need(w % 10 !== 0 && (pr * w) % 10 === 0);
        const res = pr * w;                                                    // scaled 1000
        const ip = Math.floor(pr / 100), fp = pr % 100, iw = Math.floor(w / 10), fw = w % 10;
        const sep = ip * iw * 1000 + fp * fw;                                  // parts multiplied separately
        const it = pick(r, [["Kilogramı", "elmadan", "kg"], ["Kilogramı", "portakaldan", "kg"], ["Metresi", "kumaştan", "m"]]);
        return {
          stem: `${it[0]} ${ds(pr, 2)} TL olan ${it[1]} ${ds(w, 1)} ${it[2]} alan biri kaç TL öder?`,
          correct: cD(D(res, 3), null),
          wrong: [cD(D(res, 4), "basamak_say"), cD(D(res, 2), "basamak_say"), cD(D(sep, 3), "kucuk_carpan"), cD(D(pr * 10 + w * 100, 3), "kucuk_carpan")],
          sol: `${ds(pr, 2)} × ${ds(w, 1)}: ${pr} × ${w} = ${res}; virgülden sonra 2 + 1 = 3 basamak → <b>${ds(res, 3)} TL</b>.`,
          p: { a: pr / 100, b: w / 10 },
        };
      },
      check(p) { return Math.round(p.a * p.b * 1000) / 1000; },
    }],
  ],
});

// ---------------------------------------------------------------- make
const hash = (s) => [...s].reduce((h, c) => (Math.imul(h, 31) + c.charCodeAt(0)) | 0, 7);
export const TOPIC = Object.fromEntries(TOPICS.map((t) => [t.id, t]));

export const qid = (t, l, s, gi, f) => `${t}-${l}-${s}` + (gi != null ? `-g${gi}` : "") + (f ? `-f${f}` : "");
export const parseQid = (id) => { const m = String(id).match(/^([a-z_]+)-([123])-(\d+)(?:-g(\d+))?(?:-f([a-z_]+))?$/);
  return m && TOPIC[m[1]] ? { topic: m[1], level: +m[2], seed: +m[3], gi: m[4] != null ? +m[4] : null, focus: m[5] || null } : null; };

// gi: which generator of the level (null = random); focus: a mistake tag that must appear among the wrong choices if the generator has it
export function make(topicId, level, seed, gi = null, focus = null) {
  const t = TOPIC[topicId];
  const r = rng(hash(topicId) ^ Math.imul(seed + 1, 2654435761) ^ (level * 97) ^ ((gi ?? 0) * 7919));
  for (let i = 0; i < 400; i++) {
    const gens = t.levels[level - 1];
    const g = gi != null ? gens[gi] : pick(r, gens);
    let d;
    try { d = g.gen(r); } catch (e) { if (e === RETRY) continue; throw e; }
    const wrong = [];
    for (const w of d.wrong) if (w.k !== d.correct.k && !wrong.some((x) => x.k === w.k)) wrong.push(w);
    if (wrong.length < 3) continue;
    const pool = shuffle(r, wrong);
    const fi = focus ? pool.findIndex((w) => w.tag === focus) : -1;
    if (fi > 0) pool.unshift(pool.splice(fi, 1)[0]);
    const choices = shuffle(r, [d.correct, ...pool.slice(0, 3)]);
    const c = g.check(d.p);
    const ok = typeof c === "number" ? Math.abs(c - d.correct.v) < 1e-9 : c === d.correct.k;
    if (!ok) throw new Error(`checker disagrees: ${topicId}-${level}-${seed}: ${c} vs ${d.correct.k}`);
    return { id: qid(topicId, level, seed, gi, focus), topic: topicId, level, kind: `${level}.${gens.indexOf(g)}`,
      stem: d.stem, choices, answer: choices.indexOf(d.correct), sol: d.sol };
  }
  throw new Error(`no question: ${topicId}-${level}-${seed}`);
}

// ---------------------------------------------------------------- presentation data
// Per topic: emoji, colour, and for every generator (by level, index) its main lesson step and a child-friendly name.
const META = {
  ond_coz: { e: "🧩", c: "#7c5cff", k: [[["basamak", "Basamak değeri"], ["cozumleme", "Çözümlenmiş biçim"]], [["sifir", "Çözümlemeden sayıyı bul"]], [["sira", "Karışık sıralı çözümleme"]]] },
  ond_yuv: { e: "🎯", c: "#ff7a45", k: [[["kural", "Yuvarlama"]], [["elde", "9'lu sayıları yuvarlama"]], [["olamaz", "Hangisi olamaz?"]]] },
  bol_kes: { e: "🍕", c: "#f5a623", k: [[["iliski", "Bölmeyi kesir yap"]], [["ters", "Paylaştırma problemi"]], [["kalan", "Tam sayılı kesir"]]] },
  kes_top: { e: "➕", c: "#22b07d", k: [[["esit_payda", "Paydalar eşit"]], [["payda_esitle", "Paydalar farklı"]], [["tamsayili_cikarma", "Tam sayılı kesir problemi"]]] },
  kes_cb: { e: "✖️", c: "#e0457b", k: [[["carpma", "Kesirlerle çarpma"]], [["bolme", "Kesirlerle bölme"]], [["tamsayili", "Tam sayılı kesirler"]]] },
  kes_prob: { e: "🧺", c: "#3d9be9", k: [[["kesir_kadar", "Kesri kadarını bul"]], [["tamami", "Tamamını bul"]], [["kalanin", "\"Kalanın\" problemi"]]] },
  ond_top: { e: "💰", c: "#16a3a3", k: [[["virgul_hizala", "Ondalık toplama"]], [["odunc", "Tam sayıdan çıkarma"]], [["tahmin", "Para üstü problemi"]]] },
  ond_carp: { e: "🛒", c: "#8b5a2b", k: [[["virgulsuz", "Doğal sayıyla çarpma"], ["on_yuz", "10, 100, 1000 ile çarpma"]], [["basamak_say", "İki ondalık sayıyı çarpma"], ["kucuk_carpan", "Hangisi küçüktür?"]], [["basamak_say", "Alışveriş problemi"]]] },
};
// What a student did to land on a wrong choice with this tag (shown next to that choice after answering).
const OOPS = {
  ond_coz: { basamak: "Rakamı yanlış basamağa koyarsan bunu bulursun.", cozumleme: "Basamak değerlerinin sırasını karıştırırsan bunu bulursun.",
    sifir: "Boş basamağa 0 yazmayı unutursan bunu bulursun.", sira: "Rakamları göründükleri sırayla yan yana yazarsan bunu bulursun." },
  ond_yuv: { kural: "Yuvarlama kuralını yanlış uygularsan bunu bulursun.", basamak_sec: "Yanlış basamağa yuvarlarsan bunu bulursun.",
    kesme: "Fazla basamakları sadece silersen bunu bulursun.", elde: "9'u 1 artırınca soldaki basamağı artırmayı unutursan bunu bulursun.",
    olamaz: "Bu sayı yuvarlanınca aynı sonucu verir; yani bu sayı olabilir." },
  bol_kes: { iliski: "Pay ile paydayı yanlış kurarsan bunu bulursun.", ters: "Pay ile paydanın yerini değiştirirsen bunu bulursun.",
    tamsayili: "Bölümü (tam kısmı) yanlış bulursan bunu bulursun.", kalan: "Kalanı veya böleni yanlış yere yazarsan bunu bulursun." },
  kes_top: { esit_payda: "Paylarla yanlış işlem yaparsan bunu bulursun.", payda_esitle: "Paydayı eşitleyip payları genişletmeyi unutursan bunu bulursun.",
    payda_toplama: "Paydaları da toplarsan bunu bulursun.", tamsayili_cikarma: "Kesirlerin yerini değiştirip büyükten küçüğü çıkarırsan bunu bulursun.",
    sadelestir: "Sadeleştirirken hata yaparsan bunu bulursun." },
  kes_cb: { carpma: "Çarpma yerine toplama yaparsan bunu bulursun.", bolme: "Ters çevirmeden çarparsan bunu bulursun.",
    ters_cevir: "Yanlış kesri ters çevirirsen bunu bulursun.", capraz: "Çapraz çarparsan bunu bulursun.",
    tamsayili: "Tam kısımları ve kesirleri ayrı ayrı işleme sokarsan bunu bulursun." },
  kes_prob: { kesir_kadar: "Paydaya bölüp payla çarpmayı eksik yaparsan bunu bulursun.", tamami: "Paya bölüp paydayla çarpmak yerine başka işlem yaparsan bunu bulursun.",
    kalanin: "\"Kalanın\" kesrini bütünün kesri sanırsan bunu bulursun.", ne_soruluyor: "Sorulanı değil, başka bir değeri bulursan bu çıkar." },
  ond_top: { virgul_hizala: "Basamakları toplarken eldeyi karıştırırsan bunu bulursun.", hizalama: "Sayıları virgüle göre değil sağa göre hizalarsan bunu bulursun.",
    odunc: "Tam sayıdan çıkarırken ödünç almayı karıştırırsan bunu bulursun.", tahmin: "Ne sorulduğunu kaçırırsan bunu bulursun. Tahminle kontrol et!" },
  ond_carp: { virgulsuz: "Virgülü koymazsan ya da çarpımı yanlış yaparsan bunu bulursun.", basamak_say: "Virgülden sonraki basamakları yanlış sayarsan bunu bulursun.",
    on_yuz: "Virgülü yanlış yöne ya da yanlış sayıda basamak kaydırırsan bunu bulursun.", kucuk_carpan: "Bu işlemin sonucu küçük değil; 1'den büyük ya da 1'e eşit bir sayıyla çarpılmış (veya toplanmış)." },
};
for (const t of TOPICS) {
  const m = META[t.id]; t.emoji = m.e; t.color = m.c;
  t.levels.forEach((gens, L) => gens.forEach((g, gi) => { const [sec, name] = m.k[L][gi]; g.sec = sec; g.name = name; }));
  for (const s of t.sections) s.oops = OOPS[t.id][s.id] || "";
}
// question types of a topic, easy → hard
export function kindsOf(topicId) {
  const out = [];
  TOPIC[topicId].levels.forEach((gens, L) => gens.forEach((g, gi) => out.push({ key: `${L + 1}.${gi}`, level: L + 1, gi, sec: g.sec, name: g.name })));
  return out;
}
