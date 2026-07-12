const fs = require('fs');
const path = require('path');

const root = path.resolve(__dirname, '..');
const out = path.join(root, 'brands/sfeerproeverij/templates');

const formats = {
  square: { w: 1080, h: 1080, label: 'Vierkant' },
  portrait: { w: 1080, h: 1350, label: 'Portret' },
  story: { w: 1080, h: 1920, label: 'Story' },
  landscape: { w: 1200, h: 630, label: 'Landscape' },
  twitter: { w: 1600, h: 900, label: 'X / Twitter' },
  banner: { w: 1584, h: 396, label: 'LinkedIn cover' },
};

const layouts = [
  ['merkbelofte', 'Merkbelofte'],
  ['kerstborrels', 'Kerstborrels · foto'],
  ['complete-pakket', 'Het complete pakket'],
  ['klantquote', 'Klantquote'],
  ['authentiek-warm', 'Authentiek. Warm.'],
  ['events', 'Voor welke events?'],
  ['bruiloften', 'Bruiloften · foto'],
  ['personen-150', '±150 personen'],
  ['schuif-aan', 'Schuif aan'],
  ['zo-werkt-het', 'Zo werkt het'],
  ['tap-tot-tafel', 'Van tap tot tafel'],
  ['zomerborrels', 'Zomerborrels · foto'],
];

function shape(f) {
  if (f.w / f.h > 2.75) return 'banner';
  if (f.w > f.h) return 'wide';
  if (f.h / f.w > 1.55) return 'story';
  if (f.h > f.w) return 'portrait';
  return 'square';
}

function sizes(f) {
  const s = Math.min(f.w, f.h) / 1080;
  const wide = ['wide', 'banner'].includes(shape(f));
  return {
    pad: Math.max(30, Math.round((wide ? 64 : 84) * s)),
    gap: Math.max(12, Math.round((wide ? 24 : 30) * s)),
    smallGap: Math.max(10, Math.round(18 * s)),
    cardPad: Math.max(12, Math.round(22 * s)),
    logo: Math.max(76, Math.round((wide ? 118 : 142) * s)),
    eye: Math.max(12, Math.round((wide ? 17 : 22) * s)),
    title: Math.max(34, Math.round((wide ? 58 : 82) * s)),
    titleXl: Math.max(42, Math.round((wide ? 72 : 108) * s)),
    body: Math.max(15, Math.round((wide ? 24 : 32) * s)),
    stat: Math.max(92, Math.round((wide ? 185 : 250) * s)),
    price: Math.max(78, Math.round((wide ? 130 : 170) * s)),
    icon: Math.max(28, Math.round((wide ? 42 : 58) * s)),
    illus: Math.max(120, Math.round((wide ? 260 : 320) * s)),
    quote: Math.max(80, Math.round(150 * s)),
  };
}

function cssVars(s, f) {
  const sh = shape(f);
  return [
    `--pad:${s.pad}px`,
    `--gap:${s.gap}px`,
    `--small-gap:${s.smallGap}px`,
    `--card-pad:${s.cardPad}px`,
    `--logo-size:${s.logo}px`,
    `--title-size:${s.title}px`,
    `--title-xl:${s.titleXl}px`,
    `--body-size:${s.body}px`,
    `--stat-size:${s.stat}px`,
    `--price-size:${s.price}px`,
    `--icon-size:${s.icon}px`,
    `--illus-size:${s.illus}px`,
    `--quote-size:${s.quote}px`,
    `--event-cols:${sh === 'wide' || sh === 'banner' ? 6 : 3}`,
  ].join(';');
}

function text(value, cls, tag = 'div', extra = '') {
  return `<${tag} class="${cls}" data-generator-text ${extra}>${value}</${tag}>`;
}

function logo(kind = 'badge', corner = false) {
  const src = kind === 'emblem' ? '../../assets/logo-emblem-light.png' : '../../assets/badge-beer-light.png';
  return `<img class="sfeer-logo${corner ? ' logo-corner' : ''}" src="${src}" alt="De Sfeerproeverij" data-generator-logo>`;
}

function bg(theme = 'dark') {
  const cls = theme === 'canvas' ? 'sfeer-bg canvas-bg' : theme === 'amber' ? 'sfeer-bg amber-bg' : 'sfeer-bg';
  return `<div class="${cls}"></div><div class="grain"></div>`;
}

function title(value, xl = false) {
  return text(value, 'sfeer-title', 'h1', `style="font-size:var(${xl ? '--title-xl' : '--title-size'})"`);
}

function body(value) {
  return text(value, 'sfeer-body', 'p', 'style="font-size:var(--body-size)"');
}

function eyebrow(value) {
  return text(value, 'sfeer-eyebrow', 'p', `style="font-size:${Math.max(12, 18)}px"`);
}

