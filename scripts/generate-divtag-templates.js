const fs = require('fs');
const path = require('path');

const root = path.resolve(__dirname, '..');
const outRoot = path.join(root, 'brands/divtag/templates');

const formats = {
  square: { w: 1080, h: 1080, label: 'Vierkant' },
  portrait: { w: 1080, h: 1350, label: 'Portret' },
  story: { w: 1080, h: 1920, label: 'Story' },
  landscape: { w: 1200, h: 630, label: 'Landscape' },
  twitter: { w: 1600, h: 900, label: 'X / Twitter' },
  banner: { w: 1584, h: 396, label: 'LinkedIn cover' },
};

const layouts = [
  { key: 'quote', title: 'Quote', kind: 'dark' },
  { key: 'vacature', title: 'Vacature', kind: 'red' },
  { key: 'cijfer', title: 'Cijfer', kind: 'light' },
  { key: 'techtip', title: 'Tech Tip', kind: 'code' },
  { key: 'case', title: 'Case Study', kind: 'image-light' },
  { key: 'beforeafter', title: 'Before / After', kind: 'split' },
  { key: 'team', title: 'Team Portret', kind: 'image-dark' },
  { key: 'event', title: 'Event', kind: 'event' },
  { key: 'poster', title: 'Poster', kind: 'poster' },
  { key: 'quoteportret', title: 'Quote + Portret', kind: 'quote-image' },
  { key: 'werkwijze', title: 'Werkwijze', kind: 'steps' },
  { key: 'koffie', title: 'Loop Binnen', kind: 'coffee' },
];

function classify(w, h) {
  if (w === h) return 'square';
  const r = h / w;
  if (r >= 1.6) return 'story';
  if (r >= 1.2) return 'portrait';
  if (r <= 0.55) return 'wide-low';
  return 'wide';
}

function tokens(w, h) {
  const s = Math.min(w, h) / 1080;
  return {
    s,
    pad: Math.round(64 * s),
    lockupH: Math.max(22, Math.round(56 * s)),
    handle: Math.max(10, Math.round(22 * s)),
    eyebrow: Math.max(9, Math.round(22 * s)),
    body: Math.max(12, Math.round(26 * s)),
    bodySm: Math.max(10, Math.round(18 * s)),
    disp(n) { return Math.round(n * s); },
  };
}

function html(layout, formatKey, format) {
  const t = tokens(format.w, format.h);
  const cls = classify(format.w, format.h);
  const body = renderLayout(layout, format, t, cls, formatKey);
  return `<!doctype html>
<html lang="nl">
<head>
<meta charset="utf-8">
<title>Divtag · ${escapeHtml(layout.title)} · ${escapeHtml(format.label)}</title>
<link rel="icon" href="../../assets/divtag-icon.svg">
<link rel="stylesheet" href="../../styles.css">
<script src="../../../../image-slot.js" defer></script>
</head>
<body>
<div class="stage">
  <div class="canvas" data-layout="${layout.key}" data-format="${formatKey}" style="width:${format.w}px;height:${format.h}px;--pad:${t.pad}px;--lockup-h:${t.lockupH}px;--handle-size:${t.handle}px;--dot-size:${t.disp(48)}px;">
${body}
  </div>
</div>
<script src="../../../../scale.js"></script>
</body>
</html>
`;
}

function renderLayout(layout, f, t, cls, formatKey) {
  if (layout.kind === 'dark') return quote(f, t, cls);
  if (layout.kind === 'red') return vacature(f, t, cls);
  if (layout.kind === 'light') return cijfer(f, t, cls);
  if (layout.kind === 'code') return techtip(f, t, cls);
  if (layout.kind === 'image-light') return caseStudy(f, t, cls, layout.key, formatKey);
  if (layout.kind === 'split') return beforeAfter(f, t, cls);
  if (layout.kind === 'image-dark') return team(f, t, cls, layout.key, formatKey);
  if (layout.kind === 'event') return eventPost(f, t, cls, layout.key, formatKey);
  if (layout.kind === 'poster') return poster(f, t, cls, layout.key, formatKey);
  if (layout.kind === 'quote-image') return quotePortret(f, t, cls, layout.key, formatKey);
  if (layout.kind === 'steps') return werkwijze(f, t, cls);
  return koffie(f, t, cls);
}

