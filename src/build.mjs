// Writes every page, the sitemap and the manifest to the repository root, where GitHub Pages serves them.
import { mkdir, writeFile, readFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { dirname } from 'node:path';
import { site, photos, galleries, places } from './data.mjs';

const info = JSON.parse(await readFile('src/photos.json', 'utf8'));
const hash = async f => createHash('sha1').update(await readFile(f)).digest('hex').slice(0, 8);
const v = { css: await hash('assets/css/site.css'), js: await hash('assets/js/site.js') };
const today = new Date().toISOString().slice(0, 10);
const year = today.slice(0, 4);
const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const pexels = id => `https://www.pexels.com/photo/${photos[id][0]}/`;
const altOf = id => photos[id]?.[2];

/* ---------- pieces ---------- */

function picture(id, { sizes = '100vw', eager = false, cls = '', alt = altOf(id), vt = '', phone } = {}) {
  const p = info[id], f = w => `/assets/photos/${id}-${w}`;
  const style = [`background:${p.color}`, vt && `view-transition-name:${vt}`].filter(Boolean).join(';');
  return `<picture>${phone ? `<source media="(max-width: 800px)" type="image/avif" srcset="${info[phone].widths.map(w => `/assets/photos/${phone}-${w}.avif ${w}w`).join(', ')}" sizes="100vw">` : ''}<source type="image/avif" srcset="${p.widths.map(w => `${f(w)}.avif ${w}w`).join(', ')}" sizes="${sizes}"><img${cls ? ` class="${cls}"` : ''} src="${f(p.widths[1])}.webp" width="${p.w}" height="${p.h}" alt="${esc(alt)}" style="${style}"${eager ? ' fetchpriority="high"' : ' loading="lazy"'} decoding="async"></picture>`;
}

const land = (name, { lazy = false } = {}) => `<picture class="land-${name}"><source type="image/avif" srcset="/assets/land/land-${name}-1200.avif 1200w, /assets/land/land-${name}-1800.avif 1800w, /assets/land/land-${name}-2400.avif 2400w" sizes="(max-width: 700px) 130vw, 118vw"><img src="/assets/land/land-${name}-1200.webp" width="2548" height="1180" alt="${name === 'dawn' ? esc(altOf(4942793)) : ''}"${lazy ? ' loading="lazy"' : name === 'dawn' ? ' fetchpriority="high"' : ''} decoding="async"></picture>`;

const arrow = '<svg class="arrow" viewBox="0 0 24 12" width="24" height="12" aria-hidden="true"><path d="M0 6h22M17 1l5 5-5 5" fill="none" stroke="currentColor" stroke-width="1.4"/></svg>';

const header = path => {
  const link = (href, text) => `<a href="${href}"${path === href ? ' aria-current="page"' : ''}>${text}</a>`;
  return `<a class="skip" href="#main">Skip to content</a>
<p class="notice"><strong>Portfolio project.</strong> This is a design concept, not a working photography business. <a href="/about-this-project/">Why it exists</a></p>
<header class="top">
<a class="brand" href="/"><span>KaranObe Photography</span> <small>Concept site</small></a>
<button class="menu" type="button" aria-expanded="false" aria-controls="nav">Menu</button>
<nav id="nav" aria-label="Main">${link('/portfolio/', 'Galleries')}<a href="/#golden-hour">Golden hour</a>${link('/about-this-project/', 'About this project')}<a class="out" href="${site.authorUrl}">karanobe.com</a></nav>
</header>`;
};

const footer = `<footer class="end">
<div class="stars" aria-hidden="true"></div>
<div class="wrap">
<p class="end-title">That’s the day.</p>
<p class="end-text">I’m Karan Oberoi. I design and build websites, and this is one of them. The rest of my work is a click away.</p>
<p><a class="button" href="${site.authorUrl}">See more of my work ${arrow}</a></p>
<div class="end-links">
<nav aria-label="Footer"><a href="/">Home</a><a href="/portfolio/">Galleries</a>${galleries.map(g => `<a href="/portfolio/${g.slug}/">${g.name}</a>`).join('')}<a href="/about-this-project/">About this project</a><a href="/about-this-project/#credits">Photo credits</a><a href="/privacy-policy/">Privacy</a></nav>
<nav aria-label="Elsewhere"><a href="${site.authorUrl}">karanobe.com</a><a href="${site.github}">GitHub</a><a href="${site.linkedin}">LinkedIn</a></nav>
</div>
</div>
<div class="end-land" aria-hidden="true">${land('night', { lazy: true })}</div>
<p class="fine">© ${year} Karan Oberoi. KaranObe Photography is a portfolio project. It is not a business, takes no bookings and sells nothing. Wedding photographs are free stock from Pexels.</p>
</footer>`;

const person = { '@type': 'Person', '@id': 'https://karanobe.com/#person', name: site.author, url: site.authorUrl, jobTitle: 'Frontend developer', sameAs: [site.github, site.linkedin] };
const website = { '@type': 'WebSite', '@id': `${site.url}/#website`, url: `${site.url}/`, name: `${site.name} (concept site)`, description: 'A portfolio project: the website of an imaginary wedding photographer.', inLanguage: 'en-US', creator: { '@id': person['@id'] }, publisher: { '@id': person['@id'] } };
const imageObject = id => ({ '@type': 'ImageObject', contentUrl: `${site.url}/assets/photos/${id}-${info[id].widths[1]}.webp`, width: info[id].widths[1], height: Math.round(info[id].h * info[id].widths[1] / info[id].w), caption: altOf(id), creator: { '@type': 'Person', name: photos[id][1] }, creditText: `${photos[id][1]} / Pexels`, copyrightNotice: photos[id][1], license: 'https://www.pexels.com/license/', acquireLicensePage: pexels(id) });
const crumbs = items => ({ '@type': 'BreadcrumbList', itemListElement: items.map(([name, path], i) => ({ '@type': 'ListItem', position: i + 1, name, item: site.url + path })) });

function page({ path, title, desc, og = 'home', ogAlt = 'A couple on a desert cliff at golden hour under the words A wedding day, from first light to last', body, graph = [], cls = '', preload = '', noindex = false, theme = '#8fa3c8' }) {
  const url = site.url + path, img = `${site.url}/assets/og/${og}.jpg`;
  const ld = JSON.stringify({ '@context': 'https://schema.org', '@graph': [website, person, ...graph] }).replace(/</g, '\\u003c');
  return `<!doctype html>
<html lang="en-US" class="${cls}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)}</title>
<meta name="description" content="${esc(desc)}">
<meta name="author" content="${site.author}">
${noindex ? '<meta name="robots" content="noindex">' : `<meta name="robots" content="index, follow, max-image-preview:large">
<link rel="canonical" href="${url}">`}
<meta name="theme-color" content="${theme}">
<script>document.documentElement.classList.add('js')</script>
<link rel="preload" href="/assets/fonts/imbue.woff2" as="font" type="font/woff2" crossorigin>
<link rel="preload" href="/assets/fonts/hanken-grotesk.woff2" as="font" type="font/woff2" crossorigin>
${preload}<link rel="stylesheet" href="/assets/css/site.css?v=${v.css}">
<link rel="icon" href="/favicons/favicon.svg" type="image/svg+xml">
<link rel="icon" href="/favicons/favicon.ico" sizes="32x32">
<link rel="apple-touch-icon" href="/favicons/apple-touch-icon.png">
<link rel="manifest" href="/favicons/site.webmanifest">
<meta property="og:type" content="website">
<meta property="og:site_name" content="${site.name}, a concept site">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(desc)}">
<meta property="og:url" content="${url}">
<meta property="og:locale" content="en_US">
<meta property="og:image" content="${img}">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:image:alt" content="${esc(ogAlt)}">
<meta name="twitter:card" content="summary_large_image">
<script type="application/ld+json">${ld}</script>
</head>
<body>
${header(path)}
<main id="main">
${body}
</main>
${footer}
<script src="/assets/js/site.js?v=${v.js}" defer></script>
</body>
</html>
`;
}

/* ---------- home ---------- */

const chapter = (time, title, text) => `<h2 class="chapter-title"><time datetime="${time[1]}">${time[0]}</time><span>${title}</span></h2><p>${text}</p>`;
const shot = (id, cls, sizes, drift = 0) => `<figure class="shot ${cls}"${drift ? ` data-drift="${drift}"` : ''}><div class="expose">${picture(id, { sizes })}</div></figure>`;

const home = page({
  path: '/',
  title: 'Wedding Photography Website Concept | Karan Oberoi',
  desc: 'A wedding photography website concept that follows one day of light, from sunrise to sparklers. A portfolio project by frontend developer Karan Oberoi.',
  cls: 'home',
  preload: `<link rel="preload" as="image" type="image/avif" imagesrcset="/assets/land/land-dawn-1200.avif 1200w, /assets/land/land-dawn-1800.avif 1800w, /assets/land/land-dawn-2400.avif 2400w" imagesizes="(max-width: 700px) 130vw, 118vw" fetchpriority="high">\n`,
  graph: [
    { '@type': 'WebPage', '@id': `${site.url}/#page`, url: `${site.url}/`, name: 'Wedding Photography Website Concept', isPartOf: { '@id': website['@id'] }, about: { '@id': `${site.url}/#project` } },
    { '@type': 'CreativeWork', '@id': `${site.url}/#project`, name: `${site.name}, a website concept`, genre: 'Portfolio project', creativeWorkStatus: 'Concept', abstract: 'A design and development exercise for a fictional wedding photography studio, structured around the light of a single day.', creator: { '@id': person['@id'] }, url: `${site.url}/about-this-project/` },
  ],
  body: `
<section class="hero" id="hero" aria-label="Opening scene">
<div class="sky" aria-hidden="true"><div class="stars"></div><div class="sun"></div><img class="clouds" src="/assets/land/clouds.webp" width="1300" height="264" alt="" decoding="async" fetchpriority="low"></div>
<div class="land"><div class="land-in">${land('dawn')}</div></div>
<template id="later">${land('noon')}${land('gold')}${land('night')}</template>
<div class="hero-text">
<h1><span class="line"><span>A wedding day,</span></span> <span class="line"><span>from first light to last.</span></span></h1>
<p>A website concept for a photographer who doesn’t exist, designed and built by Karan Oberoi.</p>
</div>
<div class="dial">
<div class="dial-read"><output id="clock" for="sun">6:30 am</output><span id="light">First light</span></div>
<div class="dial-track"><label for="sun">Drag the sun to change the time of day</label>
<input type="range" id="sun" min="330" max="1320" step="1" value="390" aria-valuetext="6:30 am, first light"></div>
</div>
</section>

<section class="concept">
<div class="wrap">
<p class="big" data-lines>The studio is imaginary. The website is real.</p>
<div class="concept-text">
<p>KaranObe Photography is a portfolio project: my answer to what a wedding photographer’s website could be if it cared about light as much as the photographer does. There are no packages to buy and nobody to book.</p>
<p>The wedding pictures are free stock photographs from Pexels, each credited to the person who took it.</p>
<p><a class="link" href="/about-this-project/">Read about the project ${arrow}</a></p>
</div>
</div>
</section>

<section class="chapter morning">
<div class="wrap">
<div class="chapter-text">${chapter(['7:10 am', '07:10'], 'The dress by the window', 'Window light is soft and comes from one side. It is kind to lace, paper and nervous faces, so the quiet pictures happen first.')}</div>
${shot(4364778, 'm1', '(max-width: 800px) 88vw, 40vw', -30)}
${shot(14784846, 'm2', '(max-width: 800px) 60vw, 26vw', 60)}
${shot(32862208, 'm3', '(max-width: 800px) 70vw, 32vw', 20)}
</div>
</section>

<section class="chapter midday">
<div class="wrap">
${shot(20892660, 'n1', '(max-width: 800px) 100vw, 66vw', 0)}
<div class="chapter-text">${chapter(['2:30 pm', '14:30'], 'Vows at the brightest hour', 'Midday sun is hard and falls straight down. Open shade helps. So does a white arch, or a handful of petals thrown at the right second.')}</div>
${shot(574011, 'n2', '(max-width: 800px) 80vw, 40vw', 40)}
</div>
</section>

<section class="golden" data-scrub>
<div class="golden-stage">
<div class="golden-image">${picture(15865462, { sizes: '100vw', phone: 15865439 })}</div>
<div class="golden-text">${chapter(['6:45 pm', '18:45'], 'Golden hour', 'The sun drops low enough to light a face from the side, and warm enough to forgive everything. It never lasts as long as you want it to.')}</div>
</div>
</section>
<div class="golden-pair"><div class="wrap">
${shot(15865439, 'g1', '(max-width: 800px) 56vw, 34vw', 50)}
${shot(15865466, 'g2', '(max-width: 800px) 88vw, 56vw', -20)}
</div></div>

<section class="chapter dusk">
<div class="wrap">
<div class="chapter-text">${chapter(['8:05 pm', '20:05'], 'The sky does the lighting', 'For twenty minutes the sky is as bright as the bulbs strung under it. After that, candles take over.')}</div>
${shot(34597474, 'd1', '(max-width: 800px) 100vw, 62vw', 0)}
${shot(28976226, 'd2', '(max-width: 800px) 60vw, 28vw', 60)}
</div>
</section>

<section class="chapter night" id="night">
<canvas class="sparks" aria-hidden="true"></canvas>
<div class="wrap">
${shot(5005252, 'k1', '100vw', 0)}
<div class="chapter-text">${chapter(['10:30 pm', '22:30'], 'Sparklers, then the last dance', 'After dark, light has to be brought along. <span class="mouse">Move your cursor through this part of the page and you’re holding some.</span>')}</div>
${shot(15865306, 'k2', '(max-width: 800px) 74vw, 34vw', 40)}
</div>
</section>

<section class="galleries" aria-labelledby="gal">
<div class="wrap">
<h2 id="gal" data-lines>Three galleries, three kinds of light</h2>
<div class="panels">${galleries.map(g => `<a class="panel" href="/portfolio/${g.slug}/">${picture(g.cover, { sizes: '(max-width: 800px) 92vw, 60vw', vt: `cover-${g.slug}` })}<span class="panel-text"><strong>${g.name}</strong><span>${g.line}</span></span></a>`).join('\n')}</div>
</div>
</section>

<section class="tool" id="golden-hour" aria-labelledby="tool-title">
<div class="wrap">
<div class="tool-head">
<h2 id="tool-title" data-lines>Find your golden hour</h2>
<p>The part of a concept site you can really use. Pick a date and a place, and it works out where the sun will be all day.</p>
</div>
<form class="tool-form" id="tool-form">
<div><label for="date">Date</label><input type="date" id="date" name="date" min="1950-01-01" max="2100-12-31" required></div>
<div><label for="place">Place</label><select id="place" name="place">${places.map((p, i) => `<option value="${i}">${esc(p[0])}</option>`).join('')}</select></div>
</form>
<p class="tool-answer" id="answer" aria-live="polite">This calculator needs JavaScript to work out the sun’s position.</p>
<div class="chart" id="chart" aria-hidden="true"><svg viewBox="0 0 1200 340" preserveAspectRatio="none"><defs><linearGradient id="day" x1="0" x2="1" y1="0" y2="0"></linearGradient><clipPath id="up"><rect x="0" y="0" width="1200" height="220"/></clipPath></defs><rect width="1200" height="340" fill="url(#day)"/><path id="fill" fill="#fff" opacity=".28" clip-path="url(#up)"/><path id="curve" fill="none" stroke="#fff" stroke-width="3" vector-effect="non-scaling-stroke"/><line x1="0" x2="1200" y1="220" y2="220" stroke="#fff" stroke-width="1.5" opacity=".8" vector-effect="non-scaling-stroke"/></svg><i class="chart-sun"></i><span class="chart-label" style="left:25%">6 am</span><span class="chart-label" style="left:50%">Noon</span><span class="chart-label" style="left:75%">6 pm</span><span class="chart-horizon">Horizon</span></div>
<dl class="times" id="times"><div><dt>Sunrise</dt><dd id="t-rise">–</dd></div><div><dt>Golden hour begins</dt><dd id="t-gold">–</dd></div><div><dt>Sunset</dt><dd id="t-set">–</dd></div><div><dt>Blue hour ends</dt><dd id="t-blue">–</dd></div></dl>
<p class="tool-note">Golden hour here means the evening sun between 6° above the horizon and 4° below it. Blue hour follows, down to 6° below. Times are local to the place and assume a flat horizon, so a mountain to the west will steal some.</p>
</div>
<script type="application/json" id="places">${JSON.stringify(places)}</script>
</section>

<section class="maker" aria-labelledby="maker">
<div class="wrap">
<figure class="shot" data-drift="-24"><div class="expose">${picture('karan', { sizes: '(max-width: 800px) 88vw, 42vw', alt: 'Karan Oberoi standing with his back to the camera at the Plaza de España in Seville, looking toward the brick tower' })}</div><figcaption>Plaza de España, Seville. The one picture on this site that’s of me.</figcaption></figure>
<div class="maker-text">
<h2 id="maker" data-lines>Hello, I’m Karan</h2>
<p>I’m a frontend developer in Orange County, California. I design and build fast websites and online stores, and I like the kind of motion that explains something: where you are, what changed, what to do next.</p>
<p>This site is one of my own ideas rather than a client’s. If you have a real business that needs a website, that’s the part I can help with.</p>
<p class="actions"><a class="button" href="${site.authorUrl}">See my work ${arrow}</a><a class="link" href="${site.linkedin}">LinkedIn</a><a class="link" href="${site.github}">GitHub</a></p>
</div>
</div>
</section>`,
});

/* ---------- galleries ---------- */

const portfolio = page({
  path: '/portfolio/', cls: 'inner',
  title: 'Sample Wedding Galleries: Desert, Coast and City | KaranObe',
  desc: 'Three sample wedding photography galleries sorted by the light they were shot in: desert, coast and city. Part of a website concept by Karan Oberoi.',
  graph: [
    { '@type': 'CollectionPage', url: `${site.url}/portfolio/`, name: 'Sample wedding galleries', isPartOf: { '@id': website['@id'] }, hasPart: galleries.map(g => ({ '@type': 'ImageGallery', name: g.title, url: `${site.url}/portfolio/${g.slug}/` })) },
    crumbs([['Home', '/'], ['Galleries', '/portfolio/']]),
  ],
  body: `
<section class="page-head sky-dawn"><div class="wrap"><h1 data-lines>Three galleries, three kinds of light</h1><p>These are sample galleries, assembled from free stock photographs to show how finished work would be presented.</p></div></section>
${galleries.map((g, i) => `<section class="gal-row gal-${g.theme}${i % 2 ? ' flip' : ''}"><div class="wrap"><a class="gal-image" href="/portfolio/${g.slug}/" tabindex="-1" aria-hidden="true"><div class="expose">${picture(g.cover, { sizes: '(max-width: 800px) 88vw, 46vw', eager: i === 0, vt: `cover-${g.slug}` })}</div></a><div><h2><a href="/portfolio/${g.slug}/">${g.name}</a></h2><p>${g.line}</p><p><a class="link" href="/portfolio/${g.slug}/">Open the ${g.name.toLowerCase()} gallery ${arrow}</a></p></div></div></section>`).join('\n')}`,
});

function galleryPage(g, i) {
  const next = galleries[(i + 1) % galleries.length];
  const ids = [...new Set(g.rows.flat())];
  const ar = id => info[id].w / info[id].h;
  return page({
    path: `/portfolio/${g.slug}/`, cls: `inner gallery gal-${g.theme}`, og: g.slug,
    title: `${g.title.replace('gallery', 'Gallery').replace('wedding', 'Wedding')} | KaranObe Photography Concept`,
    desc: g.desc, ogAlt: altOf(g.cover),
    graph: [
      { '@type': 'ImageGallery', name: g.title, description: g.desc, url: `${site.url}/portfolio/${g.slug}/`, isPartOf: { '@id': website['@id'] }, image: ids.map(imageObject) },
      crumbs([['Home', '/'], ['Galleries', '/portfolio/'], [g.name, `/portfolio/${g.slug}/`]]),
    ],
    body: `
<section class="gal-head"><div class="wrap">
<div class="gal-head-text"><nav class="crumbs" aria-label="Breadcrumb"><a href="/portfolio/">Galleries</a></nav>
<h1>${g.name}</h1><p class="lead">${g.line}</p><p>${g.intro}</p></div>
<figure>${picture(g.cover, { sizes: '(max-width: 800px) 88vw, 44vw', eager: true, vt: `cover-${g.slug}` })}<figcaption>Photo by <a href="${pexels(g.cover)}">${esc(photos[g.cover][1])}</a></figcaption></figure>
</div></section>
<section class="frames" aria-label="Photographs">
${g.rows.map(row => `<div class="frame-row">${row.map(id => {
      const share = ar(id) / row.reduce((s, x) => s + ar(x), 0);
      return `<figure class="frame${ar(id) > 1 ? ' is-wide' : ''}" style="--ar:${ar(id).toFixed(4)}"><a href="/assets/photos/${id}-${info[id].widths.at(-1)}.avif" data-credit="${esc(photos[id][1])}" data-source="${pexels(id)}"><div class="expose">${picture(id, { sizes: `(max-width: 700px) 100vw, ${Math.ceil(share * 92)}vw` })}</div></a><figcaption>Photo by <a href="${pexels(id)}">${esc(photos[id][1])}</a></figcaption></figure>`;
    }).join('')}</div>`).join('\n')}
</section>
<section class="next gal-${next.theme}"><a href="/portfolio/${next.slug}/"><span>Next gallery</span><strong>${next.name}</strong><div class="next-image">${picture(next.cover, { sizes: '(max-width: 800px) 60vw, 26vw', vt: `cover-${next.slug}` })}</div></a></section>
<dialog class="viewer" aria-label="Photograph viewer"><button type="button" class="close">Close</button><button type="button" class="prev" aria-label="Previous photograph">${arrow}</button><figure><img alt=""><figcaption></figcaption></figure><button type="button" class="nxt" aria-label="Next photograph">${arrow}</button></dialog>`,
  });
}

/* ---------- about ---------- */

const about = page({
  path: '/about-this-project/', cls: 'inner about',
  title: 'About This Project | A Photography Website Case Study',
  desc: 'How and why Karan Oberoi designed a website for an imaginary wedding photographer: what is real, what is not, how it was built, and every photo credit.',
  graph: [
    { '@type': 'AboutPage', url: `${site.url}/about-this-project/`, name: 'About this project', isPartOf: { '@id': website['@id'] }, mainEntity: { '@id': `${site.url}/#project` }, author: { '@id': person['@id'] } },
    crumbs([['Home', '/'], ['About this project', '/about-this-project/']]),
  ],
  body: `
<section class="page-head sky-noon"><div class="wrap"><h1 data-lines>A website for a photographer who doesn’t exist</h1><p>This is a portfolio project by Karan Oberoi, a frontend developer in Orange County, California. It shows how I’d approach a site for a wedding photographer, with nobody’s real business at stake.</p></div></section>

<section class="truth"><div class="wrap">
<div><h2>Not real</h2><ul><li>The studio. You can’t hire it.</li><li>The clients. No couple here was photographed by me, and there are no testimonials for that reason.</li><li>The three galleries, which are edited together from stock photographs.</li><li>The hero’s dawn, sunset and night. They are one afternoon photograph, relit.</li></ul></div>
<div><h2>Real</h2><ul><li>The design and the code, which are mine.</li><li>The golden hour calculator. It computes the sun’s position in your browser.</li><li>The photographers. Each one is named in the credits below.</li><li>The picture of me in Seville.</li></ul></div>
</div></section>

<section class="notes"><div class="wrap">
<h2 data-lines>How it was designed</h2>
<div class="note"><h3>One day, one idea</h3><div><p>Most wedding photography sites open with a grid. Photographers talk about something else: when the light will be good. So the home page is a single day. The background runs from pink dawn through noon and sunset to a dark blue night, and each stretch of the page explains what the light is doing at that hour.</p></div></div>
<div class="note"><h3>A sky you can drag</h3><div><p>The opening scene starts from one photograph. I cut the land away from the sky along the horizon, then graded it four ways: dawn, noon, golden hour and night. The sky behind it is drawn in CSS, and the clouds are lifted from the original frame. Moving the sun blends all of it together.</p>
<figure class="grades">${['dawn', 'noon', 'gold', 'night'].map(n => `<div class="grade g-${n}">${land(n, { lazy: true })}</div>`).join('')}<figcaption>The same photograph at four times of day. Original by <a href="${pexels(4942793)}">Nataliya Vaitkevich</a>.</figcaption></figure></div></div>
<div class="note"><h3>Motion with a job</h3><div><p>Pictures start almost white and darken into place, the way a print comes up in a darkroom tray. Gallery covers grow into the page they open. The golden hour photograph widens as you reach it, because that’s the moment everyone waits for. If your device asks for reduced motion, all of it stays still.</p></div></div>
<div class="note"><h3>Small enough to be fast</h3><div><p>Plain HTML, CSS and JavaScript, with no framework, trackers or cookies. A small Node script builds the pages, and every photograph is served as AVIF in several sizes with WebP behind it. Type is Imbue and Hanken Grotesk, both open source and hosted here.</p><p><a class="link" href="https://github.com/karanobe/karanobephotography">See the code on GitHub ${arrow}</a></p></div></div>
</div></section>

<section class="credits" id="credits"><div class="wrap">
<h2 data-lines>Photo credits</h2>
<p>Every wedding photograph comes from Pexels and is used under the <a href="https://www.pexels.com/license/">Pexels license</a>. Thank you to the people who took them.</p>
<ul>${Object.entries(Object.entries(photos).reduce((m, [id, p]) => ((m[p[1]] ??= []).push(id), m), {})).sort((a, b) => b[1].length - a[1].length || a[0].localeCompare(b[0])).map(([name, ids]) => `<li><strong>${esc(name)}</strong><span>${ids.map(id => `<a href="${pexels(id)}" aria-label="${esc(altOf(id))}, on Pexels">${picture(id, { sizes: '72px', alt: '' })}</a>`).join('')}</span></li>`).join('')}</ul>
</div></section>`,
});

const privacy = page({
  path: '/privacy-policy/', cls: 'inner plain',
  title: 'Privacy | KaranObe Photography Concept',
  desc: 'This portfolio project has no forms, cookies, analytics or trackers. What that means in practice.',
  graph: [crumbs([['Home', '/'], ['Privacy', '/privacy-policy/']])],
  body: `<section class="page-head sky-noon"><div class="wrap"><h1>Nothing is collected here</h1><div class="prose"><p>This is a portfolio project, not a business. It has no contact form, no accounts, no cookies, no analytics and no advertising.</p><p>The golden hour calculator runs entirely in your browser. The date and place you choose are never sent anywhere.</p><p>The site is hosted on GitHub Pages. Like any web host, GitHub may log technical details such as IP addresses to keep its service secure. That is covered by the <a href="https://docs.github.com/en/site-policy/privacy-policies/github-general-privacy-statement">GitHub privacy statement</a>.</p><p>Links to Pexels, GitHub, LinkedIn and karanobe.com take you to sites with their own policies.</p></div></div></section>`,
});

const missing = page({
  path: '/404.html', cls: 'inner lost', noindex: true, theme: '#0f1230',
  title: 'Page not found | KaranObe Photography Concept', desc: 'This page does not exist.',
  body: `<section class="page-head sky-night"><div class="stars" aria-hidden="true"></div><div class="wrap"><h1>No light on this page</h1><p>The address may have changed when the site was redesigned.</p><p><a class="button" href="/">Go to the home page ${arrow}</a></p></div></section>`,
});

/* ---------- write ---------- */

const out = {
  'index.html': home, 'portfolio/index.html': portfolio, 'about-this-project/index.html': about,
  'privacy-policy/index.html': privacy, '404.html': missing,
};
galleries.forEach((g, i) => {
  out[`portfolio/${g.slug}/index.html`] = galleryPage(g, i);
  // Old addresses from the previous version of the site.
  const to = `/portfolio/${g.slug}/`;
  out[`portfolio/${g.old}/index.html`] = `<!doctype html><html lang="en-US"><head><meta charset="utf-8"><title>${g.name} gallery</title><link rel="canonical" href="${site.url}${to}"><meta http-equiv="refresh" content="0; url=${to}"></head><body><p>This gallery is now at <a href="${to}">${to}</a>.</p></body></html>\n`;
});

const homeIds = [...new Set([...home.matchAll(/photos\/(\d+)-\d+\.webp/g)].map(m => m[1]))];
const urls = [['/', homeIds], ['/portfolio/', galleries.map(g => g.cover)], ...galleries.map(g => [`/portfolio/${g.slug}/`, [...new Set(g.rows.flat())]]), ['/about-this-project/', []], ['/privacy-policy/', []]];
out['sitemap-0.xml'] = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">
${urls.map(([p, ids]) => `<url><loc>${site.url}${p}</loc><lastmod>${today}</lastmod>${ids.map(id => `<image:image><image:loc>${site.url}/assets/photos/${id}-${info[id].widths[1]}.webp</image:loc></image:image>`).join('')}</url>`).join('\n')}
</urlset>
`;
out['sitemap-index.xml'] = `<?xml version="1.0" encoding="UTF-8"?>
<sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"><sitemap><loc>${site.url}/sitemap-0.xml</loc><lastmod>${today}</lastmod></sitemap></sitemapindex>
`;
out['robots.txt'] = `User-agent: *\nAllow: /\n\nSitemap: ${site.url}/sitemap-index.xml\n`;
out['favicons/site.webmanifest'] = JSON.stringify({ name: 'KaranObe Photography (concept site)', short_name: 'KaranObe', icons: [192, 512].map(s => ({ src: `/favicons/icon-${s}.png`, sizes: `${s}x${s}`, type: 'image/png' })), theme_color: '#17163a', background_color: '#17163a', display: 'browser' });

for (const [file, text] of Object.entries(out)) {
  await mkdir(dirname(file), { recursive: true });
  await writeFile(file, text);
}
console.log(`${Object.keys(out).length} files written`);
