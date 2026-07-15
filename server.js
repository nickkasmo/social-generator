import "dotenv/config";
import express from "express";
import OpenAI from "openai";
import { fileURLToPath } from "node:url";
import { dirname } from "node:path";

// A plain "." resolves against process.cwd(), which Vercel's captured-server
// runtime does not guarantee is the project root — resolve against this
// file's own location instead so static serving works the same locally and
// when deployed.
const __dirname = dirname(fileURLToPath(import.meta.url));

const app = express();
const MODEL = process.env.OPENAI_MODEL || "gpt-4.1";

app.use(express.json({ limit: "1mb" }));

// express.static() below serves the whole project root — fine for local-
// only use, but this app is now also deployed publicly (Vercel), so keep
// source/config files that aren't part of the actual client bundle from
// being served as plain text (e.g. GET /server.js, /package.json).
const PRIVATE_PATHS = /^\/(server\.js|package(-lock)?\.json|scripts\/|README\.md|\.claude\/|\.env)/i;
app.use((req, res, next) => {
  if (PRIVATE_PATHS.test(req.path)) return res.status(404).end();
  next();
});
app.use(express.static(__dirname));

app.get("/api/health", (req, res) => {
  res.json({
    ok: true,
    hasOpenAiKey: Boolean(process.env.OPENAI_API_KEY),
    model: MODEL
  });
});

