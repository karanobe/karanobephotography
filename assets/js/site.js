// Motion and the golden hour calculator. No dependencies.
const $ = (s, el = document) => el.querySelector(s), $$ = (s, el = document) => [...el.querySelectorAll(s)];
const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const lerp = (a, b, t) => a + (b - a) * t;
const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
const mix = (a, b, t) => `rgb(${a.map((v, i) => Math.round(lerp(v, b[i], t))).join(' ')})`;

/* ---------- header ---------- */
{
  const top = $('.top'), menu = $('.menu');
  let last = scrollY;
  const close = () => { top.classList.remove('open'); menu.setAttribute('aria-expanded', 'false'); };
  menu.addEventListener('click', () => menu.setAttribute('aria-expanded', String(top.classList.toggle('open'))));
  $('nav', top).addEventListener('click', e => e.target.closest('a') && close());
  addEventListener('keydown', e => { if (e.key === 'Escape' && top.classList.contains('open')) { close(); menu.focus(); } });
  addEventListener('scroll', () => {
    const y = scrollY;
    if (Math.abs(y - last) < 6) return;
    const up = y < last;
    if (y > innerHeight * .9) { top.classList.add('stuck'); requestAnimationFrame(() => top.classList.toggle('show', up)); }
    else if (y < 120) top.classList.remove('stuck', 'show');
    else if (top.classList.contains('stuck')) top.classList.toggle('show', up);
    if (!up) close();
    last = y;
  }, { passive: true });
  top.addEventListener('focusin', () => top.classList.contains('stuck') && top.classList.add('show'));
}

/* ---------- headings split into the lines they really wrap to ---------- */
function split(el) {
  const text = el.dataset.text ??= el.textContent;
  el.classList.remove('split');
  el.innerHTML = '';
  const words = text.split(' ').map(w => { const s = document.createElement('span'); s.textContent = w; el.append(s, ' '); return s; });
  const lines = [];
  let y = null;
  for (const w of words) { if (y === null || Math.abs(w.offsetTop - y) > 4) { lines.push([]); y = w.offsetTop; } lines.at(-1).push(w.textContent); }
  el.replaceChildren(...lines.flatMap((l, i) => {
    const o = document.createElement('span'), s = document.createElement('span');
    o.className = 'ln'; o.style.setProperty('--i', i); s.textContent = l.join(' '); o.append(s);
    return [o, ' '];
  }));
  el.classList.add('split');
}
if (!still) document.fonts.ready.then(() => {
  const all = $$('[data-lines]');
  all.forEach(split);
  const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('seen'); io.unobserve(e.target); } }), { rootMargin: '0px 0px -12% 0px' });
  all.forEach(el => io.observe(el));
  let w = innerWidth;
  addEventListener('resize', () => { if (innerWidth !== w) { w = innerWidth; all.forEach(split); } });
});

/* ---------- photographs settle from overexposed ---------- */
{
  const io = new IntersectionObserver(es => es.forEach(e => {
    if (!e.isIntersecting) return;
    io.unobserve(e.target);
    const img = $('img', e.target), show = () => e.target.classList.add('seen');
    img.complete ? show() : (img.addEventListener('load', show, { once: true }), img.addEventListener('error', show, { once: true }));
  }), { rootMargin: '0px' });
  $$('.expose').forEach(el => io.observe(el));
}

/* ---------- scroll: slow drift, and the golden hour picture opening up ---------- */
if (!still) {
  const drift = $$('[data-drift]').map(el => ({ el, by: +el.dataset.drift })), scrub = $('[data-scrub]');
  let queued = false;
  const run = () => {
    queued = false;
    const h = innerHeight, k = innerWidth < 800 ? .5 : 1;
    for (const d of drift) {
      const p = d.el.parentElement.getBoundingClientRect();
      if (p.bottom < -200 || p.top > h + 200) continue;
      const t = clamp((h - p.top) / (h + p.height)) - .5;
      d.el.style.transform = `translate3d(0,${(-t * 2 * d.by * k).toFixed(1)}px,0)`;
    }
    if (scrub) { const r = scrub.getBoundingClientRect(); if (r.top < h && r.bottom > 0) scrub.style.setProperty('--p', clamp((h * .35 - r.top) / (r.height - h * .65)).toFixed(4)); }
  };
  const ask = () => { if (!queued) { queued = true; requestAnimationFrame(run); } };
  addEventListener('scroll', ask, { passive: true });
  addEventListener('resize', ask);
  run();
}

