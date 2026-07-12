const fs = require('fs');
const path = require('path');

const root = path.resolve(__dirname, '..');
const out = path.join(root, 'brands/simpul/templates');

const formats = {
  square: { w: 1080, h: 1080, label: 'Vierkant' },
  portrait: { w: 1080, h: 1350, label: 'Portret' },
  story: { w: 1080, h: 1920, label: 'Story' },
  landscape: { w: 1200, h: 630, label: 'Landscape' },
  twitter: { w: 1600, h: 900, label: 'X / Twitter' },
  banner: { w: 1584, h: 396, label: 'LinkedIn cover' },
};

const posts = [
  { id: 'klantreview', title: 'Klantreview', type: 'review', headline: 'Sinds simpul hebben we eindelijk grip op onze planning én onze marges.', subtext: 'Michiel Dirven', body: 'Dirven Boomverzorging', cta: '★★★★★' },
  { id: 'module-planning', title: 'Module: Planning', type: 'feature', tagline: 'Nieuw', headline: 'Sleep je planning\nin één klik rond.', subtext: 'Mensen, materieel en machines in één overzicht.', body: 'Sleep afspraken tussen dagen en medewerkers, zodat de hele ploeg altijd weet waar ze moeten zijn.', cta: 'Ontdek de planning' },
  { id: 'stat-4x-sneller', title: 'Stat: 4x sneller', type: 'stats', tagline: 'Calculatie', headline: '4×', subtext: 'sneller calculeren met voorbereide werkpakketten', body: 'Offertes binnen minuten klaar\nDirect inzicht in je marge\nNooit meer misgrijpen op prijzen', cta: 'Bereken je winst' },
  { id: 'prijs-mkb', title: 'Prijs: MKB', type: 'conversion', tagline: 'Meest gekozen', headline: '€174 / maand', subtext: 'Het complete pakket voor de groeiende hovenier', body: 'Van 3 tot onbeperkt gebruikers · alle modules · persoonlijke implementatie.', cta: 'Probeer gratis', icon: '€' },
  { id: 'wist-je-dat', title: 'Wist je dat?', type: 'knowledge', tagline: 'Wist je dat?', headline: 'Hoveniers besparen met simpul tot', subtext: '4 uur per week', body: 'Geen papieren werkbonnen meer kwijt. Uren, materiaal en machines worden in het veld geregistreerd en stromen direct door naar je factuur.', cta: 'Lees hoe' },
  { id: 'foto-werkbon', title: 'Foto: Werkbon', type: 'visual', tagline: 'Digitale werkbon', headline: 'Klaar op de klus,\nklaar op kantoor.', subtext: 'Je buitendienst logt uren en materiaal vanaf de telefoon — jij factureert in één klik.', cta: 'Bekijk de werkbon' },
  { id: 'papier-vs-simpul', title: 'VS: Papier vs simpul', type: 'comparison', tagline: 'De oude vs de nieuwe manier', headline: 'Stap over op simpul', subtext: 'Bonnen kwijt\nDubbel werk\nUren achter de feiten aan', body: 'Alles in één app\nDirect factureren\nReal-time overzicht', cta: 'Vraag een demo aan' },
  { id: 'team-profiel', title: 'Team profiel', type: 'team', tagline: 'Voor hoveniers, door hoveniers', headline: 'Pepijn van Ballegooij', subtext: 'Implementatie & support', body: 'Ik ken het werk van binnenuit. Daarom helpen we elke hovenier persoonlijk op weg — niet lullen maar poetsen.', cta: 'Maak kennis met het team' },
  { id: 'collage-aanleg', title: 'Collage: Aanleg', type: 'collage', tagline: 'Aanleg · onderhoud · regie', headline: 'Eén platform\nvoor elk project', subtext: 'Van offerte tot nacalculatie', cta: 'Voor hoveniers, door hoveniers' },
  { id: 'stappenplan-start', title: 'Stappenplan: Start', type: 'timeline', tagline: 'Zo simpel start je', headline: 'In 3 stappen aan de slag', body: '1. Plan een vrijblijvende demo met ons team\n2. Wij richten simpul in op jouw manier van werken\n3. Jij houdt eindelijk tijd over voor het groene werk', cta: 'Plan je demo' },
  { id: 'module-facturatie', title: 'Module: Facturatie', type: 'feature', tagline: 'Facturatie', headline: 'Factureer in\néén klik.', subtext: 'Facturen automatisch klaargezet uit je werkbonnen.', body: 'Inclusief meer- en minderwerk. Koppel met Exact Online of SnelStart en je administratie loopt vanzelf.', cta: 'Zo werkt het' },
  { id: 'zzp-demo', title: 'Aanbieding: ZZP demo', type: 'conversion', tagline: 'Voor de ZZP-hovenier', headline: 'Gratis proefperiode', subtext: 'Al vanaf €99 / maand', body: 'Probeer simpul vrijblijvend. Geen modules, geen onderhoudscontracten — gewoon overzicht.', cta: 'Start gratis', icon: '🌱' },
];