app.post("/api/ai-fill", async (req, res) => {
  try {
    const { caption, brand, brandKey, format, layouts, mode, maxSlides } = req.body;

    if (!process.env.OPENAI_API_KEY) {
      return res.status(500).json({
        error: "OPENAI_API_KEY ontbreekt. Zet deze in je terminal of in een lokaal .env bestand."
      });
    }

    if (!caption || !String(caption).trim()) {
      return res.status(400).json({ error: "Caption ontbreekt." });
    }

    const carouselMode = mode === "carousel";
    const currentLayoutMode = mode === "current";
    const slideCount = Math.max(3, Math.min(5, Number(maxSlides) || 4));
    const assistantJob = carouselMode
      ? `create a coherent carousel sequence of ${slideCount} slides. Each returned candidate is one slide in the carousel.`
      : currentLayoutMode
      ? `write ready-to-use Dutch text for every text layer of the one template provided. The user already picked this exact layout — your only job is to fill it well, not to judge or replace it.`
      : `recommend up to three fitting templates from the provided template manifest, and for each template provide ready-to-use Dutch text for every listed text layer.`;
    const taskInstructions = carouselMode ? `
CAROUSEL MODE
- Create a coherent carousel sequence of ${slideCount} slides.
- Each candidate is one slide, not just one recommendation.
- Ignore the single-post "fewer is better" rule in carousel mode.
- Use a logical sequence:
  1. Hook: strongest tension or promise.
  2. Context: why this matters.
  3. Value/proof: concrete benefit, number, quote, or example if present.
  4. Action: what the reader should do next.
  5. Optional extra slide only if it genuinely improves the story.
- Slides may reuse the same layout only if it fits the sequence, but prefer variety when available.
- Add "slideTitle" for each candidate, e.g. "Hook", "Context", "Bewijs", "Actie".
- Return 3 to ${slideCount} candidates.
- Every slide must have different text. Do not repeat the same headline/body on every slide.
` : currentLayoutMode ? `
CURRENT LAYOUT MODE
- Exactly one template is provided. Do not evaluate whether it fits — the user already chose it.
- Return exactly one candidate, using that template's layout key.
- Score is not used for a decision here; set it to 90.
- Focus entirely on writing the best possible Dutch copy for this specific template's fields.
` : `
SINGLE POST MODE
- Suggest up to three fitting layouts.
- Return them ranked by fit, best match first.
- Only suggest layouts that genuinely fit the content.
- Fewer is better: if only one layout fits well, return one.
`;

    const client = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });
    const response = await client.responses.create({
      model: MODEL,
      input: `
You are the AI assistant inside a social visual editor.
The user pastes a caption or briefing. Your job is to ${assistantJob}

STEP 1 — Analyze the caption
Extract:
- The core tension or central contrast.
- The sharpest message: the single most important takeaway.
- The tone: informative, provocative, educational, personal, promotional.
- Any concrete numbers, dates, prices, quotes, product names or calls to action that are explicitly present.

STEP 2 — Suggest layouts
- Pick the best fitting layouts from Beschikbare templates only.
- In single post mode: if the caption is too vague, return one suggestion using the strongest generic statement, announcement or update layout from the provided list.
- In carousel mode: if the caption is too vague, still return at least 3 slides: Hook, Context and Action.
- Never return a layout key that is not present in Beschikbare layouts.
- Give every candidate a score from 1-100 based on content fit.
${taskInstructions}

STEP 3 — Fill text layers
Write compact Dutch copy that fits every text layer in the chosen template.
Use the field list for that template. Each field has:
- id: the exact key you must fill in draft.fields
- label: what the user sees in the editor
- role: intended content role
- current: original preset text
- maxLength: preferred maximum length

For every chosen template, fill draft.fields for all provided fields unless:
- role is website: keep the current website/domain if present
- role is name/role/date and the caption does not contain that information: keep the current value
- a field is purely decorative or a rating: keep current value

Writing rules:
- Nederlands.
- Kort, direct en actief.
- Geen lange zinnen.
- Geen marketing-blabla.
- Geen uitleg in de tekstvelden.
- Liever 3 sterke woorden dan een volle zin.
- Nooit statistieken, prijzen, data of claims verzinnen die niet in de caption staan.
- Tekst moet visueel passen en snel scanbaar zijn.
- Respecteer maxLength per field zo veel mogelijk.
- Behoud hoofdletters als het veld een headline, label, badge of eyebrow is.

Field rules:
- eyebrow: maximaal 24 tekens. Bij voorkeur 2-4 keywords in uppercase, gescheiden door " · ".
- headline: maximaal 48 tekens. ALL CAPS. De scherpste versie van de kernboodschap.
- body: maximaal 95 tekens. Eén concrete belofte, nuance of hook. Herhaal de headline niet.
- cta: maximaal 24 tekens. Alleen als er een logische actie is.
- number: maximaal 18 tekens. Alleen als er een cijfer, prijs of percentage in de caption staat.
- quote: maximaal 95 tekens. Alleen als de caption een quote bevat of duidelijk testimonial is.
- tag: maximaal 18 tekens. Kort label.
- bullets: maximaal 3 bullets, elk maximaal 32 tekens.
- accent_words: 2-4 woorden uit headline die de spanning of punchline dragen. Moet een exacte substring zijn van headline, met dezelfde casing. Leeg laten als er geen sterke substring is.
- image_composition: Engelse beschrijving van een passende achtergrondscene in 3-5 zinnen. Specifiek, visueel, niet decoratief. Gebruik donkere, koele, desaturated grading. Eindig exact met: "A 65% opacity dark overlay across the entire image ensures text legibility."

Return only valid JSON. No preamble, no explanation, no markdown fences.
Important: field values must be inside draft.fields. Do not put f0, f1, f2 directly on draft.

Output schema:
{
  "candidates": [
    {
      "layout": "layout-key",
      "title": "Layout titel",
      "slideTitle": "Hook",
      "score": 86,
      "reason": "één korte Nederlandse zin waarom deze layout past",
      "draft": {
        "eyebrow": "",
        "headline": "",
        "body": "",
        "cta": "",
        "number": "",
        "quote": "",
        "tag": "",
        "bullets": ["", "", ""],
        "accent_words": "",
        "image_composition": "",
        "fields": {
          "f0": "tekst voor eerste tekstlaag",
          "f1": "tekst voor tweede tekstlaag"
        }
      }
    }
  ]
}

Caption:
${caption}

Merk:
${brand}

Merk key:
${brandKey || ""}

Formaat:
${format || ""}

Modus:
${carouselMode ? "carousel" : currentLayoutMode ? "current-layout" : "single"}

Beschikbare templates:
${JSON.stringify(layouts)}
      `
    });

    const raw = response.output_text || "";
    let parsed;

    try {
      parsed = JSON.parse(raw);
    } catch {
      return res.json({ text: raw });
    }

    res.json(parsed);
  } catch (error) {
    res.status(500).json({
      error: error.message || "OpenAI request mislukt"
    });
  }
});

const PORT = Number(process.env.PORT || 4180);
// Loopback-only by default for local dev. Vercel captures this server via
// its own server.listen() detection and routes to it internally — binding
// to 127.0.0.1 there would make it unreachable, so leave the host unset
// (listens on all interfaces) when running on Vercel.
const HOST = process.env.VERCEL ? undefined : (process.env.HOST || "127.0.0.1");

app.listen(PORT, HOST, () => {
  console.log(`Social Generator draait op http://${HOST || "0.0.0.0"}:${PORT}`);
});