function stamp(inverse = false) {
  const src = inverse ? '../../assets/divtag-lockup-white.svg' : '../../assets/divtag-lockup-black.svg';
  const color = inverse ? 'var(--color-white)' : 'var(--color-black)';
  return `<div class="tpl-accent"></div>
    <img class="tpl-lockup" src="${src}" alt="Divtag" data-generator-logo>
    <div class="tpl-handle" data-generator-text style="color:${color};">@divtag.nl</div>`;
}

function quote(f, t, cls) {
  const story = cls === 'story';
  const wide = cls.startsWith('wide');
  const size = wide ? t.disp(130) : t.disp(story ? 180 : 130);
  return `    <div class="stripes-dark" style="position:absolute;inset:0;background-color:var(--color-black);color:var(--color-white);"></div>
    ${stamp(true)}
    <div class="eyebrow" data-generator-text style="position:absolute;left:${t.pad}px;top:${Math.round(t.pad * 1.25)}px;font-size:${t.eyebrow}px;">QUOTE · KEUKENTAFEL</div>
    <div style="position:absolute;right:${t.disp(34)}px;top:${wide ? -t.disp(90) : -t.disp(40)}px;font-family:var(--font-display);font-size:${t.disp(520)}px;line-height:1;color:var(--color-red);">"</div>
    <div class="quote-text" data-generator-text style="position:absolute;left:${t.pad}px;right:${wide ? Math.round(f.w * .35) : t.pad}px;top:${wide ? Math.round(f.h * .32) : Math.round(f.h * (story ? .34 : .26))}px;font-size:${size}px;">SOFTWARE<br>DIE ECHT<br><span style="color:var(--color-red)">WERKT.</span></div>
    <div style="position:absolute;left:${t.pad}px;bottom:${Math.round(t.pad * 3.25)}px;display:flex;align-items:center;gap:${t.disp(20)}px;">
      <span style="width:${t.disp(56)}px;height:2px;background:var(--color-red);"></span>
      <span class="byline" data-generator-text style="font-size:${t.eyebrow}px;letter-spacing:var(--tracking-eyebrow);text-transform:uppercase;">Sam - Lead developer</span>
    </div>`;
}

function vacature(f, t, cls) {
  const wide = cls.startsWith('wide');
  return `    <div class="stripes-red" style="position:absolute;inset:0;background-color:var(--color-red);color:var(--color-white);"></div>
    <img class="tpl-lockup" src="../../assets/divtag-lockup-white.svg" alt="Divtag" data-generator-logo>
    <div class="tpl-handle" data-generator-text style="color:var(--color-white);">@divtag.nl</div>
    <div class="eyebrow" data-generator-text style="position:absolute;left:${t.pad}px;top:${Math.round(t.pad * 1.25)}px;font-size:${t.eyebrow}px;color:var(--color-white);">DRUNEN · 32-40 UUR</div>
    <div class="title" data-generator-text style="position:absolute;left:${t.pad}px;top:${Math.round(f.h * (wide ? .20 : .16))}px;font-size:${t.disp(wide ? 178 : 200)}px;color:rgba(255,255,255,.93);">WIJ ZOEKEN</div>
    <div class="title" data-generator-text style="position:absolute;left:${t.pad}px;top:${Math.round(f.h * (wide ? .52 : .37))}px;font-size:${t.disp(wide ? 138 : 140)}px;color:var(--color-white);border-top:${Math.max(4, t.disp(6))}px solid var(--color-white);padding-top:${t.disp(20)}px;">FULL-STACK<br>DEVELOPER</div>
    <div class="body" data-generator-text style="position:absolute;${wide ? `right:${t.pad}px;top:${Math.round(f.h * .34)}px;max-width:${Math.round(f.w * .34)}px;text-align:right;` : `left:${t.pad}px;right:${t.pad}px;bottom:${Math.round(t.pad * 3.45)}px;max-width:${Math.round(f.w * .58)}px;`}font-size:${t.body}px;color:var(--color-white);font-weight:700;">Hard werken, hard lachen. Loop binnen voor een bak koffie.</div>
    <div class="pill" data-generator-text style="position:absolute;right:${t.pad}px;bottom:${Math.round(t.pad * 3.45)}px;font-size:${t.bodySm}px;">SOLLICITEER -></div>`;
}