function button(value) {
  return text(value, 'sfeer-button sfeer-cta', 'span', 'style="font-size:calc(var(--body-size) * .58)"');
}

function slot(id, label, src = '') {
  return `<div class="photo-slot"><image-slot id="${id}" shape="rect" fit="cover" placeholder="${label}" ${src ? `src="../../assets/${src}"` : ''} data-generator-background-image></image-slot></div>`;
}

function statement({ eyebrowText, titleText, bodyText, foot, mark = true, theme = 'dark', xl = true, align = 'center' }, f) {
  const center = align === 'center';
  return `${bg(theme)}<div class="inner ${center ? 'center' : ''}">${mark ? logo('badge') : ''}${eyebrow(eyebrowText)}${title(titleText, xl)}<hr class="sfeer-rule">${body(bodyText)}${foot ? text(foot, 'sfeer-foot', 'p') : ''}</div>`;
}

function photo({ id, label, eyebrowText, titleText, bodyText, cta, side = 'bottom' }, f) {
  const sh = shape(f);
  const panel = side === 'left' || sh === 'wide' || sh === 'banner';
  if (panel) {
    return `${slot(id, label)}<div class="photo-shade photo-left"></div><div class="inner" style="justify-content:center;width:${sh === 'banner' ? '64%' : '62%'}">${eyebrow(eyebrowText)}${title(titleText)}${body(bodyText)}${cta ? button(cta) : ''}</div>${logo('badge', true)}`;
  }
  return `${slot(id, label)}<div class="photo-shade"></div><div class="inner bottom">${eyebrow(eyebrowText)}${title(titleText)}${body(bodyText)}${cta ? button(cta) : ''}</div>`;
}

function completePakket(f) {
  const items = ['1x watergekoelde tap', '8x cafe-tafel met krukken', 'Sfeerverlichting & geluid', 'Op- en afbouw door ons'];
  return `${bg()}<div class="inner"><div>${eyebrow('Het complete pakket')}${title('Alles erop<br><span class="accent">en eraan.</span>')}</div><div class="checklist" style="grid-template-columns:${shape(f) === 'wide' || shape(f) === 'banner' ? '1fr 1fr' : '1fr'}">${items.map((item) => text(item, 'check-item')).join('')}</div><div style="margin-top:auto;display:flex;align-items:center;justify-content:space-between;gap:20px">${text('± 150 personen', 'sfeer-badge sfeer-label', 'span')}${text('desfeerproeverij.com', 'sfeer-foot', 'span')}</div></div>`;
}

function quoteTemplate() {
  return `${bg('canvas')}<div class="inner center light">${text('&ldquo;', 'quote-mark', 'div')}${body('Iedereen bleef plakken tot diep in de nacht. Precies de sfeer die we hoopten.') }<hr class="sfeer-rule">${text('★★★★★', 'stars', 'div')}${text('Sanne & Tom · tuinbruiloft', 'sfeer-foot', 'p')}</div>${logo('emblem', true)}`;
}

function illustration({ icon, eyebrowText, titleText, bodyText, foot }, f) {
  const row = ['wide', 'banner'].includes(shape(f));
  const img = `<img class="illustration" src="../../assets/icons/${icon}.png" alt="">`;
  if (row) {
    return `${bg()}<div class="inner row"><div style="flex:0 0 34%;display:grid;place-items:center">${img}</div><div style="flex:1">${eyebrow(eyebrowText)}${title(titleText)}${body(bodyText)}${foot ? text(foot, 'sfeer-foot', 'p') : ''}</div></div>`;
  }
  return `${bg()}<div class="inner center">${img}${eyebrow(eyebrowText)}${title(titleText)}${body(bodyText)}${foot ? text(foot, 'sfeer-foot', 'p') : ''}</div>`;
}

function events(f) {
  const list = [['🎄','Kerstborrels'],['💍','Bruiloften'],['🥂','Bedrijfsfeesten'],['🎂','Verjaardagen'],['🎶','Festivals'],['🤝','Netwerkborrels']];
  return `${bg()}<div class="inner"><div>${eyebrow('Voor welke events?')}${title('Overal waar het<br><span class="accent">gezellig</span> moet worden.')}</div><div class="events">${list.map(([ic, label]) => `<div class="event-card"><span class="event-icon">${ic}</span>${text(label, 'sfeer-label', 'span')}</div>`).join('')}</div><div style="margin-top:auto">${text('desfeerproeverij.com', 'sfeer-foot', 'p')}</div></div>`;
}

function bigStat() {
  return `${bg()}<div class="inner center">${eyebrow('In een aanhanger')}${text('±150', 'sfeer-stat', 'div', 'style="font-size:var(--stat-size)"')}${text('personen onder een dak', 'sfeer-label', 'div') }<hr class="sfeer-rule">${body('Klein vervoerd. Groots opgebouwd.')}</div>`;
}

