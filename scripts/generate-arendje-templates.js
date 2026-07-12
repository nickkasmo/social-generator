const fs = require('fs');
const path = require('path');

const root = path.resolve(__dirname, '..');
const out = path.join(root, 'brands/arendje/templates');

const formats = {
  square: { w: 1080, h: 1080, label: 'Vierkant' },
  portrait: { w: 1080, h: 1350, label: 'Portret' },
  story: { w: 1080, h: 1920, label: 'Story' },
  landscape: { w: 1200, h: 630, label: 'Landscape' },
  twitter: { w: 1600, h: 900, label: 'X / Twitter' },
  banner: { w: 1584, h: 396, label: 'LinkedIn cover' },
};

const layouts = [
  ['product', 'Nieuw in assortiment'],
  ['deal', 'Actie / aanbieding'],
  ['vacature', 'Vacature'],
  ['review', 'Klantreview'],
  ['season', 'Seizoen / bruiloft'],
  ['tip', 'Tip / weetje'],
  ['quote', 'Merkwaarde quote'],
  ['event', 'Event in beeld'],
  ['milestone', 'Mijlpaal · 40 jaar'],
  ['offerte', 'Offerte aanvragen'],
  ['info', 'Praktische info'],
  ['team', 'Team / kennismaking'],
  ['collage', 'Collage / sfeerimpressie'],
  ['carousel', 'Carousel checklist'],
];

function sh(f) {
  if (f.w / f.h > 2.7) return 'banner';
  if (f.w > f.h) return 'wide';
  if (f.h / f.w > 1.55) return 'story';
  if (f.h > f.w) return 'portrait';
  return 'square';
}

function sz(f) {
  const s = Math.min(f.w, f.h) / 1080;
  return {
    pad: Math.max(34, Math.round(88 * s)),
    gap: Math.max(12, Math.round(28 * s)),
    logo: Math.max(82, Math.round(150 * s)),
    eye: Math.max(11, Math.round(27 * s)),
    body: Math.max(14, Math.round(33 * s)),
    cta: Math.max(13, Math.round(30 * s)),
    px: (n) => Math.round(n * s),
  };
}

