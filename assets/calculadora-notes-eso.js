/* Calculadora de notes de 3r d'ESO (pàgina calculadora-notes-eso.html).
   Tot es calcula al navegador: no es desa ni s'envia res.
   Els criteris d'avaluació són a CRITERIS: si canvien, només cal tocar-los aquí
   (i el text de «Com es calcula?» de l'HTML).
   Prova: node proves/prova-calculadora-notes-eso.js */
(function () {
  'use strict';

  const CRITERIS = {
    pesosExamens: [1, 2],      // examen 1 ×1, examen 2 ×2
    examens: 0.8,              // trimestre: exàmens 80 %
    treball: 0.2,              //            treball de classe 20 %
    pesosTrimestres: [1, 2, 3] // nota final, amb les notes sense arrodonir
  };

  // ── Càlculs (sense pantalla, per poder-los provar amb node) ────────────
  const net = x => Math.round(x * 1e6) / 1e6;

  /* Arrodoniment de matemàtiques: per sota de 5 es trunca; a partir de 5 es
     puja a l'enter següent si la part decimal arriba a ,75. */
  function arrodoneix(x) {
    x = net(x);
    const e = Math.floor(x);
    if (x < 5) return e;
    return net(x - e) >= 0.75 ? e + 1 : e;
  }

  // nota sense arrodonir mínima perquè l'arrodonida sigui com a mínim n
  const llindar = n => (n <= 5 ? n : n - 0.25);

  // «sense arrodonir»: tallada a dues xifres decimals
  const talla = x => Math.floor(net(x) * 100) / 100;

  /* Coeficients de cada casella del trimestre: examen 1, examen 2 i després
     el treball de classe. pesosTasques = null → una sola nota de treball;
     una llista de pesos → el 20 % es reparteix entre les tasques segons el pes. */
  function coeficientsTrimestre(pesosTasques) {
    const p = CRITERIS.pesosExamens, s = p[0] + p[1];
    const ex = p.map(x => CRITERIS.examens * x / s);
    if (!pesosTasques || !pesosTasques.length) return ex.concat([CRITERIS.treball]);
    const P = pesosTasques.reduce((a, b) => a + b, 0);
    return ex.concat(pesosTasques.map(x => CRITERIS.treball * x / P));
  }

  function coeficientsFinal() {
    const p = CRITERIS.pesosTrimestres, s = p.reduce((a, b) => a + b, 0);
    return p.map(x => x / s);
  }

  /* Nota amb els valors que hi ha (null = encara no la té).
     Si en falta alguna, es fa la mitjana ponderada del que hi ha (provisional). */
  function nota(coef, valors) {
    let s = 0, c = 0;
    valors.forEach((v, i) => { if (v !== null) { s += coef[i] * v; c += coef[i]; } });
    if (!c) return null;
    return { nota: s / c, provisional: c < coef.reduce((a, b) => a + b, 0) - 1e-9 };
  }

  /* Quina nota cal treure a les caselles buides (la mateixa a totes) perquè la
     nota arrodonida sigui com a mínim `objectiu`. */
  function necessita(coef, valors, objectiu) {
    let s = 0, c = 0;
    const buides = [];
    valors.forEach((v, i) => {
      if (v === null) { c += coef[i]; buides.push(i); } else s += coef[i] * v;
    });
    if (!buides.length) return { cap: true };
    const x = (llindar(objectiu) - s) / c;
    if (net(x) <= 0) return { buides, assegurat: true };
    const cal = Math.ceil(net(x) * 100) / 100;
    if (cal > 10) {
      const max = s + 10 * c;
      return { buides, impossible: true, max, maxArrodonida: arrodoneix(max) };
    }
    return { buides, cal };
  }

  /* Assoliment de 3r d'ESO a partir de la nota arrodonida:
     NA per sota de 5, AS 5 i 6, AN 7 i 8, AE 9 i 10. */
  function assoliment(x) {
    const n = arrodoneix(x);
    return n < 5 ? 'NA' : n < 7 ? 'AS' : n < 9 ? 'AN' : 'AE';
  }

  const Notes = { CRITERIS, arrodoneix, assoliment, llindar, talla, coeficientsTrimestre,
    coeficientsFinal, nota, necessita };
  if (typeof module !== 'undefined' && module.exports) module.exports = Notes;
  if (typeof document === 'undefined') return;

  // ── Pantalla ────────────────────────────────────────────────────────────
  const $ = id => document.getElementById(id);
  const mostra = x => talla(x).toFixed(2).replace('.', ',');
  const coma = x => String(net(x)).replace('.', ',');

  function llegeix(input) {
    const t = input.value.trim().replace(',', '.');
    if (t === '') { input.classList.remove('cn-malament'); return null; }
    const bo = /^(\d{1,2}(\.\d*)?|\.\d+)$/.test(t) && Number(t) <= 10;
    input.classList.toggle('cn-malament', !bo);
    return bo ? Number(t) : NaN;
  }

  // pes d'una tasca: un número més gran que 0 (en blanc = 1)
  function llegeixPes(input) {
    const t = input.value.trim().replace(',', '.');
    if (t === '') { input.classList.remove('cn-malament'); return 1; }
    const bo = /^(\d{1,3}(\.\d*)?|\.\d+)$/.test(t) && Number(t) > 0;
    input.classList.toggle('cn-malament', !bo);
    return bo ? Number(t) : NaN;
  }

  function lleva(llista) {
    return llista.length < 2 ? llista.join('')
      : llista.slice(0, -1).join(', ') + ' i ' + llista[llista.length - 1];
  }

  const esc = t => t.replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

  // selectors d'objectiu
  ['t-objectiu', 'f-objectiu'].forEach(id => {
    $(id).innerHTML = '<option value="5">un AS (aprovar)</option>'
      + '<option value="7">un AN</option><option value="9">un AE</option>';
  });
  $('t-objectiu').value = '7';
  $('f-objectiu').value = '5';
  const NIVELLS = { 5: 'AS', 7: 'AN', 9: 'AE' };

  // pestanyes (amb #final a l'adreça, per poder-hi enllaçar)
  const pestanyes = [['pes-trimestre', 'panell-trimestre'], ['pes-final', 'panell-final']];
  function obre(quina, desa) {
    pestanyes.forEach(([b, p]) => {
      const si = b === quina;
      $(b).setAttribute('aria-selected', String(si));
      $(p).hidden = !si;
    });
    if (desa) history.replaceState(null, '', quina === 'pes-final' ? '#final' : location.pathname + location.search);
  }
  pestanyes.forEach(([b]) => $(b).addEventListener('click', () => obre(b, true)));
  obre(location.hash === '#final' ? 'pes-final' : 'pes-trimestre', false);

  // treball de classe: una sola nota o tasca a tasca
  let mode = 'nota';
  document.querySelectorAll('.cn-tria button').forEach(b => b.addEventListener('click', () => {
    mode = b.dataset.mode;
    document.querySelectorAll('.cn-tria button').forEach(c =>
      c.setAttribute('aria-checked', String(c === b)));
    $('fila-tc').hidden = mode !== 'nota';
    $('tasques-bloc').hidden = mode !== 'tasques';
    if (mode === 'tasques' && !$('tasques').children.length) { afegeix(); afegeix(); }
    calcula();
  }));

  let comptador = 0;
  function afegeix() {
    comptador++;
    const fila = document.createElement('div');
    fila.className = 'cn-tasca';
    fila.innerHTML =
      `<input class="cn-tasca-nom" type="text" autocomplete="off" maxlength="40" aria-label="Nom de la tasca">`
      + `<input class="cn-tasca-nota" type="text" inputmode="decimal" autocomplete="off" placeholder="—" aria-label="Nota">`
      + `<span class="cn-tasca-pes"><span aria-hidden="true">×</span><input type="text" inputmode="decimal" autocomplete="off" value="1" aria-label="Pes"></span>`
      + `<button type="button" class="cn-tasca-treu" aria-label="Treu la tasca" title="Treu la tasca">×</button>`;
    fila.querySelector('.cn-tasca-treu').addEventListener('click', () => {
      fila.remove(); numera(); calcula();
    });
    $('tasques').appendChild(fila);
    numera();
    return fila;
  }
  // el nom per defecte («Tasca 1», «Tasca 2»…) segueix l'ordre de la llista
  function numera() {
    [...$('tasques').children].forEach((f, i) => {
      f.querySelector('.cn-tasca-nom').placeholder = 'Tasca ' + (i + 1);
    });
  }
  $('afegeix').addEventListener('click', () => {
    afegeix().querySelector('.cn-tasca-nom').focus();
    calcula();
  });

  function pinta(pre, coef, valors, noms, quin, errada) {
    const avis = $(pre + '-avis'), nec = $(pre + '-necessito');
    const caixa = $(pre + '-exacta').closest('.cn-resultat');
    avis.hidden = true; avis.classList.remove('cn-avis-error');
    caixa.classList.remove('cn-amb-nota');

    if (errada) {
      $(pre + '-exacta').textContent = $(pre + '-arrodonida').textContent = '—';
      avis.textContent = errada;
      avis.classList.add('cn-avis-error'); avis.hidden = false;
      nec.textContent = '';
      return;
    }

    const r = nota(coef, valors);
    if (r) {
      $(pre + '-exacta').textContent = mostra(r.nota);
      $(pre + '-arrodonida').textContent = assoliment(r.nota);
      caixa.classList.add('cn-amb-nota');
      if (r.provisional) {
        const falten = valors.map((v, i) => (v === null ? noms[i].nom : null)).filter(Boolean);
        avis.textContent = 'Provisional: encara falta ' + lleva(falten)
          + '. Ara és la nota amb el que ja tens.';
        avis.hidden = false;
      }
    } else {
      $(pre + '-exacta').textContent = $(pre + '-arrodonida').textContent = '—';
    }

    const obj = Number($(pre + '-objectiu').value);
    const n = necessita(coef, valors, obj);
    const fita = `un ${NIVELLS[obj]}${quin}`;
    if (n.cap) {
      nec.innerHTML = 'Ja tens totes les notes. Deixa en blanc la que encara no tens i et diré quina necessites.';
    } else {
      const on = lleva(n.buides.map(i => noms[i].a));
      const totes = n.buides.length > 1 ? ' (la mateixa nota a tot el que falta)' : '';
      if (n.assegurat) {
        nec.innerHTML = `Ja tens assegurat ${fita}, encara que treguis un 0 ${on}.`;
      } else if (n.impossible) {
        nec.innerHTML = `No hi arribes: encara que treguis un 10 ${on}, la nota seria `
          + `<strong>${mostra(n.max)}</strong> (${assoliment(n.max)}).`;
      } else {
        nec.innerHTML = `Per treure ${fita} necessites com a mínim un `
          + `<strong>${mostra(n.cal)}</strong> ${on}${totes}.`;
      }
    }
  }

  const NOMS_EX = [
    { nom: "l'examen 1", a: "a l'examen 1" }, { nom: "l'examen 2", a: "a l'examen 2" }];
  const NOM_TC = { nom: 'el treball de classe', a: 'al treball de classe' };
  const NOMS_F = [
    { nom: 'el 1r trimestre', a: 'al 1r trimestre' }, { nom: 'el 2n trimestre', a: 'al 2n trimestre' },
    { nom: 'el 3r trimestre', a: 'al 3r trimestre' }];

  function calcula() {
    const valors = [llegeix($('ex1')), llegeix($('ex2'))];
    const noms = NOMS_EX.slice();
    let coef, errada = null;
    $('tc-nota').textContent = '';

    if (mode === 'nota') {
      valors.push(llegeix($('tc')));
      noms.push(NOM_TC);
      coef = coeficientsTrimestre(null);
    } else {
      const files = [...$('tasques').children];
      if (!files.length) {
        valors.push(null); noms.push(NOM_TC);
        coef = coeficientsTrimestre(null);
      } else {
        const pesos = [];
        files.forEach((f, i) => {
          valors.push(llegeix(f.querySelector('.cn-tasca-nota')));
          pesos.push(llegeixPes(f.querySelector('.cn-tasca-pes input')));
          const nom = f.querySelector('.cn-tasca-nom').value.trim();
          const t = nom ? `«${esc(nom)}»` : 'la tasca ' + (i + 1);
          noms.push({ nom: nom ? 'la tasca ' + t : t, a: nom ? 'a la tasca ' + t : 'a ' + t });
        });
        if (pesos.some(Number.isNaN)) {
          errada = 'Hi ha algun pes mal escrit: ha de ser un número més gran que 0 (1, 2, 0,5…).';
        } else {
          coef = coeficientsTrimestre(pesos);
          // nota del treball de classe, amb les tasques que ja tenen nota
          const tv = valors.slice(2);
          if (!tv.some(Number.isNaN)) {
            const r = nota(pesos, tv);
            const P = pesos.reduce((a, b) => a + b, 0);
            const pcts = pesos.map(p => coma(Math.round(p / P * 200) / 10) + ' %');
            files.forEach((f, i) => { f.title = `Aquesta tasca val el ${pcts[i]} de la nota del trimestre`; });
            if (r) $('tc-nota').innerHTML = `Nota del treball de classe: <strong>${mostra(r.nota)}</strong>`
              + (r.provisional ? ' <span>(amb les tasques que ja tens)</span>' : '');
          }
        }
      }
    }
    if (!errada && valors.some(Number.isNaN)) errada = 'Hi ha alguna nota mal escrita: han de ser números del 0 al 10.';
    pinta('t', coef, valors, noms, ' al trimestre', errada);

    const vf = ['tr1', 'tr2', 'tr3'].map(id => llegeix($(id)));
    pinta('f', coeficientsFinal(), vf, NOMS_F, ' a la final',
      vf.some(Number.isNaN) ? 'Hi ha alguna nota mal escrita: han de ser números del 0 al 10.' : null);
  }

  document.querySelector('main').addEventListener('input', calcula);
  document.querySelector('main').addEventListener('change', calcula);
  $('buida').addEventListener('click', () => {
    document.querySelectorAll('.cn-panell input').forEach(i => {
      i.value = i.closest('.cn-tasca-pes') ? '1' : '';
      i.classList.remove('cn-malament');
    });
    calcula();
  });
  calcula();
})();
