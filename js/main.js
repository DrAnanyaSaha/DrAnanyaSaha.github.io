/* ═══════════════════════════════════════════
   DR OTAKU · interactions
   ═══════════════════════════════════════════ */
(() => {
'use strict';
const S = window.SITE;
const $ = (s, c = document) => c.querySelector(s);
const $$ = (s, c = document) => [...c.querySelectorAll(s)];
const rand = (a = 1, b) => (b === undefined ? Math.random() * a : a + Math.random() * (b - a));
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const lerp = (a, b, t) => a + (b - a) * t;
const wait = ms => new Promise(r => setTimeout(r, ms));
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const fine = matchMedia('(pointer: fine)').matches;
const G = window.gsap;
const hasG = !!(G && window.ScrollTrigger);
if (hasG) G.registerPlugin(ScrollTrigger);
if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
scrollTo(0, 0);

const mouse = { x: innerWidth / 2, y: innerHeight / 2, nx: 0, ny: 0, vx: 0 };

/* ─────────── smooth scroll ─────────── */
let lenis = null;
if (window.Lenis && !reduce) {
  lenis = new Lenis({ lerp: 0.09, smoothWheel: true });
  if (hasG) {
    lenis.on('scroll', ScrollTrigger.update);
    G.ticker.add(t => lenis.raf(t * 1000));
    G.ticker.lagSmoothing(0);
  } else {
    const raf = t => { lenis.raf(t); requestAnimationFrame(raf); };
    requestAnimationFrame(raf);
  }
  lenis.stop();
}
function scrollToEl(target, offset = -90) {
  return new Promise(res => {
    let done = false;
    const fin = () => { if (!done) { done = true; res(); } };
    const el = typeof target === 'string' ? $(target) : target;
    if (lenis) lenis.scrollTo(typeof target === 'number' ? target : el, { offset: typeof target === 'number' ? 0 : offset, duration: 1.3, onComplete: fin });
    else {
      const top = typeof target === 'number' ? target : el.getBoundingClientRect().top + scrollY + offset;
      window.scrollTo({ top, behavior: reduce ? 'auto' : 'smooth' });
    }
    setTimeout(fin, lenis ? 1800 : 900);
  });
}

/* ─────────── petals canvas ─────────── */
const petals = (() => {
  const cv = $('#petals'), ctx = cv.getContext('2d');
  let W, H, dpr, storm = 0, wind = 0, running = true;
  const base = innerWidth < 700 ? 14 : 34;
  const list = [];
  const colors = ['#ffc0d6', '#ff9ec0', '#ffd6e5', '#ff7aa8', '#fff0f5'];
  function resize() {
    dpr = Math.min(devicePixelRatio || 1, 2); W = innerWidth; H = innerHeight;
    cv.width = W * dpr; cv.height = H * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  function make(x, y, burst) {
    const p = { x: x ?? rand(W), y: y ?? rand(-80, -10), s: rand(5, 11), vx: rand(-0.3, 0.5), vy: rand(0.5, 1.3),
      r: rand(6.28), vr: rand(-0.04, 0.04), f: rand(6.28), vf: rand(0.02, 0.06),
      c: colors[(Math.random() * colors.length) | 0], life: burst ? rand(70, 130) : Infinity, burst };
    if (burst) { const a = rand(6.28), sp = rand(2, 8); p.vx = Math.cos(a) * sp; p.vy = Math.sin(a) * sp - 2.5; }
    return p;
  }
  function draw(p) {
    ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.r);
    ctx.scale(1, Math.max(0.25, Math.abs(Math.sin(p.f))));
    ctx.globalAlpha = p.burst ? Math.min(1, p.life / 50) : 0.85;
    ctx.fillStyle = p.c; const s = p.s;
    ctx.beginPath(); ctx.moveTo(0, -s);
    ctx.bezierCurveTo(s * 0.9, -s * 0.7, s * 0.75, s * 0.6, 0, s);
    ctx.bezierCurveTo(-s * 0.75, s * 0.6, -s * 0.9, -s * 0.7, 0, -s);
    ctx.fill(); ctx.restore();
  }
  function tick() {
    if (running) {
      ctx.clearRect(0, 0, W, H);
      wind = lerp(wind, mouse.vx * 0.05, 0.05);
      const target = base + storm; let ambient = 0;
      for (let i = list.length - 1; i >= 0; i--) {
        const p = list[i];
        if (p.burst) { p.vx *= 0.97; p.vy = p.vy * 0.97 + 0.07; p.life--; }
        else { ambient++; p.vx = lerp(p.vx, 0.35 + wind, 0.02); }
        p.x += p.vx + Math.sin(p.f) * 0.6; p.y += p.vy; p.r += p.vr; p.f += p.vf;
        draw(p);
        if (p.burst && p.life <= 0) { list.splice(i, 1); continue; }
        if (!p.burst && (p.y > H + 20 || p.x > W + 40 || p.x < -40)) {
          if (ambient > target) { list.splice(i, 1); ambient--; } else Object.assign(p, make());
        }
      }
      while (ambient < target) { list.push(make()); ambient++; }
    }
    requestAnimationFrame(tick);
  }
  addEventListener('resize', resize);
  document.addEventListener('visibilitychange', () => (running = !document.hidden));
  resize();
  for (let i = 0; i < base; i++) { const p = make(); p.y = rand(H); list.push(p); }
  if (!reduce) tick();
  return {
    burst: (x, y, n = 20) => { if (!reduce) for (let i = 0; i < n; i++) list.push(make(x, y, true)); },
    storm: (n, ms) => { storm = n; setTimeout(() => (storm = 0), ms); }
  };
})();

/* ─────────── manga SFX on click ─────────── */
const SFXW = ['ドン!', 'POW!', 'キラッ', 'ドキドキ', 'BAM!', 'ZOOM!', 'ワクワク', 'SUGOI!', 'KAWAII!', 'BOOM!', 'ゴゴゴ', 'SHING!'];
const SFXC = ['#ff4f8b', '#22d3ee', '#ffb547', '#7c5cff', '#6ef3c5'];
function sfx(x, y, word) {
  if (reduce) return;
  const w = word || SFXW[(Math.random() * SFXW.length) | 0];
  const c = SFXC[(Math.random() * SFXC.length) | 0];
  const el = document.createElement('div');
  el.className = 'sfx' + (/[^\x00-\x7F]/.test(w) ? ' jp' : '');
  el.textContent = w;
  el.style.cssText = `left:${x}px;top:${y}px;--r:${rand(-14, 14)}deg;--c:${c}`;
  document.body.appendChild(el);
  setTimeout(() => el.remove(), 950);
  for (let i = 0; i < 8; i++) {
    const s = document.createElement('i');
    s.className = 'spark';
    s.style.cssText = `left:${x - 2}px;top:${y - 9}px;--a:${i * 45 + rand(-10, 10)}deg;--c:${c}`;
    document.body.appendChild(s);
    setTimeout(() => s.remove(), 520);
  }
}
let dragMoved = false;
document.addEventListener('click', e => {
  if (dragMoved) return;
  if (e.target.closest('.modal, .neko, .hero-chara, .contact-chara, input, textarea')) return;
  sfx(e.clientX, e.clientY);
  petals.burst(e.clientX, e.clientY, 10);
});

function toast(msg) {
  const t = $('#toast'); t.innerHTML = msg; t.classList.add('show');
  clearTimeout(toast._t); toast._t = setTimeout(() => t.classList.remove('show'), 2600);
}

/* ─────────── anime character (original SVG) ─────────── */
function charaSVG(s) {
  const hair = `url(#hair${s})`;
  const eye = (cx, side) => `
    <g clip-path="url(#eye${side}${s})">
      <ellipse class="eye-white" cx="${cx}" cy="224" rx="19" ry="22" fill="#fff"/>
      <g class="iris" data-cx="${cx}" data-cy="224">
        <ellipse cx="${cx}" cy="226" rx="14" ry="18" fill="url(#iris${s})"/>
        <ellipse cx="${cx}" cy="227" rx="6.5" ry="9" fill="#1a0b05"/>
        <circle cx="${cx - 6}" cy="217" r="5" fill="#fff"/>
        <circle cx="${cx + 5}" cy="233" r="2.3" fill="#fff" opacity=".9"/>
      </g>
      <rect class="lid" x="${cx - 22}" y="200" width="44" height="48" fill="#f2c7b0"/>
    </g>
    <path class="lash" d="${side === 'L' ? 'M146 216 Q164 192 192 208' : 'M254 216 Q236 192 208 208'}" fill="none" stroke="#1a1020" stroke-width="6" stroke-linecap="round"/>
    <path class="lash" d="${side === 'L' ? 'M147 215 l-7 -3' : 'M253 215 l7 -3'}" stroke="#1a1020" stroke-width="4" stroke-linecap="round"/>
    <path d="M${cx - 16} 242 Q${cx} 249 ${cx + 16} 241" stroke="#3a2228" stroke-width="1.6" fill="none" opacity=".5"/>
    <path class="happy-eye" d="M${cx - 16} 230 Q${cx} 210 ${cx + 16} 230" fill="none" stroke="#1a1020" stroke-width="5" stroke-linecap="round"/>`;
  return `
  <svg class="chara" viewBox="0 0 400 600" role="img" aria-label="Original anime illustration of Dr Otaku with glasses, a bob haircut and a blue kurta, holding a manga">
    <defs>
      <linearGradient id="hair${s}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2f2655"/><stop offset="1" stop-color="#100c1e"/></linearGradient>
      <radialGradient id="iris${s}" cx=".5" cy=".3" r=".75"><stop offset="0" stop-color="#f2b46a"/><stop offset=".45" stop-color="#9a4f1f"/><stop offset="1" stop-color="#2a1208"/></radialGradient>
      <pattern id="kurta${s}" width="26" height="26" patternUnits="userSpaceOnUse">
        <rect width="26" height="26" fill="#2563c9"/>
        <circle cx="13" cy="13" r="3.4" fill="#dbe8ff" opacity=".8"/>
        <path d="M0 0l4 4M26 0l-4 4M0 26l4-4M26 26l-4-4" stroke="#dbe8ff" stroke-width="1.6" opacity=".55"/>
        <circle cx="0" cy="13" r="1.5" fill="#ffd36e"/><circle cx="26" cy="13" r="1.5" fill="#ffd36e"/>
      </pattern>
      <clipPath id="eyeL${s}"><ellipse cx="168" cy="224" rx="19" ry="22"/></clipPath>
      <clipPath id="eyeR${s}"><ellipse cx="232" cy="224" rx="19" ry="22"/></clipPath>
    </defs>
    <g class="ch-rot">
      <path d="M108 210 C100 120 145 70 200 70 C258 70 302 120 292 210 C292 270 304 320 300 352 C282 362 262 360 252 344 L148 344 C138 360 118 362 100 352 C96 320 108 270 108 210Z" fill="${hair}"/>
    </g>
    <path d="M66 600 C68 470 108 398 200 384 C292 398 332 470 334 600Z" fill="url(#kurta${s})" stroke="#0e1a3a" stroke-width="3"/>
    <path d="M180 316 L180 392 Q200 404 220 392 L220 316Z" fill="#fbd9c4"/>
    <path d="M180 320 Q200 346 220 320 L220 314 L180 314Z" fill="#e8b49b"/>
    <path d="M168 386 L200 438 L232 386 Q216 380 200 382 Q184 380 168 386Z" fill="#fbd9c4"/>
    <path d="M166 386 L200 440 L234 386" fill="none" stroke="#f4c542" stroke-width="6" stroke-linejoin="round"/>
    <path d="M84 452 C86 510 108 534 142 516 L148 486 C124 494 112 476 110 444Z" fill="url(#kurta${s})" stroke="#0e1a3a" stroke-width="3"/>
    <path d="M316 452 C314 510 292 534 258 516 L252 486 C276 494 288 476 290 444Z" fill="url(#kurta${s})" stroke="#0e1a3a" stroke-width="3"/>
    <g transform="rotate(-6 200 500)">
      <rect x="134" y="448" width="132" height="98" rx="6" fill="#e94f64" stroke="#1a0d24" stroke-width="3.5"/>
      <rect x="134" y="448" width="16" height="98" fill="#b8324a" stroke="#1a0d24" stroke-width="3"/>
      <text x="210" y="510" font-family="'Noto Sans JP',sans-serif" font-weight="900" font-size="36" fill="#fff" text-anchor="middle" stroke="#1a0d24" stroke-width="1.5">漫画</text>
      <path d="M250 458 l3 7 7 1 -5 5 1 7 -6 -3 -6 3 1 -7 -5 -5 7 -1z" fill="#ffe57a" stroke="#1a0d24" stroke-width="1"/>
    </g>
    <circle cx="144" cy="504" r="15" fill="#fbd9c4" stroke="#3a2228" stroke-width="2.5"/>
    <circle cx="256" cy="496" r="15" fill="#fbd9c4" stroke="#3a2228" stroke-width="2.5"/>
    <g class="ch-rot">
      <path d="M130 205 C130 140 160 110 200 110 C240 110 270 140 270 205 C270 262 245 302 200 330 C155 302 130 262 130 205Z" fill="#fbd9c4" stroke="#3a2228" stroke-width="2.5"/>
      <ellipse cx="152" cy="264" rx="15" ry="6.5" fill="#ff8fa3" opacity=".5"/>
      <ellipse cx="248" cy="264" rx="15" ry="6.5" fill="#ff8fa3" opacity=".5"/>
      <path d="M144 266 l4 -6 M151 267 l4 -6 M158 267 l4 -6 M240 266 l4 -6 M247 267 l4 -6 M254 267 l4 -6" stroke="#ff6f8f" stroke-width="1.6" stroke-linecap="round"/>
      ${eye(168, 'L')}${eye(232, 'R')}
      <path d="M201 262 Q197 270 203 272" fill="none" stroke="#c98f7a" stroke-width="2" stroke-linecap="round"/>
      <path class="mouth" d="M186 290 Q200 306 214 290 Q200 296 186 290Z" fill="#c94a5b" stroke="#3a2228" stroke-width="2" stroke-linejoin="round"/>
      <path class="lock-l" d="M118 200 C110 255 116 310 130 352 L152 346 C142 300 138 250 142 205Z" fill="${hair}"/>
      <path class="lock-r" d="M282 200 C290 255 284 310 270 352 L248 346 C258 300 262 250 258 205Z" fill="${hair}"/>
      <path d="M114 214 C104 128 150 88 202 88 C256 88 298 128 286 214 C278 186 268 168 256 156 C256 176 250 190 242 198 C238 176 230 160 218 150 C216 170 208 184 196 194 C196 174 188 158 178 150 C174 170 164 184 152 196 C154 180 150 164 144 156 C134 170 122 190 114 214Z" fill="${hair}"/>
      <path class="ahoge" d="M198 92 C186 56 214 40 236 50 C214 52 206 66 206 92Z" fill="${hair}"/>
      <path d="M142 138 Q200 108 260 138" fill="none" stroke="rgba(170,150,255,.5)" stroke-width="7" stroke-linecap="round" stroke-dasharray="26 10"/>
      <path d="M150 190 Q166 182 184 188" fill="none" stroke="#1a1020" stroke-width="3.5" stroke-linecap="round"/>
      <path d="M216 188 Q234 182 250 190" fill="none" stroke="#1a1020" stroke-width="3.5" stroke-linecap="round"/>
      <g fill="rgba(190,225,255,.16)" stroke="#1b1420" stroke-width="4">
        <rect x="142" y="198" width="52" height="50" rx="15"/><rect x="206" y="198" width="52" height="50" rx="15"/>
      </g>
      <path d="M194 216 Q200 210 206 216 M142 214 L122 208 M258 214 L278 208" fill="none" stroke="#1b1420" stroke-width="3.5"/>
      <path d="M150 240 L166 206 M157 242 L171 212 M214 240 L230 206 M221 242 L235 212" stroke="#fff" stroke-width="2.5" opacity=".45"/>
    </g>
  </svg>`;
}

/* ─────────── hero scene ─────────── */
function buildHero() {
  const stars = $('#stars');
  let h = '';
  for (let i = 0; i < 90; i++) {
    const s = rand(1, 3);
    h += `<i style="left:${rand(100)}%;top:${rand(100)}%;width:${s}px;height:${s}px;--d:${rand(2, 5)}s;--dl:${-rand(5)}s"></i>`;
  }
  stars.innerHTML = h;

  // procedural city skyline
  let c = '', x = 0;
  const fills = ['#2a1540', '#231236', '#341a50'];
  while (x < 1440) {
    const w = rand(40, 110) | 0, bh = rand(60, 250) | 0, y = 320 - bh;
    c += `<rect x="${x}" y="${y}" width="${w}" height="${bh}" fill="${fills[(Math.random() * 3) | 0]}"/>`;
    if (bh > 190) c += `<rect x="${x + w / 2 - 1}" y="${y - 26}" width="2" height="26" fill="#2a1540"/><circle cx="${x + w / 2}" cy="${y - 27}" r="2.5" fill="#ff4f8b" class="win" style="--dl:${-rand(4)}s"/>`;
    for (let wx = x + 7; wx < x + w - 8; wx += 13)
      for (let wy = y + 10; wy < 312; wy += 17)
        if (Math.random() < 0.26) c += `<rect class="win" x="${wx}" y="${wy}" width="6" height="8" fill="${Math.random() < 0.8 ? '#ffd27a' : '#7cf3ff'}" style="--dl:${-rand(4)}s"/>`;
    x += w + (rand(0, 6) | 0);
  }
  $('#city').innerHTML = c;

  // sakura branch
  const flower = (fx, fy, r) => {
    const col = ['#ffc0d6', '#ff9ec0', '#ffd9e6', '#ff7aa8'][(Math.random() * 4) | 0];
    let p = '';
    for (let k = 0; k < 5; k++) p += `<ellipse cx="0" cy="${-r * 0.55}" rx="${r * 0.42}" ry="${r * 0.62}" transform="rotate(${k * 72})" fill="${col}"/>`;
    return `<g transform="translate(${fx} ${fy})"><g class="bloom" style="--dl:${-rand(5)}s">${p}<circle r="${r * 0.22}" fill="#ffe57a"/></g></g>`;
  };
  let b = `<path d="M610 20 C520 34 440 60 380 112 C330 156 290 158 236 178" stroke="#3b2030" stroke-width="16" fill="none" stroke-linecap="round"/>
    <path d="M470 60 C440 30 400 24 360 30" stroke="#3b2030" stroke-width="8" fill="none" stroke-linecap="round"/>
    <path d="M380 112 C370 160 340 200 300 230" stroke="#3b2030" stroke-width="8" fill="none" stroke-linecap="round"/>
    <path d="M300 166 C260 140 220 136 180 146" stroke="#3b2030" stroke-width="6" fill="none" stroke-linecap="round"/>`;
  const pts = [[600, 24], [560, 30], [520, 40], [480, 56], [450, 70], [420, 86], [400, 100], [370, 118], [340, 140], [310, 152], [280, 164], [250, 174], [236, 182], [470, 58], [440, 40], [400, 28], [365, 32], [378, 140], [360, 178], [330, 208], [302, 228], [290, 160], [250, 144], [210, 140], [184, 148], [540, 50], [500, 30]];
  pts.forEach(([px, py]) => { b += flower(px + rand(-10, 10), py + rand(-12, 12), rand(12, 22)); });
  $('#branch').innerHTML = b;

  // title letters
  $$('.t-line').forEach((l, li) => {
    l.innerHTML = [...l.textContent].map((ch, i) => `<span class="ch" style="--i:${i + li * 3}">${ch}</span>`).join('');
  });

  $('#charaHost').innerHTML = charaSVG('a');
  $('#charaHost2').innerHTML = charaSVG('b');
}

/* character interactions */
function initCharas() {
  const charas = $$('.chara').map(svg => ({ svg, irises: $$('.iris', svg), rots: $$('.ch-rot', svg) }));
  let pending = false;
  const update = () => {
    pending = false;
    for (const c of charas) {
      const r = c.svg.getBoundingClientRect();
      if (r.bottom < 0 || r.top > innerHeight) continue;
      const k = r.width / 400;
      for (const ir of c.irises) {
        const ex = r.left + ir.dataset.cx * k, ey = r.top + ir.dataset.cy * k;
        const dx = clamp((mouse.x - ex) / 160, -1, 1) * 5, dy = clamp((mouse.y - ey) / 160, -1, 1) * 4;
        ir.style.transform = `translate(${dx}px,${dy}px)`;
      }
      const ang = clamp((mouse.x - (r.left + r.width / 2)) / innerWidth * 14, -6, 6);
      c.rots.forEach(g => (g.style.transform = `rotate(${ang}deg)`));
    }
  };
  addEventListener('mousemove', () => { if (!pending) { pending = true; requestAnimationFrame(update); } });

  function wire(wrapSel, bubbleSel, lines) {
    const wrap = $(wrapSel), bubble = $(bubbleSel), svg = $('.chara', wrap);
    let i = 0;
    const say = txt => {
      bubble.textContent = txt;
      bubble.classList.remove('pop'); void bubble.offsetWidth; bubble.classList.add('pop');
      svg.classList.add('talk'); clearTimeout(svg._t); svg._t = setTimeout(() => svg.classList.remove('talk'), 1300);
    };
    wrap.addEventListener('click', e => {
      i = (i + 1) % lines.length; say(lines[i]);
      svg.classList.add('happy'); setTimeout(() => svg.classList.remove('happy'), 1100);
      wrap.classList.remove('jump'); void wrap.offsetWidth; wrap.classList.add('jump');
      sfx(e.clientX, e.clientY - 30, ['ドキドキ', 'キャー!', 'KAWAII!', 'ワクワク'][(Math.random() * 4) | 0]);
      petals.burst(e.clientX, e.clientY, 18);
    });
    return { say, next: () => { i = (i + 1) % lines.length; say(lines[i]); } };
  }
  const hero = wire('#heroChara', '#heroBubble', S.heroLines);
  wire('#contactChara', '#contactBubble', ['Mata ne! またね〜', 'Email me! ✉', 'Arigatou for visiting! ありがとう', "Collab? Let's go! 🚀", 'Read the blog too! 📖']);
  setInterval(() => { if (scrollY < innerHeight * 0.6 && !document.hidden) hero.next(); }, 7000);
}

/* typewriter */
function typer() {
  const el = $('#typer'); let ri = 0, ci = 0, del = false;
  const step = () => {
    const w = S.roles[ri];
    if (!del) {
      ci++; el.textContent = w.slice(0, ci);
      if (ci >= w.length) { del = true; return setTimeout(step, 1700); }
    } else {
      ci--; el.textContent = w.slice(0, ci);
      if (ci <= 0) { del = false; ri = (ri + 1) % S.roles.length; }
    }
    setTimeout(step, del ? 32 : 70);
  };
  step();
}

/* ─────────── split text reveals ─────────── */
function splitText() {
  $$('[data-split]').forEach(el => {
    const out = [];
    el.childNodes.forEach(n => {
      if (n.nodeType === 3) {
        n.textContent.split(/(\s+)/).forEach(tok => {
          if (!tok) return;
          if (/^\s+$/.test(tok)) out.push(' ');
          else out.push(`<span class="w">${[...tok].map(ch => `<span class="c">${ch}</span>`).join('')}</span>`);
        });
      } else out.push(n.outerHTML);
    });
    el.innerHTML = out.join('');
    if (hasG && !reduce)
      G.from($$('.c', el), { yPercent: 115, rotate: 10, duration: 0.9, ease: 'back.out(1.7)', stagger: 0.025,
        scrollTrigger: { trigger: el, start: 'top 88%' } });
  });
}

function reveal(targets, vars = {}, trigger) {
  const els = typeof targets === 'string' ? $$(targets) : targets;
  if (!hasG || reduce || !els.length) return;
  G.from(els, Object.assign({ y: 60, opacity: 0, duration: 0.9, ease: 'power3.out', stagger: 0.08, clearProps: 'transform,opacity',
    scrollTrigger: { trigger: trigger || els[0], start: 'top 86%' } }, vars));
}

/* 3D tilt + magnetic */
function tilt(el, max = 7) {
  if (!fine || !hasG || reduce) return;
  el.addEventListener('pointermove', e => {
    const b = el.getBoundingClientRect();
    const px = (e.clientX - b.left) / b.width - 0.5, py = (e.clientY - b.top) / b.height - 0.5;
    G.to(el, { rotateY: px * max * 2, rotateX: -py * max * 2, transformPerspective: 900, duration: 0.4, ease: 'power2.out' });
  });
  el.addEventListener('pointerleave', () => G.to(el, { rotateX: 0, rotateY: 0, duration: 0.9, ease: 'elastic.out(1,.5)' }));
}
function magnetic() {
  if (!fine || !hasG || reduce) return;
  $$('.magnetic').forEach(el => {
    el.addEventListener('pointermove', e => {
      const b = el.getBoundingClientRect();
      G.to(el, { x: (e.clientX - b.left - b.width / 2) * 0.3, y: (e.clientY - b.top - b.height / 2) * 0.4, duration: 0.4, ease: 'power2.out' });
    });
    el.addEventListener('pointerleave', () => G.to(el, { x: 0, y: 0, duration: 0.9, ease: 'elastic.out(1,.4)' }));
  });
}

/* ─────────── counters ─────────── */
function counters() {
  const bs = $$('.stat b');
  bs[1].dataset.count = S.pubs.length;
  bs[2].dataset.count = S.talks.length;
  const io = new IntersectionObserver(ents => ents.forEach(en => {
    if (!en.isIntersecting) return; io.unobserve(en.target);
    const b = en.target, end = +b.dataset.count, suf = b.dataset.suffix || '', t0 = performance.now(), d = 1700;
    const f = now => {
      const t = Math.min(1, (now - t0) / d), e = 1 - Math.pow(2, -10 * t);
      b.textContent = Math.round(end * e) + suf;
      if (t < 1) requestAnimationFrame(f);
      else b.animate([{ transform: 'scale(1.3) rotate(-4deg)' }, { transform: 'scale(1)' }], { duration: 400, easing: 'cubic-bezier(.34,1.56,.64,1)' });
    };
    requestAnimationFrame(f);
  }), { threshold: 0.5 });
  bs.forEach(b => io.observe(b));
}

/* ─────────── research orbs ─────────── */
function orbs() {
  const field = $('#orbField');
  const scale = innerWidth < 700 ? 0.78 : 1;
  const items = S.research.map((r, i) => {
    const el = document.createElement('button');
    el.className = 'orb';
    const size = Math.round(clamp(84 + r.t.length * 3.4, 98, 146) * scale);
    el.style.width = el.style.height = size + 'px';
    el.style.setProperty('--h', (i * 31 + 300) % 360);
    el.textContent = r.t;
    field.appendChild(el);
    return { el, r, size, x: 0, y: 0, vx: rand(-0.6, 0.6), vy: rand(-0.6, 0.6) };
  });
  let W = field.clientWidth, H = field.clientHeight;
  const cols = Math.max(2, Math.round(Math.sqrt(items.length * W / H))), rows = Math.ceil(items.length / cols);
  items.forEach((o, i) => {
    o.x = ((i % cols) + 0.5) * W / cols - o.size / 2 + rand(-10, 10);
    o.y = (Math.floor(i / cols) + 0.5) * H / rows - o.size / 2 + rand(-10, 10);
  });
  const fm = { x: -999, y: -999 };
  field.addEventListener('pointermove', e => { const b = field.getBoundingClientRect(); fm.x = e.clientX - b.left; fm.y = e.clientY - b.top; });
  field.addEventListener('pointerleave', () => (fm.x = fm.y = -999));
  let visible = false;
  new IntersectionObserver(([en]) => (visible = en.isIntersecting)).observe(field);
  addEventListener('resize', () => { W = field.clientWidth; H = field.clientHeight; });

  const step = () => {
    if (visible) {
      for (const o of items) {
        const dx = o.x + o.size / 2 - fm.x, dy = o.y + o.size / 2 - fm.y, d = Math.hypot(dx, dy) || 1, R = o.size / 2 + 90;
        if (d < R) { const f = (R - d) / R * 1.6; o.vx += dx / d * f; o.vy += dy / d * f; }
      }
      for (let i = 0; i < items.length; i++) for (let j = i + 1; j < items.length; j++) {
        const a = items[i], b = items[j];
        const dx = b.x + b.size / 2 - (a.x + a.size / 2), dy = b.y + b.size / 2 - (a.y + a.size / 2);
        const d = Math.hypot(dx, dy) || 1, min = (a.size + b.size) / 2 + 4;
        if (d < min) {
          const push = (min - d) / 2 / d;
          a.x -= dx * push; a.y -= dy * push; b.x += dx * push; b.y += dy * push;
          a.vx -= dx / d * 0.25; a.vy -= dy / d * 0.25; b.vx += dx / d * 0.25; b.vy += dy / d * 0.25;
        }
      }
      for (const o of items) {
        o.vx = (o.vx + rand(-0.04, 0.04)) * 0.965; o.vy = (o.vy + rand(-0.04, 0.04)) * 0.965;
        const sp = Math.hypot(o.vx, o.vy);
        if (sp < 0.3) { o.vx *= 1.06; o.vy *= 1.06; }
        if (sp > 9) { o.vx *= 9 / sp; o.vy *= 9 / sp; }
        o.x += o.vx; o.y += o.vy;
        if (o.x < 0) { o.x = 0; o.vx = Math.abs(o.vx); }
        if (o.y < 0) { o.y = 0; o.vy = Math.abs(o.vy); }
        if (o.x > W - o.size) { o.x = W - o.size; o.vx = -Math.abs(o.vx); }
        if (o.y > H - o.size) { o.y = H - o.size; o.vy = -Math.abs(o.vy); }
        o.el.style.transform = `translate3d(${o.x}px,${o.y}px,0)`;
      }
    }
    requestAnimationFrame(step);
  };
  step();

  const det = $('#orbDetail');
  items.forEach(o => o.el.addEventListener('click', () => {
    items.forEach(p => {
      p.el.classList.toggle('sel', p === o);
      if (p !== o) { const dx = p.x - o.x, dy = p.y - o.y, d = Math.hypot(dx, dy) || 1; p.vx += dx / d * 6; p.vy += dy / d * 6; }
    });
    $('#odTitle').textContent = o.r.t; $('#odText').textContent = o.r.d;
    det.classList.remove('flash'); void det.offsetWidth; det.classList.add('flash');
  }));
}

/* ─────────── journey (horizontal) ─────────── */
function journey() {
  const track = $('#track');
  track.innerHTML = S.journey.map((j, i) => `
    <article class="ep" data-num="${String(i + 1).padStart(2, '0')}" style="--h:${(330 + i * 26) % 360}">
      <div class="ep-top"><span class="ep-num">EP.${String(i + 1).padStart(2, '0')}</span><span class="ep-tag">${j.tag}</span></div>
      <div class="ep-year">${j.y}</div>
      <h3>${j.t}</h3>
      <p class="ep-s">${j.s}</p>
      <p class="ep-d">${j.d}</p>
    </article>`).join('') +
    `<article class="ep next" style="--h:300"><div><p class="jp" style="font-weight:900;letter-spacing:.3em;opacity:.7">次回へ続く</p><h3>To Be Continued…</h3><p class="ep-d">The next arc is being drawn right now ✦</p></div></article>`;

  const sec = $('#journey');
  if (hasG && !reduce && innerWidth > 900) {
    sec.classList.add('h-mode');
    const runner = $('#runner'), runway = $('.runway');
    const dist = () => track.scrollWidth - innerWidth;
    let stopT;
    const tween = G.to(track, {
      x: () => -dist(), ease: 'none',
      scrollTrigger: {
        trigger: sec, start: 'top top', end: () => '+=' + dist(), pin: true, scrub: 1, invalidateOnRefresh: true,
        onUpdate: self => {
          const x = self.progress * (runway.clientWidth - runner.clientWidth);
          runner.style.transform = `translateX(${x}px) scaleX(${self.direction < 0 ? -1 : 1})`;
          runner.classList.add('running');
          clearTimeout(stopT); stopT = setTimeout(() => runner.classList.remove('running'), 180);
        }
      }
    });
    $$('.ep', track).forEach(card => G.from(card, {
      y: 90, rotate: 4, opacity: 0, duration: 0.8, ease: 'back.out(1.4)', clearProps: 'transform,opacity',
      scrollTrigger: { trigger: card, containerAnimation: tween, start: 'left 96%' }
    }));
  } else reveal($$('.ep', track), { stagger: 0.06 }, track);
}

/* ─────────── bookshelf ─────────── */
const TYPE = { chapter: 'Book chapter', journal: 'Journal article', book: 'Edited volume', upcoming: 'Upcoming chapter' };
const HUES = [330, 200, 45, 262, 152, 8, 286, 182, 28, 222, 350, 120];
function shelf() {
  const sh = $('#shelf');
  sh.innerHTML = S.pubs.map((p, i) => `
    <div class="slot"><button class="spine ${p.type}" data-i="${i}" data-type="${p.type}"
      style="--h:${HUES[i % HUES.length]};--w:${48 + (i * 37) % 20}px;--hgt:${212 + (i * 53) % 78}px"
      aria-label="${p.title.replace(/"/g, '&quot;')} (${p.y})"><span class="st">${p.short}</span><span class="sy">${p.y}</span></button></div>`).join('');
  const tip = document.createElement('div'); tip.className = 'spine-tip'; document.body.appendChild(tip);
  const spines = $$('.spine', sh);
  spines.forEach(sp => {
    sp.addEventListener('mouseenter', () => { tip.textContent = S.pubs[sp.dataset.i].title; tip.classList.add('show'); });
    sp.addEventListener('mousemove', e => { tip.style.left = Math.min(e.clientX + 18, innerWidth - 340) + 'px'; tip.style.top = e.clientY + 18 + 'px'; });
    sp.addEventListener('mouseleave', () => tip.classList.remove('show'));
    sp.addEventListener('click', () => { tip.classList.remove('show'); openModal(+sp.dataset.i); });
  });
  if (hasG && !reduce) G.from(spines, { y: -260, opacity: 0, rotate: () => rand(-20, 20), duration: 1, ease: 'bounce.out', stagger: 0.045, clearProps: 'transform,opacity', scrollTrigger: { trigger: sh, start: 'top 80%' } });

  $$('#pubFilters button').forEach(b => b.addEventListener('click', () => {
    $$('#pubFilters button').forEach(x => x.classList.toggle('on', x === b));
    const f = b.dataset.f; const on = [];
    spines.forEach(s => { const m = f === 'all' || s.dataset.type === f; s.classList.toggle('dim', !m); if (m) on.push(s); });
    if (hasG && !reduce) G.fromTo(on, { y: -40 }, { y: 0, duration: 0.7, ease: 'bounce.out', stagger: 0.03, clearProps: 'transform' });
  }));
}
const modal = $('#modal');
function openModal(i) {
  const p = S.pubs[i];
  const cover = $('#mCover');
  cover.style.setProperty('--h', HUES[i % HUES.length]);
  cover.innerHTML = `<span class="mc-vol">VOL. ${String(i + 1).padStart(2, '0')} · ${p.y}</span><span class="mc-jp">第${i + 1}巻</span><span class="mc-title">${p.short}</span>`;
  $('#mType').textContent = TYPE[p.type];
  $('#mTitle').textContent = p.title;
  $('#mVenue').innerHTML = `<em>${p.venue}</em><br/><b>${p.pub}</b>`;
  $('#mMeta').textContent = [p.y === 'Soon' ? 'Forthcoming' : p.y, p.id].filter(Boolean).join(' · ');
  modal.classList.add('open'); lenis && lenis.stop();
  $('#modalClose').focus({ preventScroll: true });
}
function closeModal() { modal.classList.remove('open'); lenis && lenis.start(); }
$('#modalClose').addEventListener('click', closeModal);
modal.addEventListener('click', e => { if (e.target === modal) closeModal(); });
addEventListener('keydown', e => { if (e.key === 'Escape' && modal.classList.contains('open')) closeModal(); });

/* ─────────── holo cards ─────────── */
function cards() {
  const wrap = $('#cards');
  const stars = { UR: '★★★★★', SSR: '★★★★', SR: '★★★' };
  wrap.innerHTML = S.cards.map(c => `
    <div class="hcard" style="--hue:${c.hue}" tabindex="0" role="button" aria-label="${c.t}: flip card">
      <div class="hcard-inner">
        <div class="face front">
          <span class="rarity">${c.r}</span>
          <div class="card-kanji">${c.jp}</div>
          <div class="card-title">${c.t}</div>
          <div class="card-year">${c.y}</div>
          <div class="stars-row">${stars[c.r]}</div>
          <i class="holo"></i><i class="glare"></i>
        </div>
        <div class="face back">
          <span class="rarity" style="margin-bottom:16px">${c.r}</span>
          <div class="card-title">${c.t}</div>
          <p>${c.d}</p>
          <p style="margin-top:auto;font-size:12px;letter-spacing:.2em;opacity:.6">TAP TO FLIP BACK ↺</p>
          <i class="glare"></i>
        </div>
      </div>
    </div>`).join('');
  $$('.hcard', wrap).forEach(card => {
    card.addEventListener('pointermove', e => {
      const b = card.getBoundingClientRect();
      const px = (e.clientX - b.left) / b.width, py = (e.clientY - b.top) / b.height;
      card.classList.add('active');
      card.style.setProperty('--rx', `${(0.5 - py) * 22}deg`);
      card.style.setProperty('--ry', `${(px - 0.5) * 22}deg`);
      card.style.setProperty('--mx', `${px * 100}%`);
      card.style.setProperty('--my', `${py * 100}%`);
    });
    card.addEventListener('pointerleave', () => {
      card.classList.remove('active');
      card.style.setProperty('--rx', '0deg'); card.style.setProperty('--ry', '0deg');
    });
    const flip = () => card.classList.toggle('flipped');
    card.addEventListener('click', flip);
    card.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); flip(); } });
  });
  reveal($$('.hcard', wrap), { y: 120, rotateY: -60, stagger: 0.1, ease: 'back.out(1.3)' }, wrap);
}