function esc(v) {
  return String(v || '').replace(/[&<>"']/g, (m) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[m]));
}

function text(v, cls, style = '', tag = 'div') {
  return `<${tag} class="${cls}" data-generator-text style="${style}">${String(v || '').replace(/\n/g, '<br>')}</${tag}>`;
}

function logo(s, pos = 'br') {
  const side = pos === 'bl' ? `left:${s.px(58)}px;` : `right:${s.px(58)}px;`;
  return `<img class="ar-logo" src="../../assets/logo-arendje.png" alt="Arendje Verhuur" data-generator-logo style="${side}bottom:${s.px(54)}px;width:${s.logo}px">`;
}

function base(theme, pattern = false) {
  const cls = theme === 'navy' ? 'ar-bg navy' : theme === 'gold' ? 'ar-bg gold' : 'ar-bg';
  return `<div class="${cls}"></div>${pattern ? '<div class="ar-pattern"></div>' : ''}<div class="ar-sky"></div>`;
}

function kicker(label, s) {
  return `<div class="kicker-row"><span class="kicker-tick"></span>${text(label, 'eyebrow', `font-size:${s.eye}px`)}</div>`;
}

function cta(label, s, variant = '') {
  return text(label + ' ›', `ar-cta ${variant}`, `font-size:${s.cta}px`, 'span');
}

function slot(id, label, style, src = '') {
  const circle = /border-radius\s*:\s*50%/.test(style);
  const rounded = style.match(/border-radius\s*:\s*(\d+)px/);
  const shape = circle ? 'circle' : rounded ? 'rounded' : 'rect';
  const radius = rounded ? ` radius="${rounded[1]}"` : '';
  return `<image-slot id="${id}" shape="${shape}"${radius} fit="cover" placeholder="${label}" ${src ? `src="../../assets/${src}"` : ''} style="${style}"></image-slot>`;
}

function product(f, s, key) {
  const wide = ['wide', 'banner'].includes(sh(f));
  const productSlot = `<div style="width:100%;background:#fff;border-radius:${s.px(26)}px;padding:${s.px(wide ? 22 : 30)}px;box-shadow:0 20px 50px rgba(16,33,89,.14);display:flex;box-sizing:border-box">${slot(`ar-product-${key}`, 'Sleep je productfoto', `flex:1 1 auto;min-width:0;width:100%;height:${wide ? Math.round(f.h * .62) : Math.round(f.h * .33)}px;border-radius:14px`, 'img-table-flatlay.jpg')}</div>`;
  const panel = `<div class="product-panel" style="padding:${s.px(32)}px ${s.px(38)}px;border-radius:${s.px(22)}px"><div><div class="cat" data-generator-text>Stoelen</div><div class="nm" data-generator-text>Napoleon stoel - zwart</div><div class="pr" data-generator-text>vanaf <b>€ 6,50</b> p/d</div></div>${text('Nieuw', 'pill navy', `font-size:${s.px(22)}px`, 'span')}</div>`;
  return `${base('powder', true)}<div class="spread powder" style="padding:${wide ? s.px(60) : s.pad}px;flex-direction:${wide ? 'row' : 'column'};gap:${wide ? s.px(52) : 0}px">${wide ? `<div class="stack" style="justify-content:space-between;flex:1">${kicker('Nieuw in ons assortiment', s)}${text('Vers binnen,<br>klaar voor je <span class="accent">feest.</span>', 'ar-title', `font-size:${s.px(52)}px`,'h2')}${panel}</div><div style="flex:0 0 42%;display:flex">${productSlot}</div>` : `<div class="stack" style="gap:${s.px(22)}px">${kicker('Nieuw in ons assortiment', s)}${text('Vers binnen,<br>klaar voor je <span class="accent">feest.</span>', 'ar-title', `font-size:${s.px(82)}px;max-width:14ch`,'h2')}</div><div class="grow" style="display:flex;align-items:center;margin:${s.px(28)}px 0">${productSlot}</div><div style="margin-right:${s.px(230)}px">${panel}</div>`}</div>${logo(s)}`;
}

function deal(f, s) {
  const wide = ['wide', 'banner'].includes(sh(f));
  return `${base('gold')}<div class="spread gold" style="padding:${s.pad}px;flex-direction:${wide ? 'row' : 'column'};align-items:${wide ? 'center' : 'stretch'};gap:${s.px(40)}px"><div class="stack" style="gap:${s.gap}px;flex:1">${text('✦ Tijdelijke actie', 'pill navy', `align-self:flex-start;font-size:${s.px(24)}px`, 'span')}${text('Korting op al je<br>terrasmeubilair.', 'ar-title', `font-size:${s.px(wide ? 62 : 80)}px`,'h2')}${text('Geldig t/m 30 juni · zolang de voorraad strekt.', 'ar-body', `font-size:${s.body}px;color:var(--blue-900);opacity:.8`)}</div><div class="stat-num" data-generator-text style="font-size:${s.px(wide ? 260 : 300)}px">-20%</div>${wide ? '' : cta('Reserveer nu', s, 'navy')}</div>${logo(s)}`;
}

function vacature(f, s, key) {
  const wide = ['wide', 'banner'].includes(sh(f));
  return `${base('powder', true)}<div class="spread powder" style="padding:${wide ? s.px(70) : s.pad}px">${wide ? `<div style="display:flex;gap:${s.px(48)}px;height:100%;align-items:stretch"><div class="stack" style="justify-content:space-between;flex:1">${kicker('We zoeken versterking', s)}${text('Ben jij onze<br>nieuwe <span class="accent">collega?</span>', 'ar-title', `font-size:${s.px(70)}px`,'h2')}<div class="stack" style="gap:${s.px(18)}px">${text('‹‹ Swipe', 'pill outline', `align-self:flex-start;color:var(--blue-900);font-size:${s.px(22)}px`, 'span')}${cta('Bekijk alle vacatures', s, 'navy')}${text('→ www.arendje.nl/vacatures', 'url-tag', `font-size:${s.px(26)}px;color:var(--gold-600)`)}</div></div><div style="flex:0 0 40%;display:flex">${slot(`ar-vacature-${key}`, 'Sleep een teamfoto', 'width:100%;height:100%;border-radius:18px', 'img-plated-dish.jpg')}</div></div>` : `<div class="stack" style="gap:${s.gap}px">${kicker('We zoeken versterking', s)}${text('Ben jij onze<br>nieuwe <span class="accent">collega?</span>', 'ar-title', `font-size:${s.px(86)}px`,'h2')}</div><div class="grow" style="display:flex;margin:${s.px(34)}px 0">${slot(`ar-vacature-${key}`, 'Sleep een teamfoto', 'width:100%;height:100%;min-height:360px;border-radius:18px', 'img-plated-dish.jpg')}</div><div class="stack" style="gap:${s.px(18)}px;margin-right:${s.px(230)}px">${text('‹‹ Swipe', 'pill outline', `align-self:flex-start;color:var(--blue-900);font-size:${s.px(22)}px`, 'span')}${cta('Bekijk alle vacatures', s, 'navy')}${text('→ www.arendje.nl/vacatures', 'url-tag', `font-size:${s.px(26)}px;color:var(--gold-600)`)}</div>`}</div>${logo(s)}`;
}

function review(f, s, key) {
  return `${base('powder', true)}<div class="spread powder" style="padding:${s.pad}px"><div class="stack" style="gap:${s.gap}px"><div style="display:flex;align-items:center;justify-content:space-between;gap:${s.gap}px">${text('★★★★★', 'stars', `font-size:${s.px(54)}px`)}${text('♡ 4,5 / 5', 'pill', `font-size:${s.px(22)}px`, 'span')}</div>${text('“Top geregeld, keurig op tijd<br>geleverd en álles klopte.”', 'ar-title', `font-size:${s.px(sh(f)==='wide'||sh(f)==='banner'?52:64)}px;line-height:1.08`,'p')}</div><div class="cap-bar" style="margin-top:${s.gap}px;margin-right:${s.px(230)}px"><div class="avatar-ring" style="width:${s.px(92)}px;height:${s.px(92)}px;padding:${s.px(6)}px">${slot(`ar-review-${key}`, 'Foto', `width:100%;height:100%;border-radius:50%`, 'img-wedding-table.jpg')}</div><div>${text('Familie de Wit', 'ar-title', `font-size:${s.px(36)}px`)}${text('Bruiloft · Rosmalen', 'ar-body', `font-size:${s.px(28)}px;opacity:.6;font-weight:500`)}</div></div></div>${logo(s)}`;
}

function photoTemplate(id, title, label, body, ctaLabel, asset, f, s, key, bottom = false) {
  const wide = ['wide', 'banner'].includes(sh(f));
  return `<div class="photo-fill photo">${slot(`ar-${id}-${key}`, 'Sfeerfoto', 'width:100%;height:100%', asset)}</div><div class="photo-scrim${bottom ? ' bottom' : ''}"></div><div class="spread photo" style="position:absolute;padding:${wide ? s.px(60) : s.pad}px;height:100%;justify-content:${bottom ? 'flex-end' : 'space-between'}"><div class="stack" style="gap:${s.gap}px;max-width:${wide ? '68%' : '100%'}">${kicker(label, s)}${text(title, 'ar-title', `font-size:${s.px(wide ? 58 : 82)}px;color:white`,'h2')}${body ? text(body, 'ar-body', `font-size:${s.body}px;color:white;max-width:34ch`) : ''}</div>${ctaLabel ? `<div style="margin-right:${s.px(230)}px">${cta(ctaLabel, s)}</div>` : ''}</div>${logo(s)}`;
}

function tip(f, s) {
  const wide = ['wide', 'banner'].includes(sh(f));
  return `${base('navy')}<div class="spread navy" style="padding:${s.pad}px;flex-direction:${wide ? 'row' : 'column'};align-items:${wide ? 'center' : 'stretch'};gap:${s.px(48)}px"><div class="stack" style="gap:${s.gap}px;flex:1">${kicker('Tip van Arendje', s)}${text('Hoeveel glazen<br>heb je nodig?', 'ar-title', `font-size:${s.px(wide ? 60 : 78)}px`,'h2')}${wide ? '' : text('Een simpele vuistregel voor een goed gevulde bar.', 'ar-body', `font-size:${s.body}px`)}</div><div style="display:flex;align-items:center;gap:${s.px(28)}px"><div class="numchip" data-generator-text style="width:${s.px(132)}px;height:${s.px(132)}px;font-size:${s.px(78)}px">3</div><div data-generator-text style="font-size:${s.px(wide ? 40 : 48)}px;font-weight:700;line-height:1.05">glazen p.p.<br><span style="opacity:.6;font-weight:500">per uur feest</span></div></div>${wide ? '' : cta('Meer tips? Volg ons', s, 'ghost')}</div>${logo(s)}`;
}

function quote(f, s) {
  return `${base('gold')}<div class="spread gold" style="padding:${s.pad}px;justify-content:center"><div class="quote-mark">“</div>${text('Afspraak<br>is afspraak.', 'ar-title', `font-size:${s.px(sh(f)==='wide'||sh(f)==='banner'?92:122)}px;line-height:.98`,'h2')}${text('Al 40 jaar laten we je niet vallen.', 'ar-body', `font-size:${s.body}px;color:var(--blue-900);opacity:.8;margin-top:${s.gap}px`)}</div>${logo(s)}`;
}

function milestone(f, s) {
  const wide = ['wide', 'banner'].includes(sh(f));
  const num = `<div class="stack" style="line-height:1"><span class="stat-num" data-generator-text style="font-size:${s.px(wide ? 240 : 300)}px">40</span>${text('JAAR · ANNO 1982', 'ar-label', `font-size:${s.px(22)}px;color:var(--gold-500);opacity:1;margin-top:${s.px(4)}px`)}</div>`;
  return `${base('navy')}<div class="spread navy" style="padding:${s.pad}px;flex-direction:${wide ? 'row' : 'column'};align-items:${wide ? 'center' : 'stretch'};gap:${s.px(56)}px">${wide ? `<div style="flex:0 0 40%">${num}</div><div class="stack" style="gap:${s.gap}px;flex:1">${kicker('Sinds 1982', s)}${text('40 jaar laten<br>we je niet vallen.', 'ar-title', `font-size:${s.px(60)}px`,'h2')}${text('Van familiebedrijf in Rosmalen tot 5.000 m² aan verhuurgoederen.', 'ar-body', `font-size:${s.body}px`)}</div>` : `<div class="stack" style="gap:${s.gap}px">${kicker('Sinds 1982', s)}${text('We bestaan<br><span class="accent">40 jaar.</span>', 'ar-title', `font-size:${s.px(66)}px`,'h2')}</div><div class="grow" style="display:flex;align-items:center">${num}</div>${text('Van familiebedrijf in Rosmalen tot 5.000 m² aan verhuurgoederen.', 'ar-body', `font-size:${s.body}px;margin-right:${s.px(230)}px`)}`}</div>${logo(s)}`;
}

function offerte(f, s) {
  const wide = ['wide', 'banner'].includes(sh(f));
  const values = ['Betrouwbaar', 'Dienstbaar', 'Professioneel', 'No-nonsense'];
  const list = `<div class="stack" style="gap:${s.px(wide ? 18 : 24)}px">${values.map((v) => `<div class="check-row" style="font-size:${s.px(wide ? 30 : 36)}px"><span class="check-ic">✓</span><span data-generator-text>${v}</span></div>`).join('')}</div>`;
  return `${base('powder', true)}<div class="spread powder" style="padding:${s.pad}px;flex-direction:${wide ? 'row' : 'column'};gap:${s.px(48)}px;align-items:${wide ? 'center' : 'stretch'}"><div class="stack" style="gap:${s.gap}px;flex:1">${kicker('Op zoek naar..?', s)}${text('Bij Arendje weet<br>je waar je aan<br><span class="accent">toe bent.</span>', 'ar-title', `font-size:${s.px(wide ? 60 : 82)}px`,'h2')}${wide ? '' : cta('Offerte aanvragen', s)}</div><div class="stack" style="flex:${wide ? '0 0 42%' : '0 0 auto'};gap:${s.gap}px;justify-content:center;margin-right:${wide ? 0 : s.px(230)}px">${list}${wide ? cta('Offerte aanvragen', s) : ''}</div></div>${logo(s)}`;
}

function info(f, s) {
  const wide = ['wide', 'banner'].includes(sh(f));
  const cards = [['🚚 Bezorging','Op locatie'],['◷ Open','Ma-za'],['⌖ Locatie','Rosmalen'],['☎ Bel ons','073 - 12 34 56']];
  return `${base('navy')}<div class="spread navy" style="padding:${wide ? s.px(54) : s.pad}px"><div class="stack" style="gap:${s.gap}px">${kicker('Goed geregeld', s)}${text('Alles voor je event,<br>tot op de stoep<span class="accent"> bezorgd.</span>', 'ar-title', `font-size:${s.px(wide ? 48 : 72)}px`,'h2')}</div><div class="info-grid" style="grid-template-columns:${wide ? '1fr 1fr 1fr 1fr' : '1fr 1fr'};margin-right:${s.px(230)}px">${cards.map(([k,v]) => `<div class="info-card"><div class="k" data-generator-text>${esc(k)}</div><div class="v" data-generator-text>${esc(v)}</div></div>`).join('')}</div></div>${logo(s)}`;
}

function team(f, s, key) {
  const wide = ['wide', 'banner'].includes(sh(f));
  return `${base('powder', true)}<div class="spread powder" style="padding:${s.pad}px;flex-direction:${wide ? 'row' : 'column'};align-items:center;gap:${s.px(52)}px;justify-content:center"><div class="avatar-ring" style="width:${s.px(wide ? 260 : 300)}px;height:${s.px(wide ? 260 : 300)}px">${slot(`ar-team-${key}`, 'Sleep een portret', 'width:100%;height:100%;border-radius:50%', 'img-wedding-tent.jpg')}</div><div class="stack" style="gap:${s.gap}px">${kicker('Even voorstellen', s)}${text('Dit is <span class="accent">Jeroen.</span>', 'ar-title', `font-size:${s.px(wide ? 58 : 72)}px`,'h2')}${text('“Ik zorg dat je bestelling klopt en op tijd staat. Afspraak is afspraak.”', 'ar-body', `font-size:${s.body}px;max-width:24ch`)}${text('Logistiek · al 12 jaar bij Arendje', 'ar-body', `font-size:${s.px(28)}px;opacity:.55;font-weight:700`)}</div></div>${logo(s)}`;
}

function collage(f, s, key) {
  const wide = ['wide', 'banner'].includes(sh(f));
  const areas = wide ? "'a b c' 'a d c'" : "'a b' 'c d'";
  return `${base('photo')}<div class="collage-grid" style="position:absolute;inset:0;grid-template-columns:${wide ? '1.25fr 1fr 1fr' : '1fr 1fr'};grid-template-rows:1fr 1fr;grid-template-areas:${areas};padding:${s.px(wide ? 16 : 20)}px">${slot(`ar-collage-a-${key}`, 'Foto', 'grid-area:a;width:100%;height:100%;border-radius:16px', 'img-wedding-table.jpg')}${slot(`ar-collage-b-${key}`, 'Foto', 'grid-area:b;width:100%;height:100%;border-radius:16px', 'img-plated-dish.jpg')}${slot(`ar-collage-c-${key}`, 'Foto', 'grid-area:c;width:100%;height:100%;border-radius:16px', 'img-table-flatlay.jpg')}${slot(`ar-collage-d-${key}`, 'Foto', 'grid-area:d;width:100%;height:100%;border-radius:16px', 'img-wedding-tent.jpg')}</div><div class="collage-cap" style="top:${s.px(44)}px;left:${s.px(44)}px">${text('Sfeerimpressie', 'eyebrow', `font-size:${s.eye}px`)}${text('Zo ziet jouw<br>feest eruit.', 't', '', 'div')}</div>${logo(s)}`;
}

function carousel(f, s, key) {
  return photoTemplate('carousel', '5 dingen voor<br>een <span class="accent">top feest.</span>', 'Checklist', '', 'Swipe', 'img-plated-dish.jpg', f, s, key, true);
}

function render(id, f, s, key) {
  if (id === 'product') return product(f, s, key);
  if (id === 'deal') return deal(f, s);
  if (id === 'vacature') return vacature(f, s, key);
  if (id === 'review') return review(f, s, key);
  if (id === 'season') return photoTemplate('season', 'Klaar voor het<br>mooiste <span class="accent">feest?</span>', 'Bruiloftseizoen', 'Servies, glaswerk, meubilair en tenten - wij regelen het van A tot Z.', 'Vraag je offerte aan', 'img-wedding-tent.jpg', f, s, key);
  if (id === 'tip') return tip(f, s);
  if (id === 'quote') return quote(f, s);
  if (id === 'event') return photoTemplate('event', 'Bedankt voor het<br>mooie feest!', '✓ Geslaagd event', 'Bruiloft · De Brabantse Hoeve', '', 'img-wedding-table.jpg', f, s, key, true);
  if (id === 'milestone') return milestone(f, s);
  if (id === 'offerte') return offerte(f, s);
  if (id === 'info') return info(f, s);
  if (id === 'team') return team(f, s, key);
  if (id === 'collage') return collage(f, s, key);
  return carousel(f, s, key);
}

function html(id, title, key, f) {
  const s = sz(f);
  return `<!doctype html><html lang="nl"><head><meta charset="utf-8"><title>Arendje · ${title} · ${f.label}</title><link rel="icon" href="../../assets/logo-arendje.png"><link rel="stylesheet" href="../../styles.css?v=2"><script src="../../../../image-slot.js" defer></script></head><body><div class="stage"><div class="canvas" data-layout="${id}" data-format="${key}" style="width:${f.w}px;height:${f.h}px;--pad:${s.pad}px">${render(id, f, s, key)}</div></div><script src="../../../../scale.js"></script></body></html>`;
}

for (const [id, title] of layouts) {
  const dir = path.join(out, id);
  fs.mkdirSync(dir, { recursive: true });
  for (const [key, f] of Object.entries(formats)) {
    fs.writeFileSync(path.join(dir, `${key}.html`), html(id, title, key, f));
  }
}

console.log(`Generated ${layouts.length * Object.keys(formats).length} Arendje templates.`);
