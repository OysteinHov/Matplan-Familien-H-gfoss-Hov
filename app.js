// ============================================================
// Matplan – logikken i appen
// Alt lagres i nettleseren på telefonen (localStorage).
// ============================================================

const KEY = 'matplan-v1';
const DAGER = ['Mandag', 'Tirsdag', 'Onsdag', 'Torsdag', 'Fredag', 'Lørdag', 'Søndag'];
const MAL = { k: 700, p: 50 };   // mål per voksen per middag
const VOKSNE = 2;                // handlelisten regner kun voksne
const ANTALL = 6;                // middager per uke
const UVURDERT = 6.5;            // antatt karakter for retter som ikke er vurdert ennå
const KAT_REKKE = ['Frukt og grønt', 'Kjøtt og fisk', 'Meieri og egg', 'Frysevarer', 'Hermetikk og glass', 'Brød og tortilla', 'Tørrvarer', 'Krydder og sauser'];

const R = Object.fromEntries(OPPSKRIFTER.map(r => [r.id, r]));

// ---------- lagring ----------
function load() { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) { return {}; } }
let S = Object.assign({ fridag: 6, staples: null, ratings: {}, plan: null, checked: {} }, load());
if (!S.staples) S.staples = Object.keys(ING).filter(k => ING[k].basis);
function save() { localStorage.setItem(KEY, JSON.stringify(S)); }

// ---------- beregninger ----------
function macros(r) {
  const t = { k: 0, p: 0, c: 0, f: 0 };
  for (const [key, g] of r.ing) {
    const i = ING[key];
    t.k += i.k * g / 100; t.p += i.p * g / 100; t.c += i.c * g / 100; t.f += i.f * g / 100;
  }
  return t;
}
function ratingList(id) { return Object.values(S.ratings[id] || {}); }
function avg(id) { const l = ratingList(id); return l.length ? l.reduce((a, b) => a + b, 0) / l.length : null; }
function score(id) { const a = avg(id); return a === null ? UVURDERT : a; }
function weight(id) { return Math.max(0.03, Math.pow((score(id) - 1) / 9, 2)); }

function pick(exclude, soft) {
  const pool = OPPSKRIFTER.filter(r => !exclude.has(r.id));
  if (!pool.length) return null;
  const ws = pool.map(r => weight(r.id) * (soft && soft.has(r.id) ? 0.3 : 1));
  let x = Math.random() * ws.reduce((a, b) => a + b, 0);
  for (let i = 0; i < pool.length; i++) { x -= ws[i]; if (x <= 0) return pool[i].id; }
  return pool[pool.length - 1].id;
}

// Lager en ny uke. Beholder låste retter (maks 4). Hvis færre enn 3 er låst,
// beholdes de best vurderte fra forrige uke slik at 3–4 dager er like.
function generate() {
  const old = S.plan;
  const days = new Array(ANTALL).fill(null);
  const used = new Set();
  const dropped = new Set();
  if (old) {
    let keep = old.days.map((d, i) => ({ ...d, i })).filter(d => d.locked).slice(0, 4);
    if (keep.length < 3) {
      const rest = old.days.map((d, i) => ({ ...d, i })).filter(d => !d.locked && score(d.id) >= 5)
        .sort((a, b) => score(b.id) - score(a.id));
      while (keep.length < 3 && rest.length) keep.push(rest.shift());
    }
    for (const d of keep) { days[d.i] = { id: d.id, locked: !!d.locked, kept: true }; used.add(d.id); }
    old.days.forEach(d => { if (!used.has(d.id)) dropped.add(d.id); });
  }
  for (let i = 0; i < ANTALL; i++) {
    if (days[i]) continue;
    const id = pick(used, dropped);
    used.add(id);
    days[i] = { id, locked: false, kept: false };
  }
  S.plan = { id: Date.now(), created: new Date().toISOString(), days };
  save();
}

function swap(i) {
  const used = new Set(S.plan.days.map(d => d.id));
  const id = pick(used);
  if (!id) return;
  S.plan.days[i] = { id, locked: false, kept: false };
  save();
}

function dayNames() { return DAGER.filter((_, i) => i !== Number(S.fridag)); }

