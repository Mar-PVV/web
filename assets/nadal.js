/* ═══════════════════════════════════════════════════════════════════════════
   Tema de Nadal: neu, llumetes i cursor d'arbre.
   - S'activa sol de l'1 de desembre al FI_GENER de gener (inclòs).
   - Interruptor a la capçalera; l'elecció es recorda al navegador.
   - Per provar-lo fora de dates: afegeix ?nadal=1 a l'adreça.
   Els estils són a assets/nadal.css.
   ═══════════════════════════════════════════════════════════════════════════ */
(function () {
  const FI_GENER = 10;            // últim dia de gener amb tema de Nadal
  const CLAU = 'nadal-tema';      // localStorage: 'off' si l'han apagat

  const avui = new Date();
  const forcat = /[?&]nadal=1\b/.test(location.search);
  const temporada = forcat || avui.getMonth() === 11 || (avui.getMonth() === 0 && avui.getDate() <= FI_GENER);
  if (!temporada) return;

  const llegeix = () => { try { return localStorage.getItem(CLAU); } catch (e) { return null; } };
  const desa = v => { try { v ? localStorage.setItem(CLAU, v) : localStorage.removeItem(CLAU); } catch (e) {} };
  const quiet = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;

  let actiu = llegeix() !== 'off';
  const html = document.documentElement;
  if (actiu) html.classList.add('nadal');        // abans de pintar: sense pampallugues

  /* ── Garlandes ─────────────────────────────────────────────────────── */

  const NS = 'http://www.w3.org/2000/svg';
  const garlandes = [];
  // si un aplicatiu canvia la mida dels títols o targetes (MathJax, contingut nou...)
  const ro = window.ResizeObserver ? new ResizeObserver(() => garlandes.forEach(dibuixa)) : null;

  function dibuixa(g) {
    const amp = g.amplada();
    if (amp === g.ampAnt) return;
    g.ampAnt = amp;
    const pas = g.pas, n = Math.max(2, Math.round(amp / pas)), dx = amp / n;
    const caiguda = g.caiguda;
    let d = 'M0 2', bombetes = '';
    for (let i = 0; i < n; i++) {
      const x0 = i * dx, x1 = x0 + dx;
      d += ` Q${(x0 + dx / 2).toFixed(1)} ${2 + caiguda * 2} ${x1.toFixed(1)} 2`;
      const bx = x0 + dx / 2, by = 2 + caiguda;       // punt més baix del tram
      const c = (i + g.desfase) % 4;
      const retard = ((i * 0.73 + g.desfase) % 2.6).toFixed(2);
      bombetes += `<g transform="translate(${bx.toFixed(1)} ${by.toFixed(1)}) rotate(${(i % 2 ? 8 : -8)})">`
        + `<rect class="bec" x="-2" y="-1" width="4" height="3" rx=".8"/>`
        + `<ellipse class="bombeta c${c}" cx="0" cy="6" rx="3.4" ry="5" style="animation-delay:-${retard}s"/></g>`;
    }
    g.svg.setAttribute('width', amp.toFixed(1));
    g.svg.setAttribute('height', String(caiguda + 16));
    g.svg.setAttribute('viewBox', `0 0 ${amp.toFixed(1)} ${caiguda + 16}`);
    g.svg.innerHTML = `<path class="fil" d="${d}"/>` + bombetes;
  }

  function garlanda(pare, classe, opc) {
    const span = document.createElement('span');
    span.className = 'nadal-garlanda ' + classe;
    span.setAttribute('aria-hidden', 'true');
    const svg = document.createElementNS(NS, 'svg');
    span.appendChild(svg);
    pare.appendChild(span);
    const g = Object.assign({ span, svg, pas: 34, caiguda: 6, desfase: garlandes.length % 4 }, opc);
    if (!g.amplada) g.amplada = () => pare.clientWidth;
    garlandes.push(g);
    if (ro) ro.observe(pare);
    dibuixa(g);
    return g;
  }

  // amplada i posició del text d'un títol (centrat o no)
  function garlandaTitol(h1) {
    const g = garlanda(h1, 'g-titol', { pas: 26, caiguda: 4 });
    g.amplada = () => {
      const r = document.createRange();
      r.setStart(h1, 0); r.setEndBefore(g.span);     // només el text, sense la garlanda
      const rects = Array.from(r.getClientRects()), caixa = h1.getBoundingClientRect();
      if (!rects.length) return h1.clientWidth;
      const ultima = rects.filter(x => Math.abs(x.bottom - rects[rects.length - 1].bottom) < 4);
      const esq = Math.min(...ultima.map(x => x.left)), dre = Math.max(...ultima.map(x => x.right));
      g.span.style.left = (esq - caixa.left) + 'px';
      return Math.max(60, dre - esq);
    };
    g.ampAnt = null;
    dibuixa(g);
  }

  function posaGarlandes() {
    const cap = document.querySelector('.capcalera');
    if (cap) {
      const g = garlanda(cap, 'g-capcalera', { pas: 46, caiguda: 9 });
      g.amplada = () => cap.clientWidth;
    }
    document.querySelectorAll('.hero h1, .titol-curs h1').forEach(garlandaTitol);
    document.querySelectorAll('.tria-card, .tema-targeta, .tema').forEach(el =>
      garlanda(el, 'g-targeta', { pas: 30, caiguda: 5 }));
  }

  function treuGarlandes() {
    if (ro) ro.disconnect();
    garlandes.splice(0).forEach(g => g.span.remove());
  }

  /* ── Neu ───────────────────────────────────────────────────────────── */

  let canvas = null, ctx = null, flocs = [], anim = 0, W = 0, H = 0, dpr = 1, darrer = 0;

  function mida() {
    if (!canvas) return;
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    W = innerWidth; H = innerHeight;
    canvas.width = W * dpr; canvas.height = H * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const n = Math.round(Math.min(90, Math.max(30, W / 16)));
    while (flocs.length < n) flocs.push(nouFloc(true));
    flocs.length = n;
  }

  function nouFloc(onsevulga) {
    const r = 1.2 + Math.random() * 2.6;
    return {
      x: Math.random() * W, y: onsevulga ? Math.random() * H : -10,
      r, v: 18 + r * 9 + Math.random() * 10,          // px/s
      osc: Math.random() * Math.PI * 2, amp: 10 + Math.random() * 18,
      estel: r > 3,                                   // els grans, amb forma d'estrella
      gir: Math.random() * Math.PI
    };
  }

  function pinta(f) {
    if (f.estel) {
      ctx.save();
      ctx.translate(f.px, f.y); ctx.rotate(f.gir);
      ctx.strokeStyle = 'rgba(57,105,140,.55)'; ctx.lineWidth = 1.1; ctx.lineCap = 'round';
      ctx.beginPath();
      for (let k = 0; k < 3; k++) {
        const a = k * Math.PI / 3, c = Math.cos(a) * f.r * 1.5, s = Math.sin(a) * f.r * 1.5;
        ctx.moveTo(-c, -s); ctx.lineTo(c, s);
      }
      ctx.stroke();
      ctx.restore();
    } else {
      ctx.beginPath();
      ctx.arc(f.px, f.y, f.r, 0, Math.PI * 2);
      ctx.fillStyle = '#C3D7E6'; ctx.fill();
    }
  }

  function pas(t) {
    const dt = Math.min(0.05, (t - (darrer || t)) / 1000);
    darrer = t;
    ctx.clearRect(0, 0, W, H);
    for (let i = 0; i < flocs.length; i++) {
      const f = flocs[i];
      f.y += f.v * dt; f.osc += dt * 0.9; f.gir += dt * 0.4;
      f.px = f.x + Math.sin(f.osc) * f.amp;
      if (f.y > H + 10) { flocs[i] = nouFloc(false); continue; }
      pinta(f);
    }
    anim = requestAnimationFrame(pas);
  }

  function engegaNeu() {
    if (quiet || canvas) return;
    canvas = document.createElement('canvas');
    canvas.className = 'nadal-neu';
    canvas.setAttribute('aria-hidden', 'true');
    document.body.appendChild(canvas);
    ctx = canvas.getContext('2d');
    mida();
    darrer = 0;
    anim = requestAnimationFrame(pas);
  }

  function aturaNeu() {
    cancelAnimationFrame(anim); anim = 0;
    if (canvas) canvas.remove();
    canvas = null; ctx = null; flocs = [];
  }

  /* ── Interruptor ──────────────────────────────────────────────────── */

  const ARBRE = '<svg viewBox="0 0 24 24" aria-hidden="true">'
    + '<path d="M12 1.5l1 2 2.2.3-1.6 1.5.4 2.2-2-1-2 1 .4-2.2-1.6-1.5 2.2-.3z" fill="#F2B33D"/>'
    + '<path d="M12 6.5l4 5h-1.8l3.8 4.8h-2l4 4.9H4l4-4.9H6l3.8-4.8H8z" fill="#2F8A57"/>'
    + '<rect x="10.7" y="21" width="2.6" height="2.5" rx=".5" fill="#8A5A3B"/>'
    + '<circle cx="10.8" cy="11.4" r=".95" fill="#E0473F"/><circle cx="13.8" cy="15" r=".95" fill="#F2B33D"/>'
    + '<circle cx="9.6" cy="16.6" r=".95" fill="#5BA3D9"/><circle cx="15.2" cy="19" r=".95" fill="#E0473F"/></svg>';

  function posaBoto() {
    const nav = document.querySelector('.capcalera .nav') || document.querySelector('.capcalera .embolcall');
    if (!nav) return;
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'nadal-boto';
    b.innerHTML = ARBRE + '<span class="nadal-boto-text"></span>';
    const pinta = () => {
      b.setAttribute('aria-pressed', String(actiu));
      b.querySelector('.nadal-boto-text').textContent = 'Nadal';
      b.title = actiu ? 'Desactiva el tema de Nadal' : 'Activa el tema de Nadal';
      b.setAttribute('aria-label', b.title);
    };
    b.addEventListener('click', () => {
      actiu = !actiu;
      desa(actiu ? null : 'off');
      html.classList.toggle('nadal', actiu);
      if (actiu) { posaGarlandes(); engegaNeu(); } else { treuGarlandes(); aturaNeu(); }
      pinta();
    });
    pinta();
    nav.appendChild(b);
  }

  /* ── Arrencada ────────────────────────────────────────────────────── */

  function inici() {
    posaBoto();
    if (actiu) { posaGarlandes(); engegaNeu(); }
    let espera = 0;
    addEventListener('resize', () => {
      clearTimeout(espera);
      espera = setTimeout(() => { mida(); garlandes.forEach(dibuixa); }, 120);
    });
    document.addEventListener('visibilitychange', () => {
      if (!canvas) return;
      if (document.hidden) { cancelAnimationFrame(anim); anim = 0; }
      else if (!anim) { darrer = 0; anim = requestAnimationFrame(pas); }
    });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', inici);
  else inici();
})();
