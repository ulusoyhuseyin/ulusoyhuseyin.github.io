// The season around the matches (DESIGN §5, §6): result + grade + XP with a head start (R6), the style choice after match 1,
// a training card with a short ring drill, a coach story panel, an auto-continue into the next match, then feedback and the
// "to be continued" teaser. Preview scope: matches 1–2.
'use strict';

const STYLES = {
  striker: { name: 'STRIKER', special: 'COMET DRIVE', desc: 'Carry the ball and finish. Your shots +5%, and Comet Drive costs 28 Spirit instead of 32: more of them per match.', boost: { shoot: 3, spirit: 2 }, lean: ['shoot', 'spirit', 'dribble'] },
  engine: { name: 'ENGINE', special: 'IRON CLAMP', desc: 'Win the ball and turn it into goals. IRON CLAMP steals it and starts a COUNTER: their players are caught out and your shots get +10. Won tackles fill your Spirit. SECOND WIND (LV 3) refreshes the whole team.', boost: { tackle: 4, speed: 2 }, lean: ['tackle', 'stamina', 'speed', 'spirit'] },
  playmaker: { name: 'PLAYMAKER', special: 'NEEDLE PASS', desc: 'Make your team score. NEEDLE PASS: pick any teammate ahead, the pass splits the defence and he is through 1-on-1 in the box with a shot bonus that grows with your PASS. One-twos get easier.', boost: { pass: 4, dribble: 1 }, lean: ['pass', 'dribble', 'spirit'] },
};
// training (owner, 24 Nov): every match earns points; the player spends them on the stats they want.
const TSTATS = [
  ['shoot', '⚽', 'SHOOT', 'Your shots go in more often'],
  ['dribble', '🌀', 'DRIBBLE', 'Get past defenders'],
  ['pass', '🎯', 'PASS', 'Passes reach your friends'],
  ['tackle', '🛡️', 'TACKLE', 'Win the ball back'],
  ['speed', '💨', 'SPEED', 'Run faster. A fast sprint uses more energy'],
  ['stamina', '🔋', 'STAMINA', 'Get tired later, get your breath back faster'],
  ['spirit', '🔥', 'SPIRIT', 'A bigger Spirit pool: more special shots per match (+4 each)'],
];
// the next opponent's star talks during training, and the coach says which stats help (owner, 24 Nov): faces we already have
const RIVAL_TALK = {
  Bruno: { col: '#aab', lines: ['Train all you like, {N}. Nobody dribbles past the Wall.', 'Speed? Shooting? Doesn\'t matter. Every duel ends with me.', 'One win and you think you\'re a striker? Come and try me.'],
    tip: 'Bruno wins plain duels: <b>DRIBBLE</b> around him or <b>PASS</b> for one-twos. Their striker Dax has a special shot, THUNDER HAMMER.' },
  Ren: { col: '#8fd8ff', lines: ['My Frost Spiral has never been stopped. Train harder, {N}.', 'You beat the Wall? Cute. I\'m on a different level.', 'Bring stamina, {N}. I\'ll make you run until you drop.'],
    tip: 'Ren is fast and shoots hard. <b>STAMINA</b> to keep up with him, <b>TACKLE</b> to stop him.' },
  Amir: { col: '#ffc44d', lines: ['You trained? Cute. Sand slips through every hand, {N}.', 'I\'ll dance past you three times. Count them.', 'Bring Mo too. Two of you might catch one of me.'],
    tip: 'Amir dribbles past almost anyone: <b>TACKLE</b> and <b>SPEED</b> help. His team crosses a lot. And Mo\'s <b>TWIN DRIVE</b> is ready!' },
  Sora: { col: '#d4af37', lines: ['Ordinary shots will never pass me, {N}.', 'Train your spirit. It is the only thing I fear.', 'A whole season, and nobody has scored on me.'],
    tip: 'Sora\'s SKY WALL stops ordinary shots (−{SKY}%). Specials and the TWIN DRIVE get through: <b>SPIRIT</b> gives you more of them.' },
};
function rivalCard() {
  const opp = OPPS[Math.min(save.match, OPPS.length) - 1], r = opp && opp.boss && RIVAL_TALK[opp.boss];
  if (!r) return '';
  return `<div class="tnext"><img src="img/face_${opp.boss.toLowerCase()}.jpg" alt="" style="border-color:${r.col}">
    <div><span class="lab">NEXT · MATCH ${save.match} · ${opp.name.toUpperCase()}</span>
    <span class="say"><b>${opp.boss.toUpperCase()}:</b> "${pick(r.lines).replace('{N}', save.name)}"</span>
    <span class="tip">COACH ITO: ${r.tip.replace('{SKY}', Math.round(skyPen() * 100))}</span></div></div>`;
}
const tcost = v => v < 14 ? 1 : v < 19 ? 2 : 3, TMAX = 30;
const tpFor = (res, grade) => 4 + (res === 'w' ? 1 : 0) + (grade === 'S' || grade === 'A' ? 1 : 0);
const botGo = (el, ms = 400) => { if (BOT && el) setTimeout(() => el.click(), ms / FAST); };

function show(id) {
  for (const s of document.querySelectorAll('.screen')) s.classList.toggle('on', s.id === id);
  $('hud').style.display = id ? 'none' : 'flex';
  if (id) { $('scene').classList.remove('on'); $('zone').classList.remove('on'); $('pl').style.display = 'none'; document.querySelectorAll('#acts button, #bPlan').forEach(b => b.classList.remove('on')); $('planbar').classList.remove('on'); PLAN.on = false; }
}