// ---------- formatering ----------
function n0(x) { return Math.round(x).toLocaleString('nb-NO'); }
function fmtAmount(key, g, shop) {
  const i = ING[key];
  if (i.pk) {
    const n = Math.round(g / i.pk * 10) / 10;
    const navn = i.pkNavn || 'pk';
    const tot = g >= 1000 ? (g / 1000).toLocaleString('nb-NO') + ' kg' : Math.round(g) + ' g';
    return shop ? `${String(n).replace('.', ',')} ${navn} à ${i.pk} g (${tot})` : `${String(n).replace('.', ',')} ${navn} (${tot})`;
  }
  if (i.unit) {
    const u = g / i.per;
    const n = shop ? Math.max(1, Math.ceil(u - 0.15)) : Math.max(0.5, Math.round(u * 2) / 2);
    return String(n).replace('.', ',') + ' ' + i.unit;
  }
  let r;
  if (shop) r = g >= 200 ? Math.ceil(g / 50) * 50 : Math.ceil(g / 10) * 10;
  else r = Math.max(5, Math.round(g / 5) * 5);
  return r >= 1000 ? (r / 1000).toLocaleString('nb-NO') + ' kg' : r + ' g';
}
function odaLink(k) {
  const search = typeof ODA[k] !== 'number';
  return `<a class="oda" href="${odaUrl(k)}" target="_blank" rel="noopener" title="${search ? 'Søk hos Oda' : 'Åpne varen hos Oda'}">${search ? '🔍 Oda' : 'Oda ↗'}</a>`;
}
function macroBox(t) {
  return `<div class="macros">
    <div class="m ${t.k < MAL.k - 70 ? 'low' : ''}"><b>${n0(t.k)}</b><span>kcal</span></div>
    <div class="m ${t.p < MAL.p - 3 ? 'low' : ''}"><b>${n0(t.p)} g</b><span>protein</span></div>
    <div class="m"><b>${n0(t.c)} g</b><span>karbo</span></div>
    <div class="m"><b>${n0(t.f)} g</b><span>fett</span></div>
  </div>`;
}
function recipeDetails(r) {
  return `<details><summary>Oppskrift (${VOKSNE} voksne, ca. ${r.tid} min)</summary>
    <ul class="ing">${r.ing.map(([k, g]) => `<li>${fmtAmount(k, g * VOKSNE, false)} ${ING[k].n.toLowerCase()}</li>`).join('')}</ul>
    <ol class="steps">${r.steg.map(s => `<li>${s}</li>`).join('')}</ol>
    <div class="small">Salt, pepper og vanlige krydder etter smak.</div>
  </details>`;
}
function toast(msg) {
  const t = document.getElementById('toast');
  t.textContent = msg; t.classList.add('show');
  clearTimeout(toast._t); toast._t = setTimeout(() => t.classList.remove('show'), 1800);
}

// ---------- visninger ----------
let tab = 'uke';
const view = document.getElementById('view');

function render() {
  document.querySelectorAll('nav button').forEach(b => b.classList.toggle('on', b.dataset.tab === tab));
  const titles = { uke: 'Ukens middager', handle: 'Handleliste', priser: 'Priser', retter: 'Retter og karakterer', innst: 'Innstillinger' };
  document.getElementById('title').textContent = titles[tab];
  const created = new Date(S.plan.created);
  document.getElementById('sub').textContent = tab === 'uke' || tab === 'handle' || tab === 'priser'
    ? `Plan laget ${created.toLocaleDateString('nb-NO', { day: 'numeric', month: 'long' })} · ${VOKSNE} voksne` : '';
  view.innerHTML = ({ uke: viewWeek, handle: viewShop, priser: viewPrices, retter: viewRecipes, innst: viewSettings })[tab]();
  window.scrollTo(0, 0);
}

