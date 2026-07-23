# Generieke Social Generator

Een centrale social generator met meerdere bedrijven naast elkaar. De tool zelf staat in de root; ieder bedrijf levert alleen een eigen brand-package aan in `brands/<bedrijf>/`.

## Structuur

```text
Social Generator Generiek/
├── index.html
├── tool.js
├── tool.css
├── image-slot.js
├── scale.js
├── vendor/
│   └── html-to-image/
└── brands/
    ├── brands.json
    ├── hittra/
    │   ├── app.config.json
    │   ├── assets/
    │   ├── fonts/
    │   ├── styles.css
    │   └── templates/
    └── divtag/
        ├── app.config.json
        ├── assets/
        ├── fonts/
        ├── styles.css
        └── templates/
```

## Starten

```bash
python3 -m http.server 4173
```

Open daarna:

```text
http://localhost:4173
```

Als poort `4173` bezet is, gebruik een vrije poort, bijvoorbeeld `python3 -m http.server 4180`.

## Nieuw Bedrijf Toevoegen

1. Maak een map:

```text
brands/nieuw-bedrijf/
```

2. Zet daarin de output van Claude Design:

```text
brands/nieuw-bedrijf/
├── app.config.json
├── assets/
│   ├── logo.svg
│   └── favicon.svg
├── fonts/
├── styles.css
└── templates/
    └── layout-key/
        ├── square.html
        ├── portrait.html
        ├── story.html
        ├── landscape.html
        ├── twitter.html
        └── banner.html
```

3. Voeg het bedrijf toe aan `brands/brands.json`:

```json
{
  "key": "nieuw-bedrijf",
  "label": "Nieuw Bedrijf",
  "config": "brands/nieuw-bedrijf/app.config.json"
}
```

4. Zet in `brands/nieuw-bedrijf/app.config.json` minimaal:

```json
{
  "brand": {
    "name": "Nieuw Bedrijf",
    "toolTitle": "Nieuw Bedrijf Social Generator",
    "logo": "brands/nieuw-bedrijf/assets/logo.svg",
    "favicon": "brands/nieuw-bedrijf/assets/favicon.svg",
    "exportPrefix": "nieuw-bedrijf"
  },
  "defaults": {
    "layout": "quote",
    "format": "square"
  },
  "templates": {
    "basePath": "brands/nieuw-bedrijf/templates",
    "layouts": [
      { "key": "quote", "title": "Quote" }
    ]
  }
}
```

## Template-Regels Voor Claude Design

Elke template is gewone HTML met een vaste canvas:

```html
<div class="canvas" data-layout="quote" data-format="square" style="width:1080px;height:1080px">
  ...
</div>
```

Gebruik deze hooks:

- Tekst: `data-generator-text`, of classes zoals `.title`, `.body`, `.eyebrow`, `.quote-text`, `.byline`, `.role`, `.tag` of `.mono`.
- Logo: `data-generator-logo`.
- Afbeeldingen: `<image-slot id="main-image" style="width:500px;height:400px" placeholder="FOTO"></image-slot>`.
- Brand CSS: laad `../../styles.css` vanuit een template.
- Brand assets: laad bijvoorbeeld `../../assets/logo.svg` vanuit een template.
- Gedeelde runtime: laad `../../../../image-slot.js` en `../../../../scale.js` vanuit een template.

Voorbeeld:

```html
<link rel="stylesheet" href="../../styles.css">
<script src="../../../../image-slot.js" defer></script>
...
<script src="../../../../scale.js"></script>
```

## Divtag

Divtag is toegevoegd vanuit de Claude Design handoff-zips. De templates zijn gegenereerd uit `social-multi-size.jsx` naar gewone HTML-bestanden voor deze generator.

Regenereren kan met:

```bash
node scripts/generate-divtag-templates.js
```

## Templates Controleren

Gebruik de template-audit om alle merken, layouts en formaten te controleren:

```bash
npm run audit:templates
```

De audit schrijft een rapport naar:

```text
reports/template-audit.md
reports/template-audit.json
```

Veilige automatische fixes, zoals expliciete metadata voor full-bleed templatefoto's:

```bash
npm run audit:templates:fix
```

Voor CI of een harde kwaliteitscheck:

```bash
npm run audit:templates:strict
```

De belangrijkste checks zijn:

- ontbrekende templatebestanden
- verkeerd canvasformaat
- tekstlagen zonder `data-generator-text`
- image-slots zonder stabiele `id`
- verwarring tussen contentfoto, template-achtergrondfoto en extra achtergrondslot
- verschillen in laag-aantallen tussen formaten