/* ---------- hero: drag the sun ---------- */
const hero = $('#hero');
if (hero) {
  const input = $('#sun'), clock = $('#clock'), light = $('#light'), disc = $('.sun', hero), top = $('.top');
  // minute, sky top, sky middle, sky at the horizon, stars, clouds
  const keys = [
    [330, '#1c1d4a', '#5a4a7c', '#c98a94', .7, .12], [390, '#8fa3c8', '#cbb6c4', '#f6c6b4', 0, .55], [510, '#8bb4dc', '#c3d6e4', '#efdcd2', 0, .8],
    [720, '#6fa7d6', '#a9cbe2', '#d9e4ea', 0, .95], [960, '#74a5d0', '#b9cfdc', '#e6e0d0', 0, .9], [1095, '#b8708f', '#ec9a83', '#ffbf78', 0, .6],
    [1155, '#5d4279', '#b3617c', '#f09a6c', .1, .35], [1215, '#1f1f50', '#4a3a72', '#8a5a84', .6, .12], [1290, '#0c0f2b', '#1c1f49', '#2f3566', 1, .04], [1320, '#0a0c25', '#1a1d47', '#2f3566', 1, .04],
  ].map(k => [k[0], rgb(k[1]), rgb(k[2]), rgb(k[3]), k[4], k[5]]);
  const ramp = (t, a, b) => clamp((t - a) / (b - a));
  const names = [[360, 'Before sunrise'], [450, 'First light'], [660, 'Morning'], [900, 'Midday'], [1050, 'Afternoon'], [1170, 'Golden hour'], [1215, 'Sunset'], [1260, 'Blue hour'], [1441, 'Night']];
  const time = m => `${(Math.floor(m / 60) + 11) % 12 + 1}:${String(m % 60).padStart(2, '0')} ${m < 720 ? 'am' : 'pm'}`;
  const RISE = 368, SET = 1182;
  let now = 0;
  function set(t) {
    now = t;
    let i = keys.findIndex(k => k[0] > t);
    if (i < 1) i = keys.length - 1;
    const a = keys[i - 1], b = keys[i], f = clamp((t - a[0]) / (b[0] - a[0])), p = (t - RISE) / (SET - RISE), s = hero.style;
    s.setProperty('--top', mix(a[1], b[1], f)); s.setProperty('--mid', mix(a[2], b[2], f)); s.setProperty('--low', mix(a[3], b[3], f));
    s.setProperty('--stars', lerp(a[4], b[4], f).toFixed(3)); s.setProperty('--clouds', lerp(a[5], b[5], f).toFixed(3));
    s.setProperty('--sx', `${lerp(12, 86, p).toFixed(2)}%`);
    s.setProperty('--sy', `${(55 - Math.sin(clamp(p, -.15, 1.15) * Math.PI) * 43).toFixed(2)}%`);
    const warm = clamp(Math.sin(clamp(p) * Math.PI) * 2.6);
    s.setProperty('--sun', mix(rgb('#ffe0b0'), rgb('#fffaf0'), warm));
    s.setProperty('--glow', `rgba(255,${Math.round(lerp(205, 246, warm))},${Math.round(lerp(140, 228, warm))},${(lerp(.85, .7, warm) * (1 - ramp(t, 1165, 1240)) * lerp(.35, 1, ramp(t, 335, 380))).toFixed(2)})`);
    s.setProperty('--dawn-o', (1 - ramp(t, 400, 600)).toFixed(3));
    s.setProperty('--gold-o', ramp(t, 900, 1080).toFixed(3));
    s.setProperty('--night-o', Math.max(ramp(t, 1140, 1275), .55 * (1 - ramp(t, 335, 385))).toFixed(3));
    const dark = t > 1142 || t < 352;
    hero.classList.toggle('dark', dark);
    top.style.setProperty('--bar', dark ? 'var(--light)' : 'var(--ink)');
    const m = Math.round(t), name = names.find(n => m < n[0])[1];
    clock.textContent = time(m); if (light.textContent !== name) light.textContent = name;
    input.value = m; input.setAttribute('aria-valuetext', `${time(m)}, ${name.toLowerCase()}`);
  }
  let play = 0;
  const stop = () => { cancelAnimationFrame(play); play = -1; };
  input.addEventListener('input', () => { stop(); set(+input.value); });
  disc.addEventListener('pointerdown', e => {
    stop(); disc.setPointerCapture(e.pointerId); e.preventDefault();
    const move = ev => { const r = hero.getBoundingClientRect(); set(clamp(lerp(RISE, SET, ((ev.clientX - r.left) / r.width - .12) / .74), 330, 1320)); };
    const up = () => { disc.removeEventListener('pointermove', move); disc.removeEventListener('pointerup', up); disc.removeEventListener('pointercancel', up); };
    disc.addEventListener('pointermove', move); disc.addEventListener('pointerup', up); disc.addEventListener('pointercancel', up);
  });
  const END = 1098;
  set(still ? END : 390);
  // The other three versions of the land wait until the page has loaded.
  const arrive = () => { $('.land-in', hero).append($('#later').content); return $$('.land img', hero); };
  const loaded = document.readyState === 'complete' ? Promise.resolve() : new Promise(r => addEventListener('load', r, { once: true }));
  // Once they arrive, the sun crosses the sky by itself, once.
  loaded.then(arrive).then(imgs => Promise.all(imgs.map(i => i.decode().catch(() => {})))).then(() => {
    if (still || play === -1 || scrollY > innerHeight * .5) return;
    let t0;
    const step = t => {
      t0 ??= t + 700;
      const k = clamp((t - t0) / 6500), e = k < .5 ? 2 * k * k : 1 - (2 - 2 * k) ** 2 / 2;
      set(lerp(390, END, e));
      if (k < 1) play = requestAnimationFrame(step);
    };
    play = requestAnimationFrame(step);
  });
}