function cijfer(f, t, cls) {
  const wide = cls.startsWith('wide');
  return `    <div class="dotgrid" style="position:absolute;inset:0;background-color:var(--color-sand);"></div>
    ${stamp(false)}
    <div class="eyebrow" data-generator-text style="position:absolute;left:${t.pad}px;top:${Math.round(t.pad * 1.25)}px;font-size:${t.eyebrow}px;">RESULTAAT · CASE 2026</div>
    <div class="title" data-generator-text style="position:absolute;left:${t.pad}px;top:${Math.round(f.h * (wide ? .14 : .18))}px;font-size:${t.disp(wide ? 600 : 560)}px;line-height:.82;color:var(--color-red);letter-spacing:-.02em;">85<span style="font-size:${t.disp(wide ? 330 : 280)}px;vertical-align:top;margin-left:-${t.disp(18)}px;">%</span></div>
    <div style="position:absolute;right:${t.pad}px;top:${Math.round(f.h * (wide ? .22 : .24))}px;text-align:right;">
      <div style="width:${t.disp(80)}px;height:${Math.max(3, t.disp(4))}px;background:var(--color-black);margin-left:auto;margin-bottom:${t.disp(22)}px;"></div>
      <div class="title" data-generator-text style="font-size:${t.disp(wide ? 88 : 56)}px;">MINDER<br>DUBBELE<br>INVOER</div>
    </div>
    <div class="body" data-generator-text style="position:absolute;left:${t.pad}px;right:${t.pad}px;bottom:${Math.round(t.pad * 3.4)}px;max-width:${Math.round(f.w * (wide ? .44 : .75))}px;font-size:${t.body}px;">Een Divtag-koppeling tussen ERP en magazijn. Een team dat z'n dagen niet meer kwijt is aan Excel. <strong>Gewoon doen.</strong></div>`;
}

function techtip(f, t, cls) {
  const wide = cls.startsWith('wide');
  const codeTop = wide ? Math.round(f.h * .22) : Math.round(f.h * (cls === 'story' ? .40 : .50));
  return `    <div style="position:absolute;inset:0;background:var(--color-slate-900);color:var(--color-white);"></div>
    ${stamp(true)}
    <div class="eyebrow" data-generator-text style="position:absolute;left:${t.pad}px;top:${Math.round(t.pad * 1.25)}px;font-size:${t.eyebrow}px;">TIP #04 · BACKEND</div>
    <div class="title" data-generator-text style="position:absolute;left:${t.pad}px;top:${Math.round(f.h * (wide ? .25 : .15))}px;right:${wide ? Math.round(f.w * .54) : t.pad}px;font-size:${t.disp(wide ? 118 : 126)}px;">DATA DIE<br><span style="color:var(--color-red)">PRAAT.</span></div>
    <div class="codebox mono" style="position:absolute;${wide ? `right:${t.pad}px;top:${codeTop}px;width:${Math.round(f.w * .42)}px;` : `left:${t.pad}px;right:${t.pad}px;top:${codeTop}px;`}font-size:${Math.max(12, t.disp(24))}px;padding:${t.disp(28)}px ${t.disp(32)}px;">
      <div class="chrome"><span></span><span></span><span></span></div>
      <div class="comment" data-generator-text>// migrate legacy CSV -> typed events</div>
      <div><span class="keyword">async function</span> <span class="value">syncOrders</span>(rows) {</div>
      <div>&nbsp;&nbsp;<span class="keyword">for</span> (<span class="keyword">const</span> r of rows) {</div>
      <div>&nbsp;&nbsp;&nbsp;&nbsp;<span class="keyword">await</span> bus.<span class="value">emit</span>(<span class="string">'order.created'</span>, parse(r));</div>
      <div>&nbsp;&nbsp;}</div><div>}</div>
    </div>
    <div class="body" data-generator-text style="position:absolute;left:${t.pad}px;${wide ? `bottom:${Math.round(t.pad * 3.4)}px;right:${Math.round(f.w * .52)}px;` : `right:${t.pad}px;bottom:${Math.round(t.pad * 3.4)}px;`}font-size:${t.bodySm}px;color:rgba(255,255,255,.72);">Vervang nachtelijke CSV-imports door losse, getypeerde events. Minder fragiel, beter te debuggen.</div>`;
}

