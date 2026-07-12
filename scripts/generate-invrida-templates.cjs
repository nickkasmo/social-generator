const fs = require('fs');
const path = require('path');

const root = path.resolve(__dirname, '..');
const outRoot = path.join(root, 'brands/invrida/templates');

const formats = {
  square: { w: 1080, h: 1080, label: 'Instagram / LinkedIn' },
  portrait: { w: 1080, h: 1350, label: 'Instagram feed' },
  story: { w: 1080, h: 1920, label: 'IG / FB Story' },
  landscape: { w: 1200, h: 630, label: 'Facebook / LinkedIn feed' },
};

const layouts = [
  ['merkstatement', 'Merkstatement'],
  ['visie-quote', 'Visie-quote'],
  ['helios-feature', 'Helios-feature'],
  ['myhome-app', 'MyHome-app'],
  ['statistiek-merk', 'Statistiek merk'],
  ['eigen-verbruik', 'Statistiek eigen verbruik'],
  ['saldering-2027', 'Einde saldering 2027'],
  ['helios-workflow', 'Helios-workflow'],
  ['webinar', 'Webinar-uitnodiging'],
  ['vacature', 'Vacature'],
  ['klant-testimonial', 'Klant-testimonial'],
  ['installateur-testimonial', 'Installateur-testimonial'],
  ['volledige-afbeelding', 'Volledige afbeelding'],
  ['collage', 'Collage'],
];

function fmt(f) {
  const land = f.w / f.h > 1.4;
  const base = land ? f.h : f.w;
  return {
    w: f.w,
    h: f.h,
    land,
    tall: f.h / f.w > 1.5,
    base,
    pad: Math.round(base * (land ? 0.10 : 0.082)),
    mark: Math.round(base * (land ? 0.16 : 0.11)),
    eyebrow: Math.round(base * (land ? 0.040 : 0.0265)),
    h1: Math.round(base * (land ? 0.115 : 0.083)),
    h2: Math.round(base * (land ? 0.090 : 0.064)),
    body: Math.round(base * (land ? 0.052 : 0.0365)),
    small: Math.round(base * (land ? 0.040 : 0.0255)),
    stat: Math.round(base * (land ? 0.30 : 0.275)),
    foot: Math.round(base * (land ? 0.034 : 0.023)),
    gap: Math.round(base * 0.028),
  };
}

const palettes = {
  paper: { cls: 'paper', fg: 'var(--inv-stone-900)', sub: 'var(--inv-stone-600)', accent: 'var(--inv-teal-600)', hair: 'var(--inv-stone-200)', mark: 'dark' },
  sun: { cls: 'sun', fg: 'var(--inv-stone-900)', sub: 'var(--inv-stone-600)', accent: 'var(--inv-sun-500)', hair: 'var(--inv-stone-200)', mark: 'dark' },
  teal: { cls: 'teal', fg: 'var(--inv-stone-900)', sub: 'var(--inv-stone-600)', accent: 'var(--inv-teal-600)', hair: 'var(--inv-stone-200)', mark: 'dark' },
  deep: { cls: 'deep', fg: 'var(--inv-stone-50)', sub: 'var(--inv-teal-200)', accent: 'var(--inv-sun-300)', hair: 'rgba(163,229,227,.18)', mark: 'light' },
  ink: { cls: 'ink', fg: 'var(--inv-stone-50)', sub: 'var(--inv-stone-400)', accent: 'var(--inv-teal-300)', hair: 'var(--inv-stone-800)', mark: 'light' },
};