function viewWeek() {
  const names = dayNames();
  const tot = { k: 0, p: 0, c: 0, f: 0 };
  S.plan.days.forEach(d => { const m = macros(R[d.id]); for (const k in tot) tot[k] += m[k] / ANTALL; });
  const locked = S.plan.days.filter(d => d.locked).length;
  let h = `<div class="card">
    <div class="day">Snitt per voksen per middag</div>
    <div style="margin:8px 0 0">${macroBox(tot)}</div>
    <div class="small" style="margin-top:8px">Mål: ${MAL.k} kcal og ${MAL.p} g protein. Oransje felt = under målet.</div>
    <div class="row"><button class="btn pri" data-act="new">Lag ny uke</button></div>
    <div class="small" style="margin-top:8px">📌 Fest de rettene dere vil ha igjen neste uke (${locked}/4 festet). Fester dere færre enn 3, beholder appen de best vurderte.</div>
  </div>`;
  S.plan.days.forEach((d, i) => {
    const r = R[d.id];
    const key = S.plan.id + '-' + i;
    const mine = (S.ratings[d.id] || {})[key];
    const a = avg(d.id);
    h += `<div class="card">
      <div class="day"><span>${names[i]}</span>
        ${d.locked ? '<span class="tag">📌 Fast</span>' : d.kept ? '<span class="tag">Fra forrige uke</span>' : ''}</div>
      <div class="name">${r.navn}</div>
      ${macroBox(macros(r))}
      <div class="row">
        <button class="btn ${d.locked ? 'on' : ''}" data-act="lock" data-i="${i}">📌 ${d.locked ? 'Festet' : 'Fest'}</button>
        <button class="btn" data-act="swap" data-i="${i}">🔄 Bytt rett</button>
      </div>
      <div class="lbl">Hvor godt var det? ${a !== null ? `(snitt ${a.toFixed(1).replace('.', ',')})` : ''}</div>
      <div class="rate">${[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map(n =>
        `<button class="${mine === n ? 'on' : ''}" data-act="rate" data-i="${i}" data-n="${n}">${n}</button>`).join('')}</div>
      ${recipeDetails(r)}
    </div>`;
  });
  return h;
}

function shoppingItems() {
  const sum = {};
  S.plan.days.forEach(d => R[d.id].ing.forEach(([k, g]) => { sum[k] = (sum[k] || 0) + g * VOKSNE; }));
  return sum;
}

function viewShop() {
  const sum = shoppingItems();
  const checked = S.checked[S.plan.id] || {};
  const buy = Object.keys(sum).filter(k => !S.staples.includes(k));
  const home = Object.keys(sum).filter(k => S.staples.includes(k));
  let h = `<div class="small" style="margin:8px 4px">For ${ANTALL} middager til ${VOKSNE} voksne. Mengdene er rundet litt opp.
    Trykk <b>Oda ↗</b> for å åpne varen hos Oda og legge den i kurven. <b>🔍 Oda</b> åpner et søk.</div>
    <div class="row" style="margin:0 0 4px"><button class="btn pri" data-act="copy">📋 Kopier listen</button></div>`;
  for (const kat of KAT_REKKE) {
    const items = buy.filter(k => ING[k].kat === kat).sort((a, b) => ING[a].n.localeCompare(ING[b].n, 'nb'));
    if (!items.length) continue;
    h += `<h2>${kat}</h2><div class="list">` + items.map(k =>
      `<label class="${checked[k] ? 'done' : ''}"><input type="checkbox" data-act="check" data-k="${k}" ${checked[k] ? 'checked' : ''}>
        <span>${ING[k].n}</span><span class="qty">${fmtAmount(k, sum[k], true)}</span>${odaLink(k)}</label>`).join('') + '</div>';
  }
  if (home.length) {
    h += `<h2>Basisvarer dere har hjemme</h2>
      <div class="small" style="margin:0 4px 6px">Ikke med på listen. Sjekk at det er nok:</div><div class="list">` +
      home.sort((a, b) => ING[a].n.localeCompare(ING[b].n, 'nb')).map(k =>
        `<label><span>${ING[k].n}</span><span class="qty">${fmtAmount(k, sum[k], true)}</span>${odaLink(k)}</label>`).join('') + '</div>';
  }
  return h;
}

// ---------- priser ----------
let PRICES = null;
const kr = x => Math.round(x).toLocaleString('nb-NO') + ' kr';
function packCost(item, need) {
  const packs = Math.max(1, Math.ceil(need / item.g - 0.05));
  return { packs, cost: packs * item.pris };
}