function caseStudy(f, t, cls, key, formatKey) {
  const wide = cls.startsWith('wide');
  const imgW = wide ? Math.round(f.w * .45) : f.w;
  const imgH = wide ? f.h : Math.round(f.h * (cls === 'story' ? .52 : .48));
  return `    <div style="position:absolute;inset:0;background:var(--color-white);"></div>
    ${stamp(false)}
    <image-slot id="${key}-${formatKey}-photo" placeholder="Klantfoto" style="position:absolute;left:0;top:0;width:${imgW}px;height:${imgH}px;"></image-slot>
    <div style="position:absolute;${wide ? `left:${imgW + Math.round(t.pad * .7)}px;right:${t.pad}px;top:${Math.round(t.pad * 1.4)}px;` : `left:${t.pad}px;right:${t.pad}px;top:${imgH + t.pad}px;`}padding-left:${t.disp(24)}px;border-left:${Math.max(3, t.disp(4))}px solid var(--color-red);">
      <div class="eyebrow" data-generator-text style="font-size:${t.bodySm}px;">CASE · LOGISTIEK</div>
      <div class="title" data-generator-text style="font-size:${t.disp(wide ? 100 : 90)}px;margin-top:${t.disp(22)}px;">VAN EXCEL<br>NAAR INZICHT.</div>
      <div class="body" data-generator-text style="font-size:${t.bodySm}px;margin-top:${t.disp(24)}px;">Eén dashboard, vier vestigingen.<br>Koppeling Exact + WMS.<br>85% minder handmatige invoer.</div>
    </div>`;
}

function beforeAfter(f, t, cls) {
  const wide = cls.startsWith('wide');
  if (wide) {
    const split = Math.round(f.w * .48);
    return `    <div style="position:absolute;inset:0;background:var(--color-sand);"></div>${stamp(false)}
    <div style="position:absolute;left:0;top:0;bottom:0;width:${split}px;background:var(--color-slate-900);color:var(--color-white);padding:${t.pad}px;">
      <div class="eyebrow" data-generator-text style="font-size:${t.bodySm}px;color:rgba(255,255,255,.62);">LEGACY</div>
      <div class="title" data-generator-text style="font-size:${t.disp(132)}px;margin-top:${t.disp(50)}px;color:rgba(255,255,255,.88);">VAST<br>GELOPEN</div>
      <div class="mono" data-generator-text style="position:absolute;left:${t.pad}px;bottom:${Math.round(t.pad * 2.4)}px;font-size:${t.bodySm}px;color:rgba(255,255,255,.45);">orders_2014.xlsx<br><span style="color:var(--color-red)">orders_DEFINITIEF.xlsx</span><br>orders_kopie_2.xlsx</div>
    </div>
    <div style="position:absolute;left:${split - t.disp(6)}px;top:0;bottom:0;width:${t.disp(12)}px;background:var(--color-red);"></div>
    <div style="position:absolute;right:${t.pad}px;top:${t.pad}px;text-align:right;left:${split + t.pad}px;">
      <div class="eyebrow no-rule" data-generator-text style="font-size:${t.bodySm}px;">MODERN</div>
      <div class="title" data-generator-text style="font-size:${t.disp(122)}px;margin-top:${t.disp(16)}px;">OPNIEUW<br><span style="color:var(--color-red)">GEBOUWD.</span></div>
      <div class="body" data-generator-text style="font-size:${t.bodySm}px;margin-top:${t.disp(16)}px;">1 dashboard · 4 systemen</div>
    </div>`;
  }
  const split = Math.round(f.h * .5);
  return `    <div style="position:absolute;left:0;top:0;right:0;height:${split}px;background:var(--color-slate-900);color:var(--color-white);padding:${t.pad}px;">
      <div class="eyebrow" data-generator-text style="font-size:${t.bodySm}px;color:rgba(255,255,255,.62);">LEGACY</div>
      <div class="title" data-generator-text style="font-size:${t.disp(110)}px;margin-top:${t.disp(34)}px;color:rgba(255,255,255,.88);">VAST<br>GELOPEN</div>
      <div class="mono" data-generator-text style="position:absolute;left:${t.pad}px;bottom:${t.pad}px;font-size:${t.bodySm}px;color:rgba(255,255,255,.45);">orders_2014.xlsx<br><span style="color:var(--color-red)">orders_DEFINITIEF.xlsx</span><br>orders_kopie_2.xlsx</div>
    </div>
    <div style="position:absolute;left:0;right:0;top:${split - t.disp(4)}px;height:${t.disp(10)}px;background:var(--color-red);"></div>
    <div style="position:absolute;left:${t.pad}px;right:${t.pad}px;top:${split + t.pad}px;text-align:right;">
      <div class="eyebrow no-rule" data-generator-text style="font-size:${t.bodySm}px;">MODERN</div>
      <div class="title" data-generator-text style="font-size:${t.disp(110)}px;margin-top:${t.disp(20)}px;">OPNIEUW<br><span style="color:var(--color-red)">GEBOUWD.</span></div>
      <div class="body" data-generator-text style="font-size:${t.body}px;margin-top:${t.disp(24)}px;">1 dashboard. 4 systemen. Software die werkt.</div>
    </div>${stamp(false)}`;
}

