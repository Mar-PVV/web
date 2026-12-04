// Prova dels càlculs de la calculadora de notes de 3r d'ESO:
// node proves/prova-calculadora-notes-eso.js
const N = require('../assets/calculadora-notes-eso.js');
let mal = 0;
const eq = (a, b, que) => {
  const ok = typeof b === 'number' ? Math.abs(a - b) < 1e-9 : JSON.stringify(a) === JSON.stringify(b);
  if (!ok) { mal++; console.log('✗', que, '→', JSON.stringify(a), 'i havia de ser', JSON.stringify(b)); }
};

// arrodoniment (el mateix que a batxillerat)
[[4.99, 4], [5, 5], [5.74, 5], [5.75, 6], [6.75, 7], [9.75, 10], [10, 10]]
  .forEach(([x, r]) => eq(N.arrodoneix(x), r, 'arrodoneix ' + x));

// assoliment a partir de la nota arrodonida: NA < 5, AS 5-6, AN 7-8, AE 9-10
[[0, 'NA'], [4.99, 'NA'], [5, 'AS'], [6.74, 'AS'], [6.75, 'AN'], [8.74, 'AN'], [8.75, 'AE'], [10, 'AE']]
  .forEach(([x, r]) => eq(N.assoliment(x), r, 'assoliment ' + x));

// una sola nota de treball: (E1 + 2·E2)/3 · 0,8 + TC · 0,2
const c = N.coeficientsTrimestre(null);
eq(c.reduce((a, b) => a + b, 0), 1, 'coeficients sumen 1');
// E1 = 6, E2 = 7, TC = 8 → 20/3 · 0,8 + 1,6 = 5,3333 + 1,6 = 6,9333
eq(N.nota(c, [6, 7, 8]).nota, 6.933333333333334, 'una nota');
eq(N.arrodoneix(N.nota(c, [6, 7, 8]).nota), 7, 'una nota arrodonida (,93 ≥ ,75)');
// E1 = 4, E2 = 5,5, TC = 9 → 15/3 · 0,8 + 1,8 = 4 + 1,8 = 5,8 → 6
eq(N.nota(c, [4, 5.5, 9]).nota, 5.8, 'una nota 2');

// tasca a tasca: 3 tasques de pes 1, 1 i 2 amb notes 10, 6 i 7
// treball = (10 + 6 + 14)/4 = 7,5; trimestre amb E1 = 6, E2 = 7 → 5,3333 + 1,5 = 6,8333
const ct = N.coeficientsTrimestre([1, 1, 2]);
eq(ct, [0.8 / 3, 1.6 / 3, 0.05, 0.05, 0.1], 'coeficients amb tasques');
eq(N.nota(ct, [6, 7, 10, 6, 7]).nota, 6.833333333333333, 'tasques');
eq(N.nota([1, 1, 2], [10, 6, 7]).nota, 7.5, 'nota del treball');
// les tasques donen el mateix que posar la nota del treball directament
eq(N.nota(ct, [6, 7, 10, 6, 7]).nota, N.nota(c, [6, 7, 7.5]).nota, 'tasques = una nota');
// pesos decimals: 0,5 i 1,5 → treball = (0,5·4 + 1,5·8)/2 = 7
eq(N.nota(N.coeficientsTrimestre([0.5, 1.5]), [5, 5, 4, 8]).nota, 5 * 0.8 + 7 * 0.2, 'pesos decimals');
// llista de tasques buida = una sola nota
eq(N.coeficientsTrimestre([]), c, 'cap tasca');

// provisional: només els exàmens → mitjana dels exàmens
eq(N.nota(c, [6, 9, null]), { nota: 8, provisional: true }, 'provisional sense treball');

// final: (T1 + 2·T2 + 3·T3)/6
eq(N.nota(N.coeficientsFinal(), [6, 7, 8]).nota, 44 / 6, 'final');

// quina nota necessito
// E1 = 5, TC = 8, vull un 7 → 0,8/3·5 + 1,6/3·x + 1,6 ≥ 6,75 → x ≥ (5,15 − 1,3333)/0,5333 = 7,15625 → 7,16
eq(N.necessita(c, [5, null, 8], 7), { buides: [1], cal: 7.16 }, 'necessito 7');
// aprovar el trimestre amb E1 = 3 i E2 = 4 → treball ≥ (5 − 2,9333)/0,2 = 10,33 → impossible
const imp = N.necessita(c, [3, 4, null], 5);
eq(imp.impossible, true, 'impossible');
eq(N.talla(imp.max), 4.93, 'màxim amb un 10');
// una tasca pendent (pes 2 de 1+1+2): E1 = 6, E2 = 7, tasques 10 i 6 → 6,1333 + 0,1·x ≥ 6,75 → x ≥ 6,1667 → 6,17
eq(N.necessita(ct, [6, 7, 10, 6, null], 7), { buides: [4], cal: 6.17 }, 'tasca pendent');
// ja assegurat
eq(N.necessita(c, [10, 10, null], 5).assegurat, true, 'assegurat');

// comprova que la nota que dona arriba de debò a l'objectiu i que és la mínima
const casos = [[c, 1], [c, 2], [ct, 2], [ct, 4], [N.coeficientsTrimestre([1, 3]), 3]];
for (const [co, buida] of casos) for (let o = 5; o <= 10; o++)
  for (let a = 0; a <= 10; a += 0.5) for (let b = 0; b <= 10; b += 1) {
    const v = co.map((_, i) => (i === buida ? null : (i % 2 ? a : b)));
    const r = N.necessita(co, v, o);
    if (r.cal === undefined) continue;
    const amb = x => N.nota(co, v.map(y => (y === null ? x : y))).nota;
    if (N.arrodoneix(amb(r.cal)) < o) { mal++; console.log('✗ no arriba', v, o, r.cal); }
    if (N.arrodoneix(amb(r.cal - 0.01)) >= o) { mal++; console.log('✗ no és el mínim', v, o, r.cal); }
  }
console.log(mal ? mal + ' errors' : 'Tot correcte');
process.exit(mal ? 1 : 0);