function viewPrices() {
  if (!PRICES) {
    return `<div class="card"><div class="name">Ingen priser ennå</div>
      <div class="small">Prisene hentes automatisk hver lørdag. Har dere nettopp satt det opp, vent til første kjøring er ferdig.</div></div>`;
  }
  const sum = shoppingItems();
  const keys = Object.keys(sum).filter(k => !S.staples.includes(k));
  const V = PRICES.varer || {};
  const oda = {};
  keys.forEach(k => { const it = (V[k] || {}).Oda; if (it) oda[k] = packCost(it, sum[k]).cost; });
  const odaKeys = Object.keys(oda);
  const odaSum = odaKeys.reduce((a, k) => a + oda[k], 0);
  const dato = new Date(PRICES.oppdatert).toLocaleDateString('nb-NO', { day: 'numeric', month: 'long' });

  // Vare i butikk s, men bare hvis det er samme kvalitet (ikke «avvik»)
  const get = (k, s) => { const it = (V[k] || {})[s]; return it && !it.avvik ? it : null; };
  // Sammenligning per butikk, på de varene både butikken og Oda har
  const others = (PRICES.butikker || []).filter(s => s !== 'Oda');
  const rows = others.map(s => {
    const common = odaKeys.filter(k => get(k, s));
    const sumS = common.reduce((a, k) => a + packCost(V[k][s], sum[k]).cost, 0);
    const sumO = common.reduce((a, k) => a + oda[k], 0);
    return { s, n: common.length, sumS, sumO, diff: sumS - sumO, pct: sumO ? (sumS - sumO) / sumO * 100 : 0 };
  }).filter(r => r.n > 0)
    .sort((a, b) => ((a.n < keys.length * 0.6) - (b.n < keys.length * 0.6)) || a.pct - b.pct);

  let h = `<div class="small" style="margin:8px 4px">Priser hentet ${dato}. Gjelder handlelisten for denne uka (${keys.length} varer, uten basisvarer).</div>
    <div class="card"><div class="day">Oda</div>
      <div class="name">${kr(odaSum)}</div>
      <div class="small">${odaKeys.length} av ${keys.length} varer har Oda-pris. Hele pakker, slik du må kjøpe dem.</div></div>
    <h2>Samme handlekurv i andre butikker</h2>`;
  if (!rows.length) {
    h += `<div class="card small">Ingen priser fra andre butikker ennå. Det krever en Kassalapp-nøkkel i GitHub (se guiden).</div>`;
  } else {
    h += '<div class="list">' + rows.map(r => {
      const sign = r.diff > 0 ? '+' : r.diff < 0 ? '−' : '';
      const col = r.diff > 0 ? '#9A3B12' : r.diff < 0 ? 'var(--acc)' : 'var(--muted)';
      const svak = r.n < keys.length * 0.6;
      return `<label style="flex-wrap:wrap${svak ? ';opacity:.6' : ''}"><span><b>${r.s}</b><br><span class="small">${r.n} av ${keys.length} varer funnet${svak ? ' – for få til å sammenligne godt' : ''}</span></span>
        <span class="qty" style="color:${col};font-weight:600">${sign}${kr(Math.abs(r.diff))}<br><span class="small">${sign}${Math.abs(r.pct).toFixed(0)} % mot Oda</span></span></label>`;
    }).join('') + '</div><div class="small" style="margin:6px 4px">Hver butikk sammenlignes med Oda på de varene begge har. Kjøtt og fisk telles bare med når butikken har samme kvalitet som Oda-valget. Resten er billigste tilsvarende vare.</div>';
  }

  // Analyse: hvor lønner det seg å kjøpe hver vare?
  const greit = [], billigere = [], mangler = [];
  keys.forEach(k => {
    if (oda[k] === undefined) { mangler.push(k); return; }
    let best = null;
    others.forEach(s => {
      const it = get(k, s); if (!it) return;
      const c = packCost(it, sum[k]).cost;
      if (!best || c < best.c) best = { s, c, it };
    });
    const spar = best ? oda[k] - best.c : 0;
    if (best && spar >= 10 && spar / oda[k] >= 0.15) billigere.push({ k, best, spar });
    else greit.push({ k, best, spar });
  });
  billigere.sort((a, b) => b.spar - a.spar);
  const totSpar = billigere.reduce((a, x) => a + x.spar, 0);
  const perButikk = {};
  billigere.forEach(x => { perButikk[x.best.s] = (perButikk[x.best.s] || 0) + x.spar; });

  h += `<h2>Hvor lønner det seg å handle?</h2>`;
  if (!others.length) {
    h += `<div class="card small">Analysen kommer når det finnes priser fra andre butikker.</div>`;
  } else {
    h += `<div class="card"><div class="small">${billigere.length
      ? `Kjøper dere de ${billigere.length} varene under et annet sted, sparer dere ca. <b>${kr(totSpar)}</b> denne uka (${Object.entries(perButikk).map(([s, v]) => `${s}: ${kr(v)}`).join(', ')}). Om det er verdt en ekstra butikktur, avgjør dere.`
      : 'Alle varene på lista er greie å kjøpe på Oda denne uka. Ingen andre butikker er tydelig billigere.'}</div>
      <div class="small" style="margin-top:6px">«Tydelig billigere» betyr minst 10 kr og 15 % billigere for mengden dere trenger.</div></div>`;
    if (billigere.length) {
      h += `<div class="list">` + billigere.map(x =>
        `<label style="flex-wrap:wrap"><span>${ING[x.k].n}<br><span class="small">${x.best.s}: ${x.best.it.navn}${x.best.it.avvik ? ' (annen kvalitet)' : ''}</span></span>
          <span class="qty" style="color:var(--acc);font-weight:600">spar ${kr(x.spar)}</span></label>`).join('') + '</div>';
    }
    h += `<h2>Greit å kjøpe på Oda</h2><div class="list">` + greit.map(x =>
      `<label><span>${ING[x.k].n}</span><span class="qty">${kr(oda[x.k])}${x.best && x.spar > 0 ? ` <span class="small">(${x.best.s} ${kr(x.spar)} billigere)</span>` : ''}</span></label>`).join('') + '</div>';
  }
  // Kjøtt/fisk som andre butikker bare har i annen kvalitet
  const annen = [];
  keys.forEach(k => {
    if (oda[k] === undefined) return;
    let b = null;
    others.forEach(s => {
      const it = (V[k] || {})[s]; if (!it || !it.avvik) return;
      const c = packCost(it, sum[k]).cost;
      if (c < oda[k] && (!b || c < b.c)) b = { s, c, it };
    });
    if (b) annen.push({ k, b });
  });
  if (annen.length) {
    h += `<h2>Billigere, men annen kvalitet</h2>
      <div class="small" style="margin:0 4px 6px">Ikke regnet med over, fordi kvaliteten ikke er den samme som Oda-valget (for eksempel fryst i stedet for fersk, eller vanlig i stedet for saktevoksende kylling).</div>
      <div class="list">` + annen.map(x =>
      `<label style="flex-wrap:wrap"><span>${ING[x.k].n}<br><span class="small">${x.b.s}: ${x.b.it.navn}</span></span>
        <span class="qty">${kr(oda[x.k] - x.b.c)} billigere</span></label>`).join('') + '</div>';
  }
  if (mangler.length) h += `<div class="small" style="margin:8px 4px">Mangler Oda-pris: ${mangler.map(k => ING[k].n).join(', ')}.</div>`;
  h += `<div class="small" style="margin:10px 4px">Priskilde: ${PRICES.kilde}. Prisene er veiledende og kan avvike fra butikken, for eksempel ved tilbud eller medlemspriser.</div>`;
  return h;
}