function team(f, t, cls, key, formatKey) {
  const wide = cls.startsWith('wide');
  return `    <div style="position:absolute;inset:0;background:var(--color-black);color:var(--color-white);"></div>
    ${stamp(true)}
    <image-slot id="${key}-${formatKey}-portrait" placeholder="Portret" style="position:absolute;${wide ? `right:0;top:0;width:${Math.round(f.w * .55)}px;height:${f.h}px;` : `inset:0;width:${f.w}px;height:${f.h}px;`}"></image-slot>
    <div style="position:absolute;inset:0;background:${wide ? 'linear-gradient(to right, rgba(0,0,0,.92), rgba(0,0,0,.65) 42%, rgba(0,0,0,.08))' : 'linear-gradient(to top, rgba(0,0,0,.9), rgba(0,0,0,.48) 45%, rgba(0,0,0,.25))'};"></div>
    <div class="eyebrow" data-generator-text style="position:absolute;left:${t.pad}px;top:${t.pad}px;font-size:${t.eyebrow}px;">TEAM · DRUNEN</div>
    <div style="position:absolute;left:${t.pad}px;${wide ? `top:${Math.round(f.h * .30)}px;right:${Math.round(f.w * .55)}px;` : `right:${t.pad}px;bottom:${Math.round(t.pad * 3.6)}px;`}">
      <div class="eyebrow no-rule" data-generator-text style="font-size:${t.bodySm}px;">MAAK KENNIS MET</div>
      <div class="title" data-generator-text style="font-size:${t.disp(wide ? 180 : 150)}px;margin-top:${t.disp(14)}px;">ESME.</div>
      <div class="body" data-generator-text style="font-size:${t.bodySm}px;color:rgba(255,255,255,.86);font-weight:700;">Front-end developer · 4 jaar bij Divtag.</div>
    </div>`;
}