/* ---------- sparkler ---------- */
const night = $('#night');
if (night && !still && matchMedia('(hover: hover)').matches) {
  const c = $('.sparks', night), g = c.getContext('2d');
  let bits = [], live = false, px, py;
  const size = () => { c.width = night.clientWidth; c.height = night.clientHeight; };
  new ResizeObserver(size).observe(night);
  const frame = () => {
    g.clearRect(0, 0, c.width, c.height);
    g.globalCompositeOperation = 'lighter'; g.lineCap = 'round';
    bits = bits.filter(b => (b.l -= .022) > 0);
    for (const b of bits) {
      const x = b.x, y = b.y;
      b.x += b.vx; b.y += b.vy; b.vy += .09; b.vx *= .97;
      g.strokeStyle = `rgba(255,${150 + 90 * b.l | 0},${70 + 130 * b.l | 0},${b.l})`;
      g.lineWidth = 1.8 * b.l + .3;
      g.beginPath(); g.moveTo(x, y); g.lineTo(b.x + b.vx, b.y + b.vy); g.stroke();
    }
    if (bits.length) requestAnimationFrame(frame); else { live = false; g.clearRect(0, 0, c.width, c.height); }
  };
  night.addEventListener('pointermove', e => {
    const r = night.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top;
    const n = clamp(Math.hypot(x - (px ?? x), y - (py ?? y)) / 3, 2, 12);
    for (let i = 0; i < n && bits.length < 320; i++) {
      const a = Math.random() * Math.PI * 2, s = 1 + Math.random() * 5, f = i / n;
      bits.push({ x: lerp(px ?? x, x, f), y: lerp(py ?? y, y, f), vx: Math.cos(a) * s, vy: Math.sin(a) * s - 1, l: .5 + Math.random() * .5 });
    }
    px = x; py = y;
    if (!live) { live = true; requestAnimationFrame(frame); }
  });
  night.addEventListener('pointerleave', () => { px = py = undefined; });
}