/* ─────────── tickets ─────────── */
function tickets() {
  const box = $('#tickets');
  box.innerHTML = S.talks.map(t => `
    <article class="ticket" data-k="${t.k}">
      <div class="t-main">
        <span class="t-kind ${t.k}">${t.k === 'conf' ? 'CONFERENCE' : 'INVITED LECTURE'}</span>
        <div class="t-route"><span>${t.city}</span><i></i></div>
        <p class="t-title">${t.t}</p>
        <p class="t-where">${t.where}</p>
      </div>
      <div class="t-stub"><small>${t.c}</small><b>${t.y}</b><span class="barcode"></span></div>
    </article>`).join('');
  // drag to scroll with inertia
  let down = false, sx = 0, sl = 0, v = 0, lx = 0, raf;
  box.addEventListener('pointerdown', e => {
    if (e.pointerType !== 'mouse') return;
    down = true; dragMoved = false; sx = lx = e.clientX; sl = box.scrollLeft; v = 0; cancelAnimationFrame(raf);
  });
  addEventListener('pointermove', e => {
    if (!down) return;
    const dx = e.clientX - sx;
    if (Math.abs(dx) > 5) { dragMoved = true; box.classList.add('dragging'); }
    box.scrollLeft = sl - dx; v = e.clientX - lx; lx = e.clientX;
  });
  addEventListener('pointerup', () => {
    if (!down) return; down = false; box.classList.remove('dragging');
    const glide = () => { box.scrollLeft -= v; v *= 0.94; if (Math.abs(v) > 0.4) raf = requestAnimationFrame(glide); };
    glide();
    setTimeout(() => (dragMoved = false), 50);
  });
  $$('#talkFilters button').forEach(b => b.addEventListener('click', () => {
    $$('#talkFilters button').forEach(x => x.classList.toggle('on', x === b));
    const f = b.dataset.f; const shown = [];
    $$('.ticket', box).forEach(t => { const m = f === 'all' || t.dataset.k === f; t.classList.toggle('hidden', !m); if (m) shown.push(t); });
    box.scrollTo({ left: 0, behavior: 'smooth' });
    if (hasG && !reduce) G.from(shown.slice(0, 6), { x: 80, opacity: 0, stagger: 0.06, duration: 0.6, ease: 'back.out(1.5)', clearProps: 'transform,opacity' });
  }));
  reveal($$('.ticket', box).slice(0, 5), { x: 120, y: 0, rotate: 4, stagger: 0.08, ease: 'back.out(1.4)' }, box);
}