// ---------------------------------------------------------------- title
const today = () => { const d = new Date(); return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`; };
if (save.done && !save.season) { save.done = false; save.match = 4; store(); }   // a save from the 3-match preview continues with match 4
save.season = save.season || 1; save.srec = save.srec || [];
function title() {
  G = null; show('title'); music('title'); window.CG && CG.stop();
  const sn = save.season;
  $('tseason').textContent = sn > 1 ? `SEASON ${sn} · ${seasonName()}` : seasonName();
  $('cups').textContent = save.cups ? '🏆'.repeat(Math.min(save.cups, 6)) + (save.cups > 6 ? ` ×${save.cups}` : '') : '';
  $('play').textContent = save.seasonDone ? 'SEASON COMPLETE ▶' : save.match > 1 || sn > 1 ? `CONTINUE · MATCH ${save.match} OF ${SEASON_LEN}` : 'KICK OFF';
  const tb = $('trainBtn'); tb.style.display = save.plays || save.tp ? '' : 'none'; tb.textContent = save.tp ? `TRAINING · ★ ${save.tp} POINT${save.tp === 1 ? '' : 'S'}` : 'TRAINING';
  tb.onclick = () => training(title, 'DONE');
  $('tsub').textContent = save.style ? `${save.name} · LV ${save.lvl} · ${STYLES[save.style].name}` : 'Anime football. You make the calls.';
  // daily training (DESIGN §6): a small bonus for coming back. Missing a day costs nothing, and the game never says otherwise.
  const dl = $('daily'); dl.innerHTML = '';
  if (save.plays && save.daily !== today()) {
    dl.innerHTML = `<button class="btn" id="dailyGo">🎁 DAILY TRAINING · +2 POINTS</button>`;
    $('dailyGo').onclick = () => { save.daily = today(); save.tp += 2; save.days = (save.days || 0) + 1; store(); snd('level'); say(named('d_1', 'Kai'), 2);
      dl.innerHTML = `<p class="small" style="opacity:.9">+2 training points! A new bonus waits tomorrow.</p>`; title.keep = true; const tb2 = $('trainBtn'); tb2.style.display = ''; tb2.textContent = `TRAINING · ★ ${save.tp} POINTS`; };
  }
  const dr = $('diffrow'); dr.innerHTML = `<span>DIFFICULTY</span>` + Object.entries(DIFF).map(([k, d]) => `<button data-d="${k}" class="${(save.diff || 'normal') === k ? 'on' : ''}">${d.name}</button>`).join('');
  const DIFF_TXT = { easy: 'For young players: weaker teams, a slower ring, longer tackle warnings, more Spirit.', normal: 'The intended game: every match a little harder, the Final a real fight.', hard: 'Stronger, smarter teams, rivals use specials more, a faster ring.' };
  const dtx = () => { $('diffinfo').textContent = DIFF_TXT[save.diff || 'normal']; }; dtx();
  dr.querySelectorAll('[data-d]').forEach(b => b.onclick = () => { save.diff = b.dataset.d; store(); snd('tick'); dr.querySelectorAll('[data-d]').forEach(x => x.classList.toggle('on', x === b)); dtx(); });
  const ar = $('audrow'); const audBtns = () => { ar.innerHTML = `<span>SOUND</span>` + [['music', '🎵 MUSIC'], ['sfx', '🔊 EFFECTS'], ['voice', '🗣️ VOICES']].map(([k, n]) => `<button data-a="${k}" class="${AUD_CFG[k] ? 'on' : ''}">${n}</button>`).join('');
    ar.querySelectorAll('[data-a]').forEach(b => b.onclick = () => { audioCtx(); audioSet(b.dataset.a, !AUD_CFG[b.dataset.a]); MUTE = !AUD_CFG.sfx; audBtns(); if (b.dataset.a === 'music' && AUD_CFG.music) music('title', true); }); };
  audBtns();
  const cb = $('consentBox'); cb.innerHTML = '';
  if (!window.CG_BUILD && !LS.get('ss.consent')) {
    cb.innerHTML = `<div class="consent"><b>Help us improve the game?</b> Share anonymous play data: your choices, scores and time played. No names, no personal details.
      <div><button data-c="yes">Yes, happy to help</button><button class="ghost" data-c="no">No thanks</button></div></div>`;
    cb.querySelectorAll('[data-c]').forEach(b => b.onclick = () => { LS.set('ss.consent', b.dataset.c); cb.innerHTML = ''; if (b.dataset.c === 'yes') track('consent'); });
  }
  botGo($('play'));
}
$('play').onclick = () => { if (save.seasonDone) seasonEnd(); else startMatch(); };
$('reset').onclick = () => { if (confirm('Start a new career with a new style? Your level, trophies and style will be reset.')) { save = fresh(); save.season = 1; save.srec = []; store(); title(); } };

const MATCH_TALK = { 2: ['ito', 'COACH ITO', 'Bruno wins plain duels. Go around him!'], 3: ['ren', 'REN', 'Show me that Comet Drive. I\'ll freeze it.'],
  4: ['amir', 'AMIR', 'Catch me if you can!'], 5: ['sora', 'SORA', 'Show me your best shot.'] };
function startMatch() {
  show(null); newMatch(); snd('whistle'); music(G.opp.final ? 'final' : 'match', true); later(.2, () => say('c_kickoff', 1));
  window.CG && CG.start();
  prefetchVO(['c_goal1', 'c_goal2', 'c_goal3', 'c_special_goal', 'c_against', 'c_save1', 'c_save2', 'c_half', 'c_full', 'c_upset', 'c_cross', 'c_rebound', 'c_last', 'c_hold',
    'k_go1', 'k_go2', 'k_yes', 'k_got', 'k_notyet', 'm_go', 'm_here', 'm_nice', 'sp_comet', 'sp_meteor', 'sp_twin', 'sp_twin_mo', 'sp_phoenix', 'sp_clamp', 'sp_needle',
    'rv_frost', 'rv_thunder', 'rv_wall', 'rv_mirage', 'rv_crown', 't_sora_save', 't_sora_beat', 't_amir_goal', 'c_extra']);
  track('m_start', { m: G.m, s: save.season, style: save.style, lvl: save.lvl, diff: save.diff || 'normal' });
  if (G.tut) setHint(KB() ? 'WASD or arrow keys to run. Or just watch: the choices come to you.' : 'Drag anywhere to steer. Or just watch: the choices come to you.', 5000);
  else if (G.m === 4 && !save.twinSeen) { save.twinSeen = true; store(); setHint('NEW: TWIN DRIVE! When Mo is within 20 m of you, shoot together.', 5500); }
  else setHint(`Match ${G.m} vs ${G.opp.name} · every player is level ${G.L} now`, 3500);
  const tk = MATCH_TALK[G.m]; if (tk) setTimeout(() => G && !G.over && toast(...tk, 4200), 1800);
}

// ---------------------------------------------------------------- result
function finish() {
  if (G.over) return;
  G.over = true; snd('whistle'); window.CG && CG.stop();
  if (AUD) { const avg = t => Math.round(G.P.filter(q => q.team === t && q.role !== 'GK').reduce((s, q) => s + q.en, 0) / 10);
    (AUD.stam = AUD.stam || []).push({ heroMin: Math.round(G.heroMin), heroEnd: Math.round(G.hero.en), us: avg(0), them: avg(1), half: !!G.half }); }
  const st = G.stat, [a, b] = G.score, pens = G.pens, res = a > b ? 'w' : a < b ? 'l' : pens ? (pens[0] > pens[1] ? 'w' : 'l') : 'd', m = G.m;
  const wonRate = st.dec ? st.won / st.dec : 0, perfRate = st.dec ? st.perfect / st.dec : 0;
  const pts = (a - b) * 2 + (res === 'w' ? 3 : res === 'd' ? 1 : 0) + wonRate * 5 + perfRate * 4 + st.goals * .5;
  const grade = pts >= 13 ? 'S' : pts >= 9 ? 'A' : pts >= 5 ? 'B' : 'C';
  const xp = 50 + (res === 'w' ? 40 : res === 'd' ? 15 : 5) + st.goals * 20 + st.assists * 12 + st.won * 4 + st.perfect * 3;
  const real = Math.round((performance.now() - G.real0) / 1000);
  const inRange = st.chances.filter(c => c >= 45 && c <= 75).length;
  const summary = { len: G.opp.len, pace: PACE, free: st.free || 0, oppPasses: st.oppPasses || 0, m, s: save.season, res, score: `${a}-${b}${pens ? ` (${pens[0]}-${pens[1]} pens)` : ''}`, grade, dec: st.dec, won: st.won, perfect: st.perfect, good: st.good, upset: st.upset, specials: st.specials, used: st.used || {}, goals: st.goals, assists: st.assists, real, think: Math.round(st.think || 0), oddsBand: st.chances.length ? Math.round(inRange / st.chances.length * 100) : 0, steered: !!G.touched, extra: !!G.extra };
  window.LAST = { ...summary, chances: st.picks || st.chances, gaps: st.gaps, kinds: st.kinds, stops: st.stops || [] };
  track('m_end', summary);
  if (res === 'w') { window.CG && CG.happy(); sting('victory', 'calm'); } else sting('defeat', 'calm');
  later(.1, () => say('c_full', 1));
  save.plays = (save.plays || 0) + 1; save.rec.push({ s: save.season, m, res, a, b, grade });
  save.srec = (save.srec || []).filter(r => r.m !== m); save.srec.push({ m, res, a, b, grade });
  const best = (save.best = save.best || {}); const bk = `${save.season}.${m}`; if (!best[bk] || 'CBAS'.indexOf(grade) > 'CBAS'.indexOf(best[bk])) best[bk] = grade;
  // XP, with one guaranteed level-up per match and a head start on the next bar (R6)
  const lv0 = save.lvl, xp0 = save.xp, need0 = need(lv0);
  save.xp += xp; let bonus = 0;
  if (save.xp < need0) { bonus = need0 - save.xp; save.xp = need0; }
  save.xp -= need0; save.lvl++; save.xp = Math.max(save.xp, Math.round(need(save.lvl) * .2));
  const tpGain = tpFor(res, grade); save.tp += tpGain;
  store();
  const r = $('result'), nextO = OPPS[m] || null;
  const nextTxt = m === 1 ? 'Next: <b>Iron Valley</b>. Their centre-back <b>Bruno</b> is called "the Wall".' : m === 2 ? 'Next: <b>Storm Academy</b>. <b>Ren</b> is waiting.'
    : m === 3 ? 'Next: <b>Kings of Sand</b> and their trickster <b>Amir</b>. Mo\'s <b>TWIN DRIVE</b> unlocks!' : m === 4 ? 'Next: <b>THE FINAL</b> against <b>Sky Crown</b> and their keeper <b>Sora</b>.'
    : res === 'w' ? '<b>CHAMPIONS!</b>' : 'The Final is over.';
  r.innerHTML = `<h1 class="bang">${res === 'w' ? 'VICTORY!' : res === 'd' ? 'DRAW!' : 'DEFEAT'}</h1>
    <h2 class="bang">${save.name} ${a} - ${b} ${G.opp.short}${pens ? ` <span style="font-size:18px">(${pens[0]}-${pens[1]} on penalties)</span>` : ''}</h2>
    ${seasonMap()}
    <div class="grade ${grade}">${grade}</div>
    <div class="chips"><span>decisions won <b>${st.won}/${st.dec}</b></span><span>PERFECT <b>${st.perfect}</b></span><span>upsets <b>${st.upset}</b></span><span>goals <b>${st.goals}</b></span>${st.assists ? `<span>assists <b>${st.assists}</b></span>` : ''}${st.specials ? `<span>specials <b>${st.specials}</b></span>` : ''}</div>
    <p class="bang" style="font-size:26px">+<span id="xpn">0</span> XP${bonus ? ` <span style="font-size:16px;opacity:.8">(+ match bonus)</span>` : ''}</p>
    <div class="xp"><i id="xpb" style="width:${xp0 / need0 * 100}%"></i></div>
    <p id="lvl" class="small">LV ${lv0}</p>
    ${growthCard(m)}
    <p class="small" style="max-width:360px">${res === 'l' ? 'A loss still makes you stronger. Try again, or keep going. ' : ''}${nextTxt}</p>
    <div style="display:flex;gap:10px;flex-wrap:wrap;justify-content:center">${res !== 'w' ? `<button class="btn alt" id="rematch">${m === SEASON_LEN ? 'REPLAY THE FINAL' : 'REMATCH'}</button>` : ''}<button class="btn" id="cont">CONTINUE</button></div>`;
  show('result');
  let n = 0; const tick = setInterval(() => { n = Math.min(xp, n + Math.ceil(xp / 25)); if ($('xpn')) $('xpn').textContent = n; if (n >= xp) clearInterval(tick); }, 40);
  setTimeout(() => { if ($('xpb')) $('xpb').style.width = '100%'; }, 300);
  setTimeout(() => { snd('level'); const l = $('lvl'); if (!l) return; l.className = 'unlock bang'; l.textContent = `LEVEL UP! LV ${save.lvl} · +${tpGain} TRAINING POINTS`;
    const bar = $('xpb'); bar.style.transition = 'none'; bar.style.width = '0'; requestAnimationFrame(() => { bar.style.transition = 'width .6s ease-out'; bar.style.width = '20%'; }); }, 1500);
  const advance = () => {
    if (m < SEASON_LEN) {
      save.match = m + 1; store();
      const go = () => training(() => story(nextMatch));
      if (m === 1 && !save.style) pickStyle();
      else if (m === 2 && !save.fb && !window.CG_BUILD && save.season === 1) feedback(go);
      else go();
    } else finalEnding(res);
  };
  $('cont').onclick = () => { $('cont').onclick = null; advance(); };
  if ($('rematch')) $('rematch').onclick = () => startMatch();
  botGo($('cont'), 2200);
}
function seasonMap(now) {                                     // the five matches of this season, with the results so far
  return `<div class="seasonmap">${OPPS.map((o, i) => { const r = (save.srec || []).find(x => x.m === i + 1), f = o.boss ? o.boss.toLowerCase() : null;
    return `<span class="${r ? r.res : ''}${now === i + 1 ? ' now' : ''}" title="${o.name}" style="${f ? `background-image:url(img/face_${f}.jpg)` : `background:${o.col}`}">${f ? '' : o.short}${r ? `<i>${r.a}-${r.b}</i>` : ''}</span>`; }).join('')}</div>`;
}

// what got stronger (owner, 26 Nov: "you should be able to see the difference in each game")
function growthCard(m) {
  const L0 = leagueOf(m), L1 = 6 + LEAGUE_STEP * gIndex(m), pool = spMaxOf(), n = Math.floor(pool / specCost());
  const unlock = Object.entries(SPECIALS).find(([, S]) => !S.twin && S.lvl === save.lvl), twin = m === 3 && save.season === 1;
  return `<div class="grow"><b>EVERYONE GETS STRONGER</b><span>Every player, on both teams: level <b>${L0} → ${L1}</b> (+${LEAGUE_STEP} in every stat)${m === SEASON_LEN ? ' next season' : ''}</span>
    <span>${save.name}: <b>LV ${save.lvl}</b> · Spirit pool <b>${pool}</b> = <b>${n} × ${SPECIALS.comet.name}</b> per match</span>
    ${unlock ? `<span class="new">NEW SPECIAL SHOT: <b>${unlock[1].name}</b> · stronger from far · ${unlock[1].cost} spirit</span>` : ''}
    ${twin ? `<span class="new">NEW: <b>TWIN DRIVE</b> with Mo · when he is within 20 m · ${SPECIALS.twin.cost} spirit</span>` : ''}</div>`;
}

// ---------------------------------------------------------------- style choice (after match 1)
function pickStyle() {
  const p = $('pick'); delete p.dataset.done;
  p.innerHTML = `<h2 class="bang">WHAT KIND OF PLAYER ARE YOU?</h2><p>Your style changes your moves and how you grow. Start a new season any time to try another one.</p>
    <div class="cards">${Object.entries(STYLES).map(([k, s]) => `<div class="card"><h3>${s.name}</h3><span class="sp">${s.special}</span><p>${s.desc}</p>
      <p style="opacity:.7">${Object.entries(s.boost).map(([st, v]) => `${st.toUpperCase()} +${v}`).join(' · ')}</p>
      <div class="row"><button class="btn alt" data-w="${k}">▶ WATCH</button><button class="btn" data-k="${k}">PICK</button></div></div>`).join('')}</div>
    <p class="small">Every style keeps the special shots. Engine and Playmaker add their own special on top.</p>`;
  show('pick');
  p.querySelectorAll('[data-w]').forEach(b => b.onclick = async () => {
    fxc.style.zIndex = 20; const k = b.dataset.w;
    if (k === 'striker') await techDFull('COMET DRIVE', true);
    else if (k === 'engine') await techFX('IRON CLAMP', 'kai', ['#e8f8ff', '#5ab8ff', '#0e2c55'], 1.8, true);
    else await techFX('NEEDLE PASS', 'kai', ['#fffbd0', '#9dff7a', '#0f3d1f'], 1.8, true);
    fxc.style.zIndex = '';
  });
  p.querySelectorAll('[data-k]').forEach(b => b.onclick = () => {
    if (p.dataset.done) return; p.dataset.done = '1';
    const k = b.dataset.k; save.style = k; for (const [st, v] of Object.entries(STYLES[k].boost)) save.stats[st] += v; store();
    track('style', { style: k }); banner(STYLES[k].name + '!'); snd('level');
    setTimeout(() => training(() => story(nextMatch)), 700);
  });
  botGo(pick([...p.querySelectorAll('[data-k]')]), 600);
}

// ---------------------------------------------------------------- training: spend points on stats, plus one optional bonus drill
function training(then, doneLabel = 'NEXT MATCH ▶') {
  const t = $('train'), start = { ...save.stats }, tp0 = save.tp, lean = save.style ? STYLES[save.style].lean : ['shoot', 'dribble', 'spirit'];
  let earned = 0, left = false; const rival = rivalCard();   // one taunt per visit, so it doesn't change on every +
  const draw = () => {
    t.classList.remove('tdrill');
    const changed = TSTATS.some(([k]) => save.stats[k] !== start[k]), drilled = save.drillM === save.match;
    t.innerHTML = `<h2 class="bang">TRAINING</h2>${rival}
      <div class="tphead"><img src="img/face_kai.jpg" alt=""><div><b>${save.name}</b> · LV ${save.lvl}<br><span class="small">${save.style ? STYLES[save.style].name : 'ROOKIE'}</span></div>
        <span class="pts ${save.tp ? '' : 'zero'}">★ ${save.tp} POINT${save.tp === 1 ? '' : 'S'}</span></div>
      <p class="small">${save.tp ? 'Tap <b>+</b> to make ' + save.name + ' stronger. ★ = good for your style.' : 'All points spent. You get more after every match.'}
        Next match an ordinary player has <b>${leagueOf(save.match)}</b> in every stat. Spirit pool <b>${spMaxOf()}</b> = ${Math.floor(spMaxOf() / specCost())} specials.</p>
      <div class="trows">${TSTATS.map(([k, ic, nm, ds]) => { const v = save.stats[k], c = tcost(v), gain = v - start[k], lw = lean.includes(k);
        return `<div class="trow${lw ? ' lean' : ''}"><span class="ic">${ic}</span>
          <span class="nm">${nm}${lw ? ' ★' : ''} <b>${k === 'spirit' ? spMaxOf() : Math.round(kaiStats(save.match)[k] * 10) / 10}</b>${gain ? `<span class="up">+${k === 'spirit' ? gain * 4 : gain}</span>` : ''}<span class="bar"><i style="width:${(v - gain) / TMAX * 100}%;float:left"></i><i class="new" style="width:${gain / TMAX * 100}%;float:left"></i></span></span>
          <span class="ds">${ds}</span>
          <button class="plus" data-k="${k}" ${save.tp < c || v >= TMAX ? 'disabled' : ''}>+<small>${c} PT${c > 1 ? 'S' : ''}</small></button></div>`; }).join('')}</div>
      <div class="tfoot">${changed ? '<button class="btn alt" id="tundo">UNDO</button>' : ''}${drilled ? '' : '<button class="btn alt" id="tdrill">BONUS DRILL</button>'}<button class="btn" id="tdone">${doneLabel}</button></div>
      ${save.tp ? '<p class="small">Points you don\'t spend are kept for later.</p>' : ''}`;
    t.querySelectorAll('.plus').forEach(b => b.onclick = () => {
      const k = b.dataset.k, c = tcost(save.stats[k]); if (save.tp < c) return;
      save.tp -= c; save.stats[k]++; store(); snd('good'); draw();
    });
    if ($('tundo')) $('tundo').onclick = () => { save.stats = { ...start }; save.tp = tp0 + earned; store(); draw(); };
    if ($('tdrill')) $('tdrill').onclick = drill;
    $('tdone').onclick = () => { if (left) return; left = true;
      track('train', { spent: tp0 + earned - save.tp, left: save.tp, gains: Object.fromEntries(TSTATS.filter(([k]) => save.stats[k] !== start[k]).map(([k]) => [k, save.stats[k] - start[k]])) });
      then(); };
    if (BOT) {                                                // robot: spend on the style's stats in turn, try the drill, then leave
      const nextK = lean.find(k => tcost(save.stats[k]) <= save.tp && lean.every(j => save.stats[j] - start[j] >= save.stats[k] - start[k]));
      botGo(nextK ? t.querySelector(`.plus[data-k=${nextK}]`) : $('tdrill') || $('tdone'), 250);
    }
  };
  const drill = async () => {                                 // one optional timing drill per match: GOOD +1, PERFECT +2, up to 3 tries
    t.classList.add('tdrill');
    t.innerHTML = `<h2 class="bang">BONUS DRILL</h2>
      <p>A ball will appear in the middle. An <b style="color:#ff9b3f">orange ring</b> shrinks towards the <b style="color:#ffd23f">gold circle</b>.</p>
      <p><b>Tap anywhere</b> when the orange ring is on the gold circle.</p>
      <p class="small">GOOD = +1 point · PERFECT = +2 · you get 3 tries · same timing as the rings in matches</p>
      <div class="tfoot"><button class="btn alt" id="dskip">BACK</button><button class="btn" id="dgo">START</button></div>`;
    const go = await new Promise(r => { $('dgo').onclick = () => r(true); $('dskip').onclick = () => r(false); botGo($('dgo'), 300); });
    if (!go) return draw();
    let got = 0, tries = 0;
    while (tries < 3 && !got) {
      tries++;
      t.innerHTML = `<h2 class="bang">BONUS DRILL</h2><p>Try ${tries} of 3</p>`;
      await wait(500 / FAST);
      fxc.style.zIndex = 20; const q = await ringTap(2, 'WAIT FOR IT...', true); fxc.style.zIndex = '';
      got = q === 'perfect' ? 2 : q === 'good' ? 1 : 0;
      if (!got && tries < 3) { t.innerHTML = `<h2 class="bang">BONUS DRILL</h2><p>${q === 'early' ? 'A bit <b>too early</b>. Wait until the rings meet.' : q === 'late' ? 'A bit <b>too late</b>. Tap as soon as they meet.' : 'Missed. Tap when the rings meet.'}</p>`; await wait(1400 / FAST); }
    }
    save.drillM = save.match; save.tp += got; earned += got; store(); track('drill', { got, tries });
    if (got) snd('level');
    t.innerHTML = `<h2 class="bang">${got ? 'NICE!' : 'GOOD TRY!'}</h2><p class="unlock bang">${got ? `+${got} POINT${got > 1 ? 'S' : ''}` : 'NO BONUS THIS TIME'}</p>
      <p>${got ? 'Use the same timing in matches.' : 'Your normal points are still there. Practise the ring in matches.'}</p><button class="btn" id="dback">BACK TO TRAINING</button>`;
    $('dback').onclick = draw; botGo($('dback'), 400);
  };
  show('train'); draw();
}
function ringTap(T, label, cue) {                          // one timing ring on the fx layer; resolves 'perfect' | 'good' | 'early' | 'late' | 'miss'
  return new Promise(res => {
    const t0 = performance.now(); let tapAt = null, q = null, qt = 0;
    const onTap = e => { if (tapAt === null) { tapAt = (performance.now() - t0) / 1000; e.preventDefault(); } };
    addEventListener('pointerdown', onTap, true);
    const onKey = e => { if (['Space', 'Enter'].includes(e.code)) { e.stopPropagation(); onTap(e); } }; addEventListener('keydown', onKey, true);
    const botT = BOT ? rnd(.6, 1) * T : null;
    const f = now => {
      const t = (now - t0) / 1000; if (BOT && tapAt === null && t >= botT) tapAt = botT;
      const c = fx; c.setTransform(DPR, 0, 0, DPR, 0, 0); c.clearRect(0, 0, CW, CH);
      const R = Math.min(CW, CH) * .14, cx = CW / 2, cy = CH * .55, rr = x => R * (3 - 2.6 * Math.min(x, T) / T);
      if (!q && (tapAt !== null || t > T + .1)) { const err = tapAt === null ? 9 : rr(tapAt) / R - 1; q = Math.abs(err) <= .14 ? 'perfect' : Math.abs(err) <= .38 ? 'good' : tapAt === null ? 'miss' : err > 0 ? 'early' : 'late'; qt = t; snd(q === 'perfect' ? 'perfect' : q === 'good' ? 'good' : 'tick'); }
      c.strokeStyle = '#fff'; c.lineWidth = 5; c.beginPath(); c.arc(cx, cy, R, 0, 7); c.stroke();
      const inWin = cue && !q && Math.abs(rr(t) / R - 1) <= .38; c.strokeStyle = inWin ? 'rgba(255,210,63,.9)' : 'rgba(255,210,63,.35)'; c.lineWidth = R * .24; c.beginPath(); c.arc(cx, cy, R, 0, 7); c.stroke();
      c.strokeStyle = q === 'perfect' ? '#ffd23f' : '#ff9b3f'; c.lineWidth = 6; c.beginPath(); c.arc(cx, cy, Math.max(4, rr(tapAt !== null ? tapAt : t)), 0, 7); c.stroke();
      ballArt(c, cx, cy, R * .45, 1, t * 4);
      c.textAlign = 'center'; c.font = '26px Bangers, sans-serif'; c.lineWidth = 5; c.strokeStyle = '#000'; c.fillStyle = '#fff';
      const word = q ? ({ perfect: 'PERFECT!', good: 'GOOD', early: 'TOO EARLY', late: 'TOO LATE' }[q] || 'MISS') : inWin ? 'NOW!' : label, ty = cy - R * 3.3;
      c.strokeText(word, cx, ty); c.fillText(word, cx, ty);
      if (q && t - qt > .55) { removeEventListener('pointerdown', onTap, true); removeEventListener('keydown', onKey, true); c.clearRect(0, 0, CW, CH); setTimeout(() => res(q), 150); return; }
      requestAnimationFrame(f);
    };
    requestAnimationFrame(f);
  });
}

// ---------------------------------------------------------------- story panels, tap to advance; every line is voiced (audio/lines.json)
const FACE_COL = { mo: '#e23b3b', ren: '#8fd8ff', ito: '#3c9', bruno: '#aab', amir: '#ffc44d', sora: '#d4af37', kai: '#e23b3b' };
const STORY = {
  2: [['ito', 'COACH ITO', 'Good debut, Kai. But next is Iron Valley.', 's2_1'],
      ['ito', 'COACH ITO', 'Their centre-back Bruno wins almost every plain duel. They call him "the Wall".', 's2_2'],
      ['mo', 'MO', 'Then we go around the wall. Together!', 's2_3'],
      ['ito', 'COACH ITO', 'Use Mo. Use your special. And watch the ring.', 's2_4']],
  3: [['ito', 'COACH ITO', 'Storm Academy. Ren\'s team. They pass fast and think faster.', 's3_1'],
      ['ren', 'REN', 'So the amateur beat the Wall. Cute. My Frost Spiral has never been stopped.', 's3_2'],
      ['mo', 'MO', 'Then today is the first time. Right, Kai?', 's3_3'],
      ['ito', 'COACH ITO', 'When Ren shoots, your keeper needs you. Nail that ring.', 's3_4']],
  4: [['ito', 'COACH ITO', 'Kings of Sand. They never play alone. Every attack is three players moving as one.', 's4_1'],
      ['amir', 'AMIR', 'I am Amir, the Mirage. Try to tackle me. You will catch only sand.', 's4_2'],
      ['mo', 'MO', 'Kai, we practised the move all week. When I\'m close, we shoot together.', 's4_3'],
      ['ito', 'COACH ITO', 'The Twin Drive. Two players, one shot. Trust each other.', 's4_4']],
  5: [['ito', 'COACH ITO', 'The Final. Sky Crown has not let in a goal all season.', 's5_1'],
      ['sora', 'SORA', 'Ordinary shots will never pass me. Show me your spirit, or go home.', 's5_2'],
      ['ren', 'REN', 'Don\'t you dare lose to him. Only I get to beat you.', 's5_3'],
      ['mo', 'MO', 'We came this far together. One more match!', 's5_4'],
      ['ito', 'COACH ITO', 'Specials and the Twin Drive. That is how we break the Sky Wall.', 's5_5']],
};
const STORY_AGAIN = {                                          // later seasons: the rivals remember you
  1: [['ito', 'COACH ITO', 'A new season. Every team is stronger now, and so are we.', 'n_1'], ['mo', 'MO', 'Same rivals, bigger stage. Let\'s go!', 'n_2']],
  2: [['bruno', 'BRUNO', 'The Wall got higher. Come and try me again.', 'n_4']],
  3: [['ren', 'REN', 'Last season was luck. This time I\'m serious.', 'n_3']],
  4: [['amir', 'AMIR', 'New tricks, same smile. Ready to chase sand?', 'n_5']],
  5: [['sora', 'SORA', 'You found a way past me once. It will not happen twice.', 'n_6'], ['mo', 'MO', 'We came this far together. One more match!', 's5_4']],
};
const WIN_STORY = [['ito', 'COACH ITO', 'You did it. All of you. I am proud of this team.', 'w_1'], ['mo', 'MO', 'We\'re champions, Kai! Champions!', 'w_2'], ['ren', 'REN', 'Enjoy it. Next season is the National Cup. I\'ll be waiting.', 'w_3']];
const LOSE_STORY = [['sora', 'SORA', 'Good spirit. But not enough. Come back stronger.', 'l_1'], ['ito', 'COACH ITO', 'Lift your heads. We train, and we take it next time.', 'l_2']];
function story(then, custom, bg) {
  const lines = (custom || (save.season > 1 ? STORY_AGAIN[save.match] : STORY[save.match]) || []).map(l => [l[0], l[1], l[2].replace(/\bKai\b/g, save.name === 'KAI' ? 'Kai' : save.name), l[3] && named(l[3], l[2])]);
  let i = 0, done = false;
  const s = $('story'); prefetchVO(lines.map(l => l[3]));
  if (!custom) music('calm');
  const draw = () => {
    if (i >= lines.length) { if (!done) { done = true; s.onclick = null; then(); } return; }
    const [face, name, text, vo] = lines[i];
    s.style.background = `linear-gradient(rgba(5,10,8,.55), rgba(5,10,8,.85)), url(img/${bg || 'bg_school'}.jpg) center/cover`;
    s.innerHTML = `<img class="face-big" src="img/face_${face}.jpg" alt="" style="border-color:${FACE_COL[face] || '#3c9'}"><div class="bubble"><b>${name}</b>${text}</div><p class="small">tap to continue</p>`;
    say(vo, 3, 2500);
  };
  s.onclick = () => { i++; draw(); if (BOT && !done) botGo(s, 300); };
  show('story'); draw(); botGo(s, 300);
}

// ---------------------------------------------------------------- next match countdown (auto-continue)
function nextMatch() {
  const opp = OPPS[save.match - 1], n = $('nextm'); let left = 5, gone = false;
  const go = () => { if (gone) return; gone = true; clearInterval(iv); startMatch(); };
  const f = opp.boss && opp.boss.toLowerCase();
  n.innerHTML = `<p class="bang" style="font-size:22px;color:#8fd8ff">${opp.final ? 'THE FINAL' : `MATCH ${save.match} OF ${SEASON_LEN}`} · ${seasonName()}</p><h1 class="bang">${opp.name.toUpperCase()}</h1>
    ${seasonMap(save.match)}
    ${f ? `<img class="face-big" src="img/face_${f}.jpg" alt="" style="border-color:${FACE_COL[f] || '#aab'}"><p><b>${opp.boss}</b>${opp.tag ? ` · "${opp.tag}"` : ''}</p>` : ''}
    <div class="count" id="cd">5</div><button class="btn" id="go">KICK OFF</button>`;
  show('nextm'); if (opp.final) say('c_final', 2);
  var iv = setInterval(() => { left--; if ($('cd')) $('cd').textContent = left; if (left <= 0) go(); }, 1000 / FAST);
  $('go').onclick = go;
}

// ---------------------------------------------------------------- feedback (fun 1–5 + comment); the friends' preview only
function feedback(then) {
  const f = $('feedback'); let fun = 0;
  const consented = LS.get('ss.consent') === 'yes';
  f.innerHTML = `<h2 class="bang">QUICK QUESTION</h2><p>Before you face Ren: how fun has it been so far?</p>
    <div class="rate">${[1, 2, 3, 4, 5].map(v => `<button data-v="${v}">${v}</button>`).join('')}</div><p class="small">1 = boring · 5 = loved it</p>
    <textarea id="fbt" maxlength="240" placeholder="Anything to tell us? What was fun, what was boring? (optional)"></textarea>
    <button class="btn" id="fbs" disabled style="opacity:.5">SEND</button>
    <p class="small">${consented ? 'Sent anonymously with your play data.' : 'Pressing send shares only your rating and comment, anonymously.'}</p>
    <button class="link" id="fbskip">skip</button>`;
  show('feedback');
  f.querySelectorAll('[data-v]').forEach(b => b.onclick = () => { fun = +b.dataset.v; f.querySelectorAll('[data-v]').forEach(x => x.classList.toggle('sel', x === b)); $('fbs').disabled = false; $('fbs').style.opacity = 1; });
  $('fbs').onclick = () => { track('feedback', { fun, comment: $('fbt').value.slice(0, 240), style: save.style, lvl: save.lvl }, true); save.fb = true; store(); then(); };
  $('fbskip').onclick = () => { track('feedback_skip', {}); then(); };
  if (BOT) { botGo(f.querySelector('[data-v="4"]'), 300); botGo($('fbs'), 700); }
}

// ---------------------------------------------------------------- the end of a season: trophy (or not), then the next season
function finalEnding(res) {
  save.seasonDone = true; save.lastRes = res;
  if (res === 'w') { save.cups = (save.cups || 0) + 1; (save.trophies = save.trophies || []).push(save.season); }
  store(); track('season_end', { s: save.season, res, cups: save.cups || 0 });
  if (res === 'w') {
    const e = $('ending'); music('champions', true); say('c_champ', 3);
    e.innerHTML = `<div class="champ">🏆</div><h1 class="bang">CHAMPIONS!</h1><p class="bang" style="font-size:24px;color:#8fd8ff">${seasonName()} · SEASON ${save.season}</p>
      <img class="face-big" src="img/face_kai.jpg" alt="" style="border-color:var(--gold)"><p>${save.name}, Mo and the whole team lift the cup!</p><button class="btn" id="champGo">CONTINUE</button>`;
    show('ending'); confetti(e);
    $('champGo').onclick = () => story(seasonEnd, WIN_STORY, 'bg_final'); botGo($('champGo'), 1500);
  } else story(seasonEnd, LOSE_STORY, 'bg_final');
}
function confetti(host) {
  const c = document.createElement('canvas'); c.className = 'confetti'; host.appendChild(c); const x = c.getContext('2d'); c.width = CW; c.height = CH;
  const P = Array.from({ length: 140 }, () => ({ x: rnd(CW), y: rnd(-CH, 0), v: rnd(60, 160), w: rnd(-3, 3), r: rnd(7), c: pick(['#ffd23f', '#e23b3b', '#8fd8ff', '#7dff9a', '#fff']) }));
  let t0 = performance.now();
  const f = now => { if (!c.isConnected) return; const dt = Math.min(.05, (now - t0) / 1000); t0 = now; x.clearRect(0, 0, CW, CH);
    for (const p of P) { p.y += p.v * dt; p.x += Math.sin(p.y / 30 + p.w) * 1.2; p.r += dt * 4; if (p.y > CH + 10) { p.y = -10; p.x = rnd(CW); }
      x.save(); x.translate(p.x, p.y); x.rotate(p.r); x.fillStyle = p.c; x.fillRect(-4, -2, 8, 4); x.restore(); }
    requestAnimationFrame(f); };
  requestAnimationFrame(f);
}
function seasonEnd() {
  const e = $('ending'), won = save.lastRes === 'w', wins = (save.srec || []).filter(r => r.res === 'w').length;
  music('calm'); window.CG && CG.stop();
  e.innerHTML = `<h1 class="bang" style="font-size:min(12vw,64px)">SEASON ${save.season}<br>COMPLETE</h1>
    <p class="bang" style="font-size:22px;color:#8fd8ff">${seasonName()} · ${won ? 'CHAMPIONS 🏆' : 'RUNNERS-UP'}</p>
    ${seasonMap()}
    <p>${wins} of ${SEASON_LEN} matches won · ${save.name} LV ${save.lvl}${save.cups ? ` · trophies: ${'🏆'.repeat(Math.min(save.cups, 6))}` : ''}</p>
    <div class="grow"><b>NEXT: SEASON ${save.season + 1} · ${seasonName(save.season + 1)}</b><span>Same five teams, all stronger: level <b>${leagueOf(1, save.season + 1)}</b> and up.</span>
      <span>${save.name} keeps every level, stat and special.${save.lvl < 8 ? ' <b>PHOENIX DRIVE</b> unlocks at LV 8.' : save.lvl < 14 ? ' <b>GALAXY DRIVE</b> unlocks at LV 14.' : ''}</span></div>
    <button class="btn" id="nextSeason">START SEASON ${save.season + 1} ▶</button>
    ${won ? '' : '<button class="btn alt" id="again">REPLAY THE FINAL</button>'}
    <button class="link" id="newCareer">new career · try another style</button>`;
  show('ending');
  $('nextSeason').onclick = () => { save.season++; save.match = 1; save.srec = []; save.seasonDone = false; store(); track('season_start', { s: save.season });
    training(() => story(nextMatch), 'SEASON ' + save.season + ' ▶'); };
  if ($('again')) $('again').onclick = () => { save.seasonDone = false; save.match = SEASON_LEN; store(); startMatch(); };
  $('newCareer').onclick = () => { if (confirm('Start a new career with a new style? Your level, trophies and style will be reset.')) { save = fresh(); save.season = 1; save.srec = []; store(); title(); } };
  botGo($('nextSeason'), 800);
}

// ---------------------------------------------------------------- penalties (the Final, level after extra time)
// Honest odds: the chance shown is the chance rolled; the keeper's dive is then drawn to match the result.
function penalties(then) {
  const pe = $('ending'), ours = [G.hero, G.mo, ...G.P.filter(q => q.team === 0 && ['FW1', 'FW3', 'MF1', 'MF3', 'DF3'].includes(q.slot))];
  const theirs = G.P.filter(q => q.team === 1 && q.role !== 'GK').sort((a, c) => c.st.shoot - a.st.shoot), gkU = keeperOf(0), gkT = keeperOf(1);
  const sc = [0, 0], kicks = [[], []]; let round = 0;
  G.paused = true; music('final');
  const dots = t => { const k = kicks[t]; return Array.from({ length: Math.max(5, k.length) }, (_, i) => i < k.length ? (k[i] ? '🟢' : '🔴') : '⚪').join(''); };
  const head = () => `<h2 class="bang">PENALTIES!</h2><p class="bang" style="font-size:22px">${save.name.slice(0, 8)} ${sc[0]} - ${sc[1]} ${G.opp.short}</p><p style="font-size:14px;letter-spacing:2px">${dots(0)}<br>${dots(1)}</p>`;
  const show2 = html => { pe.innerHTML = head() + html; show('ending'); };
  const ourKick = () => new Promise(res => {
    const p = ours[round % ours.length], base = clamp(.66 + (p.st.shoot - gkT.st.catch) * .02, .45, .82), cost = specCost(), sp = p === G.hero && G.sp >= cost;
    const sc2 = clamp(base + .14, .5, .92);
    show2(`<img class="face-big" src="img/face_${p.face || 'kai'}.jpg" style="border-color:var(--red)"><p><b>${p.name}</b> steps up. ${gkT.name} waits on the line.</p>
      <div class="penrow">${['LEFT', 'MIDDLE', 'RIGHT'].map(s => `<button class="btn alt" data-s="${s}">${s}<small>${Math.round(base * 100)}%</small></button>`).join('')}
      ${sp ? `<button class="btn spx" data-s="SPECIAL">${SPECIALS.comet.name}<small>${Math.round(sc2 * 100)}% · ${cost} spirit</small></button>` : ''}</div><p class="small">Then hit the ring: PERFECT adds +10.</p>`);
    pe.querySelectorAll('[data-s]').forEach(b => b.onclick = async () => {
      pe.querySelectorAll('[data-s]').forEach(x => x.disabled = true);
      const special = b.dataset.s === 'SPECIAL'; if (special) { G.sp -= cost; say('sp_comet', 2); }
      fxc.style.zIndex = 20; const q = await ringTap(1.6, 'SHOOT!', true); fxc.style.zIndex = '';
      const ch = (special ? sc2 : base) + (q === 'perfect' ? .1 : q === 'good' ? .05 : 0), goal = Math.random() < ch;
      snd('kick'); if (goal) { sc[0]++; sfx('net', .7); say(pick(['c_goal1', 'c_goal2']), 1); } else { sfx('catch', .8); say('c_save1', 1); }
      kicks[0].push(goal); pe.innerHTML = head() + `<h1 class="bang">${goal ? 'GOAL!' : 'SAVED!'}</h1><p>${goal ? `${gkT.name} dives the wrong way.` : `${gkT.name} reads it!`}</p>`;
      setTimeout(res, 1300 / FAST);
    });
    if (BOT) botGo(pick([...pe.querySelectorAll('[data-s]')]), 300);
  });
  const theirKick = () => new Promise(res => {
    const p = theirs[round % theirs.length], ch = clamp(.36 + (gkU.st.catch - p.st.shoot) * .02, .22, .55);
    show2(`<p><b>${p.name}</b> (SHT ${Math.round(p.st.shoot)}) steps up. Where does ${gkU.name} dive?</p>
      <div class="penrow">${['LEFT', 'MIDDLE', 'RIGHT'].map(s => `<button class="btn alt" data-s="${s}">DIVE ${s}<small>${Math.round(ch * 100)}%</small></button>`).join('')}</div><p class="small">Then hit the ring: PERFECT adds +10.</p>`);
    pe.querySelectorAll('[data-s]').forEach(b => b.onclick = async () => {
      pe.querySelectorAll('[data-s]').forEach(x => x.disabled = true);
      fxc.style.zIndex = 20; const q = await ringTap(1.6, 'DIVE!', true); fxc.style.zIndex = '';
      const saved = Math.random() < ch + (q === 'perfect' ? .1 : q === 'good' ? .05 : 0);
      snd('kick'); if (!saved) { sc[1]++; sfx('net', .6); } else { sfx('catch', .8); say('c_save2', 1); }
      kicks[1].push(!saved); pe.innerHTML = head() + `<h1 class="bang">${saved ? 'SAVED!' : 'THEY SCORE'}</h1><p>${saved ? `${gkU.name} guessed right!` : `${gkU.name} went the wrong way.`}</p>`;
      setTimeout(res, 1300 / FAST);
    });
    if (BOT) botGo(pick([...pe.querySelectorAll('[data-s]')]), 300);
  });
  (async () => {
    while (true) {                                            // best of five, then sudden death; stops as soon as it is decided
      await ourKick(); if (!G) return;
      if (round < 5 && (sc[0] > sc[1] + (5 - round) || sc[1] > sc[0] + (4 - round))) break;
      await theirKick(); if (!G) return;
      const left = Math.max(0, 4 - round);
      if (sc[0] > sc[1] + left || sc[1] > sc[0] + left) break;
      round++;
      if (round >= 12) { if (sc[0] === sc[1]) sc[0]++; break; }   // never endless
    }
    G.pens = sc.slice(); then();
  })();
}

addEventListener('pagehide', () => { if (G && !G.over) track('quit', { m: G.m, t: Math.round(G.t), score: G.score.join('-'), dec: G.stat.dec }); });
title();
window.GAME = { get G() { return G; }, get save() { return save; }, set save(v) { save = v; }, startMatch, finish, title, store, seasonEnd, finalEnding };