/* ---------- golden hour calculator ---------- */
const form = $('#tool-form');
if (form) {
  const places = JSON.parse($('#places').textContent), date = $('#date'), place = $('#place');
  const D = Math.PI / 180, DAY = 864e5;
  // Sun's height above the horizon in degrees (low-precision solar position, good to about 0.01°).
  const altitude = (ms, lat, lon) => {
    const n = ms / DAY + 2440587.5 - 2451545, g = (357.529 + .98560028 * n) * D, L = 280.459 + .98564736 * n;
    const lam = (L + 1.915 * Math.sin(g) + .02 * Math.sin(2 * g)) * D, eps = (23.439 - 3.6e-7 * n) * D;
    const ra = Math.atan2(Math.cos(eps) * Math.sin(lam), Math.cos(lam)), dec = Math.asin(Math.sin(eps) * Math.sin(lam));
    const ha = (280.46061837 + 360.98564736629 * n + lon) * D - ra;
    return Math.asin(Math.sin(lat * D) * Math.sin(dec) + Math.cos(lat * D) * Math.cos(dec) * Math.cos(ha)) / D;
  };
  // The instant when clocks in a time zone read the given date at midnight.
  const midnight = (day, tz) => {
    const want = Date.parse(`${day}T00:00:00Z`);
    let ms = want;
    for (let i = 0; i < 3; i++) {
      const p = Object.fromEntries(new Intl.DateTimeFormat('en-US', { timeZone: tz, hourCycle: 'h23', year: 'numeric', month: 'numeric', day: 'numeric', hour: 'numeric', minute: 'numeric' }).formatToParts(ms).map(x => [x.type, +x.value]));
      ms += want - Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute);
    }
    return ms;
  };
  const N = 240, tones = [[-90, '#0c0f2b'], [-9, '#14173f'], [-6, '#33306a'], [-4, '#7a4f86'], [-1, '#dd7f78'], [3, '#f9ae72'], [9, '#e7c79c'], [18, '#9fc4de'], [90, '#6fa7d6']].map(t => [t[0], rgb(t[1])]);
  const tone = a => { const i = tones.findIndex(t => t[0] > a), p = tones[i - 1], q = tones[i]; return mix(p[1], q[1], (a - p[0]) / (q[0] - p[0])); };
  const y = a => 220 - (a >= 0 ? a * 2.25 : a * 1.1);
  const draw = alts => {
    const pts = alts.map((a, i) => `${(i / N * 1200).toFixed(1)},${y(a).toFixed(1)}`).join('L');
    $('#curve').setAttribute('d', `M${pts}`); $('#fill').setAttribute('d', `M0,220L${pts}L1200,220Z`);
    $('#day').innerHTML = alts.filter((_, i) => i % 4 === 0).map((a, i) => `<stop offset="${(i * 4 / N).toFixed(4)}" stop-color="${tone(a)}"/>`).join('');
  };
  let shown = null, anim = 0, sun = null;
  function update() {
    if (!date.value || !date.checkValidity()) return;
    const [name, lat, lon, tz] = places[place.value], start = midnight(date.value, tz);
    const alts = Array.from({ length: N + 1 }, (_, i) => altitude(start + i * DAY / N, lat, lon));
    const peak = alts.indexOf(Math.max(...alts));
    // Search past midnight too: far north, evenings run into the next day.
    const cross = (deg, up) => {
      const step = 3e5, from = start + peak * DAY / N;
      for (let i = 0; i < 150; i++) {
        const t1 = from + (up ? -1 : 1) * i * step, t2 = t1 + (up ? -1 : 1) * step;
        const a1 = altitude(t1, lat, lon), a2 = altitude(t2, lat, lon);
        if (a1 >= deg && a2 < deg) return t1 + (t2 - t1) * (a1 - deg) / (a1 - a2);
      }
      return null;
    };
    const say = ms => ms === null ? 'None' : new Intl.DateTimeFormat('en-US', { timeZone: tz, hour: 'numeric', minute: '2-digit' }).format(ms).toLowerCase();
    const high = Math.max(...alts), rise = cross(-.833, true), down = cross(-.833), gold = high > 6 ? cross(6) : rise, end = cross(-4), blue = cross(-6);
    $('#t-rise').textContent = say(rise); $('#t-gold').textContent = say(gold); $('#t-set').textContent = say(down); $('#t-blue').textContent = say(blue);
    const where = name.split(',')[0];
    $('#answer').textContent = high <= 6 ? `In ${where} the sun stays low all day. Every hour of daylight is golden.`
      : end === null || down === null ? `In ${where} golden light starts at ${say(gold)} and never fully leaves.`
      : `In ${where}, have the couple outside by ${say(gold)}. You have ${Math.round((end - gold) / 6e4)} minutes of good light.`;
    const target = { x: ((gold ?? start) - start) / DAY, a: high > 6 ? 6 : high }, from = shown, s0 = sun;
    if (high <= 6) target.x = peak / N;
    cancelAnimationFrame(anim);
    const paint = k => {
      const e = 1 - (1 - k) ** 3;
      shown = from ? alts.map((a, i) => lerp(from[i], a, e)) : alts;
      sun = s0 ? { x: lerp(s0.x, target.x, e), a: lerp(s0.a, target.a, e) } : target;
      draw(shown);
      const d = $('.chart-sun'); d.style.left = `${clamp(sun.x) * 100}%`; d.style.top = `${y(sun.a) / 340 * 100}%`;
    };
    if (still || !from) return paint(1);
    let t0;
    const step = t => { t0 ??= t; const k = clamp((t - t0) / 900); paint(k); if (k < 1) anim = requestAnimationFrame(step); };
    anim = requestAnimationFrame(step);
  }
  const d = new Date();
  date.value = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  form.addEventListener('input', update);
  form.addEventListener('submit', e => e.preventDefault());
  update();
}