/* ─────────── blog ─────────── */
function blog() {
  const g = $('#blogGrid');
  g.innerHTML = S.blog.map((p, i) => `
    <a class="post" href="${p.u}" target="_blank" rel="noopener" data-cursor="READ">
      <span class="post-badge">#${String(i + 1).padStart(2, '0')}</span>
      <div class="post-img"><img src="${p.img}" alt="" loading="lazy"/></div>
      <div class="post-body">
        <span class="post-date">${p.date}</span>
        <h3>${p.t}</h3>
        <span class="post-cta">Read on drotaku.in <b>▶</b></span>
        ${p.credit ? `<p class="post-credit">${p.credit}</p>` : ''}
      </div>
    </a>`).join('');
  $$('.post', g).forEach(p => tilt(p, 6));
  reveal($$('.post', g), { y: 100, stagger: 0.12 }, g);
}

/* ─────────── skills ─────────── */
function skills() {
  $('#langBars').innerHTML = S.langs.map(l => `
    <div class="bar"><div class="bar-top"><span>${l.n}</span><span>${l.l}</span></div>
    <div class="bar-track"><div class="bar-fill" data-v="${l.v}"></div></div></div>`).join('');
  $('#skillGrid').innerHTML = S.skills.map(s => `<div class="skill"><i>${s.i}</i>${s.n}</div>`).join('');
  $('#quests').innerHTML = S.quests.map(q => `<li>${q}</li>`).join('');
  const io = new IntersectionObserver(([en]) => {
    if (!en.isIntersecting) return; io.disconnect();
    $$('.bar-fill').forEach((f, i) => setTimeout(() => (f.style.width = f.dataset.v + '%'), i * 150));
  }, { threshold: 0.4 });
  io.observe($('#langBars'));
  reveal('.skill', { y: 40, stagger: 0.06 }, '#skillGrid');
  reveal('.quests li', { x: -40, y: 0, stagger: 0.05 }, '#quests');
  tilt($('.sheet-card'), 5);
}