fetch('prices.json', { cache: 'no-cache' }).then(r => r.ok ? r.json() : null).then(p => {
  PRICES = p; if (tab === 'priser') render();
}).catch(() => {});

function viewRecipes() {
  const list = [...OPPSKRIFTER].sort((a, b) => score(b.id) - score(a.id));
  return `<div class="small" style="margin:8px 4px">Rettene med høyest snittkarakter foreslås oftest. Retter med lav karakter (1–3) kommer nesten aldri. Retter uten karakter regnes som ${String(UVURDERT).replace('.', ',')}.</div>` +
    list.map(r => {
      const a = avg(r.id); const c = ratingList(r.id).length;
      return `<div class="card">
        <div class="day"><span>${a === null ? 'Ikke vurdert ennå' : `Snitt ${a.toFixed(1).replace('.', ',')} av 10 · ${c} ${c === 1 ? 'gang' : 'ganger'}`}</span></div>
        <div class="name">${r.navn}</div>
        ${macroBox(macros(r))}
        ${recipeDetails(r)}
      </div>`;
    }).join('');
}

function viewSettings() {
  const keys = Object.keys(ING).sort((a, b) => ING[a].n.localeCompare(ING[b].n, 'nb'));
  return `<div class="card">
      <div class="day">Hvilken dag lager dere ikke middag?</div>
      <div style="margin-top:8px"><select data-act="fridag">${DAGER.map((d, i) =>
        `<option value="${i}" ${Number(S.fridag) === i ? 'selected' : ''}>${d}</option>`).join('')}</select></div>
    </div>
    <h2>Basisvarer dere har hjemme</h2>
    <div class="small" style="margin:0 4px 6px">Hakede varer tas ikke med på handlelisten.</div>
    <div class="list">${keys.map(k =>
      `<label><input type="checkbox" data-act="staple" data-k="${k}" ${S.staples.includes(k) ? 'checked' : ''}><span>${ING[k].n}</span></label>`).join('')}</div>
    <div class="card">
      <div class="small">Alt lagres bare på denne telefonen. Næringsverdiene er omtrentlige.</div>
      <div class="row"><button class="btn" data-act="reset">Slett alt og start på nytt</button></div>
    </div>`;
}

