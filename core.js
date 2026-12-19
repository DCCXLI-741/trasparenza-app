/* TRASPARENZA - nucleo: dati, calcolo punti, suggerimenti, unione archivi.
   Funziona sia nel browser (window.TCore) sia in Node (per i test). */
(function (root) {
  'use strict';

  const VERSIONE = '1.0.1';
  const FORMATO_ARCHIVIO = 1;
  const STORES = ['impostazioni', 'gradi', 'abilitazioni', 'settori', 'tipiAssenza', 'festivita',
    'tipiServizio', 'persone', 'assenze', 'servizi', 'note'];

  /* ---------------- utilità date ---------------- */
  const pad = (n) => String(n).padStart(2, '0');
  function parseDT(s) { // 'YYYY-MM-DD' o 'YYYY-MM-DDTHH:MM' -> Date locale
    if (s instanceof Date) return new Date(s.getTime());
    const [d, t] = String(s).split('T');
    const [y, m, g] = d.split('-').map(Number);
    let hh = 0, mm = 0;
    if (t) { [hh, mm] = t.split(':').map(Number); }
    return new Date(y, m - 1, g, hh, mm, 0, 0);
  }
  function isoDate(d) { return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); }
  function isoDT(d) { return isoDate(d) + 'T' + pad(d.getHours()) + ':' + pad(d.getMinutes()); }
  function addDays(d, n) { const x = new Date(d.getTime()); x.setDate(x.getDate() + n); return x; }
  function atTime(d, hhmm) {
    const x = new Date(d.getFullYear(), d.getMonth(), d.getDate(), 0, 0, 0, 0);
    if (hhmm === '24:00') return addDays(x, 1);
    const [h, m] = hhmm.split(':').map(Number);
    x.setHours(h, m, 0, 0);
    return x;
  }
  function fmtData(s) { // gg/mm/aaaa
    if (!s) return '';
    const d = parseDT(s);
    return pad(d.getDate()) + '/' + pad(d.getMonth() + 1) + '/' + d.getFullYear();
  }
  const GIORNI = ['dom', 'lun', 'mar', 'mer', 'gio', 'ven', 'sab'];
  const GIORNI_LUNGHI = ['domenica', 'lunedì', 'martedì', 'mercoledì', 'giovedì', 'venerdì', 'sabato'];
  const MESI = ['gennaio', 'febbraio', 'marzo', 'aprile', 'maggio', 'giugno', 'luglio', 'agosto',
    'settembre', 'ottobre', 'novembre', 'dicembre'];
  function fmtGiorno(s) { const d = parseDT(s); return GIORNI[d.getDay()] + ' ' + fmtData(s); }
  function fmtOra(s) { const d = parseDT(s); return pad(d.getHours()) + ':' + pad(d.getMinutes()); }
  function fmtNum(n, dec = 1) {
    if (n === null || n === undefined || isNaN(n)) return '—';
    const n6 = Math.round(n * 1e6) / 1e6; // evita errori come 17,549999 → 17,5
    const r = Math.round(n6 * Math.pow(10, dec)) / Math.pow(10, dec);
    const neg = r < 0;
    let [i, f] = Math.abs(r).toFixed(dec).split('.');
    i = i.replace(/\B(?=(\d{3})+(?!\d))/g, '.');
    return (neg ? '−' : '') + i + (dec > 0 ? ',' + f : '');
  }
  function fmtNumSmart(n) { // 0,3 / 1,5 / 4 / 0,45
    if (Math.abs(n - Math.round(n)) < 1e-9) return fmtNum(n, 0);
    if (Math.abs(n * 10 - Math.round(n * 10)) < 1e-9) return fmtNum(n, 1);
    return fmtNum(n, 2);
  }
  function fmtDelta(n) { return (n > 0.049 ? '+' : '') + fmtNum(n, 1); }
  function oggiISO() { return isoDate(new Date()); }
  function giorniTra(a, b) { return Math.round((parseDT(b) - parseDT(a)) / 86400000); }

  function pasqua(anno) { // algoritmo di Gauss/Meeus
    const a = anno % 19, b = Math.floor(anno / 100), c = anno % 100, d = Math.floor(b / 4), e = b % 4;
    const f = Math.floor((b + 8) / 25), g = Math.floor((b - f + 1) / 3);
    const h = (19 * a + b - d - g + 15) % 30, i = Math.floor(c / 4), k = c % 4;
    const l = (32 + 2 * e + 2 * i - h - k) % 7, m = Math.floor((a + 11 * h + 22 * l) / 451);
    const mese = Math.floor((h + l - 7 * m + 114) / 31), giorno = ((h + l - 7 * m + 114) % 31) + 1;
    return new Date(anno, mese - 1, giorno);
  }

  function uid() {
    if (root.crypto && root.crypto.randomUUID) return root.crypto.randomUUID();
    return 'id-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 10);
  }

  /* ---------------- dati iniziali ---------------- */
  const T0 = 1; // data di modifica dei dati iniziali: uguale su tutti i dispositivi
  function seed() {
    const S = {};
    STORES.forEach((s) => { S[s] = {}; });
    const put = (store, rec) => { S[store][rec.id] = Object.assign({ updatedAt: T0, deleted: false }, rec); };

    const gradi = [
      ['soldato', 'Soldato', 'Sol.', 'truppa'], ['caporale', 'Caporale', 'C.le', 'truppa'],
      ['caporal-maggiore', 'Caporal maggiore', 'C.le Magg.', 'truppa'],
      ['primo-caporal-maggiore', 'Primo caporal maggiore', '1° C.le Magg.', 'graduato'],
      ['graduato', 'Graduato', 'Grd.', 'graduato'], ['graduato-scelto', 'Graduato scelto', 'Grd. Sc.', 'graduato'],
      ['graduato-capo', 'Graduato capo', 'Grd. Ca.', 'graduato'], ['graduato-aiutante', 'Graduato aiutante', 'Grd. A.', 'graduato'],
      ['sergente', 'Sergente', 'Serg.', 'sottufficiale'], ['sergente-maggiore', 'Sergente maggiore', 'Serg. Magg.', 'sottufficiale'],
      ['sergente-maggiore-capo', 'Sergente maggiore capo', 'Serg. Magg. Ca.', 'sottufficiale'],
      ['sergente-maggiore-aiutante', 'Sergente maggiore aiutante', 'Serg. Magg. A.', 'sottufficiale'],
      ['maresciallo', 'Maresciallo', 'Mar.', 'sottufficiale'], ['maresciallo-ordinario', 'Maresciallo ordinario', 'Mar. Ord.', 'sottufficiale'],
      ['maresciallo-capo', 'Maresciallo capo', 'Mar. Ca.', 'sottufficiale'], ['primo-maresciallo', 'Primo maresciallo', '1° Mar.', 'sottufficiale'],
      ['luogotenente', 'Luogotenente', 'Lgt.', 'sottufficiale'], ['primo-luogotenente', 'Primo luogotenente', '1° Lgt.', 'sottufficiale'],
      ['sottotenente', 'Sottotenente', 'S.Ten.', 'ufficiale'], ['tenente', 'Tenente', 'Ten.', 'ufficiale'],
      ['capitano', 'Capitano', 'Cap.', 'ufficiale'], ['maggiore', 'Maggiore', 'Magg.', 'ufficiale'],
      ['tenente-colonnello', 'Tenente colonnello', 'Ten. Col.', 'ufficiale'], ['colonnello', 'Colonnello', 'Col.', 'ufficiale'],
    ];
    gradi.forEach((g, i) => put('gradi', { id: 'g-' + g[0], nome: g[1], sigla: g[2], categoria: g[3], ordine: (i + 1) * 10 }));

    [['ab-guardia', 'Abilitato alla guardia'], ['ab-patente-b', 'Patente B'], ['ab-patente-c', 'Patente C'],
      ['ab-patente-ce', 'Patente CE'], ['ab-patente-d', 'Patente D'], ['ab-adr', 'ADR']]
      .forEach((a, i) => put('abilitazioni', { id: a[0], nome: a[1], ordine: i }));

    [['st-squadra-comando', 'Squadra comando'], ['st-deposito-carburanti', 'Deposito carburanti'],
      ['st-comando-reggimento', 'Comando di reggimento']]
      .forEach((s) => put('settori', { id: s[0], nome: s[1], creditoSettimanale: 5 }));

    [['as-licenza', 'Licenza'], ['as-malattia', 'Malattia'], ['as-missione', 'Missione'], ['as-corso', 'Corso'], ['as-altro', 'Altro']]
      .forEach((a, i) => put('tipiAssenza', { id: a[0], nome: a[1], ordine: i }));

    [['fe-capodanno', 'Capodanno', '01-01', 'super'], ['fe-epifania', 'Epifania', '01-06', 'festivo'],
      ['fe-liberazione', 'Festa della Liberazione', '04-25', 'festivo'], ['fe-lavoro', 'Festa del lavoro', '05-01', 'festivo'],
      ['fe-repubblica', 'Festa della Repubblica', '06-02', 'festivo'], ['fe-ferragosto', 'Ferragosto', '08-15', 'festivo'],
      ['fe-ognissanti', 'Ognissanti', '11-01', 'festivo'], ['fe-immacolata', 'Immacolata', '12-08', 'festivo'],
      ['fe-natale', 'Natale', '12-25', 'super'], ['fe-santo-stefano', 'Santo Stefano', '12-26', 'super']]
      .forEach((f) => put('festivita', { id: f[0], nome: f[1], data: f[2], tipo: f[3] }));

    put('impostazioni', {
      id: 'calendario', fsInizioGiorno: 5, fsInizioOra: '12:00', fsFineGiorno: 0, fsFineOra: '24:00',
      moltFineSettimana: 2, moltFestivo: 2, moltSuperFestivo: 3, pasquaSuper: true, pasquettaFestivo: true,
    });
    put('impostazioni', { id: 'orario', giorni: { 1: ['08:00', '16:30'], 2: ['08:00', '16:30'], 3: ['08:00', '16:30'], 4: ['08:00', '16:30'], 5: ['08:00', '12:00'] } });
    put('impostazioni', { id: 'periodo', inizio: isoDate(new Date(new Date().getFullYear(), 0, 1)), storico: [] });
    put('impostazioni', { id: 'ritardi', puntiRitardo: -0.5, puntiUscita: -0.5, soglia: 3 });
    put('impostazioni', { id: 'premi', nomeKm: 'Conduttore', nomePunti: 'Pilastro', premioMese: 'Un caffè con il comandante', premioAnno: '' });
    put('impostazioni', {
      id: 'mezzi', elenco: [
        { id: 'normale', nome: 'Normale', molt: 1, requisito: 'ab-patente-b' },
        { id: 'pesante', nome: 'Pesante', molt: 1.5, requisito: 'ab-patente-c' },
        { id: 'adr', nome: 'ADR o speciale', molt: 2, requisito: 'ab-adr' }],
    });

    const orTurno = { 0: ['08:00', '08:00'], 1: ['15:00', '08:00'], 2: ['15:00', '08:00'], 3: ['15:00', '08:00'], 4: ['15:00', '08:00'], 5: ['12:00', '08:00'], 6: ['08:00', '08:00'] };
    const orSic = { 1: ['07:00', '17:00'], 2: ['07:00', '17:00'], 3: ['07:00', '17:00'], 4: ['07:00', '17:00'], 5: ['07:00', '13:00'] };
    const finoGA = { gradoMin: '', gradoMax: 'g-graduato-aiutante' };
    const tipi = [
      { id: 'ts-guardia-lunga', nome: 'Guardia lunga', formato: 'turni', contaPunti: true, separata: false, blocca: true,
        p: { puntiTurno: 4, numTurni: 4, passo: 2, giorniImpegno: 7, orari: orTurno }, req: Object.assign({ abilitazioni: ['ab-guardia'] }, finoGA), giornoTipico: 4 },
      { id: 'ts-guardia-corta', nome: 'Guardia corta', formato: 'turni', contaPunti: true, separata: false, blocca: true,
        p: { puntiTurno: 4, numTurni: 3, passo: 2, giorniImpegno: 7, orari: orTurno }, req: Object.assign({ abilitazioni: ['ab-guardia'] }, finoGA), giornoTipico: 5 },
      { id: 'ts-sic', nome: 'S.I.C.', formato: 'giornaliero', contaPunti: true, separata: false, blocca: true,
        p: { puntiGiorno: 2, orari: orSic, soloFeriali: true, moltExtra: 1.5, fineSettimana: false }, req: Object.assign({ abilitazioni: [] }, finoGA) },
      { id: 'ts-comandata', nome: 'Comandata', formato: 'comandata', contaPunti: true, separata: false, blocca: true,
        p: { puntiOra: 0.3, punti100km: 0.5 }, req: Object.assign({ abilitazioni: [] }, finoGA) },
      { id: 'ts-straordinario', nome: 'Straordinario', formato: 'orario', contaPunti: true, separata: false, blocca: false,
        p: { puntiOra: 0.3, molt: 1.5 }, req: { abilitazioni: [], gradoMin: '', gradoMax: '' } },
      { id: 'ts-attivita', nome: 'Attività varie', formato: 'manuale', contaPunti: true, separata: false, blocca: false,
        p: {}, req: { abilitazioni: [], gradoMin: '', gradoMax: '' } },
      { id: 'ts-sdi', nome: 'Sottufficiale di ispezione', formato: 'giornaliero', contaPunti: false, separata: true, blocca: true,
        p: { puntiGiorno: 0, orari: orSic, soloFeriali: true, moltExtra: 1, fineSettimana: false }, req: { abilitazioni: [], gradoMin: 'g-graduato-aiutante', gradoMax: 'g-sergente' } },
      { id: 'ts-picchetto', nome: 'Ufficiale di picchetto', formato: 'giornaliero', contaPunti: false, separata: true, blocca: true,
        p: { puntiGiorno: 0, orari: orTurno, soloFeriali: false, moltExtra: 1, fineSettimana: true }, req: { abilitazioni: [], gradoMin: 'g-sergente-maggiore', gradoMax: 'g-primo-luogotenente' } },
      { id: 'ts-polveriera', nome: 'Polveriera', formato: 'blocco', contaPunti: false, separata: true, blocca: true,
        p: {}, req: { abilitazioni: [], gradoMin: '', gradoMax: '' } },
    ];
    tipi.forEach((t, i) => put('tipiServizio', Object.assign({ ordine: i }, t)));
    return S;
  }

  const FORMATI = {
    turni: 'A turni (guardia)',
    giornaliero: 'A giornate (S.I.C., ispezione, picchetto)',
    comandata: 'Comandata (ore fuori e chilometri)',
    orario: 'A ore (straordinario)',
    manuale: 'Punti scritti a mano',
    blocco: 'Periodo senza punti (polveriera)',
  };

  /* ---------------- accesso ai dati ---------------- */
  function list(S, store) { return Object.values(S[store] || {}).filter((r) => !r.deleted); }
  function get(S, store, id) { const r = (S[store] || {})[id]; return r && !r.deleted ? r : null; }
  function imp(S, id) { return get(S, 'impostazioni', id) || {}; }
  function gradiOrdinati(S) { return list(S, 'gradi').sort((a, b) => a.ordine - b.ordine); }
  function grado(S, id) { return get(S, 'gradi', id); }
  function nomePersona(S, p, conNome) {
    if (!p) return '—';
    const g = grado(S, p.gradoId);
    const n = conNome ? p.cognome + ' ' + p.nome : p.cognome + ' ' + (p.nome ? p.nome.charAt(0) + '.' : '');
    return (g ? g.sigla + ' ' : '') + n;
  }

  /* ---------------- calendario e moltiplicatori ---------------- */
  function mappaFestivi(S, anno) {
    const m = {};
    list(S, 'festivita').forEach((f) => {
      const key = f.data.length === 5 ? anno + '-' + f.data : f.data;
      if (key.startsWith(String(anno))) m[key] = { tipo: f.tipo, nome: f.nome };
    });
    const c = imp(S, 'calendario');
    const p = pasqua(anno);
    if (c.pasquaSuper) m[isoDate(p)] = { tipo: 'super', nome: 'Pasqua' };
    if (c.pasquettaFestivo) m[isoDate(addDays(p, 1))] = m[isoDate(addDays(p, 1))] || { tipo: 'festivo', nome: 'Lunedì dell\'Angelo' };
    return m;
  }
  function Calendario(S) {
    const c = imp(S, 'calendario');
    const cache = {};
    const fest = (d) => {
      const y = d.getFullYear();
      if (!cache[y]) cache[y] = mappaFestivi(S, y);
      return cache[y][isoDate(d)];
    };
    const inFineSettimana = (d) => { // finestra da (giorno,ora) a (giorno,ora), anche a cavallo della settimana
      const min = (g, hhmm) => g * 1440 + (hhmm === '24:00' ? 1440 : (Number(hhmm.split(':')[0]) * 60 + Number(hhmm.split(':')[1])));
      const x = d.getDay() * 1440 + d.getHours() * 60 + d.getMinutes();
      const a = min(c.fsInizioGiorno, c.fsInizioOra);
      let b = min(c.fsFineGiorno, c.fsFineOra);
      if (b <= a) b += 7 * 1440;
      return (x >= a && x < b) || (x + 7 * 1440 >= a && x + 7 * 1440 < b);
    };
    return {
      molt(d, conFineSettimana) {
        let m = 1, motivo = '';
        if (conFineSettimana && inFineSettimana(d) && c.moltFineSettimana > m) { m = c.moltFineSettimana; motivo = 'fine settimana'; }
        const f = fest(d);
        if (f) {
          const v = f.tipo === 'super' ? c.moltSuperFestivo : c.moltFestivo;
          if (v > m) { m = v; motivo = f.nome; }
        }
        return { m, motivo };
      },
      festivo: fest,
      inFineSettimana,
    };
  }
  function inOrarioNormale(S, d) {
    const o = imp(S, 'orario').giorni || {};
    const g = o[d.getDay()];
    if (!g) return false;
    const x = d.getHours() * 60 + d.getMinutes();
    const [a, b] = g.map((t) => Number(t.split(':')[0]) * 60 + Number(t.split(':')[1]));
    return x >= a && x < b;
  }

  // Scorre un intervallo a passi di 5 minuti e somma minuti x moltiplicatore.
  function pesaIntervallo(S, cal, inizio, fine, opz) {
    const STEP = 5;
    let minuti = 0, pesati = 0;
    const motivi = {};
    for (let t = inizio.getTime(); t < fine.getTime(); t += STEP * 60000) {
      const d = new Date(t);
      let m = opz.base || 1, motivo = '';
      const c = cal.molt(d, opz.fineSettimana);
      if (c.m > m) { m = c.m; motivo = c.motivo; }
      if (opz.moltExtra && opz.moltExtra > m && !inOrarioNormale(S, d)) { m = opz.moltExtra; motivo = 'fuori orario'; }
      minuti += STEP; pesati += STEP * m;
      if (m !== (opz.base || 1)) { const k = motivo + '|' + m; motivi[k] = (motivi[k] || 0) + STEP; }
    }
    return { ore: minuti / 60, orePesate: pesati / 60, motivi };
  }
  function descriviMotivi(motivi) {
    return Object.keys(motivi).map((k) => {
      const [mot, m] = k.split('|');
      return fmtNumSmart(motivi[k] / 60) + ' ore x' + fmtNumSmart(Number(m)) + ' (' + mot + ')';
    }).join(', ');
  }
  function orarioGiorno(orari, d) {
    const o = orari[d.getDay()];
    if (!o) return null;
    const s = atTime(d, o[0]);
    let e = atTime(d, o[1]);
    if (e <= s) e = addDays(e, 1);
    return [s, e];
  }

  /* ---------------- calcolo di un servizio ---------------- */
  // servizio: { tipoId, inizio, fine, km, mezzo, notti, puntiManuali, ... }
  // restituisce { punti, spiegazione, ore, occupato: [[inizioISO, fineISO]], notti, km }
  function calcola(S, servizio, tipo) {
    tipo = tipo || get(S, 'tipiServizio', servizio.tipoId);
    if (!tipo) return { punti: 0, spiegazione: 'Tipo di servizio non trovato', ore: 0, occupato: [], notti: 0, km: 0 };
    const cal = Calendario(S);
    const p = tipo.p || {};
    const r = { punti: 0, spiegazione: '', ore: 0, occupato: [], notti: 0, km: 0 };
    const occ = (a, b) => r.occupato.push([isoDT(a), isoDT(b)]);

    if (tipo.formato === 'turni') {
      const giorno0 = parseDT(servizio.inizio.slice(0, 10));
      const parti = [];
      let ultimaFine = giorno0;
      for (let i = 0; i < (p.numTurni || 1); i++) {
        const g = addDays(giorno0, i * (p.passo || 1));
        const oi = orarioGiorno(p.orari || {}, g);
        if (!oi) continue;
        const w = pesaIntervallo(S, cal, oi[0], oi[1], { fineSettimana: true });
        const f = w.ore ? w.orePesate / w.ore : 1;
        const pt = (p.puntiTurno || 0) * f;
        r.punti += pt; r.ore += w.ore;
        if (oi[1] > ultimaFine) ultimaFine = oi[1];
        if (Math.abs(f - 1) > 1e-6) parti.push('turno di ' + GIORNI[g.getDay()] + ' ' + fmtData(isoDate(g)) + ' x' + fmtNumSmart(Math.round(f * 100) / 100) + ' (' + descriviMotivi(w.motivi) + ')');
      }
      const fineImp = addDays(giorno0, p.giorniImpegno || 1);
      occ(giorno0, fineImp > ultimaFine ? fineImp : ultimaFine);
      r.spiegazione = tipo.nome + ': ' + (p.numTurni || 1) + ' turni × ' + fmtNumSmart(p.puntiTurno || 0) + ' punti' +
        (parti.length ? '; ' + parti.join('; ') : '') + ' = ' + fmtNum(r.punti) + ' punti';
    } else if (tipo.formato === 'giornaliero') {
      const dal = parseDT((servizio.inizio || '').slice(0, 10));
      const al = parseDT((servizio.fine || servizio.inizio).slice(0, 10));
      let giorni = 0;
      const parti = [];
      for (let g = dal; g <= al; g = addDays(g, 1)) {
        if (p.soloFeriali && (g.getDay() === 0 || g.getDay() === 6)) continue;
        const oi = orarioGiorno(p.orari || {}, g);
        if (!oi) continue;
        giorni++;
        const w = pesaIntervallo(S, cal, oi[0], oi[1], { fineSettimana: !!p.fineSettimana, moltExtra: p.moltExtra });
        const f = w.ore ? w.orePesate / w.ore : 1;
        r.punti += (p.puntiGiorno || 0) * f; r.ore += w.ore;
        occ(oi[0], oi[1]);
        if (Math.abs(f - 1) > 1e-6) parti.push(GIORNI[g.getDay()] + ' ' + fmtData(isoDate(g)) + ': ' + descriviMotivi(w.motivi));
      }
      r.giorni = giorni;
      if (!tipo.contaPunti) {
        r.punti = 0;
        r.spiegazione = tipo.nome + ': ' + giorni + (giorni === 1 ? ' giorno' : ' giorni') + ' · turnazione a parte, senza punti';
      } else {
        r.spiegazione = tipo.nome + ': ' + giorni + (giorni === 1 ? ' giorno' : ' giorni') + ' × ' + fmtNumSmart(p.puntiGiorno || 0) + ' punti' +
          (parti.length ? '; ' + parti.join('; ') : '') + ' = ' + fmtNum(r.punti) + ' punti';
      }
    } else if (tipo.formato === 'comandata') {
      const a = parseDT(servizio.inizio), b = parseDT(servizio.fine || servizio.inizio);
      const w = pesaIntervallo(S, cal, a, b, { fineSettimana: true });
      const mezzi = imp(S, 'mezzi').elenco || [];
      const mz = mezzi.find((m) => m.id === servizio.mezzo) || mezzi[0] || { nome: 'Normale', molt: 1 };
      const km = Number(servizio.km) || 0;
      const pOre = (p.puntiOra || 0) * w.orePesate;
      const pKm = km / 100 * (p.punti100km || 0) * (mz.molt || 1);
      r.punti = pOre + pKm; r.ore = w.ore; r.km = km;
      r.notti = servizio.notti !== undefined && servizio.notti !== '' ? Number(servizio.notti) : contaNotti(a, b);
      occ(a, b);
      r.spiegazione = tipo.nome + ': ' + fmtNumSmart(Math.round(w.ore * 10) / 10) + ' ore fuori × ' + fmtNumSmart(p.puntiOra || 0) +
        (Object.keys(w.motivi).length ? ' (di cui ' + descriviMotivi(w.motivi) + ')' : '') + ' = ' + fmtNum(pOre) +
        ' + ' + fmtNum(km, 0) + ' km × ' + fmtNumSmart(p.punti100km || 0) + '/100' + ((mz.molt || 1) !== 1 ? ' × ' + fmtNumSmart(mz.molt) + ' (mezzo ' + mz.nome.toLowerCase() + ')' : '') +
        ' = ' + fmtNum(pKm) + ' → ' + fmtNum(r.punti) + ' punti' +
        (r.notti ? ' (' + r.notti + (r.notti === 1 ? ' notte' : ' notti') + ' fuori sede)' : '');
    } else if (tipo.formato === 'orario') {
      const a = parseDT(servizio.inizio), b = parseDT(servizio.fine || servizio.inizio);
      const w = pesaIntervallo(S, cal, a, b, { fineSettimana: true, base: p.molt || 1 });
      r.punti = (p.puntiOra || 0) * w.orePesate; r.ore = w.ore;
      if (tipo.blocca) occ(a, b);
      r.spiegazione = tipo.nome + ': ' + fmtNumSmart(Math.round(w.ore * 100) / 100) + ' ore × ' + fmtNumSmart(p.puntiOra || 0) + ' × ' + fmtNumSmart(p.molt || 1) +
        (Object.keys(w.motivi).length ? ' (' + descriviMotivi(w.motivi) + ')' : '') + ' = ' + fmtNum(r.punti) + ' punti';
    } else if (tipo.formato === 'manuale') {
      r.punti = Number(servizio.puntiManuali) || 0;
      if (servizio.fine && servizio.fine !== servizio.inizio) {
        const a = parseDT(servizio.inizio), b = parseDT(servizio.fine);
        r.ore = Math.max(0, (b - a) / 3600000);
        if (tipo.blocca) occ(a, b);
      }
      r.spiegazione = tipo.nome + ': ' + fmtNum(r.punti) + ' punti assegnati a mano';
    } else if (tipo.formato === 'blocco') {
      const a = parseDT((servizio.inizio || '').slice(0, 10));
      const b = addDays(parseDT((servizio.fine || servizio.inizio).slice(0, 10)), 1);
      occ(a, b);
      r.giorni = giorniTra(isoDate(a), isoDate(b));
      r.spiegazione = tipo.nome + ': ' + r.giorni + ' giorni · solo conteggio, senza punti';
    }
    if (!tipo.contaPunti) r.punti = 0;
    r.punti = Math.round(r.punti * 100) / 100;
    return r;
  }
  function contaNotti(a, b) {
    let n = 0;
    for (let d = addDays(new Date(a.getFullYear(), a.getMonth(), a.getDate()), 1); d < b; d = addDays(d, 1)) n++;
    return n;
  }

  // Applica il calcolo e lo "congela" nel servizio
  function ricalcola(S, servizio) {
    const r = calcola(S, servizio);
    servizio.punti = r.punti; servizio.spiegazione = r.spiegazione; servizio.ore = Math.round(r.ore * 100) / 100;
    servizio.occupato = r.occupato; servizio.notti = r.notti; servizio.km = r.km || Number(servizio.km) || 0;
    return servizio;
  }

  /* ---------------- periodo e contabilità ---------------- */
  function periodo(S) {
    const p = imp(S, 'periodo');
    return { inizio: p.inizio || '2000-01-01', fine: null };
  }
  function nelPeriodo(dataISO, per) {
    const d = dataISO.slice(0, 10);
    return d >= per.inizio && (!per.fine || d <= per.fine);
  }
  function puntiServizioPersona(s, personaId) {
    const c = s.correzioni && s.correzioni[personaId];
    return c && c.punti !== undefined && c.punti !== null && c.punti !== '' ? Number(c.punti) : (s.punti || 0);
  }
  function creditoSettore(S, p, per, oggi) {
    if (!p.settoreId) return { punti: 0, settimane: 0, settore: null };
    const st = get(S, 'settori', p.settoreId);
    if (!st || !st.creditoSettimanale) return { punti: 0, settimane: 0, settore: st };
    let a = per.inizio;
    if (p.settoreDal && p.settoreDal > a) a = p.settoreDal;
    let b = per.fine && per.fine < oggi ? per.fine : oggi;
    if (!p.inForza && p.dataUscita && p.dataUscita < b) b = p.dataUscita;
    const giorni = Math.max(0, giorniTra(a, b) + 1);
    const sett = giorni / 7;
    return { punti: Math.round(sett * st.creditoSettimanale * 10) / 10, settimane: sett, settore: st };
  }

  function contabilita(S, opz) {
    opz = opz || {};
    const per = opz.periodo || periodo(S);
    const oggi = opz.oggi || oggiISO();
    const persone = list(S, 'persone');
    const tipi = {};
    list(S, 'tipiServizio').forEach((t) => { tipi[t.id] = t; });
    const stat = {};
    persone.forEach((p) => {
      stat[p.id] = { persona: p, punti: 0, puntiServizi: 0, puntiNote: 0, credito: 0, perTipo: {}, ultimoPerTipo: {}, ultimo: null,
        km: 0, notti: 0, ore: 0, servizi: [], note: [] };
    });
    list(S, 'servizi').forEach((s) => {
      if (!nelPeriodo(s.inizio, per)) return;
      (s.persone || []).forEach((pid) => {
        const st = stat[pid];
        if (!st) return;
        const pt = puntiServizioPersona(s, pid);
        st.puntiServizi += pt;
        st.perTipo[s.tipoId] = (st.perTipo[s.tipoId] || 0) + 1;
        if (!st.ultimoPerTipo[s.tipoId] || s.inizio > st.ultimoPerTipo[s.tipoId]) st.ultimoPerTipo[s.tipoId] = s.inizio;
        if (!st.ultimo || s.inizio > st.ultimo.inizio) st.ultimo = s;
        st.km += Number(s.km) || 0; st.notti += Number(s.notti) || 0; st.ore += Number(s.ore) || 0;
        st.servizi.push(s);
      });
    });
    // l'ultima volta per tipo vale anche fuori periodo (per lo spareggio)
    list(S, 'servizi').forEach((s) => (s.persone || []).forEach((pid) => {
      const st = stat[pid];
      if (!st) return;
      st.ultimoAssoluto = st.ultimoAssoluto || {};
      if (!st.ultimoAssoluto[s.tipoId] || s.inizio > st.ultimoAssoluto[s.tipoId]) st.ultimoAssoluto[s.tipoId] = s.inizio;
    }));
    list(S, 'note').forEach((n) => {
      if (!nelPeriodo(n.data, per)) return;
      const st = stat[n.personaId];
      if (!st) return;
      st.puntiNote += Number(n.punti) || 0;
      st.note.push(n);
    });
    persone.forEach((p) => {
      const st = stat[p.id];
      const cr = creditoSettore(S, p, per, oggi);
      st.credito = cr.punti; st.creditoInfo = cr;
      st.punti = Math.round((st.puntiServizi + st.puntiNote + st.credito) * 100) / 100;
      st.servizi.sort((a, b) => (a.inizio < b.inizio ? 1 : -1));
    });
    const inForza = persone.filter((p) => p.inForza !== false);
    const media = inForza.length ? inForza.reduce((a, p) => a + stat[p.id].punti, 0) / inForza.length : 0;
    const ordinati = inForza.slice().sort((a, b) => stat[b.id].punti - stat[a.id].punti);
    ordinati.forEach((p, i) => { stat[p.id].posizione = i + 1; });
    persone.forEach((p) => { stat[p.id].delta = stat[p.id].punti - media; });
    return { stat, media, inForza: inForza.length, periodo: per, tipi };
  }

  /* ---------------- etichette persona ---------------- */
  function etichette(S, p, oggi) {
    oggi = oggi || oggiISO();
    const out = [];
    if (p.inForza === false) out.push({ tipo: 'uscito', testo: 'Non più in forza' + (p.dataUscita ? ' dal ' + fmtData(p.dataUscita) : '') });
    if (p.dataArrivo && p.dataArrivo <= oggi && giorniTra(p.dataArrivo, oggi) < 183) out.push({ tipo: 'nuovo', testo: 'Nuovo · arrivato il ' + fmtData(p.dataArrivo) });
    const lunghe = list(S, 'assenze').filter((a) => a.personaId === p.id && giorniTra(a.dal, a.al) + 1 >= 30 && a.al < oggi && giorniTra(a.al, oggi) < 183);
    if (lunghe.length) {
      const ult = lunghe.sort((a, b) => (a.al < b.al ? 1 : -1))[0];
      out.push({ tipo: 'rientrato', testo: 'Rientrato il ' + fmtData(isoDate(addDays(parseDT(ult.al), 1))) });
    }
    return out;
  }

  /* ---------------- requisiti, disponibilità, suggerimento ---------------- */
  function haRequisiti(S, p, tipo, extraAbilitazione) {
    const req = tipo.req || {};
    const g = grado(S, p.gradoId);
    const ord = g ? g.ordine : -1;
    if (req.gradoMin) { const gm = grado(S, req.gradoMin); if (gm && ord < gm.ordine) return 'grado non previsto'; }
    if (req.gradoMax) { const gM = grado(S, req.gradoMax); if (gM && ord > gM.ordine) return 'grado non previsto'; }
    const ab = p.abilitazioni || [];
    for (const a of (req.abilitazioni || [])) if (!ab.includes(a)) return 'senza requisiti';
    if (extraAbilitazione && !ab.includes(extraAbilitazione)) return 'senza requisiti';
    return null;
  }
  const sovrappone = (a1, b1, a2, b2) => a1 < b2 && a2 < b1;
  function impegni(S, personaId, escludiServizioId) {
    const out = [];
    list(S, 'servizi').forEach((s) => {
      if (s.id === escludiServizioId || !(s.persone || []).includes(personaId)) return;
      (s.occupato || []).forEach((iv) => out.push({ inizio: iv[0], fine: iv[1], servizio: s }));
    });
    return out;
  }
  // Controlla un intervallo: restituisce il motivo di esclusione o null
  function disponibilita(S, p, intervalli, escludiServizioId) {
    if (p.inForza === false) return { motivo: 'non più in forza' };
    for (const iv of intervalli) {
      const a = iv[0], b = iv[1];
      const ass = list(S, 'assenze').find((x) => x.personaId === p.id &&
        sovrappone(x.dal + 'T00:00', isoDate(addDays(parseDT(x.al), 1)) + 'T00:00', a, b));
      if (ass) { const t = get(S, 'tipiAssenza', ass.tipoId); return { motivo: 'assente', dettaglio: (t ? t.nome : 'Assenza') + ' fino al ' + fmtData(ass.al) }; }
    }
    const imp_ = impegni(S, p.id, escludiServizioId);
    for (const iv of intervalli) {
      for (const x of imp_) {
        if (sovrappone(x.inizio, x.fine, iv[0], iv[1])) {
          const t = get(S, 'tipiServizio', x.servizio.tipoId);
          const turniGuardia = t && t.formato === 'turni';
          // durante una guardia: se il giorno non è un turno, è smontante
          let smontante = false;
          if (turniGuardia) {
            const r = calcolaTurni(S, x.servizio, t);
            smontante = !r.some((tt) => sovrappone(tt[0], tt[1], iv[0], iv[1]));
          }
          return { motivo: smontante ? 'di smontante' : 'già impegnato', dettaglio: (t ? t.nome : 'Servizio') + ' dal ' + fmtData(x.servizio.inizio) };
        }
      }
    }
    return null;
  }
  function calcolaTurni(S, servizio, tipo) {
    const p = tipo.p || {};
    const g0 = parseDT(servizio.inizio.slice(0, 10));
    const out = [];
    for (let i = 0; i < (p.numTurni || 1); i++) {
      const oi = orarioGiorno(p.orari || {}, addDays(g0, i * (p.passo || 1)));
      if (oi) out.push([isoDT(oi[0]), isoDT(oi[1])]);
    }
    return out;
  }

  // attivita: { tipoId, inizio, fine, km, mezzo, notti, numero, extraAbilitazione }
  function suggerisci(S, attivita, opz) {
    opz = opz || {};
    const tipo = get(S, 'tipiServizio', attivita.tipoId);
    if (!tipo) return { proposti: [], esclusi: [], conteggio: {} };
    const calc = calcola(S, attivita, tipo);
    let intervalli = calc.occupato.slice();
    if (!intervalli.length) {
      const a = attivita.inizio.length > 10 ? attivita.inizio : attivita.inizio + 'T00:00';
      const b = attivita.fine && attivita.fine.length > 10 ? attivita.fine : isoDT(addDays(parseDT((attivita.fine || attivita.inizio).slice(0, 10)), 1));
      intervalli = [[a, b]];
    }
    const cont = contabilita(S, opz);
    const mezzi = imp(S, 'mezzi').elenco || [];
    let extra = attivita.extraAbilitazione || '';
    if (tipo.formato === 'comandata' && !extra) { const mz = mezzi.find((m) => m.id === attivita.mezzo); if (mz && mz.requisito) extra = mz.requisito; }
    const proposti = [], esclusi = [], conteggio = {};
    list(S, 'persone').forEach((p) => {
      if (p.inForza === false) return;
      const req = haRequisiti(S, p, tipo, extra);
      let ex = req ? { motivo: req } : disponibilita(S, p, intervalli, attivita.id);
      if (ex) { esclusi.push(Object.assign({ persona: p }, ex)); conteggio[ex.motivo] = (conteggio[ex.motivo] || 0) + 1; return; }
      const st = cont.stat[p.id];
      proposti.push({
        persona: p, punti: st.punti, delta: st.delta, conteggioTipo: st.perTipo[tipo.id] || 0,
        ultima: (st.ultimoAssoluto || {})[tipo.id] || null, etichette: etichette(S, p, opz.oggi),
      });
    });
    const perConteggio = !tipo.contaPunti || tipo.separata;
    proposti.sort((a, b) => {
      const k = perConteggio ? a.conteggioTipo - b.conteggioTipo : a.punti - b.punti;
      if (Math.abs(k) > 1e-9) return k;
      if (perConteggio && Math.abs(a.punti - b.punti) > 1e-9) return a.punti - b.punti;
      const ua = a.ultima || '', ub = b.ultima || '';
      if (ua !== ub) return ua < ub ? -1 : 1; // mai fatto o fatto da più tempo prima
      return (a.persona.cognome || '').localeCompare(b.persona.cognome || '');
    });
    return { proposti, esclusi, conteggio, calcolo: calc, tipo, media: cont.media, perConteggio };
  }

  /* ---------------- premi ---------------- */
  function premi(S, anno, mese) { // mese 0-11 oppure null per l'anno
    const dentro = (iso) => { const d = parseDT(iso); return d.getFullYear() === anno && (mese === null || d.getMonth() === mese); };
    const km = {}, pt = {};
    list(S, 'servizi').forEach((s) => {
      if (!dentro(s.inizio)) return;
      const t = get(S, 'tipiServizio', s.tipoId);
      (s.persone || []).forEach((pid) => {
        if (t && t.formato === 'comandata') km[pid] = (km[pid] || 0) + (Number(s.km) || 0);
        pt[pid] = (pt[pid] || 0) + puntiServizioPersona(s, pid);
      });
    });
    list(S, 'note').forEach((n) => { if (dentro(n.data)) pt[n.personaId] = (pt[n.personaId] || 0) + (Number(n.punti) || 0); });
    const best = (m) => {
      const ids = Object.keys(m).filter((id) => get(S, 'persone', id) && m[id] > 0);
      if (!ids.length) return null;
      ids.sort((a, b) => m[b] - m[a]);
      return { persona: get(S, 'persone', ids[0]), valore: m[ids[0]], pari: ids.filter((id) => Math.abs(m[id] - m[ids[0]]) < 1e-9).length };
    };
    return { km: best(km), punti: best(pt) };
  }

  /* ---------------- ritardi ---------------- */
  function ritardiDelMese(S, anno, mese) {
    const out = {};
    list(S, 'note').forEach((n) => {
      if (n.categoria !== 'ritardo' && n.categoria !== 'uscita') return;
      const d = parseDT(n.data);
      if (d.getFullYear() !== anno || d.getMonth() !== mese) return;
      out[n.personaId] = (out[n.personaId] || 0) + 1;
    });
    return out;
  }

  /* ---------------- incolla da Excel ---------------- */
  function normalizza(s) { return String(s || '').toLowerCase().replace(/[°º.\s]/g, '').replace(/primo/g, '1'); }
  function analizzaIncolla(S, testo) {
    const gradi = list(S, 'gradi');
    const abil = list(S, 'abilitazioni');
    const trovaGrado = (x) => {
      const n = normalizza(x);
      if (!n) return null;
      return gradi.find((g) => normalizza(g.nome) === n || normalizza(g.sigla) === n) || null;
    };
    const esistenti = list(S, 'persone');
    const chiave = (c, n) => normalizza(c) + '|' + normalizza(n);
    const visti = {};
    const righe = [];
    String(testo || '').split(/\r?\n/).forEach((riga, i) => {
      if (!riga.trim()) return;
      const col = riga.includes('\t') ? riga.split('\t') : riga.split(/;|,(?=\s*[^\s])/);
      const c = col.map((x) => x.trim());
      if (i === 0 && /cognome/i.test(riga)) return; // intestazione
      const r = { riga: i + 1, testo: riga, gradoTesto: c[0] || '', cognome: c[1] || '', nome: c[2] || '', reparto: c[3] || '',
        abilitazioniTesto: c[4] || '', note: c[5] || '', errori: [], avvisi: [] };
      const g = trovaGrado(r.gradoTesto);
      if (!g) r.errori.push(r.gradoTesto ? 'grado "' + r.gradoTesto + '" non riconosciuto' : 'grado mancante'); else r.gradoId = g.id;
      if (!r.cognome) r.errori.push('cognome mancante');
      if (!r.nome) r.errori.push('nome mancante');
      r.abilitazioni = [];
      r.abilitazioniTesto.split(/[,/+]/).map((x) => x.trim()).filter(Boolean).forEach((x) => {
        const nx = normalizza(x);
        const a = abil.find((ab) => normalizza(ab.nome) === nx || normalizza(ab.nome).replace('patente', '') === nx);
        if (a) r.abilitazioni.push(a.id); else r.avvisi.push('abilitazione "' + x + '" non riconosciuta');
      });
      const k = chiave(r.cognome, r.nome);
      if (r.cognome && esistenti.some((p) => chiave(p.cognome, p.nome) === k)) r.errori.push('doppione: già presente in elenco');
      else if (r.cognome && visti[k]) r.errori.push('doppione: ripetuto alla riga ' + visti[k]);
      visti[k] = visti[k] || r.riga;
      righe.push(r);
    });
    return righe;
  }

  /* ---------------- unione archivi ---------------- */
  function uguali(a, b) {
    const pulisci = (r) => { const x = Object.assign({}, r); delete x.updatedAt; return x; };
    return JSON.stringify(ordina(pulisci(a))) === JSON.stringify(ordina(pulisci(b)));
  }
  function ordina(o) {
    if (Array.isArray(o)) return o.map(ordina);
    if (o && typeof o === 'object') { const r = {}; Object.keys(o).sort().forEach((k) => { r[k] = ordina(o[k]); }); return r; }
    return o;
  }
  // Prepara l'unione: non modifica nulla
  // ultimoScambio: numero (data dell'ultimo scambio) oppure
  // { invio: ultimo archivio inviato, ricezione: data di creazione dell'ultimo archivio ricevuto, ricevuti: { 'store|id': updatedAt } }
  function pianoUnione(locale, arrivo, ultimoScambio) {
    const piano = { nuovi: [], modificati: [], eliminati: [], conflitti: [] };
    const base = ultimoScambio && typeof ultimoScambio === 'object' ? ultimoScambio : { invio: ultimoScambio || 0, ricezione: ultimoScambio || 0, ricevuti: {} };
    const ricevuti = base.ricevuti || {};
    STORES.forEach((store) => {
      const L = locale[store] || {}, R = (arrivo && arrivo[store]) || {};
      Object.keys(R).forEach((id) => {
        const r = R[id], l = L[id];
        if (!l) { if (!r.deleted) piano.nuovi.push({ store, id, remoto: r }); return; }
        if (uguali(l, r)) return;
        const camLocale = (l.updatedAt || 0) > (base.invio || 0) && ricevuti[store + '|' + id] !== l.updatedAt;
        const camRemoto = (r.updatedAt || 0) > (base.ricezione || 0);
        if (camLocale && camRemoto) { piano.conflitti.push({ store, id, locale: l, remoto: r }); return; }
        if ((r.updatedAt || 0) > (l.updatedAt || 0)) {
          if (r.deleted && !l.deleted) piano.eliminati.push({ store, id, locale: l, remoto: r });
          else piano.modificati.push({ store, id, locale: l, remoto: r });
        }
      });
    });
    return piano;
  }
  // scelte: { 'store:id': 'locale' | 'remoto' }
  function applicaUnione(locale, piano, scelte) {
    const out = JSON.parse(JSON.stringify(locale));
    STORES.forEach((s) => { out[s] = out[s] || {}; });
    piano.nuovi.concat(piano.modificati, piano.eliminati).forEach((x) => { out[x.store][x.id] = x.remoto; });
    piano.conflitti.forEach((x) => {
      const sc = (scelte || {})[x.store + ':' + x.id] || 'locale';
      if (sc === 'remoto') out[x.store][x.id] = Object.assign({}, x.remoto, { updatedAt: Date.now() });
      else out[x.store][x.id] = Object.assign({}, x.locale, { updatedAt: Date.now() });
    });
    return out;
  }
  // Rende compatibili archivi di versioni precedenti
  function migra(dati, formato) {
    const out = dati || {};
    STORES.forEach((s) => { out[s] = out[s] || {}; });
    // formato 1: niente da convertire
    return out;
  }

  /* ---------------- cifratura ---------------- */
  function subtle() { return (root.crypto && root.crypto.subtle) || (typeof require !== 'undefined' ? require('crypto').webcrypto.subtle : null); }
  function rnd(n) { const a = new Uint8Array(n); (root.crypto || require('crypto').webcrypto).getRandomValues(a); return a; }
  const b64 = {
    enc(u8) { let s = ''; for (let i = 0; i < u8.length; i += 0x8000) s += String.fromCharCode.apply(null, u8.subarray(i, i + 0x8000)); return (root.btoa || ((x) => Buffer.from(x, 'binary').toString('base64')))(s); },
    dec(str) { const s = (root.atob || ((x) => Buffer.from(x, 'base64').toString('binary')))(str); const u = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) u[i] = s.charCodeAt(i); return u; },
  };
  async function chiave(password, sale, iter) {
    const sb = subtle();
    const base = await sb.importKey('raw', new TextEncoder().encode(password), 'PBKDF2', false, ['deriveKey']);
    return sb.deriveKey({ name: 'PBKDF2', salt: sale, iterations: iter, hash: 'SHA-256' }, base, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
  }
  async function cifra(oggetto, password) {
    const sale = rnd(16), iv = rnd(12), iter = 250000;
    const k = await chiave(password, sale, iter);
    const dati = new TextEncoder().encode(JSON.stringify(oggetto));
    const c = new Uint8Array(await subtle().encrypt({ name: 'AES-GCM', iv }, k, dati));
    return { app: 'TRASPARENZA', formato: FORMATO_ARCHIVIO, versione: VERSIONE, creato: new Date().toISOString(),
      kdf: 'PBKDF2-SHA256', iter, sale: b64.enc(sale), iv: b64.enc(iv), dati: b64.enc(c) };
  }
  async function decifra(file, password) {
    if (!file || file.app !== 'TRASPARENZA') throw new Error('Questo file non è un archivio di TRASPARENZA.');
    if (file.formato > FORMATO_ARCHIVIO) throw new Error('Archivio creato da una versione più nuova dell\'app: aggiorna prima l\'app.');
    const k = await chiave(password, b64.dec(file.sale), file.iter || 250000);
    let chiaro;
    try { chiaro = await subtle().decrypt({ name: 'AES-GCM', iv: b64.dec(file.iv) }, k, b64.dec(file.dati)); } catch (e) { throw new Error('Password sbagliata, oppure file rovinato.'); }
    const obj = JSON.parse(new TextDecoder().decode(chiaro));
    obj.dati = migra(obj.dati, file.formato);
    return obj;
  }

  /* ---------------- aggiornamenti dei dati tra versioni ----------------
     Ogni aggiornamento si applica una sola volta per dispositivo (l'app ricorda quali ha già fatto)
     e cambia solo i valori rimasti come quelli predefiniti. Restituisce [[store, record], ...]. */
  const AGGIORNAMENTI = [
    { id: '1.0.1-guardia-graduato-aiutante', fai(S) { // anche i graduati aiutanti fanno la guardia
      const out = [];
      ['ts-guardia-lunga', 'ts-guardia-corta'].forEach((id) => {
        const t = get(S, 'tipiServizio', id);
        if (t && t.req && t.req.gradoMax === 'g-graduato-capo') out.push(['tipiServizio', Object.assign({}, t, { req: Object.assign({}, t.req, { gradoMax: 'g-graduato-aiutante' }) })]);
      });
      return out;
    } },
  ];
  function aggiornamenti(S, fatti) {
    const nuovi = [], cambi = [];
    AGGIORNAMENTI.forEach((a) => { if ((fatti || []).includes(a.id)) return; nuovi.push(a.id); a.fai(S).forEach((c) => cambi.push(c)); });
    return { nuovi, cambi };
  }

  const api = {
    VERSIONE, FORMATO_ARCHIVIO, STORES, FORMATI, GIORNI, GIORNI_LUNGHI, MESI,
    parseDT, isoDate, isoDT, addDays, fmtData, fmtGiorno, fmtOra, fmtNum, fmtNumSmart, fmtDelta, oggiISO, giorniTra, pasqua, uid,
    seed, list, get, imp, gradiOrdinati, grado, nomePersona, mappaFestivi, Calendario,
    calcola, ricalcola, periodo, contabilita, puntiServizioPersona, etichette, haRequisiti, disponibilita, suggerisci,
    premi, ritardiDelMese, analizzaIncolla, aggiornamenti, pianoUnione, applicaUnione, migra, cifra, decifra, uguali,
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.TCore = api;
})(typeof window !== 'undefined' ? window : globalThis);