/* ─────────── contact ─────────── */
$('#copyMail').addEventListener('click', async e => {
  const mail = 'otakudoc90@gmail.com';
  try { await navigator.clipboard.writeText(mail); toast('コピーしました! Email copied ✨'); }
  catch { location.href = 'mailto:' + mail; }
  sfx(e.clientX, e.clientY, 'コピー!');
});
$('#yr').textContent = new Date().getFullYear();

/* ─────────── tour guide cat ─────────── */
const PAW = '<svg viewBox="0 0 24 24" fill="#ff4f8b"><ellipse cx="12" cy="15.5" rx="5" ry="4.2"/><circle cx="5.8" cy="9.5" r="2.2"/><circle cx="9.6" cy="6" r="2.2"/><circle cx="14.4" cy="6" r="2.2"/><circle cx="18.2" cy="9.5" r="2.2"/></svg>';
const neko = (() => {
  const el = $('#neko'), img = $('#nekoImg'), text = $('#nekoText'), acts = $('#nekoActions'), dots = $('#nekoDots'), spot = $('#spotlight');
  const steps = S.tour;
  let pos = { x: innerWidth + 40, y: innerHeight - 160 }, mode = 'hidden', step = -1, busy = false, talking = false, spotY = 0;
  const facts = [
    "Dr Otaku's PhD was about the <b>outsider</b> in manga. A cat among humans? Relatable, nya.",
    "She presented a paper on <b>cats as liminal guardians</b> in The Cat Returns and Suzume. I approve. 🐾",
    "She's a <b>Principal Investigator</b> on a Sumitomo Foundation grant! Sugoi~",
    "She co-edited a whole book on <b>Japanese Horror</b>. I hid under the desk for that one.",
    "Psst… try the Konami code: <b>↑↑↓↓←→←→ B A</b>",
    "She has talked manga from <b>Cambridge</b> to <b>Kathmandu</b> to <b>Hyōgo</b>!",
    "Her blog compares <b>Princess Mononoke</b> with <b>Bhediya</b>. Wolves! 🐺"
  ];
  const size = () => { const w = el.offsetWidth; return { w, h: w + 6 }; };
  const home = () => { const { w, h } = size(); return { x: innerWidth - w - 22, y: innerHeight - h - 16 }; };
  const place = (lift = 0) => (el.style.transform = `translate3d(${pos.x}px,${pos.y - lift}px,0)`);
  const face = dir => img.classList.toggle('flip', dir < 0);

  function paw(x, y, ang, side) {
    const p = document.createElement('div');
    p.className = 'paw';
    const ox = Math.cos(ang + Math.PI / 2) * side * 7, oy = Math.sin(ang + Math.PI / 2) * side * 7;
    p.style.left = x + ox - 11 + 'px'; p.style.top = y + oy - 11 + 'px';
    p.style.setProperty('--t', `rotate(${(ang * 180) / Math.PI + 90}deg)`);
    p.innerHTML = PAW; document.body.appendChild(p);
    setTimeout(() => p.remove(), 2500);
  }
  function squash() { img.animate([{ scale: '1.18 .82' }, { scale: '.94 1.06' }, { scale: '1 1' }], { duration: 420, easing: 'ease-out' }); }

  function moveTo(tx, ty) {
    return new Promise(res => {
      const sx = pos.x, sy = pos.y, dist = Math.hypot(tx - sx, ty - sy);
      if (dist < 4 || reduce) { pos = { x: tx, y: ty }; place(); return res(); }
      const dur = clamp(dist * 1.3, 500, 1500), hops = Math.max(1, Math.round(dist / 150)), ang = Math.atan2(ty - sy, tx - sx);
      const { w, h } = size();
      face(tx < sx ? -1 : 1);
      el.classList.remove('idle');
      const t0 = performance.now(); let lastPaw = 0, side = 1;
      const f = now => {
        const t = Math.min(1, (now - t0) / dur);
        const e = t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
        pos = { x: lerp(sx, tx, e), y: lerp(sy, ty, e) };
        place(Math.abs(Math.sin(e * Math.PI * hops)) * Math.min(48, dist * 0.25));
        img.style.rotate = `${Math.sin(e * Math.PI * hops * 2) * 9}deg`;
        if (e * dist - lastPaw > 36) { lastPaw = e * dist; side *= -1; paw(pos.x + w / 2, pos.y + h - 4, ang, side); }
        if (t < 1) requestAnimationFrame(f);
        else { img.style.rotate = '0deg'; place(); squash(); el.classList.add('idle'); res(); }
      };
      requestAnimationFrame(f);
    });
  }

  function layout() {
    const { w } = size(), bw = Math.min(330, innerWidth * 0.82);
    el.classList.toggle('left-side', pos.x + w - bw < 10);
    el.classList.toggle('below', pos.y < 240);
  }
  function say(html, actions = [], showDots = false) {
    text.innerHTML = html; acts.innerHTML = '';
    actions.forEach(a => {
      const b = document.createElement('button');
      b.className = a.cls || 'ghost'; b.innerHTML = a.label;
      b.addEventListener('click', ev => { ev.stopPropagation(); a.fn(); });
      acts.appendChild(b);
    });
    dots.innerHTML = showDots ? steps.map((_, i) => `<i class="${i === step ? 'on' : ''}"></i>`).join('') : '';
    layout(); el.classList.add('talking'); talking = true;
  }
  function hush() { el.classList.remove('talking'); talking = false; }

  async function goStep(i) {
    if (busy) return; busy = true; step = i; hush();
    spot.classList.remove('on');
    const st = steps[i];
    await scrollToEl(st.sel === '#hero' ? 0 : st.sel, st.sel === '#stats' ? -220 : -70);
    await wait(150);
    const head = $(st.head);
    const range = document.createRange(); range.selectNodeContents(head);
    let r = range.getBoundingClientRect();
    if (!r.width) r = head.getBoundingClientRect();
    const { w, h } = size();
    let tx, ty;
    if (innerWidth < 760) ({ x: tx, y: ty } = home());
    else if (r.right + 24 + w < innerWidth - 16) {
      tx = r.right + 24; ty = clamp(r.top + r.height / 2 - h / 2, 90, innerHeight - h - 16);
    } else {
      tx = clamp(r.left + 30, 16, innerWidth - w - 16); ty = clamp(r.bottom + 12, 90, innerHeight - h - 16);
    }
    const blk = (head.closest('.sec-head') || head).getBoundingClientRect();
    Object.assign(spot.style, { left: blk.left + scrollX - 18 + 'px', top: blk.top + scrollY - 18 + 'px', width: blk.width + 36 + 'px', height: blk.height + 36 + 'px' });
    spot.classList.add('on'); spotY = scrollY;
    await moveTo(tx, ty);
    const last = i === steps.length - 1, btns = [];
    if (i > 0) btns.push({ label: '◀ Back', fn: () => goStep(i - 1) });
    btns.push(last ? { label: 'Finish 🎉', cls: 'go', fn: finish } : { label: 'Next ▶', cls: 'go', fn: () => goStep(i + 1) });
    btns.push({ label: '✕', fn: () => end('Okay! Click me anytime for fun facts. 🐾') });
    say(st.text, btns, true);
    busy = false;
  }
  async function end(msg) {
    mode = 'idle'; step = -1; hush(); spot.classList.remove('on');
    const hm = home(); await moveTo(hm.x, hm.y);
    if (msg) { say(msg); setTimeout(() => { if (mode === 'idle') hush(); }, 3800); }
  }
  function finish() {
    const r = img.getBoundingClientRect();
    petals.burst(r.left + r.width / 2, r.top, 70);
    sfx(r.left + r.width / 2, r.top, 'ありがとう!');
    end('Thanks for touring with me! Click me anytime for fun facts 🐾');
  }
  function start() {
    if (busy) return;
    mode = 'tour'; el.classList.add('on');
    $('#nav').classList.remove('open');
    goStep(0);
  }
  function offer() {
    say("Nyaa~ I'm <b>Professor Neko</b>, Dr Otaku's research assistant. Want a guided tour of her world? 🐾",
      [{ label: 'Yes, show me! 🐾', cls: 'go', fn: start }, { label: 'Maybe later', fn: hush }]);
    setTimeout(() => { if (mode === 'idle' && step === -1) hush(); }, 11000);
  }
  async function intro() {
    el.classList.add('on');
    const hm = home(); pos = { x: innerWidth + 30, y: hm.y }; place();
    await wait(100); await moveTo(hm.x, hm.y);
    mode = 'idle'; offer();
  }
  img.addEventListener('click', e => {
    e.stopPropagation();
    sfx(e.clientX, e.clientY - 40, ['ニャー!', 'NYA!', 'にゃん♪', 'MEOW!'][(Math.random() * 4) | 0]);
    petals.burst(e.clientX, e.clientY, 12); squash();
    if (mode !== 'idle' || busy) return;
    if (talking) return hush();
    say(facts[(Math.random() * facts.length) | 0], [{ label: 'Take the tour 🐾', cls: 'go', fn: start }, { label: '✕', fn: hush }]);
  });
  addEventListener('mousemove', () => {
    if (mode === 'idle' && !busy && !talking) face(mouse.x < pos.x + size().w / 2 ? -1 : 1);
  });
  addEventListener('resize', () => { if (mode === 'idle' && !busy) { pos = home(); place(); } if (talking) layout(); });
  addEventListener('keydown', e => { if (e.key === 'Escape' && mode === 'tour' && !modal.classList.contains('open')) end(); });
  // wander along the bottom now and then
  setInterval(async () => {
    if (mode !== 'idle' || busy || talking || document.hidden || reduce) return;
    const { w, h } = size(); busy = true;
    await moveTo(rand(20, innerWidth - w - 20), innerHeight - h - 16);
    await wait(2600);
    if (mode === 'idle' && !talking) { const hm = home(); await moveTo(hm.x, hm.y); }
    busy = false;
  }, 21000);
  return {
    intro, start, say, hush,
    get mode() { return mode; },
    tick(vel) {
      el.classList.toggle('scrolling', mode === 'idle' && !busy && Math.abs(vel) > 4);
      if (spot.classList.contains('on') && Math.abs(scrollY - spotY) > 260) spot.classList.remove('on');
    }
  };
})();
$('#tourBtn').addEventListener('click', () => neko.start());
$('#heroTour').addEventListener('click', () => neko.start());

