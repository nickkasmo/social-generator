import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const fixMode = process.argv.includes('--fix');
const reportDir = path.join(root, 'reports');
const registryPath = path.join(root, 'brands', 'brands.json');

const FORMAT_KEYS = ['square', 'portrait', 'story', 'landscape', 'twitter', 'banner'];
const IMAGE_SLOT_RE = /<image-slot\b[^>]*>/gi;
const IMG_RE = /<img\b[^>]*>/gi;
const TEXT_RE = /<[^>]+\bdata-generator-text\b[^>]*>([\s\S]*?)<\/[^>]+>/gi;
const STYLE_RE = /\bstyle=(["'])([\s\S]*?)\1/i;
const ATTR_RE = /\s([:\w-]+)(?:=(["'])(.*?)\2|=([^\s"'=<>`]+))?/g;

const totals = {
  brands: 0,
  templates: 0,
  errors: 0,
  warnings: 0,
  fixes: 0,
};

const report = [];

function readJson(file) {
  return fs.readFile(file, 'utf8').then((text) => JSON.parse(text));
}

function posixPath(value) {
  return value.split(path.sep).join('/');
}

function rel(file) {
  return posixPath(path.relative(root, file));
}

function stripTags(value) {
  return String(value || '')
    .replace(/<br\s*\/?>/gi, ' ')
    .replace(/<[^>]*>/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function parseAttrs(tag) {
  const attrs = {};
  let match;
  while ((match = ATTR_RE.exec(tag))) {
    const name = match[1];
    attrs[name] = match[3] ?? match[4] ?? true;
  }
  return attrs;
}

function styleValue(attrs, property) {
  const style = attrs.style || '';
  const match = new RegExp(`${property}\\s*:\\s*([^;]+)`, 'i').exec(style);
  return match ? match[1].trim() : '';
}

function numericStyle(attrs, property) {
  const value = styleValue(attrs, property);
  const match = /^(-?\d+(?:\.\d+)?)px$/i.exec(value);
  return match ? Number(match[1]) : null;
}

function parseElements(html, regex) {
  return [...html.matchAll(regex)].map((match) => {
    const tag = match[0].includes('</') ? match[0].slice(0, match[0].indexOf('>') + 1) : match[0];
    return { tag, attrs: parseAttrs(tag), body: match[1] || '' };
  });
}

function parseTemplate(html) {
  const canvasMatch = /<div\b[^>]*class=(["'])[^"']*\bcanvas\b[^"']*\1[^>]*>/i.exec(html);
  const canvasAttrs = canvasMatch ? parseAttrs(canvasMatch[0]) : {};
  const textLayers = parseElements(html, TEXT_RE);
  const imageSlots = parseElements(html, IMAGE_SLOT_RE);
  const logos = [...html.matchAll(IMG_RE)].map((match) => ({ tag: match[0], attrs: parseAttrs(match[0]) }))
    .filter((item) => item.attrs['data-generator-logo'] !== undefined || /logo/i.test(item.attrs.src || ''));
  return { canvasAttrs, textLayers, imageSlots, logos };
}

function issue(target, severity, message, details = '') {
  target.issues.push({ severity, message, details });
  if (severity === 'error') totals.errors += 1;
  else totals.warnings += 1;
}

async function exists(file) {
  try {
    await fs.access(file);
    return true;
  } catch {
    return false;
  }
}

function resolveTemplatePath(config, layout, format) {
  const configured = layout.templates && layout.templates[format.key];
  const basePath = config.templates?.basePath || 'templates';
  return path.join(root, configured || path.join(basePath, layout.key, `${format.key}.html`));
}

function looksLikeTemplateBackground(slot, html) {
  const id = slot.attrs.id || '';
  const placeholder = `${slot.attrs.placeholder || ''} ${id}`.toLowerCase();
  const style = slot.attrs.style || '';
  if (/achtergrond|background|cover|hero|full|volledig|(^|[-_])bg($|[-_])/.test(placeholder)) return true;
  if (/position\s*:\s*absolute/i.test(style) && /inset\s*:\s*0/i.test(style)) return true;
  const tagIndex = html.indexOf(slot.tag);
  if (tagIndex >= 0) {
    const before = html.slice(Math.max(0, tagIndex - 180), tagIndex);
    if (/photo-fill|class=(["'])[^"']*\bhero\b|full-image|full-bleed/i.test(before)) return true;
  }
  return false;
}

function templateBackgroundConfidence(slot, html) {
  if (slot.attrs['data-generator-template-background-image'] !== undefined) return 'explicit';
  if (looksLikeTemplateBackground(slot, html)) return 'candidate';
  return '';
}

async function fixTemplate(html, analysis) {
  let next = html;
  for (const slot of analysis.imageSlots) {
    if (!slot.shouldMarkTemplateBackground) continue;
    if (slot.attrs['data-generator-template-background-image'] !== undefined) continue;
    const replacement = slot.tag.replace('<image-slot', '<image-slot data-generator-template-background-image="true" data-generator-background-image="true"');
    if (replacement !== slot.tag && next.includes(slot.tag)) {
      next = next.replace(slot.tag, replacement);
      totals.fixes += 1;
    }
  }
  return next;
}

function collectAssetRefs(html) {
  const refs = [];
  const patterns = [
    /\bsrc=(["'])(.*?)\1/gi,
    /\bhref=(["'])(.*?)\1/gi,
  ];
  for (const pattern of patterns) {
    for (const match of html.matchAll(pattern)) {
      const value = match[2];
      if (!value || value.startsWith('http') || value.startsWith('data:') || value.startsWith('#')) continue;
      refs.push(value.split('?')[0]);
    }
  }
  return refs;
}

async function auditTemplate(brand, config, layout, format) {
  const file = resolveTemplatePath(config, layout, format);
  const target = {
    brand: brand.label,
    brandKey: brand.key,
    layout: layout.title || layout.key,
    layoutKey: layout.key,
    format: format.label || format.key,
    formatKey: format.key,
    file: rel(file),
    status: 'ok',
    textCount: 0,
    imageCount: 0,
    logoCount: 0,
    issues: [],
  };

  if (!(await exists(file))) {
    issue(target, 'error', 'Templatebestand ontbreekt.');
    target.status = 'error';
    return target;
  }

  let html = await fs.readFile(file, 'utf8');
  const parsed = parseTemplate(html);
  const canvasW = numericStyle(parsed.canvasAttrs, 'width');
  const canvasH = numericStyle(parsed.canvasAttrs, 'height');
  target.textCount = parsed.textLayers.length;
  target.imageCount = parsed.imageSlots.length;
  target.logoCount = parsed.logos.length;
  target.imageSlots = parsed.imageSlots.map((slot) => ({
    id: slot.attrs.id || '',
    placeholder: slot.attrs.placeholder || '',
    background: slot.attrs['data-generator-background-image'] !== undefined,
    templateBackground: slot.attrs['data-generator-template-background-image'] !== undefined,
    generatedBackground: slot.attrs['data-generator-generated-background-image'] !== undefined,
    confidence: templateBackgroundConfidence(slot, html),
  }));

  if (!parsed.canvasAttrs.class) issue(target, 'error', 'Geen `.canvas` wrapper gevonden.');
  if (canvasW !== format.w || canvasH !== format.h) {
    issue(target, 'error', `Canvasformaat klopt niet: gevonden ${canvasW || '?'}x${canvasH || '?'}, verwacht ${format.w}x${format.h}.`);
  }
  if (!target.textCount) issue(target, 'warning', 'Geen aanpasbare tekstlagen gevonden.');
  if (!target.logoCount) issue(target, 'warning', 'Geen logo gevonden.');

  const textWithoutContent = parsed.textLayers.filter((layer) => !stripTags(layer.body));
  if (textWithoutContent.length) issue(target, 'warning', `${textWithoutContent.length} tekstlaag/lagen zijn leeg.`);

  const ids = parsed.imageSlots.map((slot) => slot.attrs.id).filter(Boolean);
  const duplicateIds = ids.filter((id, index) => ids.indexOf(id) !== index);
  if (parsed.imageSlots.some((slot) => !slot.attrs.id)) issue(target, 'error', 'Een image-slot heeft geen stabiele `id`.');
  if (duplicateIds.length) issue(target, 'error', `Dubbele image-slot id(s): ${[...new Set(duplicateIds)].join(', ')}.`);

  for (const slot of parsed.imageSlots) {
    slot.shouldMarkTemplateBackground = false;
    const confidence = templateBackgroundConfidence(slot, html);
    const isGenerated = slot.attrs['data-generator-generated-background-image'] !== undefined;
    const isTemplate = slot.attrs['data-generator-template-background-image'] !== undefined;
    const isBackground = slot.attrs['data-generator-background-image'] !== undefined;
    if (confidence === 'candidate' && !isGenerated) {
      slot.shouldMarkTemplateBackground = true;
      issue(target, 'warning', `Image-slot "${slot.attrs.id || slot.attrs.placeholder || 'zonder id'}" lijkt een template-achtergrondfoto maar mist expliciete metadata.`);
    }
    if (isGenerated && isTemplate) issue(target, 'error', 'Image-slot is zowel generated background als template background.');
    if (isTemplate && !isBackground) issue(target, 'warning', 'Template-achtergrondslot mist `data-generator-background-image`.');
  }

  for (const ref of collectAssetRefs(html)) {
    if (/^\.\.\/\.\.\/\.\.\/\.\.\//.test(ref)) continue;
    const resolved = path.resolve(path.dirname(file), ref);
    if (!(await exists(resolved))) issue(target, 'warning', `Asset niet gevonden: ${ref}`);
  }

  if (fixMode) {
    const fixed = await fixTemplate(html, { imageSlots: parsed.imageSlots });
    if (fixed !== html) {
      await fs.writeFile(file, fixed);
      target.fixed = true;
    }
  }

  target.status = target.issues.some((item) => item.severity === 'error') ? 'error' :
    target.issues.some((item) => item.severity === 'warning') ? 'warning' : 'ok';
  return target;
}

function summarizeLayout(results) {
  const byLayout = new Map();
  for (const item of results) {
    const key = `${item.brandKey}/${item.layoutKey}`;
    if (!byLayout.has(key)) byLayout.set(key, []);
    byLayout.get(key).push(item);
  }
  const issues = [];
  for (const [key, items] of byLayout) {
    const textCounts = new Set(items.map((item) => item.textCount));
    const imageCounts = new Set(items.map((item) => item.imageCount));
    const logoCounts = new Set(items.map((item) => item.logoCount));
    if (textCounts.size > 1) issues.push({ key, severity: 'warning', message: `Tekstlaag-count verschilt per formaat: ${[...textCounts].join(', ')}` });
    if (imageCounts.size > 1) issues.push({ key, severity: 'warning', message: `Image-slot-count verschilt per formaat: ${[...imageCounts].join(', ')}` });
    if (logoCounts.size > 1) issues.push({ key, severity: 'warning', message: `Logo-count verschilt per formaat: ${[...logoCounts].join(', ')}` });
  }
  return issues;
}

function statusIcon(status) {
  if (status === 'ok') return 'OK';
  if (status === 'warning') return 'WARN';
  return 'FAIL';
}

async function writeReports(results, layoutIssues) {
  await fs.mkdir(reportDir, { recursive: true });
  const jsonPath = path.join(reportDir, 'template-audit.json');
  const mdPath = path.join(reportDir, 'template-audit.md');
  await fs.writeFile(jsonPath, JSON.stringify({ generatedAt: new Date().toISOString(), fixMode, totals, layoutIssues, results }, null, 2));

  const lines = [];
  lines.push('# Template Audit');
  lines.push('');
  lines.push(`Generated: ${new Date().toISOString()}`);
  lines.push(`Mode: ${fixMode ? 'fix' : 'check'}`);
  lines.push('');
  lines.push(`Summary: ${totals.templates} templates, ${totals.errors} errors, ${totals.warnings} warnings, ${totals.fixes} fixes.`);
  lines.push('');
  if (layoutIssues.length) {
    lines.push('## Cross-format issues');
    lines.push('');
    for (const item of layoutIssues) lines.push(`- ${item.severity.toUpperCase()} ${item.key}: ${item.message}`);
    lines.push('');
  }
  lines.push('## Templates');
  lines.push('');
  for (const item of results) {
    lines.push(`### ${statusIcon(item.status)} ${item.brand} / ${item.layout} / ${item.format}`);
    lines.push('');
    lines.push(`File: \`${item.file}\``);
    lines.push(`Layers: ${item.textCount} text, ${item.imageCount} image, ${item.logoCount} logo`);
    if (item.fixed) lines.push('Fixed: yes');
    if (!item.issues.length) {
      lines.push('');
      lines.push('No issues.');
    } else {
      lines.push('');
      for (const issueItem of item.issues) lines.push(`- ${issueItem.severity.toUpperCase()}: ${issueItem.message}${issueItem.details ? ` ${issueItem.details}` : ''}`);
    }
    lines.push('');
  }
  await fs.writeFile(mdPath, `${lines.join('\n')}\n`);
  return { jsonPath, mdPath };
}

async function main() {
  const registry = await readJson(registryPath);
  const results = [];
  for (const brand of registry.brands || []) {
    totals.brands += 1;
    const configPath = path.join(root, brand.config);
    if (!(await exists(configPath))) {
      const target = { brand: brand.label, brandKey: brand.key, layout: '-', layoutKey: '-', format: '-', formatKey: '-', file: rel(configPath), status: 'error', textCount: 0, imageCount: 0, logoCount: 0, issues: [] };
      issue(target, 'error', 'Brand config ontbreekt.');
      results.push(target);
      continue;
    }
    const config = await readJson(configPath);
    const formats = (config.formats || []).filter((format) => FORMAT_KEYS.includes(format.key));
    for (const layout of config.templates?.layouts || []) {
      for (const format of formats) {
        totals.templates += 1;
        results.push(await auditTemplate(brand, config, layout, format));
      }
    }
  }
  const layoutIssues = summarizeLayout(results);
  for (const item of layoutIssues) {
    if (item.severity === 'error') totals.errors += 1;
    else totals.warnings += 1;
  }
  const paths = await writeReports(results, layoutIssues);
  const failed = totals.errors > 0;
  console.log(`Template audit: ${totals.templates} templates, ${totals.errors} errors, ${totals.warnings} warnings, ${totals.fixes} fixes.`);
  console.log(`Report: ${rel(paths.mdPath)}`);
  console.log(`JSON: ${rel(paths.jsonPath)}`);
  if (failed && !process.argv.includes('--no-fail')) process.exitCode = 1;
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