function esc(value) {
  return String(value).replace(/[&<>"']/g, (char) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[char]));
}

function br(value) {
  return esc(value).replace(/\n/g, '<br>');
}

function text(tag, cls, value, style = '') {
  return `<${tag} class="${cls}" data-generator-text${style ? ` style="${style}"` : ''}>${br(value)}</${tag}>`;
}

function wordmark(t, variant = 'dark', style = '') {
  return `<img class="inv-wordmark" src="../../assets/invrida-logo-${variant}.svg" alt="Invrida" data-generator-logo style="height:${Math.round(t.mark)}px;${style}">`;
}

function smallWordmark(t, variant = 'dark') {
  return `<img class="inv-foot-logo" src="../../assets/invrida-logo-${variant}.svg" alt="Invrida" data-generator-logo style="height:${Math.round(t.foot * 1.5)}px">`;
}

function eyebrow(t, p, label) {
  return `<div class="eyebrow" data-generator-text style="font-size:${t.eyebrow}px;color:${p.accent}"><span class="eyebrow-dot"></span>${esc(label)}</div>`;
}

function foot(t, p, right = 'invrida.nl', payoff = false) {
  const color = payoff ? p.accent : p.sub;
  const rightHtml = right === null ? '' : `<span class="foot-right" data-generator-text style="font-size:${payoff ? t.foot * 0.92 : t.foot}px;color:${color};${payoff ? 'letter-spacing:.16em;text-transform:uppercase' : ''}">${esc(right)}</span>`;
  return `<div class="foot" style="border-color:${p.hair}">${smallWordmark(t, p.mark)}${rightHtml}</div>`;
}

function surface(t, p, inner, extra = '') {
  return `<div class="surface ${p.cls}" style="padding:${t.pad}px;${extra}">${inner}</div>`;
}

function orbit(t, extra = '') {
  return `<div class="orbit-ring" style="width:${Math.round(t.base * 1.1)}px;height:${Math.round(t.base * 1.1)}px;${extra}"></div>`;
}

function slot(id, placeholder, style = '', bgSlot = false, shape = 'rect') {
  return `<image-slot id="${id}" shape="${shape}" fit="cover" placeholder="${esc(placeholder)}"${bgSlot ? ' data-generator-background-image' : ''} style="${style}"></image-slot>`;
}

function mainTitle(t, p, value, size = t.h1, style = '') {
  return text('h1', 'inv-title', value, `font-size:${size}px;color:${p.fg};${style}`);
}

function body(t, p, value, size = t.body, style = '') {
  return text('p', 'inv-body', value, `font-size:${size}px;color:${p.sub};${style}`);
}

function T1(t) {
  const p = palettes.deep;
  return surface(t, p, `${orbit(t)}${orbit(t, `width:${Math.round(t.base * .7)}px;height:${Math.round(t.base * .7)}px;left:${Math.round(-t.base * .22)}px;right:auto;top:auto;bottom:${Math.round(t.base * .18)}px;opacity:.09`)}
    <div class="top">${wordmark(t, p.mark)}</div>
    <div class="push-block">${eyebrow(t, p, 'Het platform')}${mainTitle(t, p, 'Eén platform voor de hele energieketen.', t.h1, t.land ? 'max-width:80%' : '')}${text('div', 'inv-payoff', 'Generate. Store. Optimize.', `font-size:${t.body}px;color:${p.accent}`)}</div>
    ${foot(t, p, 'invrida.nl')}`);
}

function T2(t) {
  const p = palettes.sun;
  return surface(t, p, `<div>${eyebrow(t, p, 'Visie')}</div>
    <div class="center-block" style="max-width:${t.land ? '88%' : '100%'}"><div class="quote-mark" style="font-size:${Math.round(t.base * .22)}px">“</div>${text('p', 'quote-title', 'Helder inzicht in de opbrengst\nvan jouw installatie —\neenvoudig, betrouwbaar en\naltijd binnen handbereik.', `font-size:${t.h2}px;color:${p.fg}`)}</div>
    ${foot(t, p, 'de MyHome-app')}`);
}

function photoFeature(t, p, id, eyebrowText, title, copy, footText) {
  const photo = slot(id, id.includes('helios') ? 'Sleep een Helios-screenshot hierheen' : 'Sleep een app-screenshot hierheen', `width:100%;height:100%;min-height:0;border:1px solid ${p.hair};background:var(--inv-stone-25)`);
  return surface(t, p, `<div class="top">${wordmark(t, p.mark, `height:${Math.round(t.mark * .62)}px`)}</div>
    <div class="photo-layout ${t.land ? 'is-land' : ''}">
      <div class="photo-copy">${eyebrow(t, p, eyebrowText)}${mainTitle(t, p, title)}${body(t, p, copy, t.body, 'max-width:95%;line-height:1.4')}</div>
      <div class="photo-box">${photo}</div>
    </div>
    ${foot(t, p, footText)}`);
}

function T3(t) {
  return photoFeature(t, palettes.paper, 'helios-screenshot', 'Nieuw in Helios', 'Alle merken,\néén dashboard.', 'Monitor Huawei, SolarEdge, Growatt en meer\n— merkonafhankelijk, in één overzicht.', 'voor solarteurs');
}

function T4(t) {
  return photoFeature(t, palettes.teal, 'myhome-screenshot', 'De MyHome-app', 'Jouw opwek, live\nop je telefoon.', 'Zie hoeveel je opwekt, verbruikt en opslaat —\nin één oogopslag.', 'nu beschikbaar');
}

function statTemplate(t, p, eyebrowText, stat, suffix, copy, footText) {
  return surface(t, p, `${p.cls === 'deep' ? orbit(t, `right:${Math.round(-t.base * .28)}px;top:auto;bottom:${Math.round(-t.base * .28)}px`) : ''}
    <div class="top spread">${wordmark(t, p.mark, `height:${Math.round(t.mark * .62)}px`)}${eyebrow(t, p, eyebrowText)}</div>
    <div class="stat-block">${text('div', 'stat', `${stat}<span>${suffix}</span>`, `font-size:${t.stat}px;color:${p.fg};--stat-accent:${p.accent}`)}${body(t, p, copy, t.h2 * .62, `max-width:${t.land ? '70%' : '92%'};color:${p.sub};font-weight:500;line-height:1.2`)}</div>
    ${foot(t, p, footText)}`);
}

function T5(t) {
  return statTemplate(t, palettes.deep, 'In cijfers', '21.000', '+', 'installaties verbonden met het Invrida-platform', 'invrida.nl');
}

function T6(t) {
  const p = palettes.paper;
  const legend = `<div class="legend" style="font-size:${t.small}px">${['Opwek', 'Opslag', 'Verbruik'].map((label, i) => `<span><i class="legend-${i}"></i>${label}</span>`).join('')}</div>`;
  return surface(t, p, `<div class="top spread">${wordmark(t, p.mark, `height:${Math.round(t.mark * .62)}px`)}${eyebrow(t, p, 'Met batterij + EMS')}</div>
    <div class="stat-block">${text('div', 'stat', '68<span>%</span>', `font-size:${t.stat}px;color:${p.fg};--stat-accent:var(--inv-teal-500)`)}${body(t, p, 'gemiddeld eigen verbruik van je eigen zonne-energie', t.h2 * .6, `max-width:${t.land ? '72%' : '92%'};color:${p.fg};font-weight:500;line-height:1.2`)}${legend}</div>
    ${foot(t, p, 'de MyHome-app')}`);
}

function bulletList(t, eyebrowText, title, items, right, numbered = false) {
  const p = palettes.paper;
  const rows = items.map((item, i) => numbered
    ? `<div class="step-row"><span>${i + 1}</span><div>${text('strong', 'step-title', item[0], `font-size:${t.body}px;color:${p.fg}`)}${text('p', 'step-copy', item[1], `font-size:${t.small}px;color:${p.sub}`)}</div></div>`
    : `<div class="bullet-row"><span></span>${text('p', 'bullet-copy', item, `font-size:${t.body}px;color:${p.fg}`)}</div>`).join('');
  return surface(t, p, `<div class="top">${wordmark(t, p.mark, `height:${Math.round(t.mark * .62)}px`)}</div>
    <div class="split-layout ${t.land ? 'is-land' : ''}"><div class="split-head">${eyebrow(t, p, eyebrowText)}${mainTitle(t, p, title)}</div><div class="split-list">${rows}</div></div>
    ${foot(t, p, right)}`);
}

function T7(t) {
  return bulletList(t, 'Wat verandert er in 2027', 'De salderingsregeling\nstopt. Rustig — je\nhoudt de controle.', ['Eigen verbruik wordt belangrijker dan terugleveren.', 'Een thuisbatterij slaat overdag op voor de avond.', 'Met EMS stuur je automatisch op de beste momenten.'], 'invrida.nl');
}

function T8(t) {
  return bulletList(t, 'Werken met Helios', 'Van ontwerp\ntot offerte, in\nminder stappen.', [['Ontwerp', 'Schets het systeem direct op de kaart.'], ['Calculatie', 'Opbrengst en terugverdientijd automatisch.'], ['Offerte', 'Direct als nette PDF naar de klant.']], 'voor solarteurs', true);
}

function chips(t, p, items, mono = false) {
  return `<div class="chip-row">${items.map((item) => `<span data-generator-text style="font-size:${t.small}px;color:${p.fg};${mono ? 'font-family:var(--font-mono)' : ''}">${esc(item)}</span>`).join('')}</div>`;
}

function T9(t) {
  const p = palettes.deep;
  return surface(t, p, `${orbit(t)}<div class="top spread">${wordmark(t, p.mark, `height:${Math.round(t.mark * .62)}px`)}${eyebrow(t, p, 'Webinar')}</div>
    <div class="push-block" style="max-width:${t.land ? '82%' : '100%'}">${mainTitle(t, p, 'Merkonafhankelijk\nmonitoren: zo begin je.')}${chips(t, p, ['Do 18 sep 2026', '15:00–15:45', 'Online'], true)}${text('div', 'cta', 'Meld je gratis aan →', `font-size:${t.body}px`)}</div>
    ${foot(t, p, 'helios.invrida.nl')}`);
}

function T10(t) {
  const p = palettes.ink;
  return surface(t, p, `<div class="top spread">${wordmark(t, p.mark, `height:${Math.round(t.mark * .62)}px`)}${eyebrow(t, p, 'Werken bij Invrida')}</div>
    <div class="push-block" style="max-width:${t.land ? '78%' : '100%'}">${mainTitle(t, p, 'Senior Frontend\nEngineer (React)')}${body(t, p, 'Bouw mee aan de digitale infrastructuur voor\nde energietransitie.', t.body, 'line-height:1.36')}${chips(t, p, ['Hybride · Eindhoven', '32–40 uur'])}${text('div', 'cta', 'Bekijk de vacature →', `font-size:${t.body}px`)}</div>
    ${foot(t, p, 'werkenbij.invrida.nl')}`);
}

function testimonial(t, p, id, eyebrowText, quote, name, meta, right) {
  return surface(t, p, `${p.mark === 'light' ? orbit(t) : ''}<div class="top spread">${wordmark(t, p.mark, `height:${Math.round(t.mark * .62)}px`)}${eyebrow(t, p, eyebrowText)}</div>
    <div class="push-block testimonial" style="max-width:${t.land ? '86%' : '100%'}">${text('p', 'quote-title', `“${quote}”`, `font-size:${t.h2 * .92}px;color:${p.fg}`)}<div class="avatar-row">${slot(id, 'Foto', `width:${Math.round(t.base * .11)}px;height:${Math.round(t.base * .11)}px;border-radius:50%;border:1px solid ${p.hair};background:${p.mark === 'light' ? 'rgba(255,255,255,.06)' : 'var(--inv-stone-25)'}`, false, 'circle')}<div>${text('strong', 'avatar-name', name, `font-size:${t.body}px;color:${p.fg}`)}${text('span', 'avatar-meta', meta, `font-size:${t.small}px;color:${p.sub}`)}</div></div></div>
    ${foot(t, p, right)}`);
}

function T11(t) {
  return testimonial(t, palettes.paper, 'klant-avatar', 'Klantverhaal', 'Ik zie nu precies wanneer ik stroom moet gebruiken.\nMijn energierekening is flink gedaald.', 'Familie de Vries', 'Utrecht · 14 panelen + thuisbatterij', 'de MyHome-app');
}

function T12(t) {
  return testimonial(t, palettes.deep, 'installateur-avatar', 'Installateur aan het woord', 'Eén platform voor al onze merken. We besparen uren\nper project op monitoring en service.', 'Jeroen Bakker', 'Zon op Maat · 1.200+ installaties', 'voor solarteurs');
}

function T13(t) {
  return `${slot('full-image', 'Sleep een paginavullende foto hierheen', 'position:absolute;inset:0;width:100%;height:100%;background:var(--inv-stone-25)', true)}
    <div class="scrim"></div>
    <div class="overlay" style="padding:${t.pad}px">${wordmark(t, 'light')}<div>${eyebrow(t, { accent: 'var(--inv-sun-300)' }, 'De energietransitie')}${mainTitle(t, { fg: 'var(--inv-stone-50)' }, 'Voor de volgende\ngeneratie energie.')}${text('div', 'overlay-url', 'invrida.nl', `font-size:${t.foot}px`)}</div></div>`;
}

function T14(t) {
  const p = palettes.paper;
  const count = t.land ? 3 : t.tall ? 6 : 4;
  const cols = t.land ? 3 : 2;
  const rows = Math.ceil(count / cols);
  const tiles = Array.from({ length: count }, (_, i) => slot(`collage-${i + 1}`, 'Drop an image', 'width:100%;height:100%;min-height:0;border:1px solid var(--inv-stone-200);background:var(--inv-stone-25)')).join('');
  return surface(t, p, `<div class="top spread">${wordmark(t, p.mark, `height:${Math.round(t.mark * .62)}px`)}${eyebrow(t, p, 'Projecten in beeld')}</div>
    <div class="collage-grid" style="grid-template-columns:repeat(${cols},1fr);grid-template-rows:repeat(${rows},1fr);gap:${Math.round(t.base * .022)}px">${tiles}</div>
    ${foot(t, p, 'invrida.nl')}`);
}

const renderers = {
  merkstatement: T1,
  'visie-quote': T2,
  'helios-feature': T3,
  'myhome-app': T4,
  'statistiek-merk': T5,
  'eigen-verbruik': T6,
  'saldering-2027': T7,
  'helios-workflow': T8,
  webinar: T9,
  vacature: T10,
  'klant-testimonial': T11,
  'installateur-testimonial': T12,
  'volledige-afbeelding': T13,
  collage: T14,
};

function page(layout, title, formatKey, f) {
  const t = fmt(f);
  return `<!doctype html><html lang="nl"><head><meta charset="utf-8"><title>Invrida - ${title} - ${f.label}</title><link rel="icon" href="../../assets/invrida-app-icon.svg"><link rel="stylesheet" href="../../styles.css?v=4"><script src="../../../../image-slot.js" defer></script></head><body><div class="stage"><div class="canvas" data-layout="${layout}" data-format="${formatKey}" style="width:${f.w}px;height:${f.h}px;--pad:${t.pad}px;--logo-h:${t.mark}px;--site-size:${t.foot}px">${renderers[layout](t)}</div></div><script src="../../../../scale.js"></script></body></html>`;
}

for (const [key, title] of layouts) {
  const dir = path.join(outRoot, key);
  fs.mkdirSync(dir, { recursive: true });
  for (const [formatKey, f] of Object.entries(formats)) {
    fs.writeFileSync(path.join(dir, `${formatKey}.html`), page(key, title, formatKey, f));
  }
}

console.log(`Generated ${layouts.length * Object.keys(formats).length} Invrida templates.`);