/* ─────────── nav ─────────── */
const nav = $('#nav');
$('#burger').addEventListener('click', () => nav.classList.toggle('open'));
document.addEventListener('click', e => {
  const a = e.target.closest('a[href^="#"]');
  if (!a) return;
  e.preventDefault(); nav.classList.remove('open');
  const id = a.getAttribute('href');
  scrollToEl(id === '#hero' ? 0 : id, -70);
});
const links = $$('.nav-links a');
const secIO = new IntersectionObserver(ents => ents.forEach(en => {
  if (!en.isIntersecting) return;
  links.forEach(l => l.classList.toggle('active', l.getAttribute('href') === '#' + en.target.id));
}), { rootMargin: '-45% 0px -50% 0px' });
$$('main section[id]').forEach(s => secIO.observe(s));

/* ─────────── konami ─────────── */
const KON = ['arrowup', 'arrowup', 'arrowdown', 'arrowdown', 'arrowleft', 'arrowright', 'arrowleft', 'arrowright', 'b', 'a'];
let kp = 0;
addEventListener('keydown', e => {
  const k = e.key.toLowerCase();
  kp = k === KON[kp] ? kp + 1 : k === KON[0] ? 1 : 0;
  if (kp === KON.length) {
    kp = 0;
    petals.storm(240, 7000);
    toast('隠しモード解放! OTAKU MODE: MAX ✨');
    sfx(innerWidth / 2, innerHeight / 2, 'オタク MAX!');
    if (neko.mode === 'idle') { neko.say('You found the secret! 🌸 Sakura storm activated, nya!'); setTimeout(() => neko.hush(), 4000); }
  }
});