function shape(w, h) {
  if (h / w > 1.55) return 'story';
  if (h / w > 1.1) return 'portrait';
  if (w / h > 2.7) return 'banner';
  if (w > h) return 'wide';
  return 'square';
}

function size(f) {
  const s = Math.min(f.w, f.h) / 1080;
  return {
    pad: Math.max(32, Math.round(80 * s)),
    gap: Math.max(12, Math.round(24 * s)),
    logo: Math.max(64, Math.round(112 * s)),
    micro: Math.max(10, Math.round(13 * s)),
    body: Math.max(13, Math.round(24 * s)),
    px: (n) => Math.round(n * s),
  };
}

function esc(value) {
  return String(value || '').replace(/[&<>"']/g, (m) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[m]));
}

function txt(text, cls, style = '', tag = 'div') {
  return `<${tag} class="${cls}" data-generator-text style="${style}">${esc(text).replace(/\n/g, '<br>')}</${tag}>`;
}

function logo(s, white = false, pos = '') {
  return `<img class="simpul-logo" src="../../assets/${white ? 'simpul-logo-white.svg' : 'simpul-logo.svg'}" alt="Simpul" data-generator-logo style="${pos || `left:${s.pad}px;top:${s.pad}px;height:${s.px(38)}px`}">`;
}

function bg(kind = 'light') {
  if (kind === 'dark') return '<div class="simpul-bg simpul-bg-dark"></div>';
  if (kind === 'green') return '<div class="simpul-bg simpul-bg-green"></div>';
  if (kind === 'white') return '<div class="simpul-bg simpul-bg-white"></div>';
  return '<div class="simpul-bg"></div>';
}

function review(p, f, s) {
  return `${bg('white')}<div style="position:absolute;inset:${s.px(24)}px;border:${s.px(24)}px solid var(--simpul-green)"></div><div style="position:absolute;left:${s.pad}px;right:${s.pad}px;top:${s.pad}px;bottom:${s.px(150)}px;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;gap:${s.gap}px"><div class="simpul-icon" style="width:${s.px(120)}px;height:${s.px(120)}px;border-radius:50%;font-size:${s.px(58)}px">“</div>${txt(`“${p.headline}”`, 'simpul-title', `font-size:${s.px(shape(f.w,f.h)==='banner'?34:54)}px;max-width:${s.px(820)}px`, 'h2')}<div style="width:${s.px(80)}px;height:${s.px(10)}px;border-radius:99px;background:var(--simpul-red)"></div>${txt(p.subtext, 'simpul-name', `font-size:${s.px(24)}px`)}${txt(p.body, 'simpul-label', `font-size:${s.micro}px;color:#94a3b8`)}${txt(p.cta, 'simpul-stars', `font-size:${s.px(30)}px`)}</div><div style="position:absolute;left:${s.px(24)}px;right:${s.px(24)}px;bottom:${s.px(24)}px;height:${s.px(126)}px;background:var(--simpul-slate);display:flex;align-items:center;justify-content:center">${logo(s,true,`position:static;height:${s.px(56)}px`)}</div>`;
}

function feature(p, f, s) {
  const wide = ['wide', 'banner'].includes(shape(f.w, f.h));
  return `${bg()}${logo(s)}<div class="simpul-skew"></div><div style="position:absolute;left:${s.pad}px;right:${wide ? Math.round(f.w*.42) : s.pad}px;bottom:${s.px(wide?110:150)}px;display:flex;flex-direction:column;gap:${s.gap}px">${txt(p.tagline, 'simpul-badge', `align-self:flex-start;padding:${s.px(10)}px ${s.px(22)}px;font-size:${s.micro}px`)}${txt(p.headline, 'simpul-title upper', `font-size:${s.px(wide?66:84)}px`,'h2')}${txt(p.subtext, 'simpul-body', `font-size:${s.px(28)}px;color:var(--simpul-muted)`)}${txt(p.body, 'simpul-body', `font-size:${s.body}px;max-width:${s.px(720)}px`)}</div><div style="position:absolute;left:0;right:0;bottom:0;height:${s.px(wide?86:120)}px;background:var(--simpul-green);display:flex;align-items:center;justify-content:center">${txt(`${p.cta} →`, 'simpul-cta', `background:transparent;box-shadow:none;font-size:${s.px(18)}px;color:white`)}</div>`;
}

function stats(p, f, s) {
  const lines = p.body.split('\n');
  return `${bg()}<div class="simpul-card" style="position:absolute;left:${s.pad}px;right:${s.pad}px;top:50%;transform:translateY(-56%);padding:${s.px(56)}px;display:flex;flex-direction:column;gap:${s.gap}px"><div class="simpul-badge" data-generator-text style="position:absolute;right:0;top:0;border-radius:0 24px 0 24px;padding:${s.px(14)}px ${s.px(28)}px;font-size:${s.micro}px">${esc(p.tagline)}</div>${txt(p.headline, 'simpul-stat', `font-size:${s.px(shape(f.w,f.h)==='banner'?96:132)}px`)}${txt(p.subtext, 'simpul-title', `font-size:${s.px(34)}px`)}<div style="border-top:1px solid var(--simpul-border);padding-top:${s.gap}px;display:flex;flex-direction:column;gap:${s.px(14)}px">${lines.map((line)=>`<div class="simpul-body" data-generator-text style="font-size:${s.body}px">✓ ${esc(line)}</div>`).join('')}</div>${txt(p.cta, 'simpul-label', `font-size:${s.micro}px;text-align:center;border-bottom:${s.px(4)}px solid var(--simpul-mint);align-self:center`)}</div>${logo(s,false,`left:50%;bottom:${s.pad}px;transform:translateX(-50%);height:${s.px(42)}px;opacity:.65`)}`;
}

function conversion(p, f, s) {
  return `${bg('dark')}<div class="simpul-diagonal"></div><div style="position:absolute;inset:${s.pad}px;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;gap:${s.gap}px"><div class="simpul-icon" style="width:${s.px(110)}px;height:${s.px(110)}px;background:var(--simpul-green);color:white;border:${s.px(8)}px solid var(--simpul-slate);transform:rotate(-6deg);font-size:${s.px(48)}px">${esc(p.icon)}</div>${txt(p.tagline, 'simpul-label', `background:rgba(255,255,255,.10);border-radius:999px;padding:${s.px(10)}px ${s.px(22)}px;font-size:${s.micro}px`)}${txt(p.headline, 'simpul-title inverse', `font-size:${s.px(shape(f.w,f.h)==='banner'?56:86)}px`,'h1')}${txt(p.subtext, 'simpul-body', `font-size:${s.px(30)}px;color:#cbd5e1`)}${txt(p.body, 'simpul-body', `font-size:${s.body}px;color:#94a3b8;max-width:${s.px(760)}px`)}${txt(`${p.cta} →`, 'simpul-cta', `padding:${s.px(22)}px ${s.px(44)}px;font-size:${s.px(18)}px;border-radius:18px`)}</div>${logo(s,true,`left:50%;bottom:${s.pad}px;transform:translateX(-50%);height:${s.px(40)}px;opacity:.35`)}`;
}

function knowledge(p, f, s) {
  return `${bg('dark')}<div style="position:absolute;right:-8%;top:-10%;font-size:${s.px(280)}px;color:var(--simpul-green);opacity:.06;font-weight:900">?</div><div style="position:absolute;inset:${s.pad}px;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;gap:${s.gap}px">${logo(s,true,`position:static;height:${s.px(46)}px;opacity:.55;margin-bottom:${s.gap}px`)}${txt(p.tagline, 'simpul-label', `font-size:${s.px(22)}px;border-bottom:1px solid rgba(101,163,78,.35);padding-bottom:${s.px(14)}px`)}${txt(p.headline, 'simpul-title inverse', `font-size:${s.px(42)}px;font-weight:500;max-width:${s.px(780)}px`)}${txt(p.subtext, 'simpul-stat', `font-size:${s.px(72)}px`)}${txt(p.body, 'simpul-body', `font-size:${s.body}px;color:#cbd5e1;background:rgba(255,255,255,.06);border:1px solid rgba(255,255,255,.10);border-radius:24px;padding:${s.px(34)}px;max-width:${s.px(620)}px`)}${txt(p.cta, 'simpul-cta', `padding:${s.px(18)}px ${s.px(42)}px;font-size:${s.micro}px`)}</div>`;
}

function imageSlot(id, label, style) {
  return `<image-slot id="${id}" placeholder="${label}" shape="rect" fit="cover" style="${style}"></image-slot>`;
}

function visual(p, f, s, key) {
  return `${imageSlot(`simpul-${p.id}-${key}`, 'Werkfoto', `position:absolute;inset:0;width:${f.w}px;height:${f.h}px`)}<div style="position:absolute;inset:0;background:linear-gradient(180deg,rgba(0,0,0,.12),rgba(0,0,0,.82))"></div>${logo(s,true,`left:50%;top:${s.pad}px;transform:translateX(-50%);height:${s.px(44)}px`)}<div class="simpul-card" style="position:absolute;left:${s.pad}px;right:${s.pad}px;bottom:${s.pad}px;padding:${s.px(46)}px;border-left:${s.px(8)}px solid var(--simpul-green)">${txt(p.tagline, 'simpul-label', `font-size:${s.micro}px;color:#94a3b8;margin-bottom:${s.px(12)}px`)}${txt(p.headline, 'simpul-title upper', `font-size:${s.px(58)}px;margin-bottom:${s.px(16)}px`)}${txt(p.subtext, 'simpul-body', `font-size:${s.body}px`)}${txt(`${p.cta} →`, 'simpul-label', `font-size:${s.micro}px;margin-top:${s.px(24)}px;border-top:1px solid var(--simpul-border);padding-top:${s.px(20)}px`)}</div>`;
}

function team(p, f, s, key) {
  return `${bg()}${logo(s,false,`left:${s.pad}px;top:${s.pad}px;height:${s.px(38)}px`)}<div class="simpul-icon" style="position:absolute;right:${s.pad}px;top:${s.pad}px;width:${s.px(52)}px;height:${s.px(52)}px;border-radius:50%;font-size:${s.px(24)}px">ID</div>${imageSlot(`simpul-${p.id}-${key}`, 'Teamfoto', `position:absolute;left:${s.pad}px;right:${s.pad}px;top:${s.px(150)}px;height:${Math.round(f.h*.43)}px;border-radius:24px;width:auto`)}<div style="position:absolute;left:${s.pad}px;right:${s.pad}px;bottom:${s.pad}px;display:flex;flex-direction:column;gap:${s.px(12)}px">${txt(p.headline, 'simpul-title', `font-size:${s.px(48)}px`)}${txt(p.subtext, 'simpul-label', `font-size:${s.micro}px;color:var(--simpul-muted)`)}${txt(`“${p.body}”`, 'simpul-body', `font-size:${s.body}px;background:white;border:1px solid var(--simpul-border);border-radius:16px;padding:${s.px(24)}px;font-style:italic`)}${txt(p.cta, 'simpul-label', `font-size:${s.micro}px;color:#cbd5e1;text-align:right`)}</div>`;
}

function collage(p, f, s, key) {
  return `${bg()}${logo(s,false,`left:${s.px(32)}px;top:${s.px(32)}px;height:${s.px(38)}px`)}${txt(p.tagline, 'simpul-label', `position:absolute;right:${s.px(32)}px;top:${s.px(38)}px;font-size:${s.micro}px;color:#94a3b8`)}<div style="position:absolute;left:${s.px(32)}px;right:${s.px(32)}px;top:${s.px(105)}px;bottom:${s.px(92)}px;display:grid;grid-template-columns:1.15fr .85fr;grid-template-rows:1fr 1fr;gap:${s.px(18)}px">${imageSlot(`simpul-${p.id}-main-${key}`, 'Foto 1', 'grid-row:1 / 3;width:100%;height:100%;border-radius:24px')}${imageSlot(`simpul-${p.id}-sec-${key}`, 'Foto 2', 'width:100%;height:100%;border-radius:24px')}<div class="simpul-grid" style="border-radius:24px;background-color:var(--simpul-green);display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;padding:${s.px(22)}px;color:white">${txt(p.headline, 'simpul-title inverse upper', `font-size:${s.px(30)}px`)}${txt(p.subtext, 'simpul-body', `font-size:${s.micro}px;color:rgba(255,255,255,.8)`)}</div></div>${txt(p.cta, 'simpul-chip', `position:absolute;left:50%;bottom:${s.px(28)}px;transform:translateX(-50%);padding:${s.px(14)}px ${s.px(28)}px;font-size:${s.micro}px`)}`;
}

function timeline(p, f, s, key) {
  const steps = p.body.split('\n').map((line) => line.replace(/^\d+[.)]\s*/, ''));
  return `${imageSlot(`simpul-${p.id}-${key}`, 'Werkfoto', `position:absolute;left:0;right:0;top:0;height:${Math.round(f.h*.38)}px;width:${f.w}px`)}${logo(s,false,`left:${s.pad}px;top:${s.pad}px;height:${s.px(36)}px;background:white;border-radius:14px;padding:${s.px(12)}px;box-sizing:content-box`)}<div style="position:absolute;left:0;right:0;bottom:0;height:${Math.round(f.h*.62)}px;background:var(--simpul-cloud);padding:${s.pad}px;display:flex;flex-direction:column;gap:${s.gap}px">${txt(p.tagline, 'simpul-label', `font-size:${s.micro}px`)}${txt(p.headline, 'simpul-title', `font-size:${s.px(52)}px`)}<div style="display:flex;flex-direction:column;gap:${s.px(22)}px">${steps.map((step,i)=>`<div style="display:flex;gap:${s.px(22)}px;align-items:flex-start"><span class="simpul-icon" style="width:${s.px(38)}px;height:${s.px(38)}px;border-radius:50%;background:var(--simpul-green);color:white;font-size:${s.micro}px">${i+1}</span><div class="simpul-body" data-generator-text style="font-size:${s.body}px">${esc(step)}</div></div>`).join('')}</div>${txt(p.cta, 'simpul-label', `margin-top:auto;text-align:center;font-size:${s.micro}px;color:#94a3b8;border-top:1px solid var(--simpul-border);padding-top:${s.px(20)}px`)}</div>`;
}

function comparison(p, f, s, key) {
  const tall = ['portrait', 'story'].includes(shape(f.w,f.h));
  const oldItems = p.subtext.split('\n');
  const newItems = p.body.split('\n');
  return `${bg('white')}<div style="position:absolute;left:0;right:0;top:0;height:${s.px(86)}px;background:white;border-bottom:1px solid var(--simpul-border);display:flex;align-items:center;justify-content:space-between;padding:0 ${s.pad}px">${logo(s,false,'position:static;height:'+s.px(34)+'px')}${txt(p.tagline, 'simpul-label', `font-size:${s.micro}px;background:#f1f5f9;border-radius:999px;padding:${s.px(10)}px ${s.px(18)}px;color:#94a3b8`)}</div><div style="position:absolute;left:0;right:0;top:${s.px(86)}px;bottom:${s.px(100)}px;display:flex;${tall?'flex-direction:column':'flex-direction:row'}"><div style="flex:1;position:relative;background:#64748b">${imageSlot(`simpul-${p.id}-old-${key}`, 'Oude manier', 'position:absolute;inset:0;width:100%;height:100%')}<div style="position:absolute;inset:0;background:rgba(15,23,42,.55);display:flex;align-items:center;justify-content:center;text-align:center;padding:${s.pad}px"><div><div class="simpul-icon" style="margin:0 auto ${s.gap}px;width:${s.px(62)}px;height:${s.px(62)}px;background:var(--simpul-red);color:white;border-radius:50%;font-size:${s.px(34)}px">×</div>${oldItems.map((item)=>txt(`• ${item}`, 'simpul-body', `font-size:${s.body}px;color:white;margin:${s.px(8)}px 0`)).join('')}</div></div></div><div style="flex:1;position:relative;background:#dbe5d5">${imageSlot(`simpul-${p.id}-new-${key}`, 'Simpul manier', 'position:absolute;inset:0;width:100%;height:100%')}<div style="position:absolute;inset:0;background:rgba(101,163,78,.18);display:flex;align-items:center;justify-content:center;text-align:center;padding:${s.pad}px"><div class="simpul-card" style="padding:${s.px(32)}px;max-width:90%">${newItems.map((item)=>txt(`✓ ${item}`, 'simpul-body', `font-size:${s.body}px;color:var(--simpul-slate);font-weight:800;margin:${s.px(8)}px 0`)).join('')}</div></div></div><div class="simpul-vs" style="position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);width:${s.px(70)}px;height:${s.px(70)}px;font-size:${s.micro}px">VS</div></div><div style="position:absolute;left:0;right:0;bottom:0;height:${s.px(100)}px;background:var(--simpul-slate);display:flex;flex-direction:column;align-items:center;justify-content:center;gap:${s.px(8)}px">${txt(p.headline, 'simpul-title inverse upper', `font-size:${s.px(22)}px`)}${txt(p.cta, 'simpul-label', `font-size:${s.micro}px;border-bottom:1px solid var(--simpul-green);padding-bottom:3px`)}</div>`;
}

function render(p, f, s, key) {
  if (p.type === 'review') return review(p, f, s);
  if (p.type === 'feature') return feature(p, f, s);
  if (p.type === 'stats') return stats(p, f, s);
  if (p.type === 'conversion') return conversion(p, f, s);
  if (p.type === 'knowledge') return knowledge(p, f, s);
  if (p.type === 'visual') return visual(p, f, s, key);
  if (p.type === 'team') return team(p, f, s, key);
  if (p.type === 'collage') return collage(p, f, s, key);
  if (p.type === 'timeline') return timeline(p, f, s, key);
  return comparison(p, f, s, key);
}

function html(p, key, f) {
  const s = size(f);
  return `<!doctype html><html lang="nl"><head><meta charset="utf-8"><title>Simpul · ${p.title} · ${f.label}</title><link rel="icon" href="../../assets/simpul-mark.svg"><link rel="stylesheet" href="../../styles.css"><script src="../../../../image-slot.js" defer></script></head><body><div class="stage"><div class="canvas" data-layout="${p.id}" data-format="${key}" style="width:${f.w}px;height:${f.h}px;--pad:${s.pad}px">${render(p, f, s, key)}</div></div><script src="../../../../scale.js"></script></body></html>`;
}

for (const post of posts) {
  const dir = path.join(out, post.id);
  fs.mkdirSync(dir, { recursive: true });
  for (const [key, format] of Object.entries(formats)) {
    fs.writeFileSync(path.join(dir, `${key}.html`), html(post, key, format));
  }
}

console.log(`Generated ${posts.length * Object.keys(formats).length} Simpul templates.`);