/* ---------- gallery viewer ---------- */
const viewer = $('.viewer');
if (viewer) {
  const links = $$('.frame > a'), img = $('img', viewer), cap = $('figcaption', viewer);
  let at = 0;
  const show = i => {
    at = (i + links.length) % links.length;
    const a = links[at], small = $('img', a), link = document.createElement('a');
    img.src = small.currentSrc || small.src; img.alt = small.alt;
    const big = new Image(), mine = at; big.onload = () => { if (at === mine) img.src = big.src; }; big.src = a.href;
    link.href = a.dataset.source; link.textContent = a.dataset.credit;
    cap.replaceChildren('Photo by ', link, ` (${at + 1} of ${links.length})`);
  };
  const morph = (from, change, to) => {
    if (still || !document.startViewTransition) return change();
    from.style.viewTransitionName = 'photo';
    const vt = document.startViewTransition(() => { from.style.viewTransitionName = ''; change(); to().style.viewTransitionName = 'photo'; });
    vt.finished.finally(() => { to().style.viewTransitionName = ''; });
  };
  const close = () => morph(img, () => { viewer.close(); links[at].scrollIntoView({ block: 'nearest', behavior: 'instant' }); }, () => $('img', links[at]));
  links.forEach((a, i) => a.addEventListener('click', e => {
    if (e.metaKey || e.ctrlKey || e.shiftKey) return;
    e.preventDefault();
    morph($('img', a), () => { show(i); viewer.showModal(); }, () => img);
  }));
  $('.close', viewer).addEventListener('click', close);
  $('.prev', viewer).addEventListener('click', () => show(at - 1));
  $('.nxt', viewer).addEventListener('click', () => show(at + 1));
  viewer.addEventListener('cancel', e => { e.preventDefault(); close(); });
  viewer.addEventListener('close', () => links[at].focus({ preventScroll: true }));
  viewer.addEventListener('keydown', e => { if (e.key === 'ArrowLeft') show(at - 1); if (e.key === 'ArrowRight') show(at + 1); });
  let x0 = null;
  viewer.addEventListener('pointerdown', e => { x0 = e.pointerType === 'touch' ? e.clientX : null; });
  viewer.addEventListener('pointerup', e => { if (x0 !== null && Math.abs(e.clientX - x0) > 50) show(at + (e.clientX < x0 ? 1 : -1)); x0 = null; });
}