/* ─────────── cursor + main loop ─────────── */
const dot = $('.cursor'), ring = $('.cursor-ring'), ringLabel = ring.firstElementChild;
let rx = mouse.x, ry = mouse.y, lastMX = mouse.x;
addEventListener('mousemove', e => {
  mouse.x = e.clientX; mouse.y = e.clientY;
  mouse.nx = e.clientX / innerWidth * 2 - 1; mouse.ny = e.clientY / innerHeight * 2 - 1;
});
document.addEventListener('mouseover', e => {
  const t = e.target.closest('[data-cursor],a,button,.spine,.orb,.hcard,.post,.ticket');
  if (t) {
    ring.classList.add('hover');
    ringLabel.textContent = t.dataset.cursor || (t.matches('.spine') ? 'OPEN' : t.matches('.orb') ? 'POKE' : t.matches('.hcard') ? 'FLIP' : t.matches('.ticket') ? 'DRAG' : '');
  } else ring.classList.remove('hover');
});
addEventListener('mousedown', () => ring.classList.add('down'));
addEventListener('mouseup', () => ring.classList.remove('down'));

const layers = $$('.layer[data-depth]');
const heroContent = $('.hero-content'), heroChara = $('#heroChara'), bar = $('.scroll-progress');
const marquees = $$('.m-track').map((t, i) => {
  const unit = t.innerHTML;
  const w0 = t.scrollWidth || 1000;
  t.innerHTML = unit.repeat(Math.ceil((innerWidth * 2.4) / w0) + 1);
  return { t, w0, off: 0, dir: i ? 1 : -1 };
});
let lastY = scrollY, vel = 0, docH = document.documentElement.scrollHeight, frame = 0;
const pm = { x: 0, y: 0 };
addEventListener('resize', () => { docH = document.documentElement.scrollHeight; marquees.forEach(m => (m.w0 = m.t.scrollWidth / Math.round(m.t.scrollWidth / m.w0 || 1) || m.w0)); });
function loop() {
  const y = scrollY, dy = y - lastY; lastY = y;
  vel = lerp(vel, dy, 0.12);
  mouse.vx = lerp(mouse.vx, mouse.x - lastMX, 0.2); lastMX = mouse.x;
  if (++frame % 60 === 0) docH = document.documentElement.scrollHeight;
  bar.style.transform = `scaleX(${clamp(y / (docH - innerHeight), 0, 1)})`;

  if (y < innerHeight * 1.3 && !reduce) {
    pm.x = lerp(pm.x, mouse.nx, 0.06); pm.y = lerp(pm.y, mouse.ny, 0.06);
    for (const l of layers) {
      const d = +l.dataset.depth;
      l.style.translate = `${-pm.x * d * 60}px ${-pm.y * d * 30 + y * (1 - d) * 0.55}px`;
    }
    heroContent.style.translate = `${pm.x * -10}px ${y * -0.25}px`;
    heroContent.style.opacity = clamp(1 - y / (innerHeight * 0.75), 0, 1);
    heroChara.style.translate = `${-pm.x * 22}px ${y * 0.12}px`;
  }
  if (!nav.classList.contains('open')) {
    if (y > 300 && dy > 3) nav.classList.add('hide');
    else if (dy < -3 || y < 300) nav.classList.remove('hide');
  }
  if (!reduce) for (const m of marquees) {
    m.off += (1.1 + Math.abs(vel) * 0.35) * m.dir * (vel < -1 ? -1 : 1);
    const tx = ((m.off % m.w0) + m.w0) % m.w0;
    m.t.style.transform = `translate3d(${-tx}px,0,0)`;
  }
  if (fine) {
    rx = lerp(rx, mouse.x, 0.18); ry = lerp(ry, mouse.y, 0.18);
    dot.style.transform = `translate3d(${mouse.x}px,${mouse.y}px,0)`;
    ring.style.transform = `translate3d(${rx}px,${ry}px,0)`;
  }
  neko.tick(vel);
  requestAnimationFrame(loop);
}

