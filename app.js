/* TRASPARENZA - interfaccia */
(function () {
  'use strict';
  const C = window.TCore;
  const DB_NOME = 'TRASPARENZA_dati';
  const GIORNO_MS = 86400000;

  let db = null;
  let S = null;            // tutti i dati in memoria
  let META = {};           // ultimo scambio, ultimo invio, ecc.
  let passwordSessione = '';
  let swReg = null;

  const state = {
    view: 'quadro', sel: null, imp: null,
    pers: { q: '', ord: 'grado', filtro: 'forza', tutto: false },
    serv: { tipo: '', persona: '', dal: '', al: '' },
    nuova: null, premi: null, mostraEsclusi: false,
  };

  /* ================= icone ================= */
  const IC = {
    quadro: '<rect x="3" y="3" width="7" height="9" rx="1.5"/><rect x="14" y="3" width="7" height="5" rx="1.5"/><rect x="14" y="12" width="7" height="9" rx="1.5"/><rect x="3" y="16" width="7" height="5" rx="1.5"/>',
    nuova: '<circle cx="12" cy="12" r="9"/><path d="M12 8v8M8 12h8"/>',
    personale: '<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20c.6-3.6 3.3-5.5 6.5-5.5s5.9 1.9 6.5 5.5"/><path d="M16 4.6a3.5 3.5 0 0 1 0 6.8M18 14.8c1.9.7 3.1 2.4 3.5 5.2"/>',
    servizi: '<path d="M8 6h13M8 12h13M8 18h13"/><circle cx="4" cy="6" r="1"/><circle cx="4" cy="12" r="1"/><circle cx="4" cy="18" r="1"/>',
    impostazioni: '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/>',
    sync: '<path d="M20 11a8 8 0 0 0-14.3-4.9L4 8M4 4v4h4"/><path d="M4 13a8 8 0 0 0 14.3 4.9L20 16M20 20v-4h-4"/>',
    back: '<path d="M15 5l-7 7 7 7"/>',
    award: '<circle cx="12" cy="9" r="5.5"/><path d="M8.5 13.5L7 21l5-2.5 5 2.5-1.5-7.5"/>',
    truck: '<path d="M2.5 6.5h11v9h-11zM13.5 9.5h4l3 3v3h-7"/><circle cx="6.5" cy="17.5" r="1.8"/><circle cx="17" cy="17.5" r="1.8"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    alert: '<path d="M12 3l9.5 17h-19z"/><path d="M12 10v4.5M12 17.5v.01"/>',
    share: '<path d="M12 3v12M7.5 7.5L12 3l4.5 4.5"/><path d="M5 12v7.5h14V12"/>',
    receive: '<path d="M12 3v12M7.5 10.5L12 15l4.5-4.5"/><path d="M5 12v7.5h14V12"/>',
    chev: '<path d="M9 5l7 7-7 7"/>', left: '<path d="M15 5l-7 7 7 7"/>', right: '<path d="M9 5l7 7-7 7"/>',
    up: '<path d="M6 15l6-6 6 6"/>', down: '<path d="M6 9l6 6 6-6"/>',
    undo: '<path d="M9 14L4 9l5-5"/><path d="M4 9h10.5a5.5 5.5 0 0 1 0 11H11"/>',
  };
  const icon = (n, cls) => '<svg class="i ' + (cls || '') + '" viewBox="0 0 24 24" aria-hidden="true">' + IC[n] + '</svg>';

  /* ================= utilità ================= */
  const $ = (s, el) => (el || document).querySelector(s);
  const $$ = (s, el) => Array.from((el || document).querySelectorAll(s));
  const esc = (s) => String(s === undefined || s === null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const num = (v) => { if (v === '' || v === null || v === undefined) return NaN; return parseFloat(String(v).replace(/\s/g, '').replace(',', '.')); };
  const N = (n, d) => C.fmtNum(n, d === undefined ? 1 : d);
  const dCls = (d) => (d < -0.049 ? 'behind' : d > 0.049 ? 'ahead' : '');
  const oggi = () => C.oggiISO();
  const L = (store) => C.list(S, store);
  const G = (store, id) => C.get(S, store, id);
  const GA = (store, id) => (S[store] || {})[id]; // anche eliminati (per i nomi)
  const nomeP = (p, conNome) => C.nomePersona(S, p, conNome);
  const nomeTipo = (id) => { const t = GA('tipiServizio', id); return t ? t.nome : 'Tipo eliminato'; };
  const tipiOrdinati = () => L('tipiServizio').sort((a, b) => (a.ordine || 0) - (b.ordine || 0));
  const isWide = () => window.matchMedia('(min-width: 900px)').matches;

  function toast(msg) {
    $$('.toast').forEach((x) => x.remove());
    const t = document.createElement('div');
    t.className = 'toast'; t.setAttribute('role', 'status'); t.textContent = msg;
    document.body.appendChild(t);
    setTimeout(() => t.remove(), 2600);
  }

  /* ================= IndexedDB ================= */
  function apriDB() {
    return new Promise((ok, ko) => {
      const r = indexedDB.open(DB_NOME, 1);
      r.onupgradeneeded = () => {
        const d = r.result;
        if (!d.objectStoreNames.contains('rec')) d.createObjectStore('rec', { keyPath: 'k' });
        if (!d.objectStoreNames.contains('meta')) d.createObjectStore('meta', { keyPath: 'k' });
        if (!d.objectStoreNames.contains('copie')) d.createObjectStore('copie', { keyPath: 'n', autoIncrement: true });
      };
      r.onsuccess = () => ok(r.result);
      r.onerror = () => ko(r.error);
    });
  }
  function tx(stores, mode, fn) {
    return new Promise((ok, ko) => {
      const t = db.transaction(stores, mode);
      let out;
      t.oncomplete = () => ok(out);
      t.onerror = () => ko(t.error);
      t.onabort = () => ko(t.error);
      out = fn(t);
    });
  }
  const tuttiDa = (t, store) => new Promise((ok) => { const r = t.objectStore(store).getAll(); r.onsuccess = () => ok(r.result); });
  async function caricaTutto() {
    let recs = [], metas = [];
    await tx(['rec', 'meta'], 'readonly', (t) => {
      tuttiDa(t, 'rec').then((x) => { recs = x; });
      tuttiDa(t, 'meta').then((x) => { metas = x; });
    });
    const D = {};
    C.STORES.forEach((s) => { D[s] = {}; });
    recs.forEach((x) => { if (D[x.s]) D[x.s][x.r.id] = x.r; });
    META = {};
    metas.forEach((m) => { META[m.k] = m.v; });
    return { D, vuoto: recs.length === 0 };
  }
  function scriviRec(lista) { // lista di [store, rec]
    return tx(['rec'], 'readwrite', (t) => {
      const os = t.objectStore('rec');
      lista.forEach(([s, r]) => os.put({ k: s + '|' + r.id, s, r }));
    });
  }
  function setMeta(k, v) { META[k] = v; return tx(['meta'], 'readwrite', (t) => t.objectStore('meta').put({ k, v })); }
  function salva(store, rec) {
    rec.updatedAt = Date.now();
    if (rec.deleted === undefined) rec.deleted = false;
    S[store][rec.id] = rec;
    return scriviRec([[store, rec]]).catch((e) => toast('Errore di salvataggio: ' + e.message));
  }
  function salvaMolti(lista) {
    const t = Date.now();
    lista.forEach(([s, r]) => { r.updatedAt = t; if (r.deleted === undefined) r.deleted = false; S[s][r.id] = r; });
    return scriviRec(lista).catch((e) => toast('Errore di salvataggio: ' + e.message));
  }
  function elimina(store, rec) { const r = Object.assign({}, rec, { deleted: true }); return salva(store, r); }

  function modificheDaInviare() {
    const da = META.lastExport || 0, ric = META.ricevuti || {};
    let n = 0;
    C.STORES.forEach((s) => Object.values(S[s]).forEach((r) => { if ((r.updatedAt || 0) > da && (r.updatedAt || 0) > 1 && ric[s + '|' + r.id] !== r.updatedAt) n++; }));
    return n;
  }

  /* ================= finestre dal basso ================= */
  let sheetActs = {};
  function apriSheet(o) {
    chiudiSheet();
    sheetActs = o.acts || {};
    const bg = document.createElement('div');
    bg.className = 'sheet-bg';
    bg.innerHTML = '<div class="sheet" role="dialog" aria-modal="true" aria-label="' + esc(o.titolo) + '"><div class="grab"></div><h2>' + esc(o.titolo) + '</h2>' +
      '<div class="sheet-body">' + o.corpo + '</div>' +
      (o.bottoni ? '<div class="actions">' + o.bottoni.map((b) => '<button type="button" class="btn ' + (b.cls || '') + '" data-act="' + b.act + '">' + esc(b.l) + '</button>').join('') + '</div>' : '') +
      '</div>';
    bg.addEventListener('mousedown', (e) => { if (e.target === bg) bg.dataset.down = '1'; });
    bg.addEventListener('click', (e) => { if (e.target === bg && bg.dataset.down === '1' && !o.fisso) chiudiSheet(); bg.dataset.down = ''; });
    bg.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !o.fisso) chiudiSheet(); });
    document.body.appendChild(bg);
    const f = bg.querySelector('input:not([type=hidden]):not([type=checkbox]), select, textarea, button');
    if (f && isWide()) f.focus();
    if (o.monta) o.monta(bg.querySelector('.sheet'));
    return bg.querySelector('.sheet');
  }
  function chiudiSheet() { $$('.sheet-bg').forEach((x) => x.remove()); sheetActs = {}; }
  function chiedi(titolo, testo, ok, pericolo, annulla) {
    return new Promise((res) => {
      apriSheet({
        titolo, corpo: '<p>' + testo + '</p>', fisso: true,
        bottoni: [{ l: annulla || 'Annulla', act: 'no' }, { l: ok || 'Conferma', act: 'si', cls: pericolo ? 'primary danger' : 'primary' }],
        acts: { si: () => { chiudiSheet(); res(true); }, no: () => { chiudiSheet(); res(false); } },
      });
    });
  }
  function avviso(titolo, testo) {
    apriSheet({ titolo, corpo: '<p>' + testo + '</p>', bottoni: [{ l: 'Ho capito', act: 'chiudi', cls: 'primary' }], acts: { chiudi: chiudiSheet } });
  }

  /* ================= moduli generici ================= */
  // campo: { k, l, t, o (opzioni [[v,l]]), ph, step }
  function campoHTML(f, v) {
    const id = 'f-' + f.k;
    const val = v === undefined || v === null ? '' : v;
    if (f.t === 'check') return '<label class="field check" for="' + id + '"><span>' + esc(f.l) + '</span><input id="' + id + '" name="' + f.k + '" type="checkbox"' + (val ? ' checked' : '') + '></label>';
    if (f.t === 'checks') {
      return '<div class="field col"><span>' + esc(f.l) + '</span><div class="checks">' + f.o.map(([ov, ol]) =>
        '<label class="check"><input type="checkbox" name="' + f.k + '" value="' + esc(ov) + '"' + ((val || []).includes(ov) ? ' checked' : '') + '>' + esc(ol) + '</label>').join('') +
        (f.o.length ? '' : '<span class="muted small">Nessuna voce</span>') + '</div></div>';
    }
    if (f.t === 'textarea') return '<label class="field col" for="' + id + '"><span>' + esc(f.l) + '</span><textarea id="' + id + '" name="' + f.k + '" placeholder="' + esc(f.ph || '') + '">' + esc(val) + '</textarea></label>';
    if (f.t === 'select') {
      return '<label class="field" for="' + id + '"><span>' + esc(f.l) + '</span><select id="' + id + '" name="' + f.k + '">' +
        f.o.map(([ov, ol]) => '<option value="' + esc(ov) + '"' + (String(ov) === String(val) ? ' selected' : '') + '>' + esc(ol) + '</option>').join('') + '</select></label>';
    }
    const tipo = { number: 'text', date: 'date', time: 'time', dt: 'datetime-local', text: 'text', password: 'password' }[f.t || 'text'];
    const extra = f.t === 'number' ? ' inputmode="decimal"' : '';
    const vv = f.t === 'number' && val !== '' ? String(val).replace('.', ',') : val;
    return '<label class="field" for="' + id + '"><span>' + esc(f.l) + '</span><input id="' + id + '" name="' + f.k + '" type="' + tipo + '"' + extra +
      ' value="' + esc(vv) + '" placeholder="' + esc(f.ph || '') + '"' + (f.t === 'password' ? ' autocomplete="new-password"' : '') + '></label>';
  }
  const moduloHTML = (campi, v) => '<div class="card tight">' + campi.map((f) => campoHTML(f, (v || {})[f.k])).join('') + '</div>';
  function leggi(root, campi) {
    const o = {};
    campi.forEach((f) => {
      if (f.t === 'checks') { o[f.k] = $$('input[name="' + f.k + '"]:checked', root).map((x) => x.value); return; }
      const el = $('[name="' + f.k + '"]', root);
      if (!el) return;
      if (f.t === 'check') o[f.k] = el.checked;
      else if (f.t === 'number') o[f.k] = num(el.value);
      else o[f.k] = el.value.trim();
    });
    return o;
  }
  const optGradi = (vuota) => (vuota ? [['', vuota]] : []).concat(C.gradiOrdinati(S).map((g) => [g.id, g.nome]));
  const optAbil = () => L('abilitazioni').sort((a, b) => (a.ordine || 0) - (b.ordine || 0)).map((a) => [a.id, a.nome]);
  const optGiorni = () => [1, 2, 3, 4, 5, 6, 0].map((g) => [g, C.GIORNI_LUNGHI[g]]);

  /* ================= navigazione ================= */
  const VISTE = [['quadro', 'Quadro', 'Quadro'], ['nuova', 'Nuova attività', 'Nuova'], ['personale', 'Personale', 'Personale'], ['servizi', 'Servizi', 'Servizi'], ['impostazioni', 'Impostazioni', 'Impost.']];
  function vai(view, sel) {
    state.view = view; state.sel = sel || null;
    if (view !== 'impostazioni') state.imp = null;
    render();
    const m = $('main'); if (m) m.scrollTop = 0;
    window.scrollTo(0, 0);
  }
  function syncHTML() {
    const n = modificheDaInviare();
    const u = META.lastSync ? 'Ultimo scambio ' + C.fmtData(C.isoDate(new Date(META.lastSync))) : 'Nessuno scambio ancora';
    return '<div class="sync">' + icon('sync') + '<span>' + u + '</span>' + (n ? '<span>· <span class="dot" aria-hidden="true"></span> ' + n + (n === 1 ? ' modifica' : ' modifiche') + ' da inviare</span>' : '<span>· tutto inviato</span>') + '</div>';
  }
  function render() {
    $('#side').innerHTML = '<div class="brand">TRASPARENZA</div>' + VISTE.map(([v, l]) =>
      '<button type="button" data-act="vai" data-v="' + v + '"' + (state.view === v ? ' aria-current="page"' : '') + '>' + icon(v) + l + '</button>').join('') +
      '<div class="side-foot">' + (META.lastSync ? 'Ultimo scambio<br>' + C.fmtData(C.isoDate(new Date(META.lastSync))) : 'Nessuno scambio ancora') +
      (modificheDaInviare() ? '<br>' + modificheDaInviare() + ' modifiche da inviare' : '') + '</div>';
    $('#tabbar').innerHTML = VISTE.map(([v, , l]) =>
      '<button type="button" data-act="vai" data-v="' + v + '"' + (state.view === v ? ' aria-current="page"' : '') + '>' + icon(v) + '<span>' + l + '</span></button>').join('');
    const m = $('main');
    const split = ['personale', 'servizi', 'impostazioni'].includes(state.view);
    m.className = split ? 'split' : '';
    m.innerHTML = ({ quadro: vQuadro, nuova: vNuova, personale: vPersonale, servizi: vServizi, impostazioni: vImpostazioni })[state.view]();
    document.title = 'TRASPARENZA · ' + VISTE.find((x) => x[0] === state.view)[1];
    if (state.view === 'nuova') aggiornaNuova();
  }

  /* ================= QUADRO ================= */
  function grafico(cont, persone, nw) {
    const righe = persone.slice().sort((a, b) => cont.stat[b.id].delta - cont.stat[a.id].delta);
    let mostra = righe, nascosti = 0;
    if (righe.length > 16) { mostra = righe.slice(0, 8).concat([null], righe.slice(-8)); nascosti = righe.length - 16; }
    const max = Math.max(1, ...righe.map((p) => Math.abs(cont.stat[p.id].delta)));
    return mostra.map((p) => {
      if (!p) return '<div class="chart-row"><div class="n muted small">… altri ' + nascosti + '</div></div>';
      const d = cont.stat[p.id].delta, w = Math.abs(d) / max * 100;
      const col = d < 0 ? 'var(--behind)' : 'var(--ahead)';
      const bar = '<div class="b" style="width:' + w.toFixed(1) + '%;background:' + col + '"></div>';
      return '<div class="chart-row"><div class="n" title="' + esc(nomeP(p, true)) + '">' + esc(p.cognome + ' ' + (p.nome || '').charAt(0) + '.') + '</div>' +
        '<div class="bars"><div class="h l">' + (d < 0 ? bar : '') + '</div><div class="h">' + (d >= 0 ? bar : '') + '</div><div class="axis"></div></div>' +
        '<div class="v ' + dCls(d) + '">' + C.fmtDelta(d) + '</div></div>';
    }).join('') + '<div class="chart-legend"><div class="sp1"></div><div class="m"><span>indietro</span><span>media ' + N(cont.media) + '</span><span>avanti</span></div><div class="sp2"></div></div>';
  }
  function premiHTML() {
    const pr = C.imp(S, 'premi');
    const now = new Date();
    if (!state.premi) state.premi = { anno: now.getFullYear(), mese: now.getMonth() };
    const { anno, mese } = state.premi;
    const m = C.premi(S, anno, mese), a = C.premi(S, anno, null);
    const riga = (ic, cosa, x, unita) => '<div class="row">' +
      '<div style="width:36px;height:36px;border-radius:10px;background:var(--chip);color:var(--accent);display:flex;align-items:center;justify-content:center">' + icon(ic) + '</div>' +
      '<div class="grow"><div class="s" style="margin:0">' + esc(cosa) + '</div><div class="t">' + (x ? esc(nomeP(x.persona)) + (x.pari > 1 ? ' <span class="tag grey">a pari merito con altri ' + (x.pari - 1) + '</span>' : '') : '<span class="muted">nessuno</span>') + '</div></div>' +
      '<div class="r t">' + (x ? N(x.valore, unita === 'km' ? 0 : 1) + ' ' + unita : '') + '</div></div>';
    return '<div class="card"><div style="display:flex;align-items:center;justify-content:space-between"><p class="label" style="margin:0">Premi</p>' +
      '<div style="display:flex;align-items:center"><button class="iconbtn" data-act="premi" data-d="-1" aria-label="Mese precedente">' + icon('left') + '</button>' +
      '<span class="small" style="min-width:110px;text-align:center">' + C.MESI[mese] + ' ' + anno + '</span>' +
      '<button class="iconbtn" data-act="premi" data-d="1" aria-label="Mese successivo">' + icon('right') + '</button></div></div>' +
      riga('truck', pr.nomeKm + ' del mese', m.km, 'km') + riga('award', pr.nomePunti + ' del mese', m.punti, 'punti') +
      riga('truck', pr.nomeKm + ' dell\'anno ' + anno, a.km, 'km') + riga('award', pr.nomePunti + ' dell\'anno ' + anno, a.punti, 'punti') +
      (pr.premioMese ? '<p class="calc" style="margin:8px 0 0">Premio del mese: ' + esc(pr.premioMese) + (pr.premioAnno ? ' · dell\'anno: ' + esc(pr.premioAnno) : '') + '</p>' : '') + '</div>';
  }
  function avvisiHTML() {
    const out = [];
    const persone = L('persone');
    const giorni = META.lastExport ? Math.floor((Date.now() - META.lastExport) / GIORNO_MS) : null;
    if (persone.length && (giorni === null || giorni > 7)) {
      out.push('<div class="alert" role="alert">' + icon('alert') + '<div class="grow"><b>' + (giorni === null ? 'Non hai ancora salvato un archivio.' : 'Non salvi l\'archivio da ' + giorni + ' giorni.') +
        '</b> I dati sono solo su questo dispositivo: invia l\'archivio su iCloud Drive o all\'altro dispositivo.</div><button class="btn small" data-act="invia">Invia archivio</button></div>');
    }
    const now = new Date();
    const rit = C.ritardiDelMese(S, now.getFullYear(), now.getMonth());
    const soglia = C.imp(S, 'ritardi').soglia || 3;
    Object.keys(rit).filter((id) => rit[id] > soglia).forEach((id) => {
      const p = G('persone', id);
      if (p) out.push('<div class="alert">' + icon('alert') + '<div class="grow"><b>' + esc(nomeP(p)) + '</b>: ' + rit[id] + ' tra ritardi e uscite anticipate a ' + C.MESI[now.getMonth()] + ' (soglia ' + soglia + ').</div><button class="btn small" data-act="apriPersona" data-id="' + id + '">Apri</button></div>');
    });
    return out.join('');
  }
  function vQuadro() {
    const per = C.periodo(S);
    const head = '<div class="head head-band"><h1>Quadro</h1><div class="sub">Equità della compagnia · periodo dal ' + C.fmtData(per.inizio) + '</div>' + syncHTML() + '</div>';
    const persone = L('persone').filter((p) => p.inForza !== false);
    if (!persone.length) {
      return head + '<div class="stack">' + avvisiHTML() + '<div class="card"><div class="empty"><h3>Benvenuto in TRASPARENZA</h3><p>Per iniziare:</p>' +
        '<ol style="text-align:left;display:inline-block;margin:0 0 14px;padding-left:20px;line-height:1.7"><li>controlla gradi e tipi di servizio nelle Impostazioni;</li><li>scegli da quando parte il conteggio;</li><li>inserisci il personale, anche incollandolo da Excel.</li></ol>' +
        '<div class="btns" style="justify-content:center"><button class="btn primary" data-act="incolla">Incolla da Excel</button><button class="btn" data-act="nuovaPersona">Aggiungi una persona</button><button class="btn" data-act="ricevi">Ricevi archivio</button></div></div></div>' +
        '<div class="alert">' + icon('alert') + '<div class="grow"><b>Importante:</b> i dati restano solo su questo dispositivo. Se elimini l\'app dalla schermata Home perdi i dati non salvati nell\'archivio.</div></div></div>';
    }
    const cont = C.contabilita(S);
    const servPer = L('servizi').filter((s) => s.inizio.slice(0, 10) >= per.inizio);
    const km = servPer.reduce((a, s) => a + (Number(s.km) || 0) * (s.persone || []).length, 0);
    const nuovi = persone.filter((p) => C.etichette(S, p).some((e) => e.tipo === 'nuovo')).length;
    const kpi = (l, v, u, s) => '<div class="card"><p class="label">' + l + '</p><div class="mid">' + v + (u ? '<span class="u" style="font-size:14px;font-weight:500;color:var(--muted);margin-left:6px">' + u + '</span>' : '') + '</div><div class="small muted" style="margin-top:6px">' + s + '</div></div>';
    const indietro = persone.filter((p) => cont.stat[p.id].delta < -0.049).sort((a, b) => cont.stat[a.id].delta - cont.stat[b.id].delta).slice(0, 5);
    const avanti = persone.filter((p) => cont.stat[p.id].delta > 0.049).sort((a, b) => cont.stat[b.id].delta - cont.stat[a.id].delta).slice(0, 5);
    const lista = (titolo, arr) => '<div class="card tight"><p class="label" style="margin-top:4px">' + titolo + '</p>' + (arr.length ? '' : '<p class="muted small">Nessuno: tutti sono in media.</p>') + arr.map((p) => {
      const st = cont.stat[p.id];
      return '<button class="row" data-act="apriPersona" data-id="' + p.id + '"><div class="grow"><div class="t" style="font-weight:500">' + esc(nomeP(p)) + '</div></div>' +
        '<div class="r"><span class="muted">' + N(st.punti) + '</span>&nbsp;&nbsp;<b class="' + dCls(st.delta) + '">' + C.fmtDelta(st.delta) + '</b></div></button>';
    }).join('') + '</div>';
    const prossime = L('servizi').filter((s) => s.inizio.slice(0, 10) >= oggi()).sort((a, b) => (a.inizio < b.inizio ? -1 : 1)).slice(0, 6);
    const prossHTML = '<div class="card"><p class="label">Prossime attività</p>' + (prossime.length ? '<div class="grid-auto" style="display:grid;grid-template-columns:repeat(auto-fill,minmax(220px,1fr));gap:10px">' + prossime.map((s) =>
      '<button class="list-item" style="background:var(--card2);flex-direction:column;align-items:flex-start;gap:2px" data-act="apriServizio" data-id="' + s.id + '"><span class="s">' + C.fmtGiorno(s.inizio) + '</span><span class="t">' + esc(nomeTipo(s.tipoId)) + (s.destinazione ? ' · ' + esc(s.destinazione) : '') + '</span>' +
      '<span class="s" style="white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:100%">' + esc((s.persone || []).map((id) => { const p = GA('persone', id); return p ? p.cognome : '?'; }).join(', ')) + '</span></button>').join('') + '</div>'
      : '<p class="muted small" style="margin:0">Nessuna attività registrata con data da oggi in poi.</p>') + '</div>';
    return head + '<div class="stack">' + avvisiHTML() +
      '<div class="kpis">' + kpi('Media', N(cont.media), 'punti', 'dal ' + C.fmtData(per.inizio)) + kpi('In forza', N(persone.length, 0), '', nuovi ? nuovi + (nuovi === 1 ? ' nuovo' : ' nuovi') + ' negli ultimi 6 mesi' : 'persone') +
      kpi('Servizi', N(servPer.length, 0), '', 'nel periodo') + kpi('Km in comandata', N(km, 0), '', 'nel periodo, sommati per persona') + '</div>' +
      '<div class="grid2"><div class="card"><p class="label">Distanza dalla media</p>' + grafico(cont, persone) + '</div>' +
      '<div class="stack">' + lista('Più indietro', indietro) + lista('Più avanti', avanti) + '</div></div>' +
      '<div class="grid2">' + premiHTML() + prossHTML + '</div></div>';
  }

  /* ================= campi di un'attività ================= */
  function prossimoGiorno(g) { // prossima data con giorno della settimana g (oggi compreso)
    const d = new Date(); let n = 0;
    while (d.getDay() !== g && n < 7) { d.setDate(d.getDate() + 1); n++; }
    return C.isoDate(d);
  }
  function valoriIniziali(tipo) {
    const o = oggi();
    const v = { tipoId: tipo.id, numero: 1, km: '', mezzo: 'normale', notti: '', puntiManuali: '', descrizione: '', destinazione: '', note: '', extraAbilitazione: '' };
    if (tipo.formato === 'turni') v.inizio = tipo.giornoTipico !== undefined && tipo.giornoTipico !== '' ? prossimoGiorno(Number(tipo.giornoTipico)) : o;
    else if (tipo.formato === 'comandata') { v.inizio = o + 'T08:00'; v.fine = o + 'T18:00'; }
    else if (tipo.formato === 'orario') { v.inizio = o + 'T16:30'; v.fine = o + 'T19:30'; }
    else { v.inizio = o; v.fine = o; }
    return v;
  }
  function campiAttivita(v, tipo, conNumero) {
    const f = tipo.formato;
    const c = [];
    const mezzi = (C.imp(S, 'mezzi').elenco || []).map((m) => [m.id, m.nome + (m.molt !== 1 ? ' (km x' + C.fmtNumSmart(m.molt) + ')' : '')]);
    if (f === 'turni') c.push(campoHTML({ k: 'dInizio', l: 'Monta il', t: 'date' }, v.inizio.slice(0, 10)));
    if (f === 'giornaliero' || f === 'blocco') {
      c.push(campoHTML({ k: 'dInizio', l: 'Dal', t: 'date' }, v.inizio.slice(0, 10)));
      c.push(campoHTML({ k: 'dFine', l: 'Al', t: 'date' }, (v.fine || v.inizio).slice(0, 10)));
    }
    if (f === 'comandata' || f === 'orario') {
      c.push(campoHTML({ k: 'dtInizio', l: f === 'comandata' ? 'Partenza' : 'Inizio', t: 'dt' }, v.inizio.length > 10 ? v.inizio : v.inizio + 'T08:00'));
      c.push(campoHTML({ k: 'dtFine', l: f === 'comandata' ? 'Rientro' : 'Fine', t: 'dt' }, (v.fine || v.inizio).length > 10 ? (v.fine || v.inizio) : (v.fine || v.inizio) + 'T18:00'));
    }
    if (f === 'comandata') {
      c.push(campoHTML({ k: 'destinazione', l: 'Destinazione', ph: 'facoltativa' }, v.destinazione));
      c.push(campoHTML({ k: 'km', l: 'Chilometri', t: 'number', ph: '0' }, v.km));
      c.push(campoHTML({ k: 'mezzo', l: 'Mezzo', t: 'select', o: mezzi }, v.mezzo));
      c.push(campoHTML({ k: 'notti', l: 'Notti fuori', t: 'number', ph: 'automatico' }, v.notti));
    }
    if (f === 'manuale') {
      c.push(campoHTML({ k: 'dInizio', l: 'Data', t: 'date' }, v.inizio.slice(0, 10)));
      c.push(campoHTML({ k: 'descrizione', l: 'Attività', ph: 'es. pulizia magazzino' }, v.descrizione));
      c.push(campoHTML({ k: 'punti', l: 'Punti', t: 'number', ph: '0' }, v.puntiManuali));
    }
    if (conNumero) c.push(campoHTML({ k: 'numero', l: 'Persone che servono', t: 'number' }, v.numero));
    return c.join('');
  }
  function leggiAttivita(root, tipo, base) {
    const v = Object.assign({}, base || {});
    const val = (k) => { const el = $('[name="' + k + '"]', root); return el ? el.value : undefined; };
    const f = tipo.formato;
    if (f === 'turni') { v.inizio = val('dInizio'); v.fine = ''; }
    if (f === 'giornaliero' || f === 'blocco') { v.inizio = val('dInizio'); v.fine = val('dFine') || v.inizio; }
    if (f === 'comandata' || f === 'orario') { v.inizio = (val('dtInizio') || '').slice(0, 16); v.fine = (val('dtFine') || '').slice(0, 16); }
    if (f === 'comandata') {
      v.destinazione = (val('destinazione') || '').trim();
      v.km = num(val('km')); if (isNaN(v.km)) v.km = 0;
      v.mezzo = val('mezzo'); const nt = num(val('notti')); v.notti = isNaN(nt) ? '' : nt;
    }
    if (f === 'manuale') { v.inizio = val('dInizio'); v.fine = ''; v.descrizione = (val('descrizione') || '').trim(); const p = num(val('punti')); v.puntiManuali = isNaN(p) ? '' : p; }
    if (val('numero') !== undefined) { const n = parseInt(val('numero'), 10); v.numero = n > 0 ? n : 1; }
    return v;
  }
  function erroreAttivita(v, tipo) {
    if (!v.inizio) return 'Manca la data.';
    if ((tipo.formato === 'comandata' || tipo.formato === 'orario') && (!v.fine || v.fine <= v.inizio)) return 'L\'ora di fine deve essere dopo quella di inizio.';
    if ((tipo.formato === 'giornaliero' || tipo.formato === 'blocco') && v.fine && v.fine < v.inizio) return 'La data "Al" deve essere uguale o dopo la data "Dal".';
    if (tipo.formato === 'manuale' && (v.puntiManuali === '' || isNaN(v.puntiManuali))) return 'Scrivi quanti punti vale l\'attività.';
    return null;
  }

  /* ================= NUOVA ATTIVITÀ ================= */
  function vNuova() {
    const tipi = tipiOrdinati();
    if (!tipi.length) return '<div class="head"><h1>Nuova attività</h1></div><div class="card empty">Non ci sono tipi di servizio. Aggiungili nelle Impostazioni.</div>';
    if (!state.nuova || !G('tipiServizio', state.nuova.tipoId)) state.nuova = Object.assign(valoriIniziali(tipi[0]), { selez: [], manuali: {}, toccata: false });
    const v = state.nuova, tipo = G('tipiServizio', v.tipoId);
    const form = '<div class="stack" id="nuova-form">' +
      '<div class="card"><p class="label">Tipo</p><div class="chips">' + tipi.map((t) => '<button type="button" class="chip" data-act="nuovaTipo" data-id="' + t.id + '" aria-pressed="' + (t.id === v.tipoId) + '">' + esc(t.nome) + '</button>').join('') + '</div></div>' +
      '<div class="card tight">' + campiAttivita(v, tipo, true) + campoHTML({ k: 'note', l: 'Note', ph: 'facoltative' }, v.note) + '</div>' +
      '<div class="card" id="nuova-valore"></div></div>';
    return '<div class="head"><h1>Nuova attività</h1><div class="sub">Chi tocca, e perché</div></div>' +
      '<div class="nuova-cols">' + form + '<div class="stack"><div class="card tight" id="nuova-proposti"></div>' +
      '<div class="btns"><button class="btn" data-act="scegliAltro">Scegli un altro</button><button class="btn primary" style="flex:1" data-act="confermaNuova" id="btn-conferma">Conferma</button></div></div></div>';
  }
  function aggiornaNuova() {
    const v = state.nuova, tipo = G('tipiServizio', v.tipoId);
    if (!tipo) return;
    const err = erroreAttivita(v, tipo);
    const valEl = $('#nuova-valore'), propEl = $('#nuova-proposti');
    if (!valEl) return;
    if (err) { valEl.innerHTML = '<p class="label">Valore del servizio</p><p class="err" style="margin:0">' + esc(err) + '</p>'; propEl.innerHTML = ''; $('#btn-conferma').disabled = true; return; }
    const sug = C.suggerisci(S, v);
    state._sug = sug;
    valEl.innerHTML = '<p class="label">Valore del servizio</p>' + (tipo.contaPunti ? '<div class="mid">' + N(sug.calcolo.punti) + '<span class="small muted" style="margin-left:6px;font-weight:500">punti a persona</span></div>' : '<div class="t">Senza punti</div>') +
      '<p class="calc" style="margin:8px 0 0">' + esc(sug.calcolo.spiegazione) + '</p>';
    if (!v.toccata) v.selez = sug.proposti.slice(0, v.numero).map((x) => x.persona.id);
    const manuali = Object.keys(v.manuali);
    const righe = sug.proposti.map((x, i) => rigaProposta(x, i + 1, sug, v));
    manuali.forEach((id) => {
      if (sug.proposti.some((x) => x.persona.id === id)) return;
      const p = G('persone', id); if (!p) return;
      const ex = sug.esclusi.find((e) => e.persona.id === id);
      righe.unshift('<label class="pick"><span class="pos">—</span><span class="grow"><span class="t">' + esc(nomeP(p)) + '</span><span class="s" style="display:block">Scelto da te: ' + esc(v.manuali[id]) +
        (ex ? ' · <span class="behind">' + esc(ex.motivo) + (ex.dettaglio ? ' (' + esc(ex.dettaglio) + ')' : '') + '</span>' : '') + '</span></span>' +
        '<input type="checkbox" data-pick="' + id + '"' + (v.selez.includes(id) ? ' checked' : '') + '><span class="mark"></span></label>');
    });
    const cnt = sug.conteggio, ks = Object.keys(cnt);
    const nEsc = sug.esclusi.length;
    propEl.innerHTML = '<div style="display:flex;justify-content:space-between;align-items:flex-end;gap:10px;padding-top:4px"><div><p class="label" style="margin:0">Proposti</p><div class="small muted">' +
      (sug.perConteggio ? 'In ordine: chi ne ha fatti meno; a parità, chi lo ha fatto da più tempo' : 'In ordine: chi ha meno punti; a parità, chi lo ha fatto da più tempo') + '</div></div>' +
      '<div class="small muted" style="white-space:nowrap">' + v.selez.length + ' scelti su ' + v.numero + '</div></div>' +
      (righe.length ? righe.join('') : '<p class="muted" style="padding:12px 0">Nessuno disponibile con i requisiti richiesti.</p>') +
      (nEsc ? '<div class="small muted" style="padding:10px 0;border-top:1px solid var(--line)">Esclusi ' + nEsc + ': ' + ks.map((k) => cnt[k] + ' ' + k).join(' · ') +
        ' <button class="btn small" style="margin-left:6px" data-act="toggleEsclusi">' + (state.mostraEsclusi ? 'Nascondi' : 'Mostra') + '</button></div>' : '') +
      (state.mostraEsclusi ? sug.esclusi.map((e) => '<div class="row" style="min-height:40px"><div class="grow"><div style="font-weight:500">' + esc(nomeP(e.persona)) + '</div><div class="s">' + esc(e.motivo) + (e.dettaglio ? ' · ' + esc(e.dettaglio) : '') + '</div></div></div>').join('') : '');
    const b = $('#btn-conferma');
    b.disabled = !v.selez.length;
    b.textContent = 'Conferma ' + v.selez.length + (v.selez.length === 1 ? ' persona' : ' persone');
  }
  function rigaProposta(x, i, sug, v) {
    const p = x.persona;
    const et = x.etichette.filter((e) => e.tipo !== 'uscito').map((e) => ' <span class="tag">' + esc(e.testo) + '</span>').join('');
    const ultima = x.ultima ? C.fmtData(x.ultima) : 'mai';
    const info = sug.perConteggio
      ? 'fatto ' + x.conteggioTipo + (x.conteggioTipo === 1 ? ' volta' : ' volte') + ' nel periodo · ultima: ' + ultima
      : N(x.punti) + ' punti · <span class="' + dCls(x.delta) + '">' + C.fmtDelta(x.delta) + ' dalla media</span> · ultima ' + esc(sug.tipo.nome.toLowerCase()) + ': ' + ultima;
    return '<label class="pick"><span class="pos">' + i + '</span><span class="grow"><span class="t">' + esc(nomeP(p)) + '</span>' + et +
      '<span class="s" style="display:block">' + info + '</span></span><input type="checkbox" data-pick="' + p.id + '"' + (v.selez.includes(p.id) ? ' checked' : '') + '><span class="mark"></span></label>';
  }
  function scegliAltro() {
    const v = state.nuova, sug = state._sug;
    if (!sug) return;
    const tutti = L('persone').filter((p) => p.inForza !== false && !v.selez.includes(p.id)).sort((a, b) => a.cognome.localeCompare(b.cognome));
    const opz = tutti.map((p) => {
      const ex = sug.esclusi.find((e) => e.persona.id === p.id);
      return [p.id, nomeP(p, true) + (ex ? ' — ' + ex.motivo : '')];
    });
    apriSheet({
      titolo: 'Scegli un\'altra persona',
      corpo: '<p class="small muted">La scelta finale è tua: scrivi il motivo, resterà registrato nel servizio.</p>' +
        moduloHTML([{ k: 'persona', l: 'Persona', t: 'select', o: [['', 'Scegli…']].concat(opz) }, { k: 'motivo', l: 'Motivo', t: 'textarea', ph: 'es. conosce il percorso' }]),
      bottoni: [{ l: 'Annulla', act: 'chiudi' }, { l: 'Aggiungi', act: 'ok', cls: 'primary' }],
      acts: {
        chiudi: chiudiSheet,
        ok: () => {
          const sh = $('.sheet'); const pid = $('[name=persona]', sh).value, mot = $('[name=motivo]', sh).value.trim();
          if (!pid) return toast('Scegli una persona.');
          if (!mot) return toast('Scrivi il motivo.');
          v.manuali[pid] = mot; v.selez.push(pid); v.toccata = true;
          chiudiSheet(); aggiornaNuova();
        },
      },
    });
  }
  async function confermaNuova() {
    const v = state.nuova, tipo = G('tipiServizio', v.tipoId), sug = state._sug;
    if (!v.selez.length) return;
    if (v.selez.length !== v.numero && !(await chiedi('Numero diverso', 'Servono ' + v.numero + ' persone e ne hai scelte ' + v.selez.length + '. Registro lo stesso?', 'Registra'))) return;
    const proposti = sug.proposti.map((x) => x.persona.id);
    const scelteManuali = [];
    v.selez.forEach((id) => {
      if (v.manuali[id]) scelteManuali.push({ personaId: id, motivo: v.manuali[id] });
      else if (!proposti.slice(0, v.numero).includes(id)) {
        const pos = proposti.indexOf(id) + 1;
        scelteManuali.push({ personaId: id, motivo: 'scelto tra i proposti (' + pos + '° in elenco)' });
      }
    });
    const s = { id: C.uid(), tipoId: v.tipoId, inizio: v.inizio, fine: v.fine || '', km: v.km || 0, mezzo: v.mezzo, notti: v.notti, destinazione: v.destinazione || '',
      puntiManuali: v.puntiManuali, descrizione: v.descrizione || '', note: v.note || '', persone: v.selez.slice(), sceltaManuale: scelteManuali, correzioni: {}, registratoIl: new Date().toISOString() };
    C.ricalcola(S, s);
    await salva('servizi', s);
    state.nuova = Object.assign(valoriIniziali(tipo), { selez: [], manuali: {}, toccata: false });
    toast(tipo.nome + ' registrata: ' + s.persone.length + (s.persone.length === 1 ? ' persona' : ' persone'));
    vai('servizi', s.id);
  }

  /* ================= PERSONALE ================= */
  function vPersonale() {
    const cont = C.contabilita(S);
    const f = state.pers;
    const q = f.q.toLowerCase();
    let persone = L('persone').filter((p) => (f.filtro === 'tutti' ? true : f.filtro === 'usciti' ? p.inForza === false : p.inForza !== false));
    if (q) persone = persone.filter((p) => (p.cognome + ' ' + p.nome + ' ' + (G('gradi', p.gradoId) || {}).nome + ' ' + (G('gradi', p.gradoId) || {}).sigla).toLowerCase().includes(q));
    const ordG = (p) => (G('gradi', p.gradoId) || { ordine: -1 }).ordine;
    persone.sort((a, b) => {
      if (f.ord === 'punti') return cont.stat[a.id].punti - cont.stat[b.id].punti;
      if (f.ord === 'grado' && ordG(a) !== ordG(b)) return ordG(b) - ordG(a);
      return (a.cognome + a.nome).localeCompare(b.cognome + b.nome);
    });
    const sel = state.sel && G('persone', state.sel) ? state.sel : null;
    const list = '<section class="col-list' + (sel ? ' has-detail' : '') + '">' +
      '<div class="head" style="margin-top:0"><h1>Personale</h1><div class="sub">' + L('persone').filter((p) => p.inForza !== false).length + ' in forza</div></div>' +
      '<div class="btns" style="margin-bottom:10px"><button class="btn small primary" data-act="nuovaPersona">' + icon('plus') + 'Persona</button><button class="btn small" data-act="incolla">Incolla da Excel</button></div>' +
      '<input class="search" type="search" placeholder="Cerca cognome, nome o grado" aria-label="Cerca" value="' + esc(f.q) + '" data-in="cercaPers">' +
      '<div class="toolbar" style="margin-top:10px"><label class="small">Ordina <select data-ch="ordPers"><option value="grado"' + (f.ord === 'grado' ? ' selected' : '') + '>per grado</option><option value="cognome"' + (f.ord === 'cognome' ? ' selected' : '') + '>per cognome</option><option value="punti"' + (f.ord === 'punti' ? ' selected' : '') + '>per punti</option></select></label>' +
      '<select data-ch="filtroPers" aria-label="Filtro"><option value="forza"' + (f.filtro === 'forza' ? ' selected' : '') + '>In forza</option><option value="usciti"' + (f.filtro === 'usciti' ? ' selected' : '') + '>Non più in forza</option><option value="tutti"' + (f.filtro === 'tutti' ? ' selected' : '') + '>Tutti</option></select></div>' +
      '<div id="plist">' + (persone.length ? persone.map((p) => {
        const st = cont.stat[p.id], g = G('gradi', p.gradoId);
        const et = C.etichette(S, p).filter((e) => e.tipo === 'nuovo' || e.tipo === 'rientrato');
        return '<button class="list-item" data-act="apriPersona" data-id="' + p.id + '"' + (p.id === sel ? ' aria-current="true"' : '') + '><span class="grow"><span class="t" style="display:block">' + esc(p.cognome + ' ' + p.nome) + '</span>' +
          '<span class="s">' + esc(g ? g.sigla : '') + (et.length ? ' · ' + esc(et[0].tipo === 'nuovo' ? 'Nuovo' : 'Rientrato') : '') + '</span></span>' +
          '<span class="r"><span style="display:block;font-weight:600">' + N(st.punti) + '</span><span class="d ' + dCls(st.delta) + '">' + C.fmtDelta(st.delta) + '</span></span></button>';
      }).join('') : '<p class="muted small" style="padding:12px">Nessuna persona.</p>') + '</div></section>';
    const det = '<section class="col-detail' + (sel ? ' has-detail' : '') + '">' + (sel ? schedaPersona(G('persone', sel), cont) : '<div class="detail-empty">Scegli una persona dall\'elenco</div>') + '</section>';
    return list + det;
  }
  function schedaPersona(p, cont) {
    const st = cont.stat[p.id];
    const g = G('gradi', p.gradoId);
    const ab = (p.abilitazioni || []).map((id) => (G('abilitazioni', id) || {}).nome).filter(Boolean);
    const settore = p.settoreId ? G('settori', p.settoreId) : null;
    const et = C.etichette(S, p);
    const tipi = tipiOrdinati();
    const cnt = tipi.map((t) => [t.nome, st.perTipo[t.id] || 0]).concat([['Km', N(st.km, 0)], ['Notti fuori', N(st.notti, 0)], ['Ore di servizio', N(st.ore, 0)]]);
    const assenze = L('assenze').filter((a) => a.personaId === p.id).sort((a, b) => (a.dal < b.dal ? 1 : -1));
    const per = C.periodo(S);
    const servizi = (state.pers.tutto ? L('servizi').filter((s) => (s.persone || []).includes(p.id)) : st.servizi).map((s) => ({ d: s.inizio, s }));
    const note = (state.pers.tutto ? L('note').filter((n) => n.personaId === p.id) : st.note).map((n) => ({ d: n.data, n }));
    const storico = servizi.concat(note).sort((a, b) => (a.d < b.d ? 1 : -1));
    const nTot = storico.length;
    const mostra = storico.slice(0, state.pers.lungo ? 1000 : 25);
    return '<button class="back phone-only" data-act="vai" data-v="personale">' + icon('back') + 'Personale</button>' +
      '<div class="head" style="margin-top:0"><h1>' + esc(p.cognome + ' ' + p.nome) + '</h1><div class="sub">' + esc([g ? g.nome : 'Grado mancante', p.reparto].filter(Boolean).join(' · ')) +
      (ab.length ? ' · ' + esc(ab.join(', ')) : '') + '</div>' +
      (settore ? '<div class="sub">Settore: ' + esc(settore.nome) + (p.settoreDal ? ' dal ' + C.fmtData(p.settoreDal) : '') + '</div>' : '') +
      (et.length ? '<div class="tags" style="margin-top:6px">' + et.map((e) => '<span class="tag' + (e.tipo === 'uscito' ? ' grey' : '') + '">' + esc(e.testo) + '</span>').join('') + '</div>' : '') + '</div>' +
      '<div class="btns" style="margin-bottom:14px"><button class="btn small" data-act="modPersona" data-id="' + p.id + '">Modifica</button><button class="btn small" data-act="nota" data-id="' + p.id + '" data-c="merito">Punti in più o in meno</button>' +
      '<button class="btn small" data-act="nota" data-id="' + p.id + '" data-c="ritardo">Ritardo</button><button class="btn small" data-act="nota" data-id="' + p.id + '" data-c="uscita">Uscita anticipata</button><button class="btn small" data-act="assenza" data-id="' + p.id + '">Assenza</button></div>' +
      '<div class="stack"><div class="grid3"><div class="card"><p class="label">Punti nel periodo</p><div class="big">' + N(st.punti) + '</div>' +
      (p.inForza !== false ? '<div class="small" style="margin-top:8px"><b class="' + dCls(st.delta) + '" style="font-size:17px">' + C.fmtDelta(st.delta) + '</b> <span class="muted">dalla media · ' + st.posizione + '° su ' + cont.inForza + '</span></div>' : '') +
      '<p class="calc" style="margin:8px 0 0">Servizi ' + N(st.puntiServizi) + ' · punti in più o in meno ' + N(st.puntiNote) + (st.credito ? ' · credito settore ' + N(st.credito) + ' (' + N(st.creditoInfo.settimane) + ' settimane × ' + C.fmtNumSmart(settore.creditoSettimanale) + ')' : '') +
      ' · dal ' + C.fmtData(per.inizio) + '</p></div>' +
      '<div class="card"><div class="counters">' + cnt.map(([k, v]) => '<div><div class="v">' + v + '</div><div class="k">' + esc(k) + '</div></div>').join('') + '</div>' +
      (st.ultimo ? '<p class="calc" style="margin:12px 0 0">Ultimo servizio: ' + esc(nomeTipo(st.ultimo.tipoId)) + ' del ' + C.fmtData(st.ultimo.inizio) + '</p>' : '') + '</div></div>' +
      '<div class="grid2"><div class="card tight"><div style="display:flex;justify-content:space-between;align-items:center"><p class="label" style="margin:4px 0">Storico</p>' +
      '<label class="small check" style="min-height:36px"><input type="checkbox" data-ch="storicoTutto"' + (state.pers.tutto ? ' checked' : '') + '>anche periodi precedenti</label></div>' +
      (mostra.length ? mostra.map((x) => x.s ? rigaServizioPersona(x.s, p.id) : rigaNota(x.n)).join('') : '<p class="muted small">Nessun servizio nel periodo.</p>') +
      (nTot > mostra.length ? '<button class="btn small" data-act="storicoLungo">Mostra tutti (' + nTot + ')</button>' : '') + '</div>' +
      '<div class="card tight"><div style="display:flex;justify-content:space-between;align-items:center"><p class="label" style="margin:4px 0">Assenze</p><button class="iconbtn" data-act="assenza" data-id="' + p.id + '" aria-label="Aggiungi assenza">' + icon('plus') + '</button></div>' +
      (assenze.length ? assenze.map((a) => '<button class="row" data-act="modAssenza" data-id="' + a.id + '"><div class="grow"><div class="t">' + esc((G('tipiAssenza', a.tipoId) || { nome: 'Assenza' }).nome) + '</div><div class="s">' + C.fmtData(a.dal) + ' – ' + C.fmtData(a.al) + ' · ' + (C.giorniTra(a.dal, a.al) + 1) + ' giorni' + (a.note ? ' · ' + esc(a.note) : '') + '</div></div></button>').join('') : '<p class="muted small">Nessuna assenza registrata.</p>') +
      (p.note ? '<p class="label" style="margin-top:14px">Note</p><p class="small" style="white-space:pre-line">' + esc(p.note) + '</p>' : '') + '</div></div></div>';
  }
  function rigaServizioPersona(s, pid) {
    const pt = C.puntiServizioPersona(s, pid);
    const corr = s.correzioni && s.correzioni[pid];
    return '<button class="row" data-act="apriServizio" data-id="' + s.id + '" style="align-items:flex-start"><div class="small muted num" style="width:84px;padding-top:2px">' + C.fmtData(s.inizio) + '</div>' +
      '<div class="grow"><div class="t" style="font-size:15px">' + esc(nomeTipo(s.tipoId)) + (s.destinazione ? ' · ' + esc(s.destinazione) : '') + (s.descrizione ? ' · ' + esc(s.descrizione) : '') + '</div>' +
      '<div class="s">' + esc(s.spiegazione || '') + '</div>' + (corr ? '<div class="s"><b>Corretto a mano</b> da ' + N(s.punti) + ' a ' + N(pt) + ': ' + esc(corr.motivo) + '</div>' : '') + '</div>' +
      '<div class="r t" style="font-size:15px">' + N(pt) + '</div></button>';
  }
  const CAT = { merito: 'Punti in più', demerito: 'Punti in meno', ritardo: 'Ritardo', uscita: 'Uscita anticipata' };
  function rigaNota(n) {
    const v = Number(n.punti) || 0;
    return '<button class="row" data-act="modNota" data-id="' + n.id + '" style="align-items:flex-start"><div class="small muted num" style="width:84px;padding-top:2px">' + C.fmtData(n.data) + '</div>' +
      '<div class="grow"><div class="t" style="font-size:15px">' + esc(CAT[n.categoria] || 'Nota') + '</div><div class="s">' + esc(n.motivo || '') + '</div></div>' +
      '<div class="r t ' + (v < 0 ? 'behind' : '') + '" style="font-size:15px">' + (v > 0 ? '+' : '') + N(v) + '</div></button>';
  }
  function campiPersona() {
    return [{ k: 'gradoId', l: 'Grado', t: 'select', o: optGradi('Scegli…') }, { k: 'cognome', l: 'Cognome' }, { k: 'nome', l: 'Nome' },
      { k: 'reparto', l: 'Reparto o plotone', ph: 'facoltativo' }, { k: 'abilitazioni', l: 'Patenti e abilitazioni', t: 'checks', o: optAbil() },
      { k: 'settoreId', l: 'Settore particolare', t: 'select', o: [['', 'Nessuno']].concat(L('settori').map((s) => [s.id, s.nome + ' (credito ' + C.fmtNumSmart(s.creditoSettimanale) + '/sett.)'])) },
      { k: 'settoreDal', l: 'Nel settore dal', t: 'date' }, { k: 'dataArrivo', l: 'Arrivato in compagnia il', t: 'date' },
      { k: 'note', l: 'Note', t: 'textarea' }, { k: 'inForza', l: 'In forza', t: 'check' }, { k: 'dataUscita', l: 'Non più in forza dal', t: 'date' }];
  }
  function formPersona(p) {
    const nuovo = !p;
    const v = p || { inForza: true, abilitazioni: [] };
    const campi = campiPersona();
    apriSheet({
      titolo: nuovo ? 'Nuova persona' : 'Modifica ' + v.cognome,
      corpo: moduloHTML(campi, v) + '<p class="calc">"Arrivato in compagnia il" fa comparire l\'etichetta <b>Nuovo</b> per 6 mesi. Chi lascia la compagnia non si cancella: togli "In forza" e il suo storico resta.</p>',
      bottoni: (nuovo ? [] : [{ l: 'Elimina', act: 'del', cls: 'danger' }]).concat([{ l: 'Annulla', act: 'chiudi' }, { l: 'Salva', act: 'ok', cls: 'primary' }]),
      acts: {
        chiudi: chiudiSheet,
        ok: async () => {
          const o = leggi($('.sheet'), campi);
          if (!o.gradoId) return toast('Scegli il grado.');
          if (!o.cognome || !o.nome) return toast('Scrivi cognome e nome.');
          const dup = L('persone').find((x) => x.id !== v.id && x.cognome.toLowerCase() === o.cognome.toLowerCase() && x.nome.toLowerCase() === o.nome.toLowerCase());
          if (dup && !(await chiedi('Possibile doppione', 'C\'è già ' + esc(nomeP(dup, true)) + '. Salvo lo stesso?', 'Salva'))) return formPersona(p);
          if (o.inForza) o.dataUscita = ''; else if (!o.dataUscita) o.dataUscita = oggi();
          const rec = Object.assign({}, v, o, { id: v.id || C.uid() });
          await salva('persone', rec);
          chiudiSheet(); toast('Salvato');
          vai('personale', rec.id);
        },
        del: async () => {
          const usato = L('servizi').some((s) => (s.persone || []).includes(v.id)) || L('note').some((n) => n.personaId === v.id);
          if (usato) { chiudiSheet(); return avviso('Non si può eliminare', 'Questa persona ha già dei servizi registrati. Per chi lascia la compagnia togli la spunta "In forza": lo storico resta.'); }
          if (!(await chiedi('Eliminare ' + esc(v.cognome) + '?', 'Usa questa funzione solo per correggere un inserimento sbagliato.', 'Elimina', true))) return;
          await elimina('persone', v);
          L('assenze').filter((a) => a.personaId === v.id).forEach((a) => elimina('assenze', a));
          toast('Eliminato'); vai('personale');
        },
      },
    });
  }
  function formNota(personaId, cat, nota) {
    const rit = C.imp(S, 'ritardi');
    const v = nota || { categoria: cat, data: oggi(), punti: cat === 'ritardo' ? rit.puntiRitardo : cat === 'uscita' ? rit.puntiUscita : '' };
    const campi = [{ k: 'categoria', l: 'Tipo', t: 'select', o: Object.keys(CAT).map((k) => [k, CAT[k]]) }, { k: 'data', l: 'Data', t: 'date' },
      { k: 'punti', l: 'Punti (con il meno per togliere)', t: 'number', ph: 'es. 2 oppure -1' }, { k: 'motivo', l: 'Motivo', t: 'textarea', ph: 'es. ingresso alle 08:25' }];
    const p = G('persone', personaId || v.personaId);
    apriSheet({
      titolo: (nota ? 'Modifica: ' : '') + (CAT[v.categoria] || 'Nota') + ' · ' + (p ? p.cognome : ''),
      corpo: moduloHTML(campi, v) + '<p class="calc">I punti in più o in meno restano sempre visibili nello storico, con il motivo.</p>',
      bottoni: (nota ? [{ l: 'Elimina', act: 'del', cls: 'danger' }] : []).concat([{ l: 'Annulla', act: 'chiudi' }, { l: 'Salva', act: 'ok', cls: 'primary' }]),
      monta: (sh) => {
        $('[name=categoria]', sh).addEventListener('change', (e) => {
          const c = e.target.value, inp = $('[name=punti]', sh);
          if (c === 'ritardo') inp.value = String(rit.puntiRitardo).replace('.', ',');
          if (c === 'uscita') inp.value = String(rit.puntiUscita).replace('.', ',');
        });
      },
      acts: {
        chiudi: chiudiSheet,
        ok: async () => {
          const o = leggi($('.sheet'), campi);
          if (isNaN(o.punti)) o.punti = 0;
          if (o.categoria === 'demerito' || o.categoria === 'ritardo' || o.categoria === 'uscita') o.punti = -Math.abs(o.punti);
          if (o.categoria === 'merito' && o.punti < 0) o.categoria = 'demerito';
          if (!o.motivo) return toast('Scrivi il motivo.');
          if (!o.data) return toast('Manca la data.');
          await salva('note', Object.assign({}, v, o, { id: v.id || C.uid(), personaId: p.id }));
          chiudiSheet(); toast('Salvato'); render();
        },
        del: async () => { await elimina('note', v); chiudiSheet(); toast('Eliminato'); render(); },
      },
    });
  }
  function formAssenza(personaId, a) {
    const v = a || { personaId, tipoId: (L('tipiAssenza')[0] || {}).id, dal: oggi(), al: oggi() };
    const campi = [{ k: 'tipoId', l: 'Tipo', t: 'select', o: L('tipiAssenza').sort((x, y) => (x.ordine || 0) - (y.ordine || 0)).map((t) => [t.id, t.nome]) },
      { k: 'dal', l: 'Dal', t: 'date' }, { k: 'al', l: 'Al (compreso)', t: 'date' }, { k: 'note', l: 'Note', ph: 'facoltative' }];
    const p = G('persone', v.personaId);
    apriSheet({
      titolo: (a ? 'Modifica assenza' : 'Nuova assenza') + ' · ' + (p ? p.cognome : ''),
      corpo: moduloHTML(campi, v) + '<p class="calc">In questi giorni la persona non viene proposta.</p>',
      bottoni: (a ? [{ l: 'Elimina', act: 'del', cls: 'danger' }] : []).concat([{ l: 'Annulla', act: 'chiudi' }, { l: 'Salva', act: 'ok', cls: 'primary' }]),
      acts: {
        chiudi: chiudiSheet,
        ok: async () => {
          const o = leggi($('.sheet'), campi);
          if (!o.dal || !o.al) return toast('Scrivi le date.');
          if (o.al < o.dal) return toast('La data di fine è prima di quella di inizio.');
          await salva('assenze', Object.assign({}, v, o, { id: v.id || C.uid() }));
          chiudiSheet(); toast('Salvato'); render();
        },
        del: async () => { await elimina('assenze', v); chiudiSheet(); toast('Eliminata'); render(); },
      },
    });
  }
  function formIncolla() {
    apriSheet({
      titolo: 'Incolla da Excel',
      corpo: '<p class="small">In Excel seleziona le righe e copia. Le colonne devono essere in quest\'ordine:</p>' +
        '<p class="small"><b>Grado · Cognome · Nome</b> · Reparto · Patenti e abilitazioni · Note <span class="muted">(le ultime tre sono facoltative; più patenti separate da virgola, es. "B, C")</span></p>' +
        '<div class="card tight"><label class="field col"><span>Righe copiate</span><textarea name="testo" rows="8" placeholder="C.le&#9;Rossi&#9;Mario&#9;1° plotone&#9;B, C"></textarea></label>' +
        campoHTML({ k: 'dataArrivo', l: 'Arrivati in compagnia il', t: 'date' }, '') + '</div><p class="calc">Lascia vuota la data di arrivo per chi è già in compagnia da tempo.</p><div id="anteprima"></div>',
      bottoni: [{ l: 'Annulla', act: 'chiudi' }, { l: 'Controlla', act: 'analizza', cls: 'primary' }],
      acts: {
        chiudi: chiudiSheet,
        analizza: () => {
          const sh = $('.sheet');
          const righe = C.analizzaIncolla(S, $('[name=testo]', sh).value);
          state._incolla = righe;
          const valide = righe.filter((r) => !r.errori.length);
          $('#anteprima').innerHTML = '<p class="label" style="margin-top:14px">Anteprima: ' + valide.length + ' da inserire, ' + (righe.length - valide.length) + ' con errori</p>' +
            '<div class="card tight scrollx"><table class="prev"><thead><tr><th>Riga</th><th>Grado</th><th>Cognome</th><th>Nome</th><th>Esito</th></tr></thead><tbody>' +
            righe.map((r) => '<tr><td class="num">' + r.riga + '</td><td>' + esc(r.gradoTesto) + '</td><td>' + esc(r.cognome) + '</td><td>' + esc(r.nome) + '</td><td>' +
              (r.errori.length ? '<span class="err">' + esc(r.errori.join('; ')) + '</span>' : '<span class="ok">ok</span>') + (r.avvisi.length ? '<div class="small muted">' + esc(r.avvisi.join('; ')) + '</div>' : '') + '</td></tr>').join('') +
            '</tbody></table></div>' + (valide.length ? '<button class="btn primary big" style="margin-top:12px" data-act="importa">Inserisci ' + valide.length + (valide.length === 1 ? ' persona' : ' persone') + '</button>' : '');
        },
        importa: async () => {
          const arrivo = $('.sheet [name=dataArrivo]').value;
          const valide = (state._incolla || []).filter((r) => !r.errori.length);
          await salvaMolti(valide.map((r) => ['persone', { id: C.uid(), gradoId: r.gradoId, cognome: r.cognome, nome: r.nome, reparto: r.reparto, abilitazioni: r.abilitazioni, note: r.note, inForza: true, dataArrivo: arrivo || '' }]));
          chiudiSheet(); toast(valide.length + ' persone inserite'); vai('personale');
        },
      },
    });
  }

  /* ================= SERVIZI ================= */
  function vServizi() {
    const f = state.serv;
    if (!f.dal) f.dal = C.periodo(S).inizio;
    let servizi = L('servizi').filter((s) => (!f.tipo || s.tipoId === f.tipo) && (!f.persona || (s.persone || []).includes(f.persona)) &&
      (!f.dal || s.inizio.slice(0, 10) >= f.dal) && (!f.al || s.inizio.slice(0, 10) <= f.al));
    servizi.sort((a, b) => (a.inizio < b.inizio ? 1 : -1));
    const sel = state.sel && G('servizi', state.sel) ? state.sel : null;
    const persone = L('persone').sort((a, b) => a.cognome.localeCompare(b.cognome));
    const totPunti = servizi.reduce((a, s) => a + (s.persone || []).reduce((b, pid) => b + C.puntiServizioPersona(s, pid), 0), 0);
    const list = '<section class="col-list' + (sel ? ' has-detail' : '') + '"><div class="head" style="margin-top:0"><h1>Servizi</h1><div class="sub">' + servizi.length + ' registrati · ' + N(totPunti) + ' punti</div></div>' +
      '<div class="btns" style="margin-bottom:10px"><button class="btn small primary" data-act="registraServizio">' + icon('plus') + 'Registra servizio</button></div>' +
      '<div class="toolbar"><select data-ch="fTipo" aria-label="Tipo"><option value="">Tutti i tipi</option>' + tipiOrdinati().map((t) => '<option value="' + t.id + '"' + (f.tipo === t.id ? ' selected' : '') + '>' + esc(t.nome) + '</option>').join('') + '</select>' +
      '<select data-ch="fPersona" aria-label="Persona"><option value="">Tutte le persone</option>' + persone.map((p) => '<option value="' + p.id + '"' + (f.persona === p.id ? ' selected' : '') + '>' + esc(p.cognome + ' ' + p.nome) + '</option>').join('') + '</select>' +
      '<label class="small">dal <input type="date" data-ch="fDal" value="' + esc(f.dal) + '"></label><label class="small">al <input type="date" data-ch="fAl" value="' + esc(f.al) + '"></label></div>' +
      (servizi.length ? servizi.slice(0, 400).map((s) => {
        const pt = (s.persone || []).length ? C.puntiServizioPersona(s, s.persone[0]) : 0;
        return '<button class="list-item" data-act="apriServizio" data-id="' + s.id + '"' + (s.id === sel ? ' aria-current="true"' : '') + '><span class="grow"><span class="s" style="display:block">' + C.fmtGiorno(s.inizio) + '</span>' +
          '<span class="t" style="display:block">' + esc(nomeTipo(s.tipoId)) + (s.destinazione ? ' · ' + esc(s.destinazione) : '') + '</span>' +
          '<span class="s" style="display:block;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">' + esc((s.persone || []).map((id) => { const p = GA('persone', id); return p ? p.cognome : '?'; }).join(', ')) + '</span></span>' +
          '<span class="r" style="font-weight:600">' + N(pt) + '</span></button>';
      }).join('') : '<p class="muted small" style="padding:12px">Nessun servizio con questi filtri.</p>') + '</section>';
    const det = '<section class="col-detail' + (sel ? ' has-detail' : '') + '">' + (sel ? dettaglioServizio(G('servizi', sel)) : '<div class="detail-empty">Scegli un servizio dall\'elenco</div>') + '</section>';
    return list + det;
  }
  function periodoTesto(s) {
    const t = GA('tipiServizio', s.tipoId) || {};
    if (t.formato === 'comandata' || t.formato === 'orario') return C.fmtGiorno(s.inizio) + ' ' + C.fmtOra(s.inizio) + ' → ' + (s.fine ? (s.fine.slice(0, 10) !== s.inizio.slice(0, 10) ? C.fmtGiorno(s.fine) + ' ' : '') + C.fmtOra(s.fine) : '');
    if (t.formato === 'giornaliero' || t.formato === 'blocco') return s.fine && s.fine !== s.inizio ? 'dal ' + C.fmtGiorno(s.inizio) + ' al ' + C.fmtGiorno(s.fine) : C.fmtGiorno(s.inizio);
    if (t.formato === 'turni') { const o = (s.occupato || [])[0]; return 'monta ' + C.fmtGiorno(s.inizio) + (o ? ' · impegnato fino al ' + C.fmtData(o[1]) + ' compreso il riposo' : ''); }
    return C.fmtGiorno(s.inizio);
  }
  function dettaglioServizio(s) {
    const t = GA('tipiServizio', s.tipoId) || {};
    const mezzo = (C.imp(S, 'mezzi').elenco || []).find((m) => m.id === s.mezzo);
    const info = [];
    if (t.formato === 'comandata') { info.push(['Chilometri', N(s.km, 0)], ['Mezzo', mezzo ? mezzo.nome : '—'], ['Notti fuori', N(s.notti, 0)]); }
    if (s.ore) info.push(['Ore', C.fmtNumSmart(Math.round(s.ore * 10) / 10)]);
    return '<button class="back phone-only" data-act="vai" data-v="servizi">' + icon('back') + 'Servizi</button>' +
      '<div class="head" style="margin-top:0"><h1>' + esc(t.nome || 'Tipo eliminato') + (s.destinazione ? ' · ' + esc(s.destinazione) : '') + '</h1><div class="sub">' + periodoTesto(s) + '</div></div>' +
      '<div class="btns" style="margin-bottom:14px"><button class="btn small" data-act="modServizio" data-id="' + s.id + '">Modifica</button><button class="btn small" data-act="correggi" data-id="' + s.id + '">Correggi punti</button><button class="btn small danger" data-act="delServizio" data-id="' + s.id + '">Elimina</button></div>' +
      '<div class="stack"><div class="card"><p class="label">Calcolo dei punti</p><div class="mid">' + N(s.punti) + '<span class="small muted" style="margin-left:6px;font-weight:500">punti a persona</span></div><p class="calc" style="margin:8px 0 0">' + esc(s.spiegazione) + '</p>' +
      (info.length ? '<div class="counters" style="margin-top:14px">' + info.map(([k, v]) => '<div><div class="v">' + v + '</div><div class="k">' + k + '</div></div>').join('') + '</div>' : '') + '</div>' +
      '<div class="card tight"><p class="label" style="margin-top:4px">Persone</p>' + (s.persone || []).map((pid) => {
        const p = GA('persone', pid), c = s.correzioni && s.correzioni[pid], m = (s.sceltaManuale || []).find((x) => x.personaId === pid);
        return '<button class="row" data-act="apriPersona" data-id="' + pid + '"><div class="grow"><div class="t" style="font-size:15px">' + esc(p ? nomeP(p, true) : 'Persona eliminata') + '</div>' +
          (m ? '<div class="s">Scelta tua: ' + esc(m.motivo) + '</div>' : '') + (c ? '<div class="s"><b>Corretto a mano</b> da ' + N(s.punti) + ' a ' + N(c.punti) + ': ' + esc(c.motivo) + '</div>' : '') + '</div>' +
          '<div class="r t" style="font-size:15px">' + N(C.puntiServizioPersona(s, pid)) + '</div></button>';
      }).join('') + '</div>' +
      (s.descrizione || s.note ? '<div class="card"><p class="label">Note</p><p style="margin:0;white-space:pre-line">' + esc([s.descrizione, s.note].filter(Boolean).join('\n')) + '</p></div>' : '') +
      '<p class="calc">Registrato il ' + (s.registratoIl ? C.fmtData(s.registratoIl.slice(0, 10)) : '—') + (s.updatedAt ? ' · ultima modifica ' + C.fmtData(C.isoDate(new Date(s.updatedAt))) : '') + '</p></div>';
  }
  function formServizio(s) {
    const nuovo = !s;
    const tipi = tipiOrdinati();
    let v = s ? Object.assign({}, s) : Object.assign(valoriIniziali(tipi[0]), { persone: [] });
    const disegna = () => {
      const tipo = GA('tipiServizio', v.tipoId);
      const persone = L('persone').filter((p) => p.inForza !== false || (v.persone || []).includes(p.id)).sort((a, b) => a.cognome.localeCompare(b.cognome));
      return '<div class="card tight">' + campoHTML({ k: 'tipoId', l: 'Tipo', t: 'select', o: tipi.map((t) => [t.id, t.nome]) }, v.tipoId) + campiAttivita(v, tipo, false) +
        campoHTML({ k: 'note', l: 'Note', ph: 'facoltative' }, v.note) + '</div>' +
        '<p class="label" style="margin-top:14px">Persone</p><input class="search" type="search" placeholder="Filtra per cognome" data-filtro-persone aria-label="Filtra persone">' +
        '<div class="card tight" style="margin-top:10px;max-height:320px;overflow:auto">' + persone.map((p) =>
          '<label class="check" data-nome="' + esc((p.cognome + ' ' + p.nome).toLowerCase()) + '"><input type="checkbox" name="persone" value="' + p.id + '"' + ((v.persone || []).includes(p.id) ? ' checked' : '') + '>' + esc(nomeP(p, true)) + '</label>').join('') + '</div>' +
        '<p class="calc">Qui registri un servizio già deciso: l\'app non controlla le disponibilità. Per farti proporre chi tocca usa "Nuova attività".</p>';
    };
    const monta = (sh) => {
      $('[name=tipoId]', sh).addEventListener('change', (e) => {
        const tipo = G('tipiServizio', e.target.value);
        const pers = $$('input[name=persone]:checked', sh).map((x) => x.value);
        v = Object.assign(valoriIniziali(tipo), { id: v.id, persone: pers, note: $('[name=note]', sh).value });
        $('.sheet-body', sh).innerHTML = disegna(); monta(sh);
      });
      const fi = $('[data-filtro-persone]', sh);
      fi.addEventListener('input', () => { const q = fi.value.toLowerCase(); $$('label[data-nome]', sh).forEach((l) => { l.style.display = l.dataset.nome.includes(q) ? '' : 'none'; }); });
    };
    apriSheet({
      titolo: nuovo ? 'Registra servizio' : 'Modifica servizio', corpo: disegna(), monta,
      bottoni: [{ l: 'Annulla', act: 'chiudi' }, { l: 'Salva', act: 'ok', cls: 'primary' }],
      acts: {
        chiudi: chiudiSheet,
        ok: async () => {
          const sh = $('.sheet');
          const tipo = G('tipiServizio', $('[name=tipoId]', sh).value);
          const o = leggiAttivita(sh, tipo, v);
          o.tipoId = tipo.id; o.note = $('[name=note]', sh).value.trim();
          o.persone = $$('input[name=persone]:checked', sh).map((x) => x.value);
          const err = erroreAttivita(o, tipo);
          if (err) return toast(err);
          if (!o.persone.length) return toast('Scegli almeno una persona.');
          const rec = Object.assign({}, s || { registratoIl: new Date().toISOString(), correzioni: {}, sceltaManuale: [] }, o, { id: (s && s.id) || C.uid() });
          if (rec.correzioni) Object.keys(rec.correzioni).forEach((pid) => { if (!rec.persone.includes(pid)) delete rec.correzioni[pid]; });
          C.ricalcola(S, rec);
          await salva('servizi', rec);
          chiudiSheet(); toast('Salvato'); vai('servizi', rec.id);
        },
      },
    });
  }
  function formCorreggi(s) {
    apriSheet({
      titolo: 'Correggi punti',
      corpo: '<p class="small muted">Il calcolo automatico dà <b>' + N(s.punti) + '</b> punti a persona. Scrivi i punti corretti solo per chi va cambiato, con il motivo: la correzione resta visibile. Lascia vuoto per tornare al calcolo automatico.</p>' +
        (s.persone || []).map((pid) => {
          const p = GA('persone', pid), c = (s.correzioni || {})[pid] || {};
          return '<div class="card tight" style="margin-bottom:10px"><p class="label" style="margin-top:6px">' + esc(p ? nomeP(p, true) : '?') + '</p>' +
            campoHTML({ k: 'p_' + pid, l: 'Punti corretti', t: 'number', ph: N(s.punti) }, c.punti) + campoHTML({ k: 'm_' + pid, l: 'Motivo' }, c.motivo) + '</div>';
        }).join(''),
      bottoni: [{ l: 'Annulla', act: 'chiudi' }, { l: 'Salva', act: 'ok', cls: 'primary' }],
      acts: {
        chiudi: chiudiSheet,
        ok: async () => {
          const sh = $('.sheet'); const corr = {};
          for (const pid of s.persone || []) {
            const v = num($('[name="p_' + pid + '"]', sh).value), m = $('[name="m_' + pid + '"]', sh).value.trim();
            if (!isNaN(v)) { if (!m) return toast('Scrivi il motivo di ogni correzione.'); corr[pid] = { punti: v, motivo: m }; }
          }
          await salva('servizi', Object.assign({}, s, { correzioni: corr }));
          chiudiSheet(); toast('Salvato'); render();
        },
      },
    });
  }

  /* ================= IMPOSTAZIONI ================= */
  const SEZIONI = [['archivio', 'Archivio e scambio', 'Invia e ricevi i dati tra iPhone e Mac'], ['periodo', 'Periodo di conteggio', 'Da quando contano i punti'],
    ['tipi', 'Tipi di servizio', 'Valenze, orari e requisiti'], ['molt', 'Fine settimana e festivi', 'Moltiplicatori'], ['festivita', 'Festività', 'Elenco dei giorni festivi'],
    ['orario', 'Orario di servizio', 'Orario normale di lavoro'], ['mezzi', 'Mezzi', 'Valore dei km per tipo di mezzo'], ['gradi', 'Gradi', 'Elenco e ordine'],
    ['abilitazioni', 'Patenti e abilitazioni', 'Requisiti delle persone'], ['settori', 'Settori particolari', 'Credito di punti settimanale'],
    ['assenze', 'Tipi di assenza', 'Licenza, malattia, …'], ['ritardi', 'Ritardi e uscite anticipate', 'Punti tolti e avviso'], ['premi', 'Premi', 'Nomi e premi']];
  function vImpostazioni() {
    const sel = state.imp;
    const list = '<section class="col-list' + (sel ? ' has-detail' : '') + '"><div class="head" style="margin-top:0"><h1>Impostazioni</h1></div>' +
      SEZIONI.map(([id, n, s]) => '<button class="list-item" data-act="sezione" data-id="' + id + '"' + (id === sel ? ' aria-current="true"' : '') + '><span class="grow"><span class="t" style="display:block">' + n + '</span><span class="s">' + s + '</span></span>' + icon('chev') + '</button>').join('') +
      '<div class="alert" style="margin:16px 4px 0">' + icon('alert') + '<div class="grow">Se elimini l\'app dalla schermata Home <b>perdi i dati non salvati nell\'archivio</b>.</div></div>' +
      '<div class="footer-credit">realizzato da MIMMO.MOTRA · versione ' + C.VERSIONE + '</div></section>';
    const det = '<section class="col-detail' + (sel ? ' has-detail' : '') + '">' + (sel ? '<button class="back phone-only" data-act="sezione" data-id="">' + icon('back') + 'Impostazioni</button>' + sezione(sel) : '<div class="detail-empty">Scegli una voce</div>') + '</section>';
    return list + det;
  }
  const titoloSez = (id) => '<div class="head" style="margin-top:0"><h1>' + SEZIONI.find((x) => x[0] === id)[1] + '</h1></div>';
  function sezione(id) {
    const fn = {
      archivio: sezArchivio, periodo: sezPeriodo, tipi: sezTipi, molt: sezMolt, orario: sezOrario, mezzi: sezMezzi, gradi: sezGradi, premi: sezPremi, ritardi: sezRitardi,
      festivita: () => elencoSemplice('festivita', (f) => f.nome, (f) => (f.data.length === 5 ? f.data.split('-').reverse().join('/') + ' ogni anno' : C.fmtData(f.data)) + ' · ' + (f.tipo === 'super' ? 'super festivo' : 'festivo'),
        (a, b) => (a.data.slice(-5) < b.data.slice(-5) ? -1 : 1), 'Pasqua e Lunedì dell\'Angelo si calcolano da soli (vedi "Fine settimana e festivi").'),
      abilitazioni: () => elencoSemplice('abilitazioni', (a) => a.nome, () => '', (a, b) => (a.ordine || 0) - (b.ordine || 0)),
      settori: () => elencoSemplice('settori', (a) => a.nome, (a) => 'credito ' + C.fmtNumSmart(a.creditoSettimanale || 0) + ' punti a settimana', null,
        'Chi lavora in un settore particolare riceve ogni settimana un credito di punti: così viene proposto meno per guardie e comandate. Il settore si assegna nella scheda della persona.'),
      assenze: () => elencoSemplice('tipiAssenza', (a) => a.nome, () => '', (a, b) => (a.ordine || 0) - (b.ordine || 0)),
    }[id];
    return titoloSez(id) + fn();
  }
  const CAMPI_SEMPLICI = {
    festivita: () => [{ k: 'nome', l: 'Nome' }, { k: 'giorno', l: 'Giorno', t: 'number' }, { k: 'mese', l: 'Mese', t: 'select', o: C.MESI.map((m, i) => [i + 1, m]) },
      { k: 'anno', l: 'Anno (solo se non si ripete)', t: 'number', ph: 'ogni anno' }, { k: 'tipo', l: 'Tipo', t: 'select', o: [['festivo', 'Festivo'], ['super', 'Super festivo']] }],
    abilitazioni: () => [{ k: 'nome', l: 'Nome' }],
    settori: () => [{ k: 'nome', l: 'Nome' }, { k: 'creditoSettimanale', l: 'Credito a settimana (punti)', t: 'number' }],
    tipiAssenza: () => [{ k: 'nome', l: 'Nome' }],
  };
  function elencoSemplice(store, tit, sub, ord, nota) {
    const arr = L(store).sort(ord || ((a, b) => (a.nome || '').localeCompare(b.nome || '')));
    return (nota ? '<p class="calc">' + nota + '</p>' : '') + '<div class="card tight">' + arr.map((r) => '<button class="row" data-act="modSemplice" data-s="' + store + '" data-id="' + r.id + '"><div class="grow"><div class="t" style="font-size:15px">' + esc(tit(r)) + '</div>' + (sub(r) ? '<div class="s">' + esc(sub(r)) + '</div>' : '') + '</div>' + icon('chev') + '</button>').join('') +
      '</div><div class="btns" style="margin-top:12px"><button class="btn primary" data-act="modSemplice" data-s="' + store + '" data-id="">' + icon('plus') + 'Aggiungi</button></div>';
  }
  function formSemplice(store, id) {
    const r = id ? G(store, id) : null;
    const campi = CAMPI_SEMPLICI[store]();
    let v = r ? Object.assign({}, r) : {};
    if (store === 'festivita') {
      if (r) { const parti = r.data.split('-'); if (parti.length === 3) { v.anno = parti[0]; v.mese = Number(parti[1]); v.giorno = Number(parti[2]); } else { v.mese = Number(parti[0]); v.giorno = Number(parti[1]); } } else v = { tipo: 'festivo', mese: 1 };
    }
    apriSheet({
      titolo: r ? 'Modifica' : 'Aggiungi', corpo: moduloHTML(campi, v),
      bottoni: (r ? [{ l: 'Elimina', act: 'del', cls: 'danger' }] : []).concat([{ l: 'Annulla', act: 'chiudi' }, { l: 'Salva', act: 'ok', cls: 'primary' }]),
      acts: {
        chiudi: chiudiSheet,
        ok: async () => {
          const o = leggi($('.sheet'), campi);
          if (!o.nome) return toast('Scrivi il nome.');
          if (store === 'festivita') {
            const g = parseInt(o.giorno, 10), m = parseInt(o.mese, 10), a = parseInt(o.anno, 10);
            if (!(g >= 1 && g <= 31)) return toast('Giorno non valido.');
            o.data = (a > 1900 ? a + '-' : '') + String(m).padStart(2, '0') + '-' + String(g).padStart(2, '0');
            delete o.giorno; delete o.mese; delete o.anno;
          }
          if (store === 'settori' && isNaN(o.creditoSettimanale)) o.creditoSettimanale = 0;
          await salva(store, Object.assign({}, r || { ordine: L(store).length }, o, { id: (r && r.id) || C.uid() }));
          chiudiSheet(); toast('Salvato'); render();
        },
        del: async () => {
          if (!(await chiedi('Eliminare "' + esc(r.nome) + '"?', 'Le persone e i servizi già registrati non cambiano.', 'Elimina', true))) return;
          await elimina(store, r); toast('Eliminato'); render();
        },
      },
    });
  }

  function sezArchivio() {
    const n = modificheDaInviare();
    const ultimoInvio = META.lastExport ? C.fmtData(C.isoDate(new Date(META.lastExport))) + ' alle ' + C.fmtOra(C.isoDT(new Date(META.lastExport))) : 'mai';
    const ultimoScambio = META.lastSync ? C.fmtData(C.isoDate(new Date(META.lastSync))) : 'mai';
    return '<div class="stack"><div class="card"><div class="counters"><div><div class="v">' + ultimoScambio + '</div><div class="k">Ultimo scambio</div></div><div><div class="v">' + ultimoInvio.split(' alle ')[0] + '</div><div class="k">Ultimo archivio inviato</div></div><div><div class="v">' + n + '</div><div class="k">Modifiche da inviare</div></div></div></div>' +
      '<div class="card"><p class="label">Invia archivio</p><p class="small" style="margin-top:0">Crea un file cifrato con tutti i dati, con data e ora nel nome. Salvalo su <b>iCloud Drive</b> oppure mandalo all\'altro dispositivo con <b>AirDrop</b>.</p><button class="btn primary big" data-act="invia">' + icon('share') + 'Invia archivio</button></div>' +
      '<div class="card"><p class="label">Ricevi archivio</p><p class="small" style="margin-top:0">Scegli il file arrivato dall\'altro dispositivo: i dati vengono <b>uniti</b>, non sostituiti. Prima di unire vedi un riepilogo e viene fatta una copia di sicurezza.</p><button class="btn big" data-act="ricevi">' + icon('receive') + 'Ricevi archivio</button></div>' +
      (META.ultimaCopia ? '<div class="card"><p class="label">Annulla l\'ultima unione</p><p class="small" style="margin-top:0">Torna ai dati com\'erano prima dell\'unione del ' + C.fmtData(C.isoDate(new Date(META.ultimaCopia))) + '.</p><button class="btn" data-act="annullaUnione">' + icon('undo') + 'Annulla ultima unione</button></div>' : '') +
      '<div class="alert">' + icon('alert') + '<div class="grow"><b>Password:</b> l\'archivio è cifrato con una password scelta da te. Se la dimentichi, il file non si può più aprire. Usa la stessa password su iPhone e Mac.</div></div>' +
      '<div class="alert">' + icon('alert') + '<div class="grow"><b>Attenzione:</b> i dati stanno solo su questo dispositivo. Se elimini l\'app dalla schermata Home perdi i dati non salvati nell\'archivio. Ti ricordo di salvare se passano più di 7 giorni.</div></div></div>';
  }
  function invia() {
    const corpo = (passwordSessione ? '<p class="small">Uso la password già scritta in questa sessione. Puoi cambiarla qui sotto.</p>' : '') +
      moduloHTML([{ k: 'pw', l: 'Password', t: 'password' }, { k: 'pw2', l: 'Ripeti password', t: 'password' }], { pw: passwordSessione, pw2: passwordSessione }) +
      '<p class="calc"><b>Se dimentichi la password, il file non si recupera.</b> Scegline una che ricordi e usa la stessa su entrambi i dispositivi.</p>';
    apriSheet({
      titolo: 'Invia archivio', corpo,
      bottoni: [{ l: 'Annulla', act: 'chiudi' }, { l: 'Crea il file', act: 'ok', cls: 'primary' }],
      acts: {
        chiudi: chiudiSheet,
        ok: async () => {
          const sh = $('.sheet'); const pw = $('[name=pw]', sh).value, pw2 = $('[name=pw2]', sh).value;
          if (pw.length < 4) return toast('La password deve avere almeno 4 caratteri.');
          if (pw !== pw2) return toast('Le due password non sono uguali.');
          passwordSessione = pw;
          $('.sheet .actions').innerHTML = '<p class="muted">Sto cifrando i dati…</p>';
          try {
            const contenuto = await C.cifra({ dati: S, inviatoDa: navigator.platform || '', inviatoIl: Date.now() }, pw);
            const d = new Date();
            const nome = 'TRASPARENZA_' + C.isoDate(d) + '_' + String(d.getHours()).padStart(2, '0') + '-' + String(d.getMinutes()).padStart(2, '0') + '.json';
            const blob = new Blob([JSON.stringify(contenuto)], { type: 'application/json' });
            const file = new File([blob], nome, { type: 'application/json' });
            chiudiSheet();
            apriSheet({
              titolo: 'Archivio pronto', corpo: '<p>Il file <b>' + esc(nome) + '</b> è pronto.</p><p class="small muted">Su iPhone tocca "Condividi" e scegli "Salva su File" (iCloud Drive) oppure AirDrop. Su Mac puoi anche scaricarlo.</p>',
              bottoni: [{ l: 'Scarica', act: 'scarica' }, { l: 'Condividi', act: 'condividi', cls: 'primary' }],
              acts: {
                condividi: async () => {
                  if (navigator.canShare && navigator.canShare({ files: [file] })) {
                    try { await navigator.share({ files: [file], title: nome }); await fatto(); } catch (e) { if (e.name !== 'AbortError') toast('Condivisione non riuscita: prova "Scarica".'); }
                  } else toast('Condivisione non disponibile qui: usa "Scarica".');
                },
                scarica: async () => {
                  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = nome; document.body.appendChild(a); a.click();
                  setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1000);
                  await fatto();
                },
              },
            });
          } catch (e) { chiudiSheet(); avviso('Errore', 'Non sono riuscito a creare l\'archivio: ' + esc(e.message)); }
        },
      },
    });
    async function fatto() {
      const t = Date.now();
      await setMeta('lastExport', t); await setMeta('lastSync', t); await setMeta('ricevuti', {});
      chiudiSheet(); toast('Archivio creato'); render();
    }
  }
  function ricevi() {
    const inp = document.createElement('input');
    inp.type = 'file'; inp.accept = '.json,application/json,text/plain';
    inp.addEventListener('change', async () => {
      const f = inp.files && inp.files[0];
      if (!f) return;
      let contenuto;
      try { contenuto = JSON.parse(await f.text()); } catch (e) { return avviso('File non valido', 'Questo file non è un archivio di TRASPARENZA.'); }
      if (!contenuto || contenuto.app !== 'TRASPARENZA') return avviso('File non valido', 'Questo file non è un archivio di TRASPARENZA.');
      chiediPassword(f.name, contenuto);
    });
    inp.click();
  }
  function chiediPassword(nome, contenuto) {
    apriSheet({
      titolo: 'Apri archivio', corpo: '<p class="small">File: <b>' + esc(nome) + '</b>' + (contenuto.creato ? ' · creato il ' + C.fmtData(contenuto.creato.slice(0, 10)) : '') + '</p>' + moduloHTML([{ k: 'pw', l: 'Password', t: 'password' }], { pw: passwordSessione }),
      bottoni: [{ l: 'Annulla', act: 'chiudi' }, { l: 'Apri', act: 'ok', cls: 'primary' }],
      acts: {
        chiudi: chiudiSheet,
        ok: async () => {
          const pw = $('.sheet [name=pw]').value;
          const btn = $('.sheet [data-act=ok]');
          if (btn.disabled) return;
          btn.disabled = true; btn.textContent = 'Apro…';
          let obj;
          try { obj = await C.decifra(contenuto, pw); } catch (e) { btn.disabled = false; btn.textContent = 'Apri'; return toast(e.message); }
          passwordSessione = pw;
          chiudiSheet();
          riepilogoUnione(obj.dati, obj.inviatoIl || Date.parse(contenuto.creato) || 0);
        },
      },
    });
  }
  const NOMI_STORE = { impostazioni: 'Impostazione', gradi: 'Grado', abilitazioni: 'Abilitazione', settori: 'Settore', tipiAssenza: 'Tipo di assenza', festivita: 'Festività', tipiServizio: 'Tipo di servizio', persone: 'Persona', assenze: 'Assenza', servizi: 'Servizio', note: 'Punti in più/meno' };
  function descrivi(store, r, D) {
    D = D || S;
    const pn = (id) => { const p = (D.persone || {})[id] || GA('persone', id); return p ? p.cognome + ' ' + (p.nome || '') : '?'; };
    if (store === 'persone') return C.nomePersona(S, r, true);
    if (store === 'servizi') { const t = (D.tipiServizio || {})[r.tipoId] || GA('tipiServizio', r.tipoId); return (t ? t.nome : 'Servizio') + ' del ' + C.fmtData(r.inizio) + ' · ' + (r.persone || []).map(pn).join(', '); }
    if (store === 'assenze') return pn(r.personaId) + ' · ' + C.fmtData(r.dal) + ' – ' + C.fmtData(r.al);
    if (store === 'note') return pn(r.personaId) + ' · ' + (CAT[r.categoria] || '') + ' del ' + C.fmtData(r.data);
    if (store === 'impostazioni') return { calendario: 'Fine settimana e festivi', orario: 'Orario di servizio', periodo: 'Periodo di conteggio', ritardi: 'Ritardi', premi: 'Premi', mezzi: 'Mezzi' }[r.id] || r.id;
    return r.nome || r.id;
  }
  function differenze(a, b) {
    const k = Array.from(new Set(Object.keys(a).concat(Object.keys(b)))).filter((x) => x !== 'updatedAt' && JSON.stringify(a[x]) !== JSON.stringify(b[x]));
    const breve = (x) => { const s = typeof x === 'object' ? JSON.stringify(x) : String(x === undefined ? '—' : x); return s.length > 40 ? s.slice(0, 40) + '…' : s; };
    return k.slice(0, 6).map((x) => '<div class="small"><b>' + esc(x) + '</b>: qui «' + esc(breve(a[x])) + '» · arrivato «' + esc(breve(b[x])) + '»</div>').join('');
  }
  function riepilogoUnione(arrivo, creato) {
    const piano = C.pianoUnione(S, arrivo, { invio: META.lastExport || 0, ricezione: META.lastImportCreato || 0, ricevuti: META.ricevuti || {} });
    const tot = piano.nuovi.length + piano.modificati.length + piano.eliminati.length + piano.conflitti.length;
    const elenco = (arr, max) => arr.slice(0, max).map((x) => '<div class="small">' + esc(NOMI_STORE[x.store]) + ': ' + esc(descrivi(x.store, x.remoto, arrivo)) + '</div>').join('') + (arr.length > max ? '<div class="small muted">… e altri ' + (arr.length - max) + '</div>' : '');
    const corpo = !tot ? '<p>Nessuna novità: i dati di questo dispositivo sono già aggiornati.</p>' :
      '<div class="card"><div class="counters"><div><div class="v">' + piano.nuovi.length + '</div><div class="k">Nuovi</div></div><div><div class="v">' + piano.modificati.length + '</div><div class="k">Modificati</div></div><div><div class="v">' + piano.eliminati.length + '</div><div class="k">Eliminati</div></div></div>' +
      (piano.conflitti.length ? '<p class="small" style="margin-bottom:0"><b class="behind">' + piano.conflitti.length + ' modificati su entrambi i dispositivi:</b> scegli qui sotto quale versione tenere.</p>' : '') + '</div>' +
      (piano.nuovi.length ? '<p class="label" style="margin-top:14px">Nuovi</p><div class="card tight">' + elenco(piano.nuovi, 15) + '</div>' : '') +
      (piano.modificati.length ? '<p class="label" style="margin-top:14px">Modificati</p><div class="card tight">' + elenco(piano.modificati, 15) + '</div>' : '') +
      (piano.eliminati.length ? '<p class="label" style="margin-top:14px">Eliminati</p><div class="card tight">' + elenco(piano.eliminati, 15) + '</div>' : '') +
      piano.conflitti.map((x, i) => '<div class="card" style="margin-top:12px"><p class="label">' + esc(NOMI_STORE[x.store]) + ': ' + esc(descrivi(x.store, x.locale)) + '</p>' + differenze(x.locale, x.remoto) +
        '<label class="check"><input type="radio" name="c' + i + '" value="locale" checked>Tieni la versione di questo dispositivo (' + C.fmtData(C.isoDate(new Date(x.locale.updatedAt))) + ')</label>' +
        '<label class="check"><input type="radio" name="c' + i + '" value="remoto">Tieni la versione arrivata (' + C.fmtData(C.isoDate(new Date(x.remoto.updatedAt))) + ')</label></div>').join('') +
      '<p class="calc">Prima di unire faccio una copia di sicurezza: potrai annullare da Impostazioni › Archivio.</p>';
    apriSheet({
      titolo: 'Riepilogo dell\'archivio', corpo, fisso: true,
      bottoni: tot ? [{ l: 'Annulla', act: 'chiudi' }, { l: 'Unisci', act: 'ok', cls: 'primary' }] : [{ l: 'Chiudi', act: 'fine', cls: 'primary' }],
      acts: {
        chiudi: chiudiSheet,
        fine: async () => { await setMeta('lastSync', Date.now()); await setMeta('lastImportCreato', Math.max(creato, META.lastImportCreato || 0)); chiudiSheet(); render(); },
        ok: async () => {
          const scelte = {};
          piano.conflitti.forEach((x, i) => { const r = $('.sheet input[name="c' + i + '"]:checked'); scelte[x.store + ':' + x.id] = r ? r.value : 'locale'; });
          await copiaSicurezza();
          const U = C.applicaUnione(S, piano, scelte);
          const cambi = piano.nuovi.concat(piano.modificati, piano.eliminati, piano.conflitti).map((x) => [x.store, U[x.store][x.id]]);
          await scriviRec(cambi);
          S = U;
          const ric = Object.assign({}, META.ricevuti || {});
          piano.nuovi.concat(piano.modificati, piano.eliminati).forEach((x) => { ric[x.store + '|' + x.id] = x.remoto.updatedAt; });
          await setMeta('ricevuti', ric);
          await setMeta('lastSync', Date.now());
          await setMeta('lastImportCreato', Math.max(creato, META.lastImportCreato || 0));
          chiudiSheet(); toast('Unione completata: ' + tot + (tot === 1 ? ' elemento' : ' elementi')); render();
        },
      },
    });
  }
  async function copiaSicurezza() {
    const t = Date.now();
    const m = { lastSync: META.lastSync || 0, lastImportCreato: META.lastImportCreato || 0, ricevuti: META.ricevuti || {} };
    await tx(['copie'], 'readwrite', (x) => { x.objectStore('copie').add({ quando: t, dati: JSON.parse(JSON.stringify(S)), meta: m }); });
    // tieni solo le ultime 5 copie
    await tx(['copie'], 'readwrite', (x) => {
      const os = x.objectStore('copie');
      const r = os.getAllKeys();
      r.onsuccess = () => { const k = r.result.sort((a, b) => a - b); k.slice(0, Math.max(0, k.length - 5)).forEach((kk) => os.delete(kk)); };
    });
    await setMeta('ultimaCopia', t);
  }
  async function annullaUnione() {
    if (!(await chiedi('Annullare l\'ultima unione?', 'I dati tornano com\'erano prima dell\'unione del ' + C.fmtData(C.isoDate(new Date(META.ultimaCopia))) + '. Le modifiche fatte dopo andranno perse.', 'Annulla unione', true, 'No'))) return;
    let copia = null;
    await tx(['copie'], 'readonly', (x) => { const r = x.objectStore('copie').getAll(); r.onsuccess = () => { copia = r.result.sort((a, b) => b.quando - a.quando)[0]; }; });
    if (!copia) return toast('Nessuna copia trovata.');
    await tx(['rec'], 'readwrite', (x) => {
      const os = x.objectStore('rec'); os.clear();
      C.STORES.forEach((s) => Object.values(copia.dati[s] || {}).forEach((r) => os.put({ k: s + '|' + r.id, s, r })));
    });
    S = copia.dati; C.STORES.forEach((s) => { S[s] = S[s] || {}; });
    await setMeta('lastSync', copia.meta.lastSync || 0);
    await setMeta('lastImportCreato', copia.meta.lastImportCreato || 0);
    await setMeta('ricevuti', copia.meta.ricevuti || {});
    await tx(['copie'], 'readwrite', (x) => x.objectStore('copie').delete(copia.n));
    let altra = null;
    await tx(['copie'], 'readonly', (x) => { const r = x.objectStore('copie').getAll(); r.onsuccess = () => { altra = r.result.sort((a, b) => b.quando - a.quando)[0]; }; });
    await setMeta('ultimaCopia', altra ? altra.quando : null);
    toast('Unione annullata'); render();
  }

  function sezPeriodo() {
    const p = C.imp(S, 'periodo');
    return '<div class="stack"><p class="calc">I punti, il quadro e i suggerimenti contano i servizi da questa data in poi. Non si azzera mai da solo.</p>' +
      moduloHTML([{ k: 'inizio', l: 'Il conteggio parte dal', t: 'date' }], p) +
      '<div class="btns"><button class="btn primary" data-act="salvaPeriodo">Salva</button><button class="btn danger" data-act="azzera">Azzera conteggio da oggi</button></div>' +
      ((p.storico || []).length ? '<p class="label" style="margin-top:10px">Periodi precedenti</p><div class="card tight">' + p.storico.slice().reverse().map((x) => '<div class="row"><div class="grow">dal ' + C.fmtData(x.inizio) + ' al ' + C.fmtData(x.fine) + '</div><button class="btn small" data-act="vediPeriodo" data-a="' + x.inizio + '" data-b="' + x.fine + '">Vedi servizi</button></div>').join('') + '</div>' : '') +
      '<p class="calc">Azzerando, lo storico resta: i servizi dei periodi precedenti si vedono sempre nel registro Servizi e nelle schede.</p></div>';
  }

  const PARAMETRI = {
    turni: [{ k: 'puntiTurno', l: 'Punti per turno', t: 'number' }, { k: 'numTurni', l: 'Numero di turni', t: 'number' }, { k: 'passo', l: 'Ogni quanti giorni si monta', t: 'number' },
      { k: 'giorniImpegno', l: 'Giorni di impegno in tutto (con lo smontante)', t: 'number' }],
    giornaliero: [{ k: 'puntiGiorno', l: 'Punti per giorno', t: 'number' }, { k: 'moltExtra', l: 'Moltiplicatore ore fuori orario', t: 'number' },
      { k: 'soloFeriali', l: 'Solo dal lunedì al venerdì', t: 'check' }, { k: 'fineSettimana', l: 'Vale il moltiplicatore del fine settimana', t: 'check' }],
    comandata: [{ k: 'puntiOra', l: 'Punti per ogni ora fuori', t: 'number' }, { k: 'punti100km', l: 'Punti ogni 100 km', t: 'number' }],
    orario: [{ k: 'puntiOra', l: 'Punti per ora', t: 'number' }, { k: 'molt', l: 'Moltiplicatore', t: 'number' }],
    manuale: [], blocco: [],
  };
  function sezTipi() {
    return '<p class="calc">Ogni tipo ha un formato di calcolo. Tocca un tipo per cambiare punti, orari e requisiti.</p><div class="card tight">' + tipiOrdinati().map((t) => {
      const p = t.p || {};
      const val = { turni: () => C.fmtNumSmart(p.puntiTurno) + ' punti per turno · ' + p.numTurni + ' turni', giornaliero: () => (t.contaPunti ? C.fmtNumSmart(p.puntiGiorno) + ' punti al giorno' : 'senza punti'),
        comandata: () => C.fmtNumSmart(p.puntiOra) + ' per ora + ' + C.fmtNumSmart(p.punti100km) + ' ogni 100 km', orario: () => C.fmtNumSmart(p.puntiOra) + ' per ora × ' + C.fmtNumSmart(p.molt),
        manuale: () => 'punti scritti ogni volta', blocco: () => 'solo conteggio' }[t.formato]();
      return '<button class="row" data-act="modTipo" data-id="' + t.id + '"><div class="grow"><div class="t" style="font-size:15px">' + esc(t.nome) + (t.separata || !t.contaPunti ? ' <span class="tag grey">turnazione a parte</span>' : '') + '</div><div class="s">' + esc(val) + '</div></div>' + icon('chev') + '</button>';
    }).join('') + '</div><div class="btns" style="margin-top:12px"><button class="btn primary" data-act="nuovoTipo">' + icon('plus') + 'Nuovo tipo di servizio</button></div>';
  }
  function formTipo(t, formatoNuovo) {
    const nuovo = !t;
    const v = t ? JSON.parse(JSON.stringify(t)) : { nome: '', formato: formatoNuovo, contaPunti: formatoNuovo !== 'blocco', separata: formatoNuovo === 'blocco', blocca: ['turni', 'giornaliero', 'comandata', 'blocco'].includes(formatoNuovo), p: {}, req: { abilitazioni: [], gradoMin: '', gradoMax: '' }, ordine: L('tipiServizio').length };
    const f = v.formato;
    const comuni = [{ k: 'nome', l: 'Nome' }, { k: 'contaPunti', l: 'Conta nei punti', t: 'check' }, { k: 'separata', l: 'Turnazione a parte (propone chi ne ha fatti meno)', t: 'check' },
      { k: 'blocca', l: 'Occupa la persona (non proponibile per altro)', t: 'check' }];
    if (f === 'turni') comuni.push({ k: 'giornoTipico', l: 'Giorno in cui si monta di solito', t: 'select', o: [['', 'qualsiasi']].concat(optGiorni()) });
    const par = PARAMETRI[f];
    const req = [{ k: 'gradoMin', l: 'Dal grado', t: 'select', o: optGradi('nessun limite') }, { k: 'gradoMax', l: 'Fino al grado', t: 'select', o: optGradi('nessun limite') },
      { k: 'abilitazioni', l: 'Abilitazioni richieste', t: 'checks', o: optAbil() }];
    const orari = f === 'turni' || f === 'giornaliero';
    const orariHTML = orari ? '<p class="label" style="margin-top:14px">Orari per giorno' + (f === 'giornaliero' ? ' (vuoto = non si fa)' : ' del turno') + '</p><div class="card tight">' + [1, 2, 3, 4, 5, 6, 0].map((g) => {
      const o = (v.p.orari || {})[g] || ['', ''];
      return '<div class="field"><span>' + C.GIORNI_LUNGHI[g] + '</span><span style="display:flex;gap:8px;align-items:center;max-width:none"><input type="time" name="oi' + g + '" value="' + esc(o[0]) + '" aria-label="inizio ' + C.GIORNI_LUNGHI[g] + '" style="border:0;background:transparent;font-weight:600">–<input type="time" name="of' + g + '" value="' + esc(o[1]) + '" aria-label="fine ' + C.GIORNI_LUNGHI[g] + '" style="border:0;background:transparent;font-weight:600"></span></div>';
    }).join('') + '</div><p class="calc">Se l\'ora di fine è uguale o prima di quella di inizio, il turno finisce il giorno dopo.</p>' : '';
    apriSheet({
      titolo: nuovo ? 'Nuovo tipo · ' + C.FORMATI[f] : esc(v.nome),
      corpo: '<p class="calc">Formato: ' + esc(C.FORMATI[f]) + '</p>' + moduloHTML(comuni, v) +
        (par.length ? '<p class="label" style="margin-top:14px">Valenza</p>' + moduloHTML(par, v.p) : '') + orariHTML +
        '<p class="label" style="margin-top:14px">Requisiti</p>' + moduloHTML(req, v.req),
      bottoni: (nuovo ? [] : [{ l: 'Elimina', act: 'del', cls: 'danger' }]).concat([{ l: 'Annulla', act: 'chiudi' }, { l: 'Salva', act: 'ok', cls: 'primary' }]),
      acts: {
        chiudi: chiudiSheet,
        ok: async () => {
          const sh = $('.sheet');
          const o = leggi(sh, comuni);
          if (!o.nome) return toast('Scrivi il nome.');
          const np = Object.assign({}, v.p, leggi(sh, par));
          for (const x of par) if (x.t === 'number' && isNaN(np[x.k])) return toast('Controlla il campo "' + x.l + '".');
          if (orari) {
            np.orari = {};
            [0, 1, 2, 3, 4, 5, 6].forEach((g) => { const a = $('[name=oi' + g + ']', sh).value, b = $('[name=of' + g + ']', sh).value; if (a && b) np.orari[g] = [a, b]; });
          }
          const rec = Object.assign({}, v, o, { p: np, req: leggi(sh, req), id: v.id || C.uid() });
          if (rec.giornoTipico !== undefined && rec.giornoTipico !== '') rec.giornoTipico = Number(rec.giornoTipico);
          const cambiato = !nuovo && (JSON.stringify(t.p) !== JSON.stringify(rec.p) || t.contaPunti !== rec.contaPunti || t.blocca !== rec.blocca);
          const registrati = nuovo ? [] : L('servizi').filter((s) => s.tipoId === rec.id);
          chiudiSheet();
          await salva('tipiServizio', rec);
          if (cambiato && registrati.length) {
            const futuri = registrati.filter((s) => s.inizio.slice(0, 10) >= oggi());
            apriSheet({
              titolo: 'Hai cambiato la valenza', fisso: true,
              corpo: '<p>Ci sono ' + registrati.length + ' servizi di tipo "' + esc(rec.nome) + '" già registrati. Il nuovo calcolo vale:</p>',
              bottoni: [{ l: 'Solo per i servizi futuri (' + futuri.length + ')', act: 'fut' }, { l: 'Anche per quelli già registrati', act: 'tutti', cls: 'primary' }],
              acts: {
                fut: async () => { futuri.forEach((s) => C.ricalcola(S, s)); await salvaMolti(futuri.map((s) => ['servizi', s])); chiudiSheet(); toast('Ricalcolati ' + futuri.length + ' servizi futuri'); render(); },
                tutti: async () => { registrati.forEach((s) => C.ricalcola(S, s)); await salvaMolti(registrati.map((s) => ['servizi', s])); chiudiSheet(); toast('Ricalcolati ' + registrati.length + ' servizi'); render(); },
              },
            });
          } else { toast('Salvato'); render(); }
        },
        del: async () => {
          const n = L('servizi').filter((s) => s.tipoId === v.id).length;
          if (!(await chiedi('Eliminare "' + esc(v.nome) + '"?', n ? 'I ' + n + ' servizi già registrati restano con i loro punti, ma il tipo non si potrà più scegliere.' : 'Il tipo non si potrà più scegliere.', 'Elimina', true))) return;
          await elimina('tipiServizio', v); toast('Eliminato'); render();
        },
      },
    });
  }
  function nuovoTipo() {
    apriSheet({
      titolo: 'Nuovo tipo di servizio', corpo: '<p class="small">Scegli come si calcolano i punti:</p><div class="card tight">' + Object.keys(C.FORMATI).map((k) => '<button class="row" data-act="formato" data-f="' + k + '"><div class="grow"><div class="t" style="font-size:15px">' + esc(C.FORMATI[k]) + '</div></div>' + icon('chev') + '</button>').join('') + '</div>',
      bottoni: [{ l: 'Annulla', act: 'chiudi' }],
      acts: { chiudi: chiudiSheet, formato: (el) => formTipo(null, el.dataset.f) },
    });
  }
  function salvaImp(id, valori) { const r = Object.assign({}, C.imp(S, id), valori, { id }); return salva('impostazioni', r); }
  function sezioneModulo(id, campi, nota, trasforma) {
    const v = C.imp(S, id);
    return (nota ? '<p class="calc">' + nota + '</p>' : '') + moduloHTML(campi, trasforma ? trasforma.in(v) : v) +
      '<div class="btns" style="margin-top:12px"><button class="btn primary" data-act="salvaSez" data-id="' + id + '">Salva</button></div>';
  }
  const CAMPI_MOLT = () => [{ k: 'fsInizioGiorno', l: 'Fine settimana: inizia', t: 'select', o: optGiorni() }, { k: 'fsInizioOra', l: 'alle ore', t: 'time' },
    { k: 'fsFineGiorno', l: 'Finisce', t: 'select', o: optGiorni() }, { k: 'fsFineOra', l: 'alle ore', t: 'time' },
    { k: 'moltFineSettimana', l: 'Moltiplicatore fine settimana', t: 'number' }, { k: 'moltFestivo', l: 'Moltiplicatore festivi', t: 'number' },
    { k: 'moltSuperFestivo', l: 'Moltiplicatore super festivi', t: 'number' }, { k: 'pasquaSuper', l: 'Pasqua è super festivo (data automatica)', t: 'check' },
    { k: 'pasquettaFestivo', l: 'Lunedì dell\'Angelo è festivo (data automatica)', t: 'check' }];
  function sezMolt() {
    return sezioneModulo('calendario', CAMPI_MOLT(), 'Se un momento è sia fine settimana sia festivo, vale il moltiplicatore più alto (non si sommano e non si moltiplicano). Valgono solo le ore che cadono dentro la fascia. Per il S.I.C. il fine settimana non vale (vedi il tipo di servizio).');
  }
  function sezOrario() {
    const o = C.imp(S, 'orario').giorni || {};
    return '<p class="calc">Serve per le ore "fuori orario" (es. S.I.C.) e per riconoscere ritardi e uscite anticipate. Lascia vuoto un giorno non lavorativo.</p><div class="card tight">' + [1, 2, 3, 4, 5, 6, 0].map((g) => {
      const x = o[g] || ['', ''];
      return '<div class="field"><span>' + C.GIORNI_LUNGHI[g] + '</span><span style="display:flex;gap:8px;align-items:center;max-width:none"><input type="time" name="oi' + g + '" value="' + esc(x[0]) + '" aria-label="inizio" style="border:0;background:transparent;font-weight:600">–<input type="time" name="of' + g + '" value="' + esc(x[1]) + '" aria-label="fine" style="border:0;background:transparent;font-weight:600"></span></div>';
    }).join('') + '</div><div class="btns" style="margin-top:12px"><button class="btn primary" data-act="salvaOrario">Salva</button></div>';
  }
  function sezMezzi() {
    const el = C.imp(S, 'mezzi').elenco || [];
    return '<p class="calc">Il moltiplicatore vale solo sui chilometri della comandata. Il requisito è la patente o abilitazione che serve per guidare quel mezzo.</p><div class="card tight">' + el.map((m, i) => '<button class="row" data-act="modMezzo" data-i="' + i + '"><div class="grow"><div class="t" style="font-size:15px">' + esc(m.nome) + '</div><div class="s">km x' + C.fmtNumSmart(m.molt) + ' · richiede ' + esc((G('abilitazioni', m.requisito) || { nome: 'nessun requisito' }).nome) + '</div></div>' + icon('chev') + '</button>').join('') +
      '</div><div class="btns" style="margin-top:12px"><button class="btn primary" data-act="modMezzo" data-i="-1">' + icon('plus') + 'Aggiungi mezzo</button></div>';
  }
  function formMezzo(i) {
    const el = (C.imp(S, 'mezzi').elenco || []).slice();
    const v = i >= 0 ? el[i] : { nome: '', molt: 1, requisito: '' };
    const campi = [{ k: 'nome', l: 'Nome' }, { k: 'molt', l: 'Moltiplicatore km', t: 'number' }, { k: 'requisito', l: 'Requisito', t: 'select', o: [['', 'Nessuno']].concat(optAbil()) }];
    apriSheet({
      titolo: i >= 0 ? 'Modifica mezzo' : 'Nuovo mezzo', corpo: moduloHTML(campi, v),
      bottoni: (i >= 0 && el.length > 1 ? [{ l: 'Elimina', act: 'del', cls: 'danger' }] : []).concat([{ l: 'Annulla', act: 'chiudi' }, { l: 'Salva', act: 'ok', cls: 'primary' }]),
      acts: {
        chiudi: chiudiSheet,
        ok: async () => {
          const o = leggi($('.sheet'), campi);
          if (!o.nome) return toast('Scrivi il nome.');
          if (isNaN(o.molt)) o.molt = 1;
          if (i >= 0) el[i] = Object.assign({}, v, o); else el.push(Object.assign({ id: C.uid() }, o));
          await salvaImp('mezzi', { elenco: el }); chiudiSheet(); toast('Salvato'); render();
        },
        del: async () => { el.splice(i, 1); await salvaImp('mezzi', { elenco: el }); chiudiSheet(); toast('Eliminato'); render(); },
      },
    });
  }
  function sezGradi() {
    const g = C.gradiOrdinati(S);
    const cat = { truppa: 'truppa', graduato: 'graduati', sottufficiale: 'sottufficiali', ufficiale: 'ufficiali' };
    return '<p class="calc">Controlla l\'elenco: puoi rinominare, aggiungere e spostare i gradi. L\'ordine serve per ordinare il personale e per i requisiti dei servizi ("dal grado… fino al grado…").</p><div class="card tight">' + g.map((x, i) =>
      '<div class="row"><div class="grow"><div class="t" style="font-size:15px">' + esc(x.nome) + '</div><div class="s">' + esc(x.sigla) + ' · ' + cat[x.categoria] + '</div></div>' +
      '<button class="iconbtn" data-act="spostaGrado" data-id="' + x.id + '" data-d="-1" aria-label="Sposta su"' + (i === 0 ? ' disabled' : '') + '>' + icon('up') + '</button>' +
      '<button class="iconbtn" data-act="spostaGrado" data-id="' + x.id + '" data-d="1" aria-label="Sposta giù"' + (i === g.length - 1 ? ' disabled' : '') + '>' + icon('down') + '</button>' +
      '<button class="btn small" data-act="modGrado" data-id="' + x.id + '">Modifica</button></div>').join('') +
      '</div><div class="btns" style="margin-top:12px"><button class="btn primary" data-act="modGrado" data-id="">' + icon('plus') + 'Aggiungi grado</button></div>';
  }
  function formGrado(id) {
    const r = id ? G('gradi', id) : null;
    const campi = [{ k: 'nome', l: 'Nome' }, { k: 'sigla', l: 'Sigla' }, { k: 'categoria', l: 'Categoria', t: 'select', o: [['truppa', 'Truppa'], ['graduato', 'Graduati'], ['sottufficiale', 'Sottufficiali'], ['ufficiale', 'Ufficiali']] }];
    apriSheet({
      titolo: r ? 'Modifica grado' : 'Nuovo grado', corpo: moduloHTML(campi, r || { categoria: 'truppa' }) + (r ? '' : '<p class="calc">Il nuovo grado va in fondo: spostalo con le frecce.</p>'),
      bottoni: (r ? [{ l: 'Elimina', act: 'del', cls: 'danger' }] : []).concat([{ l: 'Annulla', act: 'chiudi' }, { l: 'Salva', act: 'ok', cls: 'primary' }]),
      acts: {
        chiudi: chiudiSheet,
        ok: async () => {
          const o = leggi($('.sheet'), campi);
          if (!o.nome) return toast('Scrivi il nome.');
          if (!o.sigla) o.sigla = o.nome;
          const maxOrd = Math.max(0, ...L('gradi').map((x) => x.ordine || 0));
          await salva('gradi', Object.assign({}, r || { ordine: maxOrd + 10 }, o, { id: (r && r.id) || C.uid() })); chiudiSheet(); toast('Salvato'); render();
        },
        del: async () => {
          if (L('persone').some((p) => p.gradoId === r.id)) { chiudiSheet(); return avviso('Grado in uso', 'Alcune persone hanno questo grado: cambialo prima nelle loro schede.'); }
          if (!(await chiedi('Eliminare ' + esc(r.nome) + '?', '', 'Elimina', true))) return;
          await elimina('gradi', r); toast('Eliminato'); render();
        },
      },
    });
  }
  async function spostaGrado(id, d) {
    const g = C.gradiOrdinati(S); const i = g.findIndex((x) => x.id === id); const j = i + d;
    if (j < 0 || j >= g.length) return;
    const a = Object.assign({}, g[i]), b = Object.assign({}, g[j]);
    const t = a.ordine; a.ordine = b.ordine; b.ordine = t;
    if (a.ordine === b.ordine) { a.ordine += d; }
    await salvaMolti([['gradi', a], ['gradi', b]]); render();
  }
  const CAMPI_RIT = () => [{ k: 'puntiRitardo', l: 'Punti per un ritardo', t: 'number' }, { k: 'puntiUscita', l: 'Punti per un\'uscita anticipata', t: 'number' },
    { k: 'soglia', l: 'Avviso oltre questo numero al mese', t: 'number' }];
  function sezRitardi() { return sezioneModulo('ritardi', CAMPI_RIT(), 'Ritardi e uscite anticipate si registrano dalla scheda della persona e tolgono punti. Nel Quadro compare un avviso per chi supera la soglia nel mese.'); }
  const CAMPI_PREMI = () => [{ k: 'nomeKm', l: 'Nome del premio per i km' }, { k: 'nomePunti', l: 'Nome del premio per i punti' }, { k: 'premioMese', l: 'Premio del mese' }, { k: 'premioAnno', l: 'Premio dell\'anno' }];
  function sezPremi() { return sezioneModulo('premi', CAMPI_PREMI(), 'Il premio per i km va a chi ha fatto più chilometri in comandata nel mese o nell\'anno; quello per i punti a chi ha totalizzato più punti. È solo per goliardia.'); }

  /* ================= azioni ================= */
  const ACT = {
    vai: (el) => { state.imp = null; vai(el.dataset.v); },
    apriPersona: (el) => { chiudiSheet(); vai('personale', el.dataset.id); },
    apriServizio: (el) => { chiudiSheet(); vai('servizi', el.dataset.id); },
    premi: (el) => { const p = state.premi; p.mese += Number(el.dataset.d); if (p.mese < 0) { p.mese = 11; p.anno--; } if (p.mese > 11) { p.mese = 0; p.anno++; } render(); },
    invia, ricevi, annullaUnione,
    incolla: formIncolla,
    nuovaPersona: () => formPersona(null),
    modPersona: (el) => formPersona(G('persone', el.dataset.id)),
    nota: (el) => formNota(el.dataset.id, el.dataset.c),
    modNota: (el) => { const n = G('note', el.dataset.id); if (n) formNota(n.personaId, n.categoria, n); },
    assenza: (el) => formAssenza(el.dataset.id),
    modAssenza: (el) => { const a = G('assenze', el.dataset.id); if (a) formAssenza(a.personaId, a); },
    storicoLungo: () => { state.pers.lungo = true; render(); },
    nuovaTipo: (el) => { state.nuova = Object.assign(valoriIniziali(G('tipiServizio', el.dataset.id)), { selez: [], manuali: {}, toccata: false }); state.mostraEsclusi = false; render(); },
    scegliAltro, confermaNuova,
    toggleEsclusi: () => { state.mostraEsclusi = !state.mostraEsclusi; aggiornaNuova(); },
    registraServizio: () => formServizio(null),
    modServizio: (el) => formServizio(G('servizi', el.dataset.id)),
    correggi: (el) => formCorreggi(G('servizi', el.dataset.id)),
    delServizio: async (el) => {
      const s = G('servizi', el.dataset.id);
      if (!(await chiedi('Eliminare questo servizio?', esc(descrivi('servizi', s)) + '. I punti delle persone verranno tolti.', 'Elimina', true))) return;
      await elimina('servizi', s); toast('Eliminato'); vai('servizi');
    },
    sezione: (el) => { state.imp = el.dataset.id || null; render(); },
    modSemplice: (el) => formSemplice(el.dataset.s, el.dataset.id),
    modTipo: (el) => formTipo(G('tipiServizio', el.dataset.id)),
    nuovoTipo,
    modMezzo: (el) => formMezzo(Number(el.dataset.i)),
    modGrado: (el) => formGrado(el.dataset.id),
    spostaGrado: (el) => spostaGrado(el.dataset.id, Number(el.dataset.d)),
    salvaSez: async (el) => {
      const id = el.dataset.id;
      const campi = { calendario: CAMPI_MOLT, ritardi: CAMPI_RIT, premi: CAMPI_PREMI }[id]();
      const o = leggi($('main'), campi);
      for (const c of campi) if (c.t === 'number' && isNaN(o[c.k])) return toast('Controlla il campo "' + c.l + '".');
      if (id === 'calendario') { o.fsInizioGiorno = Number(o.fsInizioGiorno); o.fsFineGiorno = Number(o.fsFineGiorno); }
      await salvaImp(id, o);
      toast('Salvato. Vale per i servizi che registrerai da ora.'); render();
    },
    salvaOrario: async () => {
      const giorni = {};
      [0, 1, 2, 3, 4, 5, 6].forEach((g) => { const a = $('main [name=oi' + g + ']').value, b = $('main [name=of' + g + ']').value; if (a && b) giorni[g] = [a, b]; });
      await salvaImp('orario', { giorni }); toast('Salvato'); render();
    },
    salvaPeriodo: async () => {
      const v = $('main [name=inizio]').value;
      if (!v) return toast('Scegli una data.');
      await salvaImp('periodo', { inizio: v }); state.serv.dal = ''; toast('Salvato'); render();
    },
    azzera: async () => {
      const p = C.imp(S, 'periodo'); const o = oggi();
      if (!(await chiedi('Azzerare il conteggio?', 'Da oggi (' + C.fmtData(o) + ') tutti ripartono da zero punti. Lo storico resta e il periodo dal ' + C.fmtData(p.inizio) + ' si potrà sempre consultare.', 'Azzera', true))) return;
      const storico = (p.storico || []).concat([{ inizio: p.inizio, fine: C.isoDate(C.addDays(C.parseDT(o), -1)) }]);
      await salvaImp('periodo', { inizio: o, storico }); state.serv.dal = ''; toast('Conteggio azzerato'); render();
    },
    vediPeriodo: (el) => { state.serv = { tipo: '', persona: '', dal: el.dataset.a, al: el.dataset.b }; vai('servizi'); },
    aggiorna: () => { if (swReg && swReg.waiting) swReg.waiting.postMessage('skipWaiting'); else location.reload(); },
  };
  document.addEventListener('click', (e) => {
    const el = e.target.closest('[data-act]');
    if (!el) return;
    const a = el.dataset.act;
    if (el.closest('.sheet') && sheetActs[a]) { e.preventDefault(); sheetActs[a](el); return; }
    if (ACT[a]) { e.preventDefault(); ACT[a](el); }
  });
  document.addEventListener('input', (e) => {
    const el = e.target;
    if (el.dataset.in === 'cercaPers') {
      state.pers.q = el.value;
      const pos = el.selectionStart;
      render();
      const n = $('input[data-in=cercaPers]'); if (n) { n.focus(); try { n.setSelectionRange(pos, pos); } catch (x) { /* */ } }
      return;
    }
    if (el.closest('#nuova-form') && state.nuova) {
      const tipo = G('tipiServizio', state.nuova.tipoId);
      const prima = state.nuova.numero;
      state.nuova = Object.assign(state.nuova, leggiAttivita($('#nuova-form'), tipo, state.nuova));
      state.nuova.note = ($('#nuova-form [name=note]') || {}).value || '';
      if (state.nuova.numero !== prima) state.nuova.toccata = false;
      clearTimeout(state._t); state._t = setTimeout(aggiornaNuova, 150);
    }
  });
  document.addEventListener('change', (e) => {
    const el = e.target;
    if (el.dataset.pick && state.nuova) {
      const v = state.nuova; v.toccata = true;
      if (el.checked) { if (!v.selez.includes(el.dataset.pick)) v.selez.push(el.dataset.pick); } else v.selez = v.selez.filter((x) => x !== el.dataset.pick);
      aggiornaNuova(); return;
    }
    const ch = el.dataset.ch;
    if (!ch) return;
    if (ch === 'ordPers') state.pers.ord = el.value;
    if (ch === 'filtroPers') state.pers.filtro = el.value;
    if (ch === 'storicoTutto') { state.pers.tutto = el.checked; state.pers.lungo = false; }
    if (ch === 'fTipo') state.serv.tipo = el.value;
    if (ch === 'fPersona') state.serv.persona = el.value;
    if (ch === 'fDal') state.serv.dal = el.value;
    if (ch === 'fAl') state.serv.al = el.value;
    render();
  });

  /* ================= avvio ================= */
  function bannerAggiornamento() {
    if ($('#banner-agg')) return;
    const b = document.createElement('div');
    b.className = 'banner'; b.id = 'banner-agg'; b.setAttribute('role', 'status');
    b.innerHTML = '<div style="flex:1">È disponibile una nuova versione di TRASPARENZA. I tuoi dati restano.</div><button class="btn small" data-act="aggiorna">Aggiorna</button>';
    document.body.prepend(b);
  }
  function registraSW() {
    if (!('serviceWorker' in navigator)) return;
    navigator.serviceWorker.register('sw.js').then((reg) => {
      swReg = reg;
      if (reg.waiting && navigator.serviceWorker.controller) bannerAggiornamento();
      reg.addEventListener('updatefound', () => {
        const nw = reg.installing;
        if (nw) nw.addEventListener('statechange', () => { if (nw.state === 'installed' && navigator.serviceWorker.controller) bannerAggiornamento(); });
      });
      setInterval(() => reg.update().catch(() => {}), 60 * 60 * 1000);
    }).catch(() => {});
    let ricaricato = false;
    navigator.serviceWorker.addEventListener('controllerchange', () => { if (!ricaricato) { ricaricato = true; location.reload(); } });
  }
  async function avvio() {
    try {
      db = await apriDB();
      const { D, vuoto } = await caricaTutto();
      if (vuoto) {
        S = C.seed();
        const tutti = [];
        C.STORES.forEach((s) => Object.values(S[s]).forEach((r) => tutti.push([s, r])));
        await scriviRec(tutti);
      } else {
        S = D;
        // aggiunge eventuali voci iniziali nuove introdotte da versioni successive
        const base = C.seed(); const agg = [];
        C.STORES.forEach((s) => Object.values(base[s]).forEach((r) => { if (!S[s][r.id]) { S[s][r.id] = r; agg.push([s, r]); } }));
        if (agg.length) await scriviRec(agg);
      }
      // aggiornamenti dei dati portati dalle nuove versioni (una volta sola per dispositivo)
      const ag = C.aggiornamenti(S, META.aggiornamenti || []);
      if (ag.cambi.length) await salvaMolti(ag.cambi);
      if (ag.nuovi.length) await setMeta('aggiornamenti', (META.aggiornamenti || []).concat(ag.nuovi));
      if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});
    } catch (e) {
      document.body.innerHTML = '<div style="padding:30px;font-family:-apple-system,sans-serif"><h2>Impossibile aprire i dati</h2><p>' + esc(e.message || e) + '</p><p>Su iPhone, l\'app non funziona in Navigazione privata.</p></div>';
      return;
    }
    render();
    registraSW();
  }
  window.TRASPARENZA = { stato: () => ({ S, META, state }) }; // per i test
  avvio();
})();