function eventPost(f, t, cls, key, formatKey) {
  const wide = cls.startsWith('wide');
  const photoH = wide ? f.h : Math.round(f.h * .5);
  return `    <div style="position:absolute;inset:0;background:var(--color-black);color:var(--color-white);"></div>${stamp(true)}
    <image-slot id="${key}-${formatKey}-photo" placeholder="Meetup foto" style="position:absolute;${wide ? `right:0;top:0;width:${Math.round(f.w * .45)}px;height:${f.h}px;` : `left:0;top:0;width:${f.w}px;height:${photoH}px;`}"></image-slot>
    <div class="eyebrow" data-generator-text style="position:absolute;left:${t.pad}px;top:${t.pad}px;font-size:${t.eyebrow}px;">EVENT · MEETUP</div>
    <div style="position:absolute;left:${t.pad}px;top:${wide ? Math.round(f.h * .24) : photoH - t.disp(70)}px;background:var(--color-red);color:var(--color-white);padding:${t.disp(24)}px ${t.disp(34)}px;box-shadow:0 10px 24px -8px rgba(246,23,54,.45);">
      <div class="tag" data-generator-text style="font-size:${t.bodySm}px;color:rgba(255,255,255,.85);">DONDERDAG</div>
      <div class="title" data-generator-text style="font-size:${t.disp(120)}px;">04.06</div>
    </div>
    <div class="title" data-generator-text style="position:absolute;left:${t.pad}px;right:${wide ? Math.round(f.w * .50) : t.pad}px;top:${wide ? Math.round(f.h * .55) : photoH + t.disp(130)}px;font-size:${t.disp(wide ? 86 : 82)}px;">AI & MKB -<br><span style="color:var(--color-red)">DE NUCHTERE KANT.</span></div>
    <div class="body" data-generator-text style="position:absolute;left:${t.pad}px;right:${t.pad}px;bottom:${Math.round(t.pad * 3.5)}px;font-size:${t.bodySm}px;color:rgba(255,255,255,.75);">Divtag HQ · Drunen · 19:30</div>`;
}

function poster(f, t, cls, key, formatKey) {
  const wide = cls.startsWith('wide');
  return `    <image-slot id="${key}-${formatKey}-image" placeholder="Sfeerbeeld" style="position:absolute;inset:0;width:${f.w}px;height:${f.h}px;"></image-slot>
    <div style="position:absolute;inset:0;background:rgba(0,0,0,.38);"></div>
    <div style="position:absolute;${wide ? `left:0;top:0;bottom:0;width:${Math.round(f.w * .48)}px;` : `left:0;right:0;bottom:0;height:${Math.round(f.h * .48)}px;`}background:var(--color-black);"></div>
    ${stamp(true)}
    <div class="eyebrow" data-generator-text style="position:absolute;${wide ? `right:${t.pad}px;top:${t.pad}px;` : `left:${t.pad}px;top:${t.pad}px;`}font-size:${t.eyebrow}px;">SERIE · #03</div>
    <div class="title" data-generator-text style="position:absolute;left:${t.pad}px;${wide ? `top:${Math.round(f.h * .30)}px;right:${Math.round(f.w * .54)}px;` : `bottom:${Math.round(t.pad * 3.6)}px;right:${t.pad}px;`}font-size:${t.disp(wide ? 116 : 118)}px;color:var(--color-white);">NIET MEER<br>OMKIJKEN.</div>`;
}

function quotePortret(f, t, cls, key, formatKey) {
  const wide = cls.startsWith('wide');
  return `    <div style="position:absolute;inset:0;background:var(--color-sand);"></div>${stamp(false)}
    <image-slot id="${key}-${formatKey}-portrait" placeholder="Portret" style="position:absolute;${wide ? `right:0;top:0;width:${Math.round(f.w * .42)}px;height:${f.h}px;` : `right:${t.pad}px;top:${t.pad}px;width:${Math.round(f.w * .36)}px;height:${Math.round(f.h * .30)}px;`}"></image-slot>
    <div style="position:absolute;left:${t.pad}px;${wide ? `right:${Math.round(f.w * .48)}px;top:${Math.round(f.h * .20)}px;` : `right:${t.pad}px;top:${Math.round(f.h * .40)}px;`}">
      <div class="eyebrow" data-generator-text style="font-size:${t.eyebrow}px;">QUOTE · TEAM</div>
      <div class="quote-text" data-generator-text style="font-size:${t.disp(wide ? 104 : 94)}px;margin-top:${t.disp(28)}px;">BOUWEN IS<br>LUISTEREN.</div>
      <div class="body" data-generator-text style="font-size:${t.bodySm}px;margin-top:${t.disp(22)}px;">"Pas als je het proces snapt, mag je software voorstellen."</div>
      <div class="byline" data-generator-text style="font-size:${t.body}px;margin-top:${t.disp(18)}px;">Maaike · Project lead</div>
    </div>`;
}