// ---------- klikk ----------
document.querySelector('nav').addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return;
  tab = b.dataset.tab; render();
});

view.addEventListener('click', e => {
  const el = e.target.closest('[data-act]'); if (!el) return;
  const act = el.dataset.act; const i = Number(el.dataset.i);
  if (act === 'new') {
    if (!confirm('Lage ny uke? Festede retter beholdes.')) return;
    generate(); render(); toast('Ny uke laget');
  } else if (act === 'lock') {
    const d = S.plan.days[i];
    if (!d.locked && S.plan.days.filter(x => x.locked).length >= 4) { toast('Maks 4 faste retter'); return; }
    d.locked = !d.locked; save(); render();
  } else if (act === 'swap') {
    swap(i); render(); toast('Byttet til ' + R[S.plan.days[i].id].navn);
  } else if (act === 'rate') {
    const d = S.plan.days[i]; const key = S.plan.id + '-' + i; const n = Number(el.dataset.n);
    S.ratings[d.id] = S.ratings[d.id] || {};
    if (S.ratings[d.id][key] === n) delete S.ratings[d.id][key]; else S.ratings[d.id][key] = n;
    save();
    const y = window.scrollY; render(); window.scrollTo(0, y);
  } else if (act === 'copy') {
    const sum = shoppingItems();
    const lines = Object.keys(sum).filter(k => !S.staples.includes(k))
      .sort((a, b) => KAT_REKKE.indexOf(ING[a].kat) - KAT_REKKE.indexOf(ING[b].kat))
      .map(k => `- ${ING[k].n}: ${fmtAmount(k, sum[k], true)}`);
    const text = 'Handleliste\n' + lines.join('\n');
    if (navigator.clipboard) navigator.clipboard.writeText(text).then(() => toast('Kopiert'), () => alert(text));
    else alert(text);
  } else if (act === 'reset') {
    if (!confirm('Slette alle karakterer og planer på denne telefonen? Dette kan ikke angres.')) return;
    localStorage.removeItem(KEY); location.reload();
  }
});

view.addEventListener('change', e => {
  const el = e.target; const act = el.dataset.act;
  if (act === 'check') {
    const c = S.checked = { [S.plan.id]: S.checked[S.plan.id] || {} };
    c[S.plan.id][el.dataset.k] = el.checked;
    el.closest('label').classList.toggle('done', el.checked);
    save();
  } else if (act === 'staple') {
    const k = el.dataset.k;
    S.staples = el.checked ? [...new Set([...S.staples, k])] : S.staples.filter(x => x !== k);
    save();
  } else if (act === 'fridag') {
    S.fridag = Number(el.value); save(); toast('Lagret');
  }
});

// ---------- start ----------
if (!S.plan || S.plan.days.some(d => !R[d.id])) generate();
render();

if ('serviceWorker' in navigator && location.protocol.startsWith('http')) {
  navigator.serviceWorker.register('sw.js').catch(() => {});
}