function steps(f) {
  const row = ['wide', 'banner'].includes(shape(f));
  const items = [['01','Jij vraagt aan'],['02','Wij bouwen op'],['03','Jullie genieten'],['04','Wij breken af']];
  return `${bg()}<div class="inner"><div>${eyebrow('Zo werkt het')}${title('Klein vervoerd.<br><span class="accent">Groots opgebouwd.</span>')}</div><div class="steps" style="grid-template-columns:${row ? 'repeat(4,1fr)' : '1fr'}">${items.map(([n, l]) => `<div class="step">${text(n, 'step-num', 'span')}${text(l, 'sfeer-label', 'span')}</div>`).join('')}</div><div style="margin-top:auto">${text('desfeerproeverij.com', 'sfeer-foot', 'p')}</div></div>`;
}

function render(id, f) {
  if (id === 'merkbelofte') return statement({ eyebrowText: 'De Sfeerproeverij', titleText: 'Wij verkopen geen bar.<br><span class="accent">Wij verkopen herinneringen.</span>', bodyText: 'De gezelligste vierkante meters van jouw event.', foot: 'desfeerproeverij.com' }, f);
  if (id === 'kerstborrels') return photo({ id: 'kerst', label: 'Sleep hier een warme winterfoto', eyebrowText: 'December · Nog plek', titleText: 'Kerstborrels<br>onder de lampjes.', bodyText: 'Hout, gluhwein en gedempt licht. Schuif aan bij het gezelligste winterterras.', cta: 'Reserveer jullie datum' }, f);
  if (id === 'complete-pakket') return completePakket(f);
  if (id === 'klantquote') return quoteTemplate(f);
  if (id === 'authentiek-warm') return illustration({ icon: 'cheers', eyebrowText: 'De Sfeerproeverij', titleText: 'Authentiek.<br>Warm.<br><span class="accent">Onvergetelijk.</span>', bodyText: 'Geen standaard bar. Geen standaard borrel.', foot: 'desfeerproeverij.com' }, f);
  if (id === 'events') return events(f);
  if (id === 'bruiloften') return photo({ id: 'bruiloft', label: 'Sleep hier een bruiloftsfoto', eyebrowText: 'Bruiloften', titleText: 'Jullie dag.<br><span class="accent">Onze sfeer.</span>', bodyText: 'Een warme borrelplek waar gasten blijven hangen, op precies jullie plek.', cta: 'Plan een kennismaking' }, f);
  if (id === 'personen-150') return bigStat(f);
  if (id === 'schuif-aan') return statement({ eyebrowText: 'De Sfeerproeverij', titleText: 'Schuif aan bij de gezelligste vierkante meters.', bodyText: 'Hout, lampjes, tap, karakter.', foot: 'desfeerproeverij.com', theme: 'dark', xl: false }, f);
  if (id === 'zo-werkt-het') return steps(f);
  if (id === 'tap-tot-tafel') return illustration({ icon: 'wine', eyebrowText: 'Tap & wijn', titleText: 'Van tap tot tafel.<br>Volledig verzorgd.', bodyText: 'Bier, wijn, fris: jij hoeft niks te sjouwen.', foot: 'desfeerproeverij.com' }, f);
  return photo({ id: 'zomer', label: 'Sleep hier een zomerse buitenfoto', eyebrowText: 'Zomer 2026', titleText: 'Zomerborrels in<br>de buitenlucht.', bodyText: 'Onder de string-lights tot de zon ondergaat.', cta: 'Check beschikbaarheid' }, f);
}

function html(id, titleText, key, f) {
  const s = sizes(f);
  return `<!doctype html><html lang="nl"><head><meta charset="utf-8"><title>De Sfeerproeverij · ${titleText} · ${f.label}</title><link rel="icon" href="../../assets/badge-beer.png"><link rel="stylesheet" href="../../styles.css?v=1"><script src="../../../../image-slot.js" defer></script></head><body><div class="stage"><div class="canvas" data-layout="${id}" data-format="${key}" style="width:${f.w}px;height:${f.h}px;${cssVars(s, f)}">${render(id, f)}</div></div><script src="../../../../scale.js"></script></body></html>`;
}

for (const [id, titleText] of layouts) {
  const dir = path.join(out, id);
  fs.mkdirSync(dir, { recursive: true });
  for (const [key, f] of Object.entries(formats)) {
    fs.writeFileSync(path.join(dir, `${key}.html`), html(id, titleText, key, f));
  }
}

console.log(`Generated ${layouts.length * Object.keys(formats).length} De Sfeerproeverij templates.`);