function werkwijze(f, t, cls) {
  const wide = cls.startsWith('wide');
  const cols = wide ? 4 : 2;
  const rows = wide ? 1 : 2;
  const gridW = f.w - t.pad * 2;
  const cardW = Math.floor((gridW - t.disp(18) * (cols - 1)) / cols);
  const cardH = Math.floor((f.h * (wide ? .34 : .38) - t.disp(18) * (rows - 1)) / rows);
  const top = Math.round(f.h * (wide ? .42 : .39));
  const items = [
    ['01', 'UITDAGING', 'Sparren, luisteren, je proces snappen.'],
    ['02', 'OPLOSSING', 'Slim ontwerp, nuchter onderbouwd.'],
    ['03', 'IMPLEMENTATIE', 'Agile bouwen. Jij stuurt sprint voor sprint mee.'],
    ['04', 'RESULTATEN', 'Software die werkt. Tijd vrij.'],
  ];
  const cards = items.map((item, i) => {
    const col = i % cols;
    const row = Math.floor(i / cols);
    return `<div style="position:absolute;left:${t.pad + col * (cardW + t.disp(18))}px;top:${top + row * (cardH + t.disp(18))}px;width:${cardW}px;height:${cardH}px;background:var(--color-white);border:1px solid var(--color-smoke);padding:${t.disp(22)}px;">
      <div class="tag" data-generator-text style="font-size:${t.bodySm}px;color:var(--color-red);">${item[0]}</div>
      <div class="title" data-generator-text style="font-size:${t.disp(42)}px;margin-top:${t.disp(18)}px;">${item[1]}</div>
      <div class="body" data-generator-text style="font-size:${t.bodySm}px;margin-top:${t.disp(14)}px;">${item[2]}</div>
    </div>`;
  }).join('\n');
  return `    <div class="dotgrid" style="position:absolute;inset:0;background:var(--color-sand);"></div>${stamp(false)}
    <div class="eyebrow" data-generator-text style="position:absolute;left:${t.pad}px;top:${t.pad}px;font-size:${t.eyebrow}px;">WERKWIJZE</div>
    <div class="title" data-generator-text style="position:absolute;left:${t.pad}px;right:${t.pad}px;top:${Math.round(f.h * .16)}px;font-size:${t.disp(wide ? 100 : 108)}px;">VAN VRAAG<br>NAAR WERKENDE SOFTWARE.</div>
${cards}`;
}

function koffie(f, t, cls) {
  const wide = cls.startsWith('wide');
  return `    <div class="stripes-red" style="position:absolute;inset:0;background:var(--color-red);color:var(--color-white);"></div>
    <img class="tpl-lockup" src="../../assets/divtag-lockup-white.svg" alt="Divtag" data-generator-logo>
    <div class="tpl-handle" data-generator-text style="color:var(--color-white);">@divtag.nl</div>
    <div class="eyebrow" data-generator-text style="position:absolute;left:${t.pad}px;top:${t.pad}px;font-size:${t.eyebrow}px;color:var(--color-white);">LOOP BINNEN</div>
    <div class="title" data-generator-text style="position:absolute;left:${t.pad}px;right:${wide ? Math.round(f.w * .40) : t.pad}px;top:${Math.round(f.h * (wide ? .22 : .18))}px;font-size:${t.disp(wide ? 150 : 170)}px;color:var(--color-white);">BAK KOFFIE?</div>
    <div class="body" data-generator-text style="position:absolute;left:${t.pad}px;right:${wide ? Math.round(f.w * .50) : t.pad}px;top:${Math.round(f.h * (wide ? .58 : .48))}px;font-size:${t.body}px;color:var(--color-white);font-weight:700;">Heb je een proces dat schuurt, kraakt of te veel Excel vraagt? Kom langs in Drunen. We denken mee.</div>
    <div class="pill" data-generator-text style="position:absolute;right:${t.pad}px;bottom:${Math.round(t.pad * 3.4)}px;font-size:${t.bodySm}px;">PLAN EEN AFSPRAAK</div>`;
}

function escapeHtml(value) {
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

for (const layout of layouts) {
  const dir = path.join(outRoot, layout.key);
  fs.mkdirSync(dir, { recursive: true });
  for (const [formatKey, format] of Object.entries(formats)) {
    fs.writeFileSync(path.join(dir, `${formatKey}.html`), html(layout, formatKey, format));
  }
}

console.log(`Generated ${layouts.length * Object.keys(formats).length} Divtag templates.`);