/* ─────────── loader · anime opening sequence ─────────── */
function loader(onDone) {
  const L = $('#loader'), num = $('#ldNum'), fill = $('#ldFill'), tipEl = $('#ldTip'), speed = $('#ldSpeed');
  const flashEl = $('#ldFlash'), kanji = $('#ldKanji');
  const imgs = $$('img').filter(i => i.loading !== 'lazy');
  let loaded = 0; const total = imgs.length + 1;
  const bump = () => loaded++;
  imgs.forEach(im => { if (im.complete) bump(); else { im.addEventListener('load', bump, { once: true }); im.addEventListener('error', bump, { once: true }); } });
  (document.fonts ? document.fonts.ready : Promise.resolve()).then(bump);
  const tips = ['Inking the panels…', 'Applying screentone…', 'Summoning Dr Otaku…', 'Brewing matcha 🍵', 'Translating onomatopoeia… ドキドキ', 'Feeding Professor Neko 🐟', 'Sharpening the pen nibs…', 'Rendering sakura petals 🌸'];
  let ti = 0; const tipInt = setInterval(() => (tipEl.textContent = tips[++ti % tips.length]), 700);

  const quick = reduce || sessionStorage.getItem('seenOP');
  const min = quick ? 600 : 5600, t0 = performance.now();
  let shown = 0, skipped = false, finished = false;
  const tick = now => {
    let target = Math.min((loaded / total) * 100, ((now - t0) / min) * 100, 100);
    if (now - t0 > 9000 || skipped) target = 100;
    shown = Math.min(target, shown + (target - shown) * 0.1 + 0.3);
    num.textContent = Math.floor(shown);
    fill.style.transform = `scaleX(${shown / 100})`;
    if (!finished) requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
  const ready = () => new Promise(res => { const c = () => (shown >= 99.5 || skipped ? res() : setTimeout(c, 50)); c(); });
  const sleep = ms => (skipped ? Promise.resolve() : wait(ms));
  const flash = () => { flashEl.classList.remove('go'); void flashEl.offsetWidth; flashEl.classList.add('go'); };
  const impact = () => {
    flash(); L.classList.add('invert', 'shake');
    speed.classList.remove('burst'); void speed.offsetWidth; speed.classList.add('on', 'burst');
    setTimeout(() => L.classList.remove('invert'), 90);
    setTimeout(() => L.classList.remove('shake'), 330);
  };
  $('#ldSkip').addEventListener('click', e => { e.stopPropagation(); skipped = true; });

  (async () => {
    L.classList.add('bars');
    if (!quick) {
      await sleep(500);
      const cr1 = $('#cr1'), cr2 = $('#cr2');
      cr1.classList.add('show'); await sleep(1250); cr1.classList.add('out');
      await sleep(350); cr2.classList.add('show'); await sleep(1150); cr2.classList.add('out');
      await sleep(250);
      for (const k of ['漫', '画', '魂']) {
        if (skipped) break;
        kanji.textContent = k; kanji.classList.remove('slam'); void kanji.offsetWidth; kanji.classList.add('slam');
        impact(); await sleep(430);
      }
      kanji.style.opacity = 0; kanji.classList.remove('slam');
    }
    $$('.ld-credit').forEach(c => c.classList.add('out'));
    $('#ldTitle').classList.add('show'); speed.classList.add('on');
    setTimeout(impact, quick ? 50 : 250);
    await sleep(quick ? 300 : 1100);
    await ready();
    // katana cut
    finished = true; clearInterval(tipInt);
    num.textContent = '100'; fill.style.transform = 'scaleX(1)';
    L.classList.add('slash'); await wait(230);
    flash(); L.classList.add('cut');
    sessionStorage.setItem('seenOP', '1');
    document.body.classList.remove('is-loading'); document.body.classList.add('ready');
    lenis && lenis.start();
    if (hasG) ScrollTrigger.refresh();
    onDone();
    setTimeout(() => L.classList.add('gone'), 1300);
  })();
}

/* ─────────── cinematic scroll ─────────── */
function cinematic() {
  const lbs = $$('.letterbox');
  addEventListener('scroll', () => {
    const k = clamp(1 - scrollY / (innerHeight * 0.5), 0, 1);
    lbs.forEach(l => (l.style.transform = `scaleY(${k})`));
  }, { passive: true });
  const io = new IntersectionObserver(ents => ents.forEach(en => { if (en.isIntersecting) { en.target.classList.add('lit'); io.unobserve(en.target); } }), { threshold: 0.6 });
  $$('.sec-head').forEach(h => io.observe(h));
  if (!hasG || reduce) return;
  $$('main > section.section:not(.contact)').forEach(sec => {
    G.fromTo(sec, { clipPath: 'inset(6% 5% 0% 5% round 48px)' }, {
      clipPath: 'inset(0% 0% 0% 0% round 0px)', ease: 'none',
      scrollTrigger: { trigger: sec, start: 'top bottom', end: 'top 25%', scrub: true }
    });
  });
}

/* ─────────── boot ─────────── */
buildHero();
initCharas();
splitText();
counters();
orbs();
journey();
shelf();
cards();
tickets();
blog();
skills();
magnetic();
cinematic();
$$('.panel.tilt').forEach(p => tilt(p, 6));
reveal('.panel', { y: 90, rotate: (i) => (i % 2 ? 2 : -2), stagger: 0.12 }, '.manga-page');
reveal('.stat', { y: 50, stagger: 0.1 }, '#stats');
requestAnimationFrame(loop);

loader(() => {
  typer();
  setTimeout(() => {
    const r = $('#heroChara').getBoundingClientRect();
    sfx(r.left + r.width * 0.3, r.top + r.height * 0.25, 'ドン!');
    petals.burst(r.left + r.width / 2, r.top + r.height / 3, 40);
  }, 1500);
  setInterval(() => {
    const t = $('.hero-title'); t.classList.add('glitch');
    setTimeout(() => t.classList.remove('glitch'), 180);
  }, 3800);
  setTimeout(() => neko.intro(), 2400);
  addEventListener('load', () => hasG && ScrollTrigger.refresh());
});
})();
