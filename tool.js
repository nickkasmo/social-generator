let LAYOUTS = [
  { key: 'thought-leadership', title: 'Thought Leadership' },
  { key: 'venture-spotlight', title: 'Venture Spotlight' },
  { key: 'growth-metrics', title: 'Growth Metrics' },
  { key: 'team-culture', title: 'Team Culture' },
  { key: 'conversion', title: 'Conversion' },
  { key: 'visual-story', title: 'Visual Story' },
  { key: 'photo-collage', title: 'Photo Collage' },
  { key: 'tips-tricks', title: 'Tips & Tricks' },
  { key: 'process-timeline', title: 'Process / Timeline' },
];

let FORMATS = [
  { key: 'square', label: 'Vierkant', dims: '1080×1080', w: 1080, h: 1080 },
  { key: 'portrait', label: 'Portret', dims: '1080×1350', w: 1080, h: 1350 },
  { key: 'story', label: 'Story', dims: '1080×1920', w: 1080, h: 1920 },
  { key: 'landscape', label: 'Landscape', dims: '1200×630', w: 1200, h: 630 },
  { key: 'twitter', label: 'X / Twitter', dims: '1600×900', w: 1600, h: 900 },
  { key: 'banner', label: 'LinkedIn cover', dims: '1584×396', w: 1584, h: 396 },
];

let APP_CONFIG = {};
let BRAND_REGISTRY = {
  defaultBrand: 'default',
  brands: [{ key: 'default', label: 'Default', config: 'app.config.json' }],
};
let SYSTEM_PRESETS = {
  brand: {
    label: 'Brand',
    note: 'default',
    colors: { rust: '#A8543C', dark: '#1D1D1C', stone: '#CFCEC7', offwhite: '#F5F5F5', textSoft: '#4B5563' },
  },
};
let DOMAIN_COLORS = [];
let BRAND_COLORS = [];
const DEFAULT_COLORS = {
  rust: '#A8543C',
  dark: '#1D1D1C',
  stone: '#CFCEC7',
  offwhite: '#F5F5F5',
  textSoft: '#4B5563',
};

const state = {
  brand: 'default',
  layout: 'thought-leadership',
  format: 'square',
  fields: [],
  imageSlots: [],
  zoom: 1,
  selectedField: 0,
  selectedImageSlot: 0,
  logoScale: 100,
  logoColor: '#1D1D1C',
  logoMode: 'original',
  colors: { ...DEFAULT_COLORS },
  imageFilter: 'brand',
  imageFilterPreset: 'brand',
  imageFilterStrength: 100,
  accentWeight: 8,
  cornerStyle: 'sharp',
  backgroundColorOverride: false,
  selectedElement: { type: null, label: '' },
  carouselSlides: [],
  activeSlideIndex: 0,
};

const layoutSelect = document.getElementById('layoutSelect');
const templateGallery = document.getElementById('templateGallery');
const formatGrid = document.getElementById('formatGrid');
const textFields = document.getElementById('textFields');
const preview = document.getElementById('preview');
const previewFrame = document.getElementById('previewFrame');
const previewTitle = document.getElementById('previewTitle');
const sizePill = document.getElementById('sizePill');
const zoomPill = document.getElementById('zoomPill');
const zoomOut = document.getElementById('zoomOut');
const zoomFit = document.getElementById('zoomFit');
const zoomIn = document.getElementById('zoomIn');
const downloadPng = document.getElementById('downloadPng');
const openTemplate = document.getElementById('openTemplate');
const resetTemplate = document.getElementById('resetTemplate');
const aiControls = document.getElementById('aiControls');
const logoControls = document.getElementById('logoControls');
const colorControls = document.getElementById('colorControls');
const backgroundControls = document.getElementById('backgroundControls');
const systemControls = document.getElementById('systemControls');
const styleControls = document.getElementById('styleControls');
const imageControls = document.getElementById('imageControls');
const selectedElementControls = document.getElementById('selectedElementControls');
const carouselControls = document.getElementById('carouselControls');
const brandSelect = document.getElementById('brandSelect');
const sidebarPanel = document.querySelector('.panel');
const toast = document.getElementById('toast');
const toastMessage = document.getElementById('toastMessage');
const toastAction = document.getElementById('toastAction');

let logoSvgText = '';
let logoSupportsColor = false;
let pendingTemplateCarryover = null;
let pendingAiDraft = null;
let pendingSidebarFocus = null;
let lastPreviewTextClickAt = 0;
// True while onPreviewLoad is (re)building a template — its own setup work
// (carryover restore, design vars, background slot creation) mutates the
// canvas but must not count as a fresh user edit for undo/autosave.
let suppressDirtyTracking = false;
let DESIGN_BASELINE = {
  colors: { ...DEFAULT_COLORS },
  logoScale: 100,
  logoColor: DEFAULT_COLORS.dark,
  logoMode: 'original',
  imageFilter: 'brand',
  imageFilterPreset: 'brand',
  imageFilterStrength: 100,
  accentWeight: 8,
  cornerStyle: 'sharp',
};

const DEFAULT_TEXT_SELECTOR = '.canvas [data-generator-text], .canvas .eyebrow, .canvas .title, .canvas .body, .canvas .quote-text, .canvas .byline, .canvas .role, .canvas .tag, .canvas .mono';
const GENERIC_TEXT_SELECTOR = '.canvas h1, .canvas h2, .canvas h3, .canvas h4, .canvas h5, .canvas h6, .canvas p, .canvas div, .canvas span, .canvas a, .canvas button, .canvas li, .canvas td, .canvas th, .canvas small, .canvas strong, .canvas em, .canvas [class*="title"], .canvas [class*="text"], .canvas [class*="body"], .canvas [class*="label"], .canvas [class*="caption"], .canvas [class*="tag"], .canvas [class*="kicker"], .canvas [class*="eyebrow"], .canvas [class*="headline"], .canvas [class*="subtitle"], .canvas [class*="quote"], .canvas [class*="name"], .canvas [class*="role"], .canvas [class*="cta"], .canvas [class*="url"], .canvas [class*="stat"], .canvas [class*="price"], .canvas [class*="mono"]';
const TRANSPARENT_PIXEL = 'data:image/gif;base64,R0lGODlhAQABAAAAACw=';

function currentLayout() {
  return LAYOUTS.find((item) => item.key === state.layout);
}

function currentFormat() {
  return FORMATS.find((item) => item.key === state.format);
}

function templateUrl(exportMode = false) {
  return templateUrlFor(state.layout, state.format, exportMode);
}

function templateUrlFor(layoutKey, formatKey, exportMode = false) {
  const basePath = APP_CONFIG.templates && APP_CONFIG.templates.basePath ? APP_CONFIG.templates.basePath : 'templates';
  const layout = LAYOUTS.find((item) => item.key === layoutKey);
  const configuredTemplate = layout && layout.templates && layout.templates[formatKey];
  const url = configuredTemplate || `${basePath}/${layoutKey}/${formatKey}.html`;
  return exportMode ? `${url}?export=1` : url;
}

async function loadAppConfig() {
  await loadBrandRegistry();
  const brand = BRAND_REGISTRY.brands.find((item) => item.key === state.brand) || BRAND_REGISTRY.brands[0];
  let config = {};
  try {
    const response = await fetch(brand.config, { cache: 'no-store' });
    if (response.ok) config = await response.json();
  } catch {}
  config.brandKey = brand.key;
  config.brandConfigPath = brand.config;
  APP_CONFIG = config;

  if (config.templates && Array.isArray(config.templates.layouts) && config.templates.layouts.length) {
    LAYOUTS = config.templates.layouts;
  }
  if (Array.isArray(config.formats) && config.formats.length) {
    FORMATS = config.formats;
  }
  const design = config.designSystem || {};
  state.colors = { ...DEFAULT_COLORS, ...(design.colors || {}) };
  state.logoColor = state.colors.dark || state.logoColor;
  SYSTEM_PRESETS = design.presets || SYSTEM_PRESETS;
  DOMAIN_COLORS = design.domainColors || [];
  BRAND_COLORS = design.brandColors || Object.entries(state.colors).map(([label, color]) => ({ label, color }));
  state.layout = (config.defaults && config.defaults.layout) || (LAYOUTS[0] && LAYOUTS[0].key) || state.layout;
  state.format = (config.defaults && config.defaults.format) || (FORMATS[0] && FORMATS[0].key) || state.format;
  state.imageFilter = (design.imageFilter && design.imageFilter.default) || state.imageFilter;
  state.imageFilterPreset = state.imageFilter;
  state.imageFilterStrength = (design.imageFilter && typeof design.imageFilter.strength === 'number') ? design.imageFilter.strength : 100;
  state.accentWeight = typeof design.accentWeight === 'number' ? design.accentWeight : state.accentWeight;
  state.cornerStyle = design.cornerStyle || state.cornerStyle;
  state.backgroundColorOverride = false;
  DESIGN_BASELINE = {
    colors: { ...state.colors },
    logoScale: 100,
    logoColor: state.colors.dark || DEFAULT_COLORS.dark,
    logoMode: 'original',
    imageFilter: state.imageFilter,
    imageFilterPreset: state.imageFilter,
    imageFilterStrength: state.imageFilterStrength,
    accentWeight: state.accentWeight,
    cornerStyle: state.cornerStyle,
  };
  applyShellBrand(config.brand || {});
}

async function loadBrandRegistry() {
  try {
    const response = await fetch('brands/brands.json', { cache: 'no-store' });
    if (response.ok) {
      const registry = await response.json();
      if (Array.isArray(registry.brands) && registry.brands.length) {
        BRAND_REGISTRY = registry;
      }
    }
  } catch {}
  state.brand = state.brand === 'default'
    ? (BRAND_REGISTRY.defaultBrand || BRAND_REGISTRY.brands[0].key)
    : state.brand;
}

function applyShellBrand(brand) {
  const title = brand.toolTitle || `${brand.name || 'Generieke'} Social Generator`;
  document.title = title;
  const shellTitle = document.getElementById('shellTitle');
  const shellLogo = document.getElementById('shellLogo');
  const favicon = document.getElementById('favicon');
  if (shellTitle) shellTitle.textContent = brand.toolTitle || 'Social Generator';
  if (shellLogo && brand.logo) {
    const logoPath = brand.headerLogo || brand.logo;
    shellLogo.src = logoPath;
    shellLogo.alt = brand.name || '';
    const isSvgLogo = /\.svg(?:$|\?)/i.test(logoPath);
    shellLogo.classList.toggle('raster-logo', !isSvgLogo);
    shellLogo.classList.toggle('header-logo-original', Boolean(brand.headerLogo) || !isSvgLogo);
    shellLogo.classList.toggle('header-logo-tile', !brand.headerLogo && isSvgLogo);
  }
  if (favicon && brand.favicon) favicon.href = brand.favicon;
}

function initControls() {
  setupSidebarAccordions();
  document.querySelectorAll('.sidebar-tab').forEach((button) => {
    button.addEventListener('click', () => activateSidebarTab(button.dataset.tab));
  });
  brandSelect.innerHTML = BRAND_REGISTRY.brands.map((brand) => (
    `<option value="${brand.key}">${brand.label}</option>`
  )).join('');
  brandSelect.value = state.brand;
  brandSelect.addEventListener('change', async () => {
    // Bewaar het concept van het merk dat je verlaat vóórdat de state
    // eronderuit wordt getrokken, zodat terugwisselen je werk teruggeeft.
    try { await saveDraft(state.brand, serializeAppState()); } catch {}
    clearUndoHistory();
    pendingTemplateCarryover = null;
    state.brand = brandSelect.value;
    await loadAppConfig();
    resetCarouselSlides();
    renderTemplateControls();
    buildStaticControls();
    buildAiControls();
    await loadLogoSvg();
    const restored = await maybeRestoreDraftForCurrentBrand();
    if (!restored) loadTemplate();
  });

  renderTemplateControls();
  resetCarouselSlides();
  renderCarouselControls();

  openTemplate.addEventListener('click', () => {
    window.open(templateUrl(false), '_blank', 'noopener');
  });
  resetTemplate.addEventListener('click', resetCurrentTemplate);
  downloadPng.addEventListener('click', exportPng);
  zoomOut.addEventListener('click', () => setZoom(state.zoom / 1.15));
  zoomIn.addEventListener('click', () => setZoom(state.zoom * 1.15));
  zoomFit.addEventListener('click', () => setZoom(1));
  selectedElementControls.addEventListener('click', (event) => {
    if (!event.target.closest('#clearSelectedElement')) return;
    clearSelectedElement();
  });
  previewFrame.addEventListener('wheel', (event) => {
    if (!event.ctrlKey && !event.metaKey) return;
    event.preventDefault();
    const factor = event.deltaY > 0 ? 1 / 1.08 : 1.08;
    setZoom(state.zoom * factor);
  }, { passive: false });
  window.addEventListener('resize', () => {
    scalePreview();
    scaleTemplateThumbs();
  });
  new ResizeObserver(scalePreview).observe(previewFrame);
  document.addEventListener('keydown', (event) => {
    if (!(event.metaKey || event.ctrlKey) || event.key.toLowerCase() !== 'z') return;
    // Native undo in an actively-focused text field takes precedence over
    // the app-level undo stack.
    const active = document.activeElement;
    if (active && (active.tagName === 'TEXTAREA' || active.tagName === 'INPUT' || active.isContentEditable)) return;
    event.preventDefault();
    if (event.shiftKey) redoLast();
    else undoLast();
  });
  buildAiControls();
  buildStaticControls();
  renderSelectedElementControls();
  loadLogoSvg();
}

function setupSidebarAccordions() {
  if (!sidebarPanel || sidebarPanel.dataset.accordionsReady === 'true') return;
  sidebarPanel.dataset.accordionsReady = 'true';
  document.querySelectorAll('.panel .control-block').forEach((block) => {
    const label = block.querySelector(':scope > label');
    if (!label) return;
    // Elke tab is nu al klein genoeg (4-5 secties) dat een extra
    // ontvouw-laag binnenin alleen maar klikken toevoegt — alles staat
    // daarom altijd open; alleen de tabs zelf tonen/verbergen nog.
    const isCoreNavigation = true;
    block.classList.add('sidebar-collapsible');
    block.classList.toggle('sidebar-core', isCoreNavigation);
    block.classList.toggle('sidebar-collapsed', !isCoreNavigation);
    label.setAttribute('role', 'button');
    label.setAttribute('tabindex', '0');
    label.setAttribute('aria-expanded', String(isCoreNavigation));
  });
  sidebarPanel.addEventListener('click', (event) => {
    const label = event.target.closest('.control-block.sidebar-collapsible > label');
    if (!label || !sidebarPanel.contains(label)) return;
    toggleSidebarBlock(label.closest('.control-block'), { clearSelected: true });
  });
  sidebarPanel.addEventListener('keydown', (event) => {
    if (event.key !== 'Enter' && event.key !== ' ') return;
    const label = event.target.closest('.control-block.sidebar-collapsible > label');
    if (!label || !sidebarPanel.contains(label)) return;
    event.preventDefault();
    toggleSidebarBlock(label.closest('.control-block'), { clearSelected: true });
  });
}

function toggleSidebarBlock(block, options = {}) {
  if (!block) return;
  if (options.clearSelected && block.classList.contains('sidebar-selected')) {
    clearSelectedElement();
    return;
  }
  if (block.classList.contains('sidebar-collapsed')) openSidebarBlock(block, { closePeers: !block.classList.contains('sidebar-core') });
  else closeSidebarBlock(block);
}

function activateSidebarTab(tabKey) {
  if (!tabKey) return;
  document.querySelectorAll('.sidebar-tab').forEach((button) => {
    const active = button.dataset.tab === tabKey;
    button.classList.toggle('active', active);
    button.setAttribute('aria-selected', String(active));
  });
  document.querySelectorAll('.sidebar-tab-panel').forEach((panelEl) => {
    panelEl.classList.toggle('active', panelEl.dataset.tabPanel === tabKey);
  });
}

function openSidebarBlock(block, options = {}) {
  if (!block) return;
  if (options.closePeers !== false && !block.classList.contains('sidebar-core')) {
    document.querySelectorAll('.control-block.sidebar-collapsible:not(.sidebar-core)').forEach((item) => {
      if (item !== block) closeSidebarBlock(item);
    });
  }
  block.classList.remove('sidebar-collapsed');
  block.querySelector(':scope > label')?.setAttribute('aria-expanded', 'true');
}

function closeSidebarBlock(block) {
  if (!block || block.classList.contains('sidebar-selected')) return;
  block.classList.add('sidebar-collapsed');
  block.querySelector(':scope > label')?.setAttribute('aria-expanded', 'false');
}

function renderTemplateControls() {
  layoutSelect.innerHTML = LAYOUTS.map((layout) => (
    `<option value="${layout.key}">${layout.title}</option>`
  )).join('');
  layoutSelect.value = state.layout;
  layoutSelect.onchange = () => {
    selectLayout(layoutSelect.value);
  };

  renderTemplateGallery();

  formatGrid.innerHTML = FORMATS.map((format) => (
    `<button class="format-button" type="button" data-format="${format.key}">
      <strong>${format.label}</strong>
      <span>${format.dims}</span>
    </button>`
  )).join('');
  formatGrid.onclick = (event) => {
    const button = event.target.closest('[data-format]');
    if (!button) return;
    if (button.dataset.format === state.format) return;
    pushUndoCheckpoint();
    pendingTemplateCarryover = captureTemplateCarryover(preview.contentDocument);
    state.format = button.dataset.format;
    const slide = activeCarouselSlide();
    if (slide) {
      slide.format = state.format;
      slide.layout = state.layout;
      slide.snapshot = pendingTemplateCarryover;
    }
    renderTemplateGallery();
    renderCarouselControls();
    loadTemplate();
  };

}

function renderTemplateGallery() {
  if (!templateGallery) return;
  const format = currentFormat();
  templateGallery.innerHTML = LAYOUTS.map((layout) => {
    const active = layout.key === state.layout;
    return `<div class="template-card${active ? ' active' : ''}" role="button" tabindex="0" data-template-layout="${layout.key}" aria-pressed="${active ? 'true' : 'false'}">
      <div class="template-thumb" style="aspect-ratio:${format.w}/${format.h}">
        <iframe src="${templateUrlFor(layout.key, state.format, true)}" title="${escapeHtml(layout.title)} preview" loading="lazy" tabindex="-1" aria-hidden="true" style="width:${format.w}px;height:${format.h}px"></iframe>
      </div>
      <div class="template-card-meta">
        <strong>${escapeHtml(layout.title)}</strong>
        <span>${escapeHtml(templateKind(layout))}</span>
      </div>
    </div>`;
  }).join('');
  templateGallery.onclick = (event) => {
    const card = event.target.closest('[data-template-layout]');
    if (!card) return;
    selectLayout(card.dataset.templateLayout);
  };
  templateGallery.onkeydown = (event) => {
    if (event.key !== 'Enter' && event.key !== ' ') return;
    const card = event.target.closest('[data-template-layout]');
    if (!card) return;
    event.preventDefault();
    selectLayout(card.dataset.templateLayout);
  };
  window.requestAnimationFrame(scaleTemplateThumbs);
}

function scaleTemplateThumbs() {
  if (!templateGallery) return;
  const format = currentFormat();
  templateGallery.querySelectorAll('.template-thumb').forEach((thumb) => {
    const iframe = thumb.querySelector('iframe');
    if (!iframe) return;
    const rect = thumb.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    const scale = Math.min(rect.width / format.w, rect.height / format.h);
    iframe.style.width = `${format.w}px`;
    iframe.style.height = `${format.h}px`;
    iframe.style.transform = `scale(${Math.max(0.01, scale)})`;
  });
}

function templateKind(layout) {
  const value = `${layout.key} ${layout.title}`.toLowerCase();
  if (/quote|testimonial|review|visie/.test(value)) return 'Quote';
  if (/foto|photo|visual|image|collage|beeld/.test(value)) return 'Foto';
  if (/vacature|recruit|job|werken/.test(value)) return 'Vacature';
  if (/stat|metric|cijfer|prijs|data|growth/.test(value)) return 'Statistiek';
  if (/event|webinar|uitnodiging|announcement|aankondiging/.test(value)) return 'Event';
  if (/tip|process|timeline|stappen|workflow/.test(value)) return 'Uitleg';
  if (/conversion|sales|aanbieding|actie|module|feature/.test(value)) return 'Actie';
  return 'Template';
}

function selectLayout(layoutKey, options = {}) {
  if (!LAYOUTS.some((layout) => layout.key === layoutKey)) return;
  if (layoutKey === state.layout) {
    updateTemplateGalleryActive();
    return;
  }
  pushUndoCheckpoint();
  if (options.carryover) pendingTemplateCarryover = captureTemplateCarryover(preview.contentDocument);
  else pendingTemplateCarryover = null;
  state.layout = layoutKey;
  const slide = activeCarouselSlide();
  if (slide) {
    slide.layout = state.layout;
    slide.format = state.format;
    slide.snapshot = pendingTemplateCarryover;
  }
  layoutSelect.value = state.layout;
  updateTemplateGalleryActive();
  renderCarouselControls();
  loadTemplate();
}

function updateTemplateGalleryActive() {
  if (!templateGallery) return;
  templateGallery.querySelectorAll('[data-template-layout]').forEach((card) => {
    const active = card.dataset.templateLayout === state.layout;
    card.classList.toggle('active', active);
    card.setAttribute('aria-pressed', active ? 'true' : 'false');
  });
}

function resetCarouselSlides() {
  state.carouselSlides = [createCarouselSlide(1, state.layout, state.format, null)];
  state.activeSlideIndex = 0;
  renderCarouselControls();
}

function createCarouselSlide(number, layout = state.layout, format = state.format, snapshot = null, draft = null) {
  return {
    id: `${Date.now()}-${Math.random().toString(16).slice(2)}`,
    title: `Slide ${number}`,
    layout,
    format,
    snapshot,
    draft,
  };
}

function activeCarouselSlide() {
  return state.carouselSlides[state.activeSlideIndex] || null;
}

function saveActiveCarouselSlide() {
  const slide = activeCarouselSlide();
  if (!slide) return;
  slide.layout = state.layout;
  slide.format = state.format;
  slide.snapshot = captureTemplateCarryover(preview.contentDocument);
}

function renderCarouselControls() {
  if (!carouselControls) return;
  if (!state.carouselSlides.length) resetCarouselSlides();
  carouselControls.innerHTML = `
    <div class="carousel-summary">
      <strong>Slide ${state.activeSlideIndex + 1} van ${state.carouselSlides.length}</strong>
      <span>${escapeHtml(currentLayout().title)} · ${escapeHtml(currentFormat().label)}</span>
    </div>
    <div class="carousel-slide-list">
      ${state.carouselSlides.map((slide, index) => `<button class="carousel-slide-button${index === state.activeSlideIndex ? ' active' : ''}" type="button" data-carousel-slide="${index}">
        <strong>${index + 1}</strong>
        <span>${escapeHtml(slide.title)}</span>
      </button>`).join('')}
    </div>
    <div class="carousel-actions">
      <button class="primary-action" type="button" id="addCarouselSlide">Nieuwe slide</button>
      <button class="reset-button" type="button" id="duplicateCarouselSlide">Dupliceer</button>
      <button class="reset-button" type="button" id="deleteCarouselSlide" ${state.carouselSlides.length <= 1 ? 'disabled' : ''}>Verwijder</button>
    </div>
    <p class="carousel-note">Elke slide bewaart eigen tekst en afbeeldingen. Merkkleuren en globale stijl blijven gedeeld.</p>
  `;
  carouselControls.querySelectorAll('[data-carousel-slide]').forEach((button) => {
    button.addEventListener('click', () => switchCarouselSlide(Number(button.dataset.carouselSlide)));
  });
  carouselControls.querySelector('#addCarouselSlide').addEventListener('click', addCarouselSlide);
  carouselControls.querySelector('#duplicateCarouselSlide').addEventListener('click', duplicateCarouselSlide);
  carouselControls.querySelector('#deleteCarouselSlide').addEventListener('click', deleteCarouselSlide);
}

function switchCarouselSlide(index) {
  if (index === state.activeSlideIndex || !state.carouselSlides[index]) return;
  pushUndoCheckpoint();
  saveActiveCarouselSlide();
  state.activeSlideIndex = index;
  const slide = activeCarouselSlide();
  state.layout = slide.layout;
  state.format = slide.format;
  pendingTemplateCarryover = slide.snapshot;
  pendingAiDraft = slide.snapshot ? null : slide.draft;
  pendingSidebarFocus = carouselControls;
  layoutSelect.value = state.layout;
  renderTemplateGallery();
  renderCarouselControls();
  loadTemplate();
}

function addCarouselSlide() {
  pushUndoCheckpoint();
  saveActiveCarouselSlide();
  const source = activeCarouselSlide();
  const slide = createCarouselSlide(state.carouselSlides.length + 1, source.layout, source.format, null);
  state.carouselSlides.push(slide);
  state.activeSlideIndex = state.carouselSlides.length - 1;
  state.layout = slide.layout;
  state.format = slide.format;
  pendingTemplateCarryover = null;
  pendingAiDraft = null;
  layoutSelect.value = state.layout;
  renderTemplateGallery();
  renderCarouselControls();
  loadTemplate();
}

function duplicateCarouselSlide() {
  pushUndoCheckpoint();
  saveActiveCarouselSlide();
  const source = activeCarouselSlide();
  const slide = createCarouselSlide(state.carouselSlides.length + 1, source.layout, source.format, cloneSnapshot(source.snapshot));
  state.carouselSlides.splice(state.activeSlideIndex + 1, 0, slide);
  state.activeSlideIndex += 1;
  state.layout = slide.layout;
  state.format = slide.format;
  pendingTemplateCarryover = slide.snapshot;
  pendingAiDraft = slide.snapshot ? null : slide.draft;
  layoutSelect.value = state.layout;
  renderTemplateGallery();
  renderCarouselControls();
  loadTemplate();
}

function deleteCarouselSlide() {
  if (state.carouselSlides.length <= 1) return;
  pushUndoCheckpoint();
  state.carouselSlides.splice(state.activeSlideIndex, 1);
  state.activeSlideIndex = Math.max(0, Math.min(state.activeSlideIndex, state.carouselSlides.length - 1));
  const slide = activeCarouselSlide();
  state.layout = slide.layout;
  state.format = slide.format;
  pendingTemplateCarryover = slide.snapshot;
  pendingAiDraft = slide.snapshot ? null : slide.draft;
  layoutSelect.value = state.layout;
  renderTemplateGallery();
  renderCarouselControls();
  loadTemplate();
  scheduleAutosave();
  showToast('Slide verwijderd', { onAction: undoLast });
}

function cloneSnapshot(snapshot) {
  return snapshot ? JSON.parse(JSON.stringify(snapshot)) : null;
}

// ── Volledige app-state: serialiseren / herstellen ──────────────────────────
// Hergebruikt hetzelfde JSON-serialiseerbare snapshotformaat dat carouselslides
// al gebruiken (zie captureTemplateCarryover) — undo, redo en autosave delen
// daarom allemaal deze ene representatie. Bewust geen `brand`: een merkwissel
// herlaadt de hele config/registry en is fundamenteel iets anders dan een
// undo-stap (zie clearUndoHistory in de brandSelect-handler).
function serializeAppState() {
  saveActiveCarouselSlide();
  return {
    layout: state.layout,
    format: state.format,
    colors: { ...state.colors },
    logoScale: state.logoScale,
    logoColor: state.logoColor,
    logoMode: state.logoMode,
    imageFilter: state.imageFilter,
    imageFilterPreset: state.imageFilterPreset,
    imageFilterStrength: state.imageFilterStrength,
    accentWeight: state.accentWeight,
    cornerStyle: state.cornerStyle,
    backgroundColorOverride: state.backgroundColorOverride,
    carouselSlides: cloneSnapshot(state.carouselSlides),
    activeSlideIndex: state.activeSlideIndex,
  };
}

function restoreAppState(saved) {
  if (!saved) return;
  state.colors = { ...saved.colors };
  state.logoScale = saved.logoScale;
  state.logoColor = saved.logoColor;
  state.logoMode = saved.logoMode;
  state.imageFilter = saved.imageFilter;
  state.imageFilterPreset = saved.imageFilterPreset;
  state.imageFilterStrength = saved.imageFilterStrength;
  state.accentWeight = saved.accentWeight;
  state.cornerStyle = saved.cornerStyle;
  state.backgroundColorOverride = saved.backgroundColorOverride;
  state.carouselSlides = cloneSnapshot(saved.carouselSlides) || [];
  state.activeSlideIndex = Math.max(0, Math.min(saved.activeSlideIndex || 0, state.carouselSlides.length - 1));
  if (!state.carouselSlides.length) resetCarouselSlides();
  const slide = activeCarouselSlide();
  state.layout = slide.layout;
  state.format = slide.format;
  pendingTemplateCarryover = slide.snapshot;
  pendingAiDraft = slide.snapshot ? null : slide.draft;
  layoutSelect.value = state.layout;
  renderTemplateGallery();
  renderCarouselControls();
  buildStaticControls();
  loadTemplate();
}

// ── Undo/redo ────────────────────────────────────────────────────────────
// In-memory, niet gepersisteerd. Een merkwissel legt de stacks altijd plat
// (clearUndoHistory), dus undo blijft altijd binnen hetzelfde merk.
const undoStack = [];
const redoStack = [];
const MAX_UNDO = 12;
let undoBurstActive = false;
let undoBurstTimer = null;
// Snapshot van de laatst "vaststaande" (niet-mid-edit) status. Nodig omdat
// markDirty() via een MutationObserver loopt, die pas ná de DOM-mutatie
// vuurt — serializeAppState() op dat moment zou dus al de nieuwe waarde
// bevatten, niet de oude. lastSettledState houdt de waarde van vóór de
// huidige burst apart bij; wordt vernieuwd zodra een burst tot rust komt
// én aan het eind van elke template-load (onPreviewLoad).
let lastSettledState = null;

function pushUndoCheckpoint() {
  const snap = serializeAppState();
  undoStack.push(snap);
  if (undoStack.length > MAX_UNDO) undoStack.shift();
  redoStack.length = 0;
}

// Gedebounced checkpoint voor doorlopende edits (typen, sliders): één
// undo-stap per "burst" van wijzigingen in plaats van één per toetsaanslag.
function markDirty() {
  if (suppressDirtyTracking) return;
  if (!undoBurstActive) {
    if (lastSettledState) {
      undoStack.push(lastSettledState);
      if (undoStack.length > MAX_UNDO) undoStack.shift();
      redoStack.length = 0;
    }
    undoBurstActive = true;
  }
  clearTimeout(undoBurstTimer);
  undoBurstTimer = setTimeout(() => {
    undoBurstActive = false;
    lastSettledState = serializeAppState();
    scheduleAutosave();
  }, 800);
}

function undoLast() {
  if (!undoStack.length) return;
  redoStack.push(serializeAppState());
  restoreAppState(undoStack.pop());
  hideToast();
}

function redoLast() {
  if (!redoStack.length) return;
  undoStack.push(serializeAppState());
  restoreAppState(redoStack.pop());
  hideToast();
}

function clearUndoHistory() {
  undoStack.length = 0;
  redoStack.length = 0;
  undoBurstActive = false;
  lastSettledState = null;
  clearTimeout(undoBurstTimer);
}

// ── Toast ────────────────────────────────────────────────────────────────
// Niets blokkeert: destructieve acties gebeuren meteen, de toast is alleen
// de "nee toch niet"-uitweg (roept undoLast aan).
let toastHideTimer = null;
function showToast(message, options = {}) {
  if (!toast) return;
  toastMessage.textContent = message;
  toastAction.textContent = options.actionLabel || 'Ongedaan maken';
  toastAction.style.display = options.onAction ? '' : 'none';
  toastAction.onclick = () => {
    hideToast();
    if (options.onAction) options.onAction();
  };
  toast.hidden = false;
  clearTimeout(toastHideTimer);
  toastHideTimer = setTimeout(hideToast, 6000);
}

function hideToast() {
  if (!toast) return;
  toast.hidden = true;
  clearTimeout(toastHideTimer);
}

// ── Autosave (IndexedDB) ─────────────────────────────────────────────────
// Eén concept per merk, inclusief geüploade foto's (data:-URLs in de
// carouselslide-snapshots) — localStorage's ~5-10MB quota is te krap zodra
// er meerdere foto's in spelen; IndexedDB heeft dat probleem niet en kan het
// al JSON-serialiseerbare state-object rechtstreeks bewaren.
const DRAFTS_DB_NAME = 'social-generator-drafts';
const DRAFTS_STORE = 'drafts';
let draftsDbPromise = null;

function openDraftsDB() {
  if (draftsDbPromise) return draftsDbPromise;
  draftsDbPromise = new Promise((resolve, reject) => {
    if (!window.indexedDB) { reject(new Error('IndexedDB unavailable')); return; }
    const request = indexedDB.open(DRAFTS_DB_NAME, 1);
    request.onupgradeneeded = () => {
      if (!request.result.objectStoreNames.contains(DRAFTS_STORE)) {
        request.result.createObjectStore(DRAFTS_STORE, { keyPath: 'brandKey' });
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error || new Error('IndexedDB open failed'));
  });
  return draftsDbPromise;
}

async function saveDraft(brandKey, data) {
  const db = await openDraftsDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(DRAFTS_STORE, 'readwrite');
    tx.objectStore(DRAFTS_STORE).put({ brandKey, data, savedAt: Date.now() });
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

async function loadDraft(brandKey) {
  const db = await openDraftsDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(DRAFTS_STORE, 'readonly');
    const request = tx.objectStore(DRAFTS_STORE).get(brandKey);
    request.onsuccess = () => resolve(request.result ? request.result.data : null);
    request.onerror = () => reject(request.error);
  });
}

async function deleteDraft(brandKey) {
  const db = await openDraftsDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(DRAFTS_STORE, 'readwrite');
    tx.objectStore(DRAFTS_STORE).delete(brandKey);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

// Alle aanroepers zijn defensief (.catch(() => {})) zodat een omgeving zonder
// IndexedDB (privémodus, quota) stil terugvalt op "geen autosave" in plaats
// van de app te breken.
function scheduleAutosave() {
  saveDraft(state.brand, serializeAppState()).catch(() => {});
}

// Herstelt (indien aanwezig) het opgeslagen concept van het huidige merk.
// Niets blokkeert: herstel gebeurt meteen, de toast is alleen de
// "nee toch niet, begin opnieuw"-uitweg. Retourneert of er iets hersteld is,
// zodat de aanroeper weet of hij zelf nog loadTemplate() moet doen.
async function maybeRestoreDraftForCurrentBrand() {
  let saved = null;
  try { saved = await loadDraft(state.brand); } catch {}
  if (!saved) return false;
  restoreAppState(saved);
  showToast('Sessie hersteld', {
    actionLabel: 'Begin opnieuw',
    onAction: () => {
      deleteDraft(state.brand).catch(() => {});
      clearUndoHistory();
      resetCarouselSlides();
      resetCurrentTemplate();
    },
  });
  return true;
}

function resetCurrentTemplate() {
  pushUndoCheckpoint();
  pendingTemplateCarryover = null;
  const slide = activeCarouselSlide();
  if (slide) slide.snapshot = null;
  state.colors = { ...DESIGN_BASELINE.colors };
  state.logoScale = DESIGN_BASELINE.logoScale;
  state.logoColor = DESIGN_BASELINE.logoColor;
  state.logoMode = DESIGN_BASELINE.logoMode;
  state.imageFilter = DESIGN_BASELINE.imageFilter;
  state.imageFilterPreset = DESIGN_BASELINE.imageFilterPreset;
  state.imageFilterStrength = DESIGN_BASELINE.imageFilterStrength;
  state.accentWeight = DESIGN_BASELINE.accentWeight;
  state.cornerStyle = DESIGN_BASELINE.cornerStyle;
  state.backgroundColorOverride = false;
  buildStaticControls();
  loadTemplate();
  scheduleAutosave();
  showToast('Template gereset', { onAction: undoLast });
}

function loadTemplate() {
  const format = currentFormat();
  state.zoom = 1;
  const carouselLabel = state.carouselSlides.length > 1 ? ` · Slide ${state.activeSlideIndex + 1}/${state.carouselSlides.length}` : '';
  previewTitle.textContent = `${currentLayout().title} · ${format.label}${carouselLabel}`;
  sizePill.textContent = format.dims;
  syncAiCurrentLayoutButton();
  document.querySelectorAll('.format-button').forEach((button) => {
    button.classList.toggle('active', button.dataset.format === state.format);
  });
  updateTemplateGalleryActive();
  preview.width = format.w;
  preview.height = format.h;
  // A prior loadTemplate() call may still have its once-listener pending if
  // its navigation got superseded before firing 'load' — drop it first so a
  // fast double-switch can't leave two listeners stacked on the next load.
  preview.removeEventListener('load', onPreviewLoad);
  preview.addEventListener('load', onPreviewLoad, { once: true });
  preview.src = templateUrl(true);
  scalePreview();
}

function scalePreview() {
  const format = currentFormat();
  const box = previewFrame.getBoundingClientRect();
  const pad = 48;
  if (!box.width || !box.height) return;
  const fitScale = Math.min(
    (box.width - pad) / format.w,
    (box.height - pad) / format.h,
    1
  );
  const scale = fitScale * state.zoom;
  const scaledWidth = format.w * scale;
  const scaledHeight = format.h * scale;
  preview.style.width = `${format.w}px`;
  preview.style.height = `${format.h}px`;
  preview.style.left = `${(box.width - scaledWidth) / 2}px`;
  preview.style.top = `${(box.height - scaledHeight) / 2}px`;
  preview.style.transform = `scale(${Math.max(0.05, scale)})`;
  if (zoomPill) zoomPill.textContent = `${Math.round(state.zoom * 100)}%`;
}

function setZoom(value) {
  state.zoom = Math.max(0.2, Math.min(4, value));
  scalePreview();
}

async function onPreviewLoad() {
  const doc = preview.contentDocument;
  if (!doc) return;
  suppressDirtyTracking = true;
  try {
    const draftToApply = pendingAiDraft;
    const hasPendingAiDraft = Boolean(draftToApply);
    await ensureImageSlotRuntime(doc);
    ensureBackgroundImageSlot(doc);
    tagTemplateBackgroundImageSlots(doc);
    makeTemplateEditable(doc);
    applyDesignControls(doc);
    applyTemplateCarryover(doc, pendingTemplateCarryover);
    pendingTemplateCarryover = null;
    buildTextFields(doc);
    if (pendingAiDraft) {
      applyAiDraftToCurrentTemplate(pendingAiDraft);
      pendingAiDraft = null;
      const slide = activeCarouselSlide();
      if (slide && slide.draft === draftToApply) {
        slide.snapshot = captureTemplateCarryover(doc);
        slide.draft = null;
      }
    }
    buildImageControls();
    if (!hasPendingAiDraft) clearSelectedElement();
    scalePreview();
    if (pendingSidebarFocus) {
      const focusTarget = pendingSidebarFocus;
      pendingSidebarFocus = null;
      window.setTimeout(() => scrollSidebarControl(focusTarget), 0);
    }
  } finally {
    // MutationObserver-callbacks voor mutaties die tijdens dit blok gebeurden
    // (bv. applyTemplateCarryover, buildTextFields) zijn al gequeued als
    // microtask maar vuren pas ná deze synchrone functie — queueMicrotask
    // hier zorgt dat de reset ERNA loopt, zodat die callback nog steeds
    // suppressDirtyTracking===true ziet in plaats van een vals-positieve
    // undo-checkpoint te pushen.
    queueMicrotask(() => {
      suppressDirtyTracking = false;
      lastSettledState = serializeAppState();
    });
  }
}

function captureTemplateCarryover(doc) {
  if (!doc) return null;
  const format = currentFormat();
  return {
    format: state.format,
    layout: state.layout,
    width: format && format.w,
    height: format && format.h,
    text: findEditableTextNodes(doc).map((element, index) => ({
      index,
      key: textCarryKey(element, index),
      label: textElementLabel(element, index),
      originalText: element.dataset.generatorOriginalText || '',
      text: element.textContent,
      visible: element.dataset.generatorVisible !== 'false',
      color: textElementColor(element),
      styles: serializableInlineStyleOverrides(element),
      moveX: Number(element.dataset.generatorMoveX || 0),
      moveY: Number(element.dataset.generatorMoveY || 0),
    })),
    images: [...doc.querySelectorAll('.canvas image-slot')].map((slot, index) => {
      const stored = imageSlotValue(slot);
      const view = slot.getView ? slot.getView() : { s: 1, x: 0, y: 0 };
      const background = slot.hasAttribute('data-generator-background-image');
      return {
        index,
        foregroundIndex: background ? null : [...doc.querySelectorAll('.canvas image-slot:not([data-generator-background-image])')].indexOf(slot),
        key: imageSlotCarryKey(slot, index),
        placeholder: slot.getAttribute('placeholder') || '',
        background,
        templateBackground: slot.hasAttribute('data-generator-template-background-image'),
        generatedBackground: slot.hasAttribute('data-generator-generated-background-image'),
        opacity: backgroundImageOpacity(slot),
        src: stored && stored.u && /^data:image\//i.test(stored.u) ? stored.u : '',
        view: stored || view,
        filter: slot.style.filter || '',
      };
    }).filter((item) => item.src),
    logos: [...doc.querySelectorAll(logoSelector())].map((logo, index) => ({
      index,
      visible: logo.dataset.generatorLogoVisible !== 'false',
    })),
  };
}

function applyTemplateCarryover(doc, snapshot) {
  if (!doc || !snapshot) return;
  const scale = carryoverScale(snapshot);
  const sameLayoutFormatSwitch = snapshot.layout === state.layout && snapshot.format && snapshot.format !== state.format;
  const textElements = findEditableTextNodes(doc);
  const usedTextElements = new Set();
  (snapshot.text || []).forEach((item, index) => {
    const element = findCarryoverTextElement(textElements, item, usedTextElements, index);
    if (!element) return;
    usedTextElements.add(element);
    const shouldApplyText = carryoverTextWasEdited(element, item);
    if (shouldApplyText) setEditableTextValue(element, item.text || '');
    applySerializedInlineStyles(element, item.styles || []);
    if (sameLayoutFormatSwitch && item.color) element.style.color = item.color;
    element.dataset.generatorMoveX = String(scaleMoveValue(item.moveX || 0, scale.x));
    element.dataset.generatorMoveY = String(scaleMoveValue(item.moveY || 0, scale.y));
    applyTextMove(element);
    setTextVisibility(element, item.visible !== false);
  });

  const slots = [...doc.querySelectorAll('.canvas image-slot')];
  const used = new Set();
  (snapshot.images || []).forEach((item) => {
    const slot = findCarryoverImageSlot(slots, item, used);
    if (!slot || !item.src) return;
    used.add(slot);
    const value = {
      u: item.src,
      s: item.view && Number.isFinite(item.view.s) ? item.view.s : 1,
      x: item.view && Number.isFinite(item.view.x) ? item.view.x : 0,
      y: item.view && Number.isFinite(item.view.y) ? item.view.y : 0,
    };
    if (slot.setImageValue) {
      slot.setImageValue(value);
    } else {
      slot.setAttribute('src', item.src);
      if (slot.setView) slot.setView(value);
    }
    if (item.background) setBackgroundImageOpacity(slot, item.opacity);
    if (item.filter) slot.style.filter = item.filter;
  });

  const logos = [...doc.querySelectorAll(logoSelector())];
  (snapshot.logos || []).forEach((item) => {
    const logo = logos[item.index];
    if (logo) setLogoVisibility(logo, item.visible !== false);
  });
}

function carryoverScale(snapshot) {
  const target = currentFormat();
  if (!target) return { x: 1, y: 1 };
  const sourceW = Number(snapshot && snapshot.width) || target.w;
  const sourceH = Number(snapshot && snapshot.height) || target.h;
  const x = sourceW ? target.w / sourceW : 1;
  const y = sourceH ? target.h / sourceH : 1;
  return { x, y };
}

function scaleMoveValue(value, factor) {
  return clampMove((Number(value) || 0) * (Number.isFinite(factor) ? factor : 1));
}

function imageSlotValue(slot) {
  if (!slot) return null;
  if (typeof slot.getImageValue === 'function') return slot.getImageValue();
  const view = slot.getView ? slot.getView() : { s: 1, x: 0, y: 0 };
  const userUrl = slot._userUrl || (slot._local && slot._local.u);
  if (userUrl && /^data:image\//i.test(userUrl)) return { u: userUrl, ...view };
  const image = slot.shadowRoot && slot.shadowRoot.querySelector('.frame img');
  const src = image && image.getAttribute('src');
  return src && /^data:image\//i.test(src) ? { u: src, ...view } : null;
}

function serializableInlineStyleOverrides(element) {
  const originalStyles = inlineStyleMap(element.dataset.generatorOriginalStyle || '');
  return Array.from(element.style).filter((property) => (
    property !== 'display' &&
    property !== 'transform' &&
    property !== 'white-space' &&
    (property !== 'font-size' || element.dataset.generatorUserFontSize === 'true')
  )).map((property) => ({
    property,
    value: element.style.getPropertyValue(property),
    priority: element.style.getPropertyPriority(property),
  })).filter((item) => {
    const original = originalStyles.get(item.property);
    return !original ||
      original.value !== item.value ||
      original.priority !== item.priority;
  });
}

function inlineStyleMap(styleText) {
  const map = new Map();
  const holder = document.createElement('div');
  holder.setAttribute('style', styleText || '');
  Array.from(holder.style).forEach((property) => {
    map.set(property, {
      value: holder.style.getPropertyValue(property),
      priority: holder.style.getPropertyPriority(property),
    });
  });
  return map;
}

function applySerializedInlineStyles(element, styles) {
  styles.forEach((item) => {
    if (!item.property) return;
    element.style.setProperty(item.property, item.value || '', item.priority || '');
  });
}

function carryoverTextWasEdited(element, item) {
  const text = cleanEditableText(item && item.text);
  const previousOriginal = cleanEditableText(item && item.originalText);
  const elementOriginal = cleanEditableText(element.dataset.generatorOriginalText || element.textContent);
  if (!text) return false;
  if (previousOriginal && text === previousOriginal) return false;
  if (elementOriginal && text === elementOriginal) return false;
  return true;
}

function textCarryKey(element, index = 0) {
  const label = textElementLabel(element, index).toLowerCase();
  const className = String(element.className || '').trim().replace(/\s+/g, '.');
  const tag = String(element.tagName || '').toLowerCase();
  const id = element.id ? `#${element.id}` : '';
  const original = cleanEditableText(element.dataset.generatorOriginalText || element.textContent).toLowerCase();
  return `${tag}${id}.${className}::${label}::${original}`;
}

function findCarryoverTextElement(elements, item, used, fallbackIndex = 0) {
  const available = elements.filter((element) => !used.has(element));
  if (!available.length) return null;
  const byKey = available.find((element, index) => textCarryKey(element, index) === item.key);
  if (byKey) return byKey;
  const byOriginal = available.find((element) => (
    cleanEditableText(element.dataset.generatorOriginalText || element.textContent) ===
    cleanEditableText(item.originalText || '')
  ));
  if (byOriginal) return byOriginal;
  const byLabel = available.find((element, index) => (
    textElementLabel(element, index).toLowerCase() === String(item.label || '').toLowerCase()
  ));
  const sameIndex = elements[fallbackIndex];
  return byLabel || (!used.has(sameIndex) ? sameIndex : null) || available[0] || null;
}

function imageSlotCarryKey(slot, index) {
  if (slot.hasAttribute('data-generator-background-image')) return 'background';
  const placeholder = slot.getAttribute('placeholder') || '';
  return `${placeholder.trim().toLowerCase()}::${index}`;
}

function findCarryoverImageSlot(slots, item, used) {
  const isBackgroundSlot = (slot) => slot.hasAttribute('data-generator-background-image');
  let available = slots.filter((slot) => !used.has(slot));
  if (item.background) {
    let background = null;
    const placeholder = cleanEditableText(item.placeholder || '').toLowerCase();
    const looksLikeGeneratedBackground = /achtergrondafbeelding|achtergrondfoto|background image/.test(placeholder);
    const looksLikeTemplateBackground = placeholder && !looksLikeGeneratedBackground;
    if (item.templateBackground || looksLikeTemplateBackground) {
      background = available.find((slot) => slot.hasAttribute('data-generator-template-background-image'));
    } else if (item.generatedBackground || looksLikeGeneratedBackground) {
      background = available.find((slot) => slot.hasAttribute('data-generator-generated-background-image'));
    }
    background = background || available.find((slot) => {
      if (!isBackgroundSlot(slot)) return false;
      if (item.templateBackground) return !slot.hasAttribute('data-generator-generated-background-image');
      if (item.generatedBackground) return !slot.hasAttribute('data-generator-template-background-image');
      return true;
    });
    if (background) return background;
  } else {
    available = available.filter((slot) => !isBackgroundSlot(slot));
  }
  const byKey = available.find((slot, index) => imageSlotCarryKey(slot, index) === item.key);
  if (byKey) return byKey;
  const byPlaceholder = available.find((slot) => (
    (slot.getAttribute('placeholder') || '') === item.placeholder
  ));
  const fallbackIndex = item.background ? item.index : Number.isFinite(item.foregroundIndex) ? item.foregroundIndex : item.index;
  const sameIndex = available[fallbackIndex];
  return byPlaceholder || (!used.has(sameIndex) ? sameIndex : null) || available[0] || null;
}

async function ensureImageSlotRuntime(doc) {
  const win = doc.defaultView;
  if (!win || win.customElements.get('image-slot')) return;
  await new Promise((resolve) => {
    const existing = doc.querySelector('script[data-generator-image-slot-runtime]');
    if (existing) {
      existing.addEventListener('load', resolve, { once: true });
      existing.addEventListener('error', resolve, { once: true });
      return;
    }
    const script = doc.createElement('script');
    script.dataset.generatorImageSlotRuntime = 'true';
    script.src = `${APP_CONFIG.runtimeBasePath || '../../../../'}image-slot.js?v=4`;
    script.onload = resolve;
    script.onerror = resolve;
    doc.head.appendChild(script);
  });
}

function ensureBackgroundImageSlot(doc) {
  const canvas = doc.querySelector('.canvas');
  if (!canvas || canvas.querySelector(':scope > image-slot[data-generator-background-image]')) return;

  const slot = doc.createElement('image-slot');
  slot.id = `generator-background-${state.brand}-${state.layout}-${state.format}`;
  slot.dataset.generatorBackgroundImage = 'true';
  slot.dataset.generatorGeneratedBackgroundImage = 'true';
  slot.setAttribute('placeholder', 'Achtergrondafbeelding');
  slot.setAttribute('shape', 'rect');
  slot.setAttribute('fit', 'cover');
  slot.setAttribute('style', 'position:absolute;inset:0;width:100%;height:100%;z-index:0;opacity:0;pointer-events:none;');
  canvas.prepend(slot);

  const backgroundLayers = findFullBleedVisualLayers(doc);
  backgroundLayers.forEach((layer) => {
    layer.dataset.generatorBackgroundImageBaseOpacity = layer.style.opacity || '';
  });

  const syncBackgroundVisibility = () => {
    const filled = slot.hasAttribute('data-filled');
    slot.style.opacity = filled ? String(backgroundImageOpacity(slot) / 100) : '0';
    slot.style.pointerEvents = filled ? 'auto' : 'none';
    backgroundLayers.forEach((layer) => {
      layer.style.opacity = filled ? '0' : layer.dataset.generatorBackgroundImageBaseOpacity;
      layer.style.pointerEvents = filled ? 'none' : '';
    });
  };
  const win = doc.defaultView;
  const Observer = win && win.MutationObserver;
  if (Observer && (!win.Node || slot instanceof win.Node)) {
    try {
      new Observer(syncBackgroundVisibility).observe(slot, {
        attributes: true,
        attributeFilter: ['data-filled'],
      });
    } catch {}
  }
  syncBackgroundVisibility();
}

function tagTemplateBackgroundImageSlots(doc) {
  const canvas = doc.querySelector('.canvas');
  if (!canvas) return;
  const canvasRect = canvas.getBoundingClientRect();
  if (!canvasRect.width || !canvasRect.height) return;
  [...canvas.querySelectorAll('image-slot')].forEach((slot) => {
    if (slot.hasAttribute('data-generator-background-image')) return;
    const rect = slot.getBoundingClientRect();
    const areaRatio = (rect.width * rect.height) / (canvasRect.width * canvasRect.height);
    const placeholder = cleanEditableText(slot.getAttribute('placeholder') || slot.id || '').toLowerCase();
    const looksLikeBackground = areaRatio >= 0.28 ||
      /achtergrond|background|cover|hero|full|volledig|oude manier|simpul manier|nieuwe manier/.test(placeholder);
    if (!looksLikeBackground) return;
    slot.dataset.generatorBackgroundImage = 'true';
    slot.dataset.generatorTemplateBackgroundImage = 'true';
    if (!slot.getAttribute('placeholder')) slot.setAttribute('placeholder', 'Achtergrondafbeelding');
  });
}

function findFullBleedVisualLayers(doc) {
  const canvas = doc.querySelector('.canvas');
  if (!canvas) return [];
  const canvasRect = canvas.getBoundingClientRect();
  return [...canvas.children].filter((element) => {
    if (element.matches('image-slot, img, svg')) return false;
    if (findEditableTextNodes(doc).some((textElement) => element.contains(textElement))) return false;
    const rect = element.getBoundingClientRect();
    const coversCanvas = Math.abs(rect.left - canvasRect.left) < 2 &&
      Math.abs(rect.top - canvasRect.top) < 2 &&
      Math.abs(rect.width - canvasRect.width) < 2 &&
      Math.abs(rect.height - canvasRect.height) < 2;
    if (!coversCanvas) return false;
    const computed = doc.defaultView.getComputedStyle(element);
    const hasImage = computed.backgroundImage && computed.backgroundImage !== 'none';
    const hasColor = computed.backgroundColor && !/rgba?\([^)]*,\s*0\)$|transparent/.test(computed.backgroundColor);
    return hasImage || hasColor;
  });
}

function makeTemplateEditable(doc) {
  // Guards against attaching duplicate listeners to the same live document
  // if onPreviewLoad ever runs twice for one load (e.g. a leftover pending
  // listener from a superseded navigation).
  if (doc.body.classList.contains('generator-editing')) return;
  doc.body.classList.add('generator-editing');
  const style = doc.createElement('style');
  style.textContent = `
    [data-generator-text] {
      outline: 2px solid transparent;
      outline-offset: 4px;
      cursor: text;
    }
    [data-generator-text]:hover,
    [data-generator-text]:focus {
      outline-color: rgba(168,84,60,0.7);
      background: rgba(255,255,255,0.18);
    }
    [data-generator-selected="true"] {
      outline-color: rgba(168,84,60,0.95);
    }
    image-slot {
      cursor: pointer;
      outline: 2px solid transparent;
      outline-offset: -2px;
    }
    image-slot:hover {
      outline-color: rgba(168,84,60,0.8);
    }
    image-slot[data-generator-image-selected="true"] {
      outline-color: rgba(168,84,60,0.95);
    }
    image-slot[data-generator-background-image][data-filled] {
      z-index: 0 !important;
    }
    .canvas [data-generator-element-selected="true"] {
      outline: 3px solid rgba(168,84,60,0.95) !important;
      outline-offset: 3px;
    }
    [data-generator-selection-label] {
      position: fixed;
      z-index: 2147483647;
      pointer-events: none;
      transform: translateY(calc(-100% - 8px));
      background: rgba(168,84,60,0.96);
      color: #fff;
      border-radius: 999px;
      padding: 6px 10px;
      font: 800 12px/1.1 system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
      letter-spacing: .06em;
      text-transform: uppercase;
      box-shadow: 0 8px 24px rgba(0,0,0,.18);
      white-space: nowrap;
    }
  `;
  doc.head.appendChild(style);

  findEditableTextNodes(doc).forEach((element, index) => {
    element.dataset.generatorText = String(index);
    element.dataset.generatorVisible = element.dataset.generatorVisible || 'true';
    element.dataset.generatorOriginalText = element.dataset.generatorOriginalText || element.textContent;
    // Hoeveel regels het ORIGINELE ontwerp voor dit veld gebruikte — de
    // "safe zone" voor tekst-passend-maken. Veel templates begrenzen een
    // tekstveld alleen in breedte (max-width), niet in hoogte, dus zonder
    // dit zou langere AI-tekst bij gelijke breedte gewoon een extra regel
    // (en dus meer hoogte dan het ontwerp voorzag) kunnen krijgen zonder dat
    // fitTextToAvailableSpace dat als overflow herkent.
    element.dataset.generatorOriginalLines = element.dataset.generatorOriginalLines || String(estimatedLineCount(element));
    element.dataset.generatorOriginalStyle = element.dataset.generatorOriginalStyle || (element.getAttribute('style') || '');
    element.dataset.generatorOriginalDisplay = element.dataset.generatorOriginalDisplay || element.style.display || '';
    element.dataset.generatorBaseTransform = element.dataset.generatorBaseTransform || element.style.transform || '';
    element.dataset.generatorMoveX = element.dataset.generatorMoveX || '0';
    element.dataset.generatorMoveY = element.dataset.generatorMoveY || '0';
    // Safety net so text never visually spills past its own box, even when
    // fitTextToAvailableSpace can't shrink its way out (e.g. a container
    // whose width is set in ch/em and scales together with the font size,
    // so shrinking never changes the wrap ratio). Set as an inline style
    // rather than a stylesheet rule so it survives cloneNode() into the PNG
    // export, unlike the [data-generator-text] attribute it could otherwise
    // have been scoped to.
    element.style.overflowWrap = 'break-word';
    enableTextLineBreaks(element);
    element.contentEditable = 'true';
    element.spellcheck = false;
    element.addEventListener('input', () => syncFieldFromPreview(index, element));
    element.addEventListener('click', (event) => {
      event.stopPropagation();
      selectTextElementFromPreview(doc, element);
      selectPreviewElement(doc, element, textElementLabel(element, index, state.fields));
    });
    element.addEventListener('focus', () => {
      selectTextElementFromPreview(doc, element);
    });
  });

  state.imageSlots = [...doc.querySelectorAll('.canvas image-slot')];
  state.imageSlots.forEach((slot, index) => {
    slot.setAttribute('data-editable', '');
    slot.addEventListener('click', (event) => {
      event.stopPropagation();
      selectImageSlotFromPreview(slot);
      selectPreviewElement(doc, slot, imageSlotLabel(slot, index));
    });
  });

  doc.querySelectorAll(logoSelector()).forEach((logo, index) => {
    logo.dataset.generatorLogo = String(index);
    logo.dataset.originalSrc = logo.getAttribute('src');
    logo.dataset.originalStyle = logo.dataset.originalStyle || (logo.getAttribute('style') || '');
    logo.dataset.originalDisplay = logo.dataset.originalDisplay || logo.style.display || '';
    logo.dataset.generatorLogoVisible = logo.dataset.generatorLogoVisible || 'true';
    logo.dataset.baseWidth = String(parseFloat(logo.style.width || logo.getAttribute('width') || logo.clientWidth || logo.naturalWidth || 0));
    logo.dataset.baseHeight = String(parseFloat(logo.style.height || logo.getAttribute('height') || logo.clientHeight || logo.naturalHeight || 40));
    logo.dataset.logoScaleAxis = logo.style.width && !logo.style.height ? 'width' : 'height';
    logo.dataset.baseFilter = logo.style.filter || '';
    logo.style.cursor = 'pointer';
    logo.addEventListener('click', (event) => {
      event.stopPropagation();
      selectLogoFromPreview(doc, logo);
    });
  });

  findBackgroundLayers(doc).forEach((layer) => {
    layer.dataset.generatorBaseBackground = layer.style.background || layer.style.backgroundColor || '';
  });

  const canvas = doc.querySelector('.canvas');
  if (canvas) {
    doc.addEventListener('pointerdown', (event) => {
      handlePreviewTextInteraction(event, doc);
    }, true);
    doc.addEventListener('focusin', (event) => {
      handlePreviewTextInteraction(event, doc);
    }, true);
    doc.addEventListener('click', (event) => {
      handlePreviewTextInteraction(event, doc);
    }, true);
    canvas.addEventListener('click', (event) => routePreviewElementClick(event, doc));

    // Catches live edits (typing, image swaps, visibility toggles) for
    // undo/autosave without needing to instrument every individual handler.
    // suppressDirtyTracking (set for the duration of onPreviewLoad) filters
    // out this same observer's own setup-driven mutations (carryover
    // restore, background-slot creation) so they aren't mistaken for a
    // fresh user edit.
    const win = doc.defaultView;
    if (win && win.MutationObserver) {
      new win.MutationObserver(() => markDirty()).observe(canvas, {
        attributes: true,
        childList: true,
        characterData: true,
        subtree: true,
      });
    }
  }
}

function handlePreviewTextInteraction(event, doc) {
  const target = event.target && event.target.nodeType === 1 ? event.target : null;
  const textElement = target && target.closest('[data-generator-text]');
  if (!textElement) return null;
  const selected = selectTextElementFromPreview(doc, textElement);
  if (!selected) return null;
  event.stopPropagation();
  selectPreviewElement(doc, selected, textElementLabel(selected, state.fields.indexOf(selected), state.fields));
  return selected;
}

function selectTextElementFromPreview(doc, element) {
  if (!element) return null;
  const selected = state.fields.find((field) => (
    field === element || field.contains(element) || element.contains(field)
  ));
  if (!selected) return null;
  const index = state.fields.indexOf(selected);
  if (index < 0) return null;
  lastPreviewTextClickAt = Date.now();
  selectTextField(index, { scrollSidebar: false });
  buildStyleControls();
  setSelectedElement('text', textElementLabel(selected, index, state.fields), { scrollSidebar: true });
  return selected;
}

function routePreviewElementClick(event, doc) {
  const target = event.target && event.target.nodeType === 1 ? event.target : null;
  if (Date.now() - lastPreviewTextClickAt < 250) return;
  const active = doc.activeElement && doc.activeElement.nodeType === 1 ? doc.activeElement : null;
  if (active && active.closest('[data-generator-text]')) return;
  if (!target) return;
  const directText = target.closest('[data-generator-text]');
  if (directText) {
    const selected = selectTextElementFromPreview(doc, directText);
    if (selected) selectPreviewElement(doc, selected, textElementLabel(selected, state.fields.indexOf(selected), state.fields));
    return;
  }
  const directSlot = target.closest('image-slot');
  if (directSlot) {
    selectImageSlotFromPreview(directSlot);
    selectPreviewElement(doc, directSlot, imageSlotLabel(directSlot, state.imageSlots.indexOf(directSlot)));
    return;
  }
  const directLogo = target.closest('[data-generator-logo]');
  if (directLogo) {
    selectLogoFromPreview(doc, directLogo);
    return;
  }
  const textAtPoint = textFieldAtPoint(event.clientX, event.clientY);
  if (textAtPoint) {
    selectTextElementFromPreview(doc, textAtPoint);
    selectPreviewElement(doc, textAtPoint, textElementLabel(textAtPoint, state.fields.indexOf(textAtPoint), state.fields));
    return;
  }
  const canvas = doc.querySelector('.canvas');
  if (!canvas || !canvas.contains(target)) return;
  if (target !== canvas) {
    const containedLogo = target.querySelector('[data-generator-logo]');
    if (containedLogo) {
      selectLogoFromPreview(doc, containedLogo);
      return;
    }
    const containedSlot = target.querySelector('image-slot');
    if (containedSlot) {
      selectImageSlotFromPreview(containedSlot);
      selectPreviewElement(doc, containedSlot, imageSlotLabel(containedSlot, state.imageSlots.indexOf(containedSlot)));
      return;
    }
    const containedText = target.querySelector('[data-generator-text]');
    if (containedText) {
      const selected = selectTextElementFromPreview(doc, containedText);
      if (selected) selectPreviewElement(doc, selected, textElementLabel(selected, state.fields.indexOf(selected), state.fields));
      return;
    }
  }
  const element = target === canvas ? canvas : target.closest('.canvas > *') || target;
  const isBackground = element === canvas ||
    element.hasAttribute('data-generator-background') ||
    findFullBleedVisualLayers(doc).includes(element);
  const label = isBackground ? 'Achtergrond' : shortText(cleanEditableText(element.textContent || element.className || element.tagName)) || 'Element';
  selectPreviewElement(doc, element, label);
  setSelectedElement(isBackground ? 'background' : 'system', label, { scrollSidebar: true });
}

function textFieldAtPoint(x, y) {
  return state.fields.find((field) => {
    if (!field || field.dataset.generatorVisible === 'false') return false;
    const rects = typeof field.getClientRects === 'function' ? [...field.getClientRects()] : [];
    return rects.some((rect) => (
      x >= rect.left && x <= rect.right && y >= rect.top && y <= rect.bottom
    ));
  }) || null;
}

function selectPreviewElement(doc, element, label = '') {
  doc.querySelectorAll('[data-generator-element-selected="true"]').forEach((item) => {
    item.removeAttribute('data-generator-element-selected');
    item.removeAttribute('data-generator-element-label');
  });
  doc.querySelector('[data-generator-selection-label]')?.remove();
  if (!element) return;
  element.dataset.generatorElementSelected = 'true';
  if (!label) return;
  element.dataset.generatorElementLabel = label;
  const rect = element.getBoundingClientRect();
  const badge = doc.createElement('div');
  badge.dataset.generatorSelectionLabel = 'true';
  badge.textContent = label;
  badge.style.left = `${Math.max(8, Math.round(rect.left))}px`;
  badge.style.top = `${Math.max(28, Math.round(rect.top))}px`;
  doc.body.appendChild(badge);
}

function scrollSidebarControl(control) {
  const block = control && control.closest('.control-block');
  if (!block) return;
  // Enige plek die daadwerkelijke gebruikersintentie vertegenwoordigt
  // ("breng dit onder de aandacht" — canvas-klik, AI-resultaat,
  // carousel-focus) — vandaar hier de tab-wissel, niet in het bredere
  // openSidebarBlock (dat ook passief draait, bv. bij elke template-load).
  const tabPanel = block.closest('.sidebar-tab-panel');
  if (tabPanel) activateSidebarTab(tabPanel.dataset.tabPanel);
  document.querySelectorAll('.control-block.sidebar-target').forEach((item) => item.classList.remove('sidebar-target'));
  setSidebarSelection(control);
  openSidebarBlock(block);
  block.classList.add('sidebar-target');
  block.scrollIntoView({ block: 'start', behavior: 'smooth' });
  window.setTimeout(() => block.classList.remove('sidebar-target'), 900);
}

function setSidebarSelection(control) {
  const block = control && control.closest('.control-block');
  if (!block) return;
  document.querySelectorAll('.control-block.sidebar-selected').forEach((item) => {
    if (item !== block) {
      item.classList.remove('sidebar-selected');
      if (!item.classList.contains('sidebar-core')) closeSidebarBlock(item);
    }
  });
  block.classList.add('sidebar-selected');
}

function setSelectedElement(type, label = '', options = {}) {
  state.selectedElement = { type, label };
  renderSelectedElementControls();
  const block = selectedElementControls && selectedElementControls.closest('.control-block');
  if (!block) return;
  openSidebarBlock(block, { closePeers: false });
  setSidebarSelection(selectedElementControls);
  if (options.scrollSidebar) scrollSidebarControl(selectedElementControls);
}

function clearSelectedElement() {
  state.selectedElement = { type: null, label: '' };
  const doc = preview.contentDocument;
  if (doc) selectPreviewElement(doc, null);
  state.fields.forEach((element) => element.removeAttribute('data-generator-selected'));
  state.imageSlots.forEach((slot) => slot.removeAttribute('data-generator-image-selected'));
  textFields.querySelectorAll('[data-text-field-row].active').forEach((row) => row.classList.remove('active'));
  textFields.querySelectorAll('.text-inline-edit').forEach((details) => { details.open = false; });
  document.querySelectorAll('.control-block.sidebar-selected').forEach((block) => block.classList.remove('sidebar-selected'));
  renderSelectedElementControls();
  const block = selectedElementControls.closest('.control-block');
  if (block) openSidebarBlock(block, { closePeers: false });
}

function renderSelectedElementControls() {
  if (!selectedElementControls) return;
  const type = state.selectedElement && state.selectedElement.type;
  if (type === 'text') return renderSelectedTextControls();
  if (type === 'image') return renderSelectedImageControls();
  if (type === 'logo') return renderSelectedLogoControls();
  if (type === 'background') return renderSelectedBackgroundControls();
  if (type === 'system') return renderSelectedSystemControls();
  selectedElementControls.innerHTML = `
    <div class="selected-element-empty">
      <strong>Niets geselecteerd</strong>
      <span>Klik op tekst, logo, afbeelding of achtergrond in het ontwerp.</span>
      <button class="primary-action full" type="button" id="quickBackgroundImage">Achtergrondfoto plaatsen</button>
    </div>
  `;
  selectedElementControls.querySelector('#quickBackgroundImage').addEventListener('click', () => {
    selectBackgroundImageSlot({ choose: true, scrollSidebar: true });
  });
}

function selectedElementHeader(title, detail) {
  return `<div class="selected-element-head">
    <span>Je bewerkt</span>
    <strong>${escapeHtml(title)}</strong>
    ${detail ? `<small>${escapeHtml(detail)}</small>` : ''}
    <button class="reset-button full" type="button" id="clearSelectedElement">Niets selecteren</button>
  </div>`;
}

function selectedBrandSwatches(target) {
  return `<div class="text-color-swatches selected-swatches">
    ${BRAND_COLORS.map((item) => `<button class="text-color-swatch" type="button" data-selected-brand-color="${target}" data-color="${item.color}" title="${escapeHtml(item.label)} · ${item.color}" style="background:${item.color}"></button>`).join('')}
  </div>`;
}

function rangeWithNumber(rangeHtml, numberAttrs) {
  return `<div class="range-with-number">
    ${rangeHtml}
    <input class="manual-value-input" type="number" inputmode="numeric" ${numberAttrs}>
  </div>`;
}

function bindRangeNumberControls(container, rangeSelector, numberSelector, callback) {
  const range = container.querySelector(rangeSelector);
  const number = container.querySelector(numberSelector);
  if (!range) return;
  const min = Number(range.min);
  const max = Number(range.max);
  const step = Number(range.step) || 1;
  const normalize = (value) => {
    const numeric = Number(value);
    if (!Number.isFinite(numeric)) return Number(range.value) || 0;
    const clipped = Math.max(min, Math.min(max, numeric));
    if (step >= 1) return Math.round(clipped);
    const decimals = String(range.step || '').split('.')[1]?.length || 2;
    return Number(clipped.toFixed(decimals));
  };
  const apply = (value, options = {}) => {
    const next = normalize(value);
    range.value = String(next);
    if (number && options.syncNumber !== false) number.value = String(next);
    callback(next);
  };
  range.addEventListener('input', () => apply(range.value));
  if (number) {
    number.addEventListener('input', () => {
      if (number.value === '' || number.value === '-') return;
      apply(number.value, { syncNumber: false });
    });
    number.addEventListener('change', () => apply(number.value));
  }
}

function renderSelectedTextControls() {
  const element = selectedField();
  if (!element) {
    state.selectedElement = { type: null, label: '' };
    return renderSelectedElementControls();
  }
  const index = state.selectedField;
  const values = textStyleValues(element);
  const color = textElementColor(element);
  const visible = element.dataset.generatorVisible !== 'false';
  const label = textElementLabel(element, index, state.fields);
  selectedElementControls.innerHTML = `
    ${selectedElementHeader(label, shortText(element.textContent) || `Tekst ${index + 1}`)}
    <div class="control-row">
      <label for="selectedTextValue"><span>Tekst</span><span>${escapeHtml(label)}</span></label>
      <textarea id="selectedTextValue" class="selected-textarea">${escapeHtml(element.textContent.trim())}</textarea>
    </div>
    <label class="visibility-toggle selected-toggle" for="selectedTextVisible">
      <input id="selectedTextVisible" type="checkbox" ${visible ? 'checked' : ''}>
      <span>${visible ? 'Tekst staat aan' : 'Tekst staat uit'}</span>
    </label>
    <div class="control-row">
      <label><span>Kleur</span><span>${color}</span></label>
      ${selectedBrandSwatches('text')}
      <div class="color-input">
        <input id="selectedTextColor" type="color" value="${color}">
        <input id="selectedTextColorText" type="text" value="${color}">
      </div>
    </div>
    <details class="selected-advanced" open>
      <summary>Fijnafstelling tekst</summary>
      <div class="control-row">
        <label for="selectedTextSize"><span>Grootte</span><span id="selectedTextSizeValue">${values.size}px</span></label>
        ${rangeWithNumber(
          `<input id="selectedTextSize" type="range" min="8" max="360" step="1" value="${values.size}">`,
          `id="selectedTextSizeNumber" min="8" max="360" step="1" value="${values.size}" aria-label="Grootte in pixels"`
        )}
      </div>
      <div class="control-row">
        <label for="selectedTextLine"><span>Regelhoogte</span><span id="selectedTextLineValue">${values.lineHeight}</span></label>
        <input id="selectedTextLine" type="range" min="0.75" max="2.4" step="0.05" value="${values.lineHeight}">
      </div>
      <div class="control-row">
        <label><span>Uitlijning</span><span>tekst</span></label>
        <div class="segmented" id="selectedTextAlign">
          <button type="button" data-align="left">Links</button>
          <button type="button" data-align="center">Midden</button>
          <button type="button" data-align="right">Rechts</button>
        </div>
      </div>
      <div class="control-row">
        <label for="selectedTextMoveX"><span>Positie X</span><span id="selectedTextMoveXValue">${values.moveX}px</span></label>
        ${rangeWithNumber(
          `<input id="selectedTextMoveX" type="range" min="-600" max="600" step="1" value="${values.moveX}">`,
          `id="selectedTextMoveXNumber" min="-600" max="600" step="1" value="${values.moveX}" aria-label="Positie X in pixels"`
        )}
      </div>
      <div class="control-row">
        <label for="selectedTextMoveY"><span>Positie Y</span><span id="selectedTextMoveYValue">${values.moveY}px</span></label>
        ${rangeWithNumber(
          `<input id="selectedTextMoveY" type="range" min="-600" max="600" step="1" value="${values.moveY}">`,
          `id="selectedTextMoveYNumber" min="-600" max="600" step="1" value="${values.moveY}" aria-label="Positie Y in pixels"`
        )}
      </div>
    </details>
    <button class="reset-button full" type="button" id="selectedTextFit">Maak tekst passend</button>
    <button class="reset-button full" type="button" id="selectedTextReset">Reset tekst</button>
  `;
  selectedElementControls.querySelector('#selectedTextValue').addEventListener('input', (event) => {
    setEditableTextValue(element, event.target.value);
    syncFieldFromPreview(index, element);
    syncTextCardControls(index);
    syncSelectedStyleControls(index);
  });
  selectedElementControls.querySelector('#selectedTextVisible').addEventListener('change', (event) => {
    setTextVisibility(element, event.target.checked);
    event.target.nextElementSibling.textContent = event.target.checked ? 'Tekst staat aan' : 'Tekst staat uit';
    syncTextCardControls(index);
  });
  bindColorElements(
    selectedElementControls.querySelector('#selectedTextColor'),
    selectedElementControls.querySelector('#selectedTextColorText'),
    (value) => {
      element.style.color = value;
      syncTextCardColor(index, value);
      syncSelectedStyleColor(index, value);
    }
  );
  selectedElementControls.querySelectorAll('[data-selected-brand-color="text"]').forEach((button) => {
    button.addEventListener('click', () => setTextFieldColor(index, button.dataset.color));
  });
  bindRangeNumberControls(selectedElementControls, '#selectedTextSize', '#selectedTextSizeNumber', (value) => {
    setTextFontSize(index, value);
    selectedElementControls.querySelector('#selectedTextSizeValue').textContent = `${Math.round(value)}px`;
  });
  selectedElementControls.querySelector('#selectedTextLine').addEventListener('input', (event) => {
    setTextLineHeight(index, Number(event.target.value));
    selectedElementControls.querySelector('#selectedTextLineValue').textContent = String(event.target.value);
  });
  selectedElementControls.querySelector('#selectedTextAlign').addEventListener('click', (event) => {
    const button = event.target.closest('[data-align]');
    if (button) setTextAlign(index, button.dataset.align);
  });
  updateSegmented(selectedElementControls.querySelector('#selectedTextAlign'), values.align, 'align');
  bindRangeNumberControls(selectedElementControls, '#selectedTextMoveX', '#selectedTextMoveXNumber', (value) => {
    setTextMove(index, { x: value });
    selectedElementControls.querySelector('#selectedTextMoveXValue').textContent = `${value}px`;
  });
  bindRangeNumberControls(selectedElementControls, '#selectedTextMoveY', '#selectedTextMoveYNumber', (value) => {
    setTextMove(index, { y: value });
    selectedElementControls.querySelector('#selectedTextMoveYValue').textContent = `${value}px`;
  });
  selectedElementControls.querySelector('#selectedTextFit').addEventListener('click', () => {
    fitTextElement(index);
  });
  selectedElementControls.querySelector('#selectedTextReset').addEventListener('click', () => {
    resetTextField(index);
    setSelectedElement('text', textElementLabel(element, index, state.fields));
  });
}

function renderSelectedImageControls() {
  const slot = selectedImageSlot();
  if (!slot) {
    state.selectedElement = { type: null, label: '' };
    return renderSelectedElementControls();
  }
  syncSlotFilterState(slot);
  const view = slot.getView ? slot.getView() : { s: 1, x: 0, y: 0 };
  const placeholder = imageSlotLabel(slot, state.selectedImageSlot);
  const filled = slot.hasAttribute('data-filled');
  const isBackground = slot.hasAttribute('data-generator-background-image');
  const opacity = backgroundImageOpacity(slot);
  const chooseLabel = isBackground
    ? filled ? 'Achtergrondfoto vervangen' : 'Achtergrondfoto plaatsen'
    : filled ? 'Afbeelding vervangen' : 'Afbeelding kiezen';
  selectedElementControls.innerHTML = `
    ${selectedElementHeader(isBackground ? 'Achtergrondfoto' : placeholder, `Afbeelding ${state.selectedImageSlot + 1}`)}
    <button class="primary-action full" type="button" id="selectedChooseImage">${chooseLabel}</button>
    ${filled ? `<button class="reset-button full" type="button" id="selectedRemoveImage">${isBackground ? 'Achtergrondfoto verwijderen' : 'Afbeelding verwijderen'}</button>` : ''}
    <button class="reset-button full" type="button" id="selectedResetImage">${isBackground ? 'Reset achtergrondfoto' : 'Reset afbeelding'}</button>
    <details class="selected-advanced">
      <summary>Fijnafstelling foto</summary>
      <div class="control-row">
        <label for="selectedImageZoom"><span>Zoom foto</span><span id="selectedImageZoomValue">${Math.round(view.s * 100)}%</span></label>
        <input id="selectedImageZoom" type="range" min="100" max="500" step="1" value="${Math.round(view.s * 100)}">
      </div>
      <div class="control-row">
        <label for="selectedImagePanX"><span>Schuif X</span><span id="selectedImagePanXValue">${Math.round(view.x)}%</span></label>
        <input id="selectedImagePanX" type="range" min="-50" max="50" step="1" value="${Math.round(view.x)}">
      </div>
      <div class="control-row">
        <label for="selectedImagePanY"><span>Schuif Y</span><span id="selectedImagePanYValue">${Math.round(view.y)}%</span></label>
        <input id="selectedImagePanY" type="range" min="-50" max="50" step="1" value="${Math.round(view.y)}">
      </div>
      ${isBackground ? `<div class="control-row">
        <label for="selectedBackgroundImageOpacity"><span>Transparantie</span><span id="selectedBackgroundImageOpacityValue">${opacity}%</span></label>
        <input id="selectedBackgroundImageOpacity" type="range" min="0" max="100" step="1" value="${opacity}">
      </div>` : ''}
      <div class="control-row">
        <label><span>Filter</span><span>foto</span></label>
        <div class="segmented" id="selectedSlotFilter">
          <button type="button" data-slot-filter="brand">Brand</button>
          <button type="button" data-slot-filter="soft">Zacht</button>
          <button type="button" data-slot-filter="color">Kleur</button>
        </div>
      </div>
      <div class="control-row">
        <label for="selectedSlotFilterStrength"><span>Filtersterkte</span><span id="selectedSlotFilterStrengthValue">${state.imageFilterStrength}%</span></label>
        <input id="selectedSlotFilterStrength" type="range" min="0" max="150" step="1" value="${state.imageFilterStrength}">
      </div>
    </details>
  `;
  selectedElementControls.querySelector('#selectedChooseImage').addEventListener('click', chooseSelectedImageSlot);
  selectedElementControls.querySelector('#selectedResetImage').addEventListener('click', () => {
    resetSelectedImageSlot();
    setSelectedElement('image', imageSlotLabel(slot, state.selectedImageSlot));
  });
  const remove = selectedElementControls.querySelector('#selectedRemoveImage');
  if (remove) remove.addEventListener('click', () => {
    removeSelectedImageSlot();
    window.setTimeout(() => setSelectedElement('image', imageSlotLabel(slot, state.selectedImageSlot)), 0);
  });
  selectedElementControls.querySelector('#selectedImageZoom').addEventListener('input', (event) => {
    updateSelectedImageView({ s: Number(event.target.value) / 100 });
    selectedElementControls.querySelector('#selectedImageZoomValue').textContent = `${event.target.value}%`;
  });
  selectedElementControls.querySelector('#selectedImagePanX').addEventListener('input', (event) => {
    updateSelectedImageView({ x: Number(event.target.value) });
    selectedElementControls.querySelector('#selectedImagePanXValue').textContent = `${event.target.value}%`;
  });
  selectedElementControls.querySelector('#selectedImagePanY').addEventListener('input', (event) => {
    updateSelectedImageView({ y: Number(event.target.value) });
    selectedElementControls.querySelector('#selectedImagePanYValue').textContent = `${event.target.value}%`;
  });
  const opacityInput = selectedElementControls.querySelector('#selectedBackgroundImageOpacity');
  if (opacityInput) opacityInput.addEventListener('input', (event) => {
    setBackgroundImageOpacity(slot, Number(event.target.value));
    selectedElementControls.querySelector('#selectedBackgroundImageOpacityValue').textContent = `${event.target.value}%`;
  });
  selectedElementControls.querySelector('#selectedSlotFilter').addEventListener('click', (event) => {
    const button = event.target.closest('[data-slot-filter]');
    if (!button) return;
    state.imageFilterPreset = button.dataset.slotFilter;
    updateSegmented(selectedElementControls.querySelector('#selectedSlotFilter'), state.imageFilterPreset, 'slotFilter');
    const slotFilter = imageControls.querySelector('#slotFilter');
    if (slotFilter) updateSegmented(slotFilter, state.imageFilterPreset, 'slotFilter');
    applySlotFilter(selectedImageSlot());
  });
  selectedElementControls.querySelector('#selectedSlotFilterStrength').addEventListener('input', (event) => {
    state.imageFilterStrength = Number(event.target.value);
    selectedElementControls.querySelector('#selectedSlotFilterStrengthValue').textContent = `${state.imageFilterStrength}%`;
    syncImageFilterStrengthControls();
    applySlotFilter(selectedImageSlot());
  });
  updateSegmented(selectedElementControls.querySelector('#selectedSlotFilter'), state.imageFilterPreset, 'slotFilter');
}

function renderSelectedLogoControls() {
  const logo = selectedLogoElement();
  const visible = !logo || logo.dataset.generatorLogoVisible !== 'false';
  selectedElementControls.innerHTML = `
    ${selectedElementHeader('Logo', 'Merklogo in het ontwerp')}
    <label class="visibility-toggle selected-toggle" for="selectedLogoVisible">
      <input id="selectedLogoVisible" type="checkbox" ${visible ? 'checked' : ''}>
      <span>${visible ? 'Logo staat aan' : 'Logo staat uit'}</span>
    </label>
    <button class="reset-button full" type="button" id="selectedResetLogo">Reset logo</button>
    <details class="selected-advanced">
      <summary>Fijnafstelling logo</summary>
      <div class="control-row">
        <label for="selectedLogoScale"><span>Grootte</span><span id="selectedLogoScaleValue">${state.logoScale}%</span></label>
        <input id="selectedLogoScale" type="range" min="25" max="250" step="1" value="${state.logoScale}">
      </div>
      <div class="control-row">
        <label><span>Kleur</span><span>logo</span></label>
        ${selectedBrandSwatches('logo')}
        <div class="color-input">
          <input id="selectedLogoColor" type="color" value="${state.logoColor}">
          <input id="selectedLogoColorText" type="text" value="${state.logoColor}">
        </div>
      </div>
      <div class="control-row">
        <label><span>Weergave</span><span>kleur</span></label>
        <div class="segmented" id="selectedLogoMode">
          <button type="button" data-mode="original">Origineel</button>
          <button type="button" data-mode="color">Kleur</button>
          <button type="button" data-mode="white">Wit</button>
        </div>
      </div>
    </details>
  `;
  selectedElementControls.querySelector('#selectedLogoVisible').addEventListener('change', (event) => {
    const selectedLogo = selectedLogoElement();
    if (selectedLogo) setLogoVisibility(selectedLogo, event.target.checked);
    event.target.nextElementSibling.textContent = event.target.checked ? 'Logo staat aan' : 'Logo staat uit';
    buildStaticControls();
  });
  selectedElementControls.querySelector('#selectedResetLogo').addEventListener('click', () => {
    resetLogoControls();
    setSelectedElement('logo', 'Logo');
  });
  selectedElementControls.querySelector('#selectedLogoScale').addEventListener('input', (event) => {
    state.logoScale = Number(event.target.value);
    selectedElementControls.querySelector('#selectedLogoScaleValue').textContent = `${state.logoScale}%`;
    const scaleValue = logoControls.querySelector('#logoScaleValue');
    const scaleInput = logoControls.querySelector('#logoScale');
    if (scaleValue) scaleValue.textContent = `${state.logoScale}%`;
    if (scaleInput) scaleInput.value = String(state.logoScale);
    applyDesignControls(preview.contentDocument);
  });
  bindColorElements(
    selectedElementControls.querySelector('#selectedLogoColor'),
    selectedElementControls.querySelector('#selectedLogoColorText'),
    (value) => {
      state.logoColor = value;
      state.logoMode = 'color';
      syncLogoControls();
      updateSegmented(selectedElementControls.querySelector('#selectedLogoMode'), state.logoMode);
      applyDesignControls(preview.contentDocument);
    }
  );
  selectedElementControls.querySelectorAll('[data-selected-brand-color="logo"]').forEach((button) => {
    button.addEventListener('click', () => {
      state.logoColor = button.dataset.color;
      state.logoMode = 'color';
      syncLogoControls();
      renderSelectedLogoControls();
      applyDesignControls(preview.contentDocument);
    });
  });
  selectedElementControls.querySelector('#selectedLogoMode').addEventListener('click', (event) => {
    const button = event.target.closest('[data-mode]');
    if (!button) return;
    state.logoMode = button.dataset.mode;
    syncLogoControls();
    updateSegmented(selectedElementControls.querySelector('#selectedLogoMode'), state.logoMode);
    applyDesignControls(preview.contentDocument);
  });
  updateSegmented(selectedElementControls.querySelector('#selectedLogoMode'), state.logoMode);
}

function renderSelectedBackgroundControls() {
  const bgSlot = backgroundImageSlot();
  const bgFilled = bgSlot && bgSlot.hasAttribute('data-filled');
  selectedElementControls.innerHTML = `
    ${selectedElementHeader('Achtergrond', 'Kleur van het template')}
    <button class="primary-action full" type="button" id="selectedChooseBackgroundImage">${bgFilled ? 'Achtergrondfoto vervangen' : 'Achtergrondfoto plaatsen'}</button>
    ${bgFilled ? '<button class="reset-button full" type="button" id="selectedRemoveBackgroundImage">Achtergrondfoto verwijderen</button>' : ''}
    <button class="reset-button full" type="button" id="selectedResetBackground">Reset achtergrondkleur</button>
    <div class="control-row">
      <label><span>Merkkleuren</span><span>achtergrond</span></label>
      <div class="token-swatches">${tokenSwatches('offwhite')}</div>
    </div>
    <details class="selected-advanced">
      <summary>Eigen achtergrondkleur</summary>
      <div class="control-row">
        <label><span>Eigen kleur</span><span>${state.colors.offwhite}</span></label>
        <div class="color-input">
          <input id="selectedBackgroundColor" type="color" value="${state.colors.offwhite}">
          <input id="selectedBackgroundColorText" type="text" value="${state.colors.offwhite}">
        </div>
      </div>
    </details>
  `;
  selectedElementControls.querySelector('#selectedResetBackground').addEventListener('click', () => {
    resetBackgroundColor();
    renderSelectedBackgroundControls();
  });
  selectedElementControls.querySelector('#selectedChooseBackgroundImage').addEventListener('click', () => {
    selectBackgroundImageSlot({ choose: true, scrollSidebar: true });
  });
  const removeBackgroundImage = selectedElementControls.querySelector('#selectedRemoveBackgroundImage');
  if (removeBackgroundImage) removeBackgroundImage.addEventListener('click', () => {
    selectBackgroundImageSlot({ scrollSidebar: false });
    removeSelectedImageSlot();
    window.setTimeout(renderSelectedBackgroundControls, 0);
  });
  selectedElementControls.querySelectorAll('[data-color-token="offwhite"]').forEach((button) => {
    button.addEventListener('click', () => {
      setBackgroundColor(button.dataset.color);
      renderSelectedBackgroundControls();
    });
  });
  bindColorElements(
    selectedElementControls.querySelector('#selectedBackgroundColor'),
    selectedElementControls.querySelector('#selectedBackgroundColorText'),
    (value) => setBackgroundColor(value)
  );
}

function renderSelectedSystemControls() {
  selectedElementControls.innerHTML = `
    ${selectedElementHeader('Element', state.selectedElement.label || 'Algemeen ontwerpvlak')}
    <p class="empty-state">Dit onderdeel gebruikt de algemene ontwerpinstellingen.</p>
    <button class="reset-button full" type="button" id="selectedOpenDesignSystem">Open design system</button>
  `;
  selectedElementControls.querySelector('#selectedOpenDesignSystem').addEventListener('click', () => scrollSidebarControl(systemControls));
}

function findEditableTextNodes(doc) {
  const selector = APP_CONFIG.textSelector || DEFAULT_TEXT_SELECTOR;
  const explicit = [...doc.querySelectorAll(selector)];
  const generic = [...doc.querySelectorAll(GENERIC_TEXT_SELECTOR)];
  const candidates = uniqueElements([...explicit, ...generic]);
  const editable = candidates.filter((element) => isEditableTextElement(element));
  return editable.filter((element) => (
    element.hasAttribute('data-generator-text') ||
    !editable.some((other) => other !== element && element.contains(other) && !hasDirectText(element))
  ));
}

function uniqueElements(elements) {
  return [...new Set(elements)];
}

function isEditableTextElement(element) {
  if (!element || element.closest('svg, script, style, image-slot, [data-generator-logo]')) return false;
  if (element.matches('img, svg, picture, source, image-slot, input, textarea, select, option')) return false;
  const text = cleanEditableText(element.textContent);
  if (!text || text.length < 2) return false;
  const view = element.ownerDocument.defaultView;
  const computed = view ? view.getComputedStyle(element) : null;
  if (computed) {
    if (computed.display === 'none' || computed.visibility === 'hidden' || computed.opacity === '0') return false;
  }
  const rects = typeof element.getClientRects === 'function' ? element.getClientRects() : [];
  if (!rects.length) return false;
  return hasDirectText(element) || !hasEditableTextChild(element);
}

function hasDirectText(element) {
  const textNodeType = element.ownerDocument.defaultView ? element.ownerDocument.defaultView.Node.TEXT_NODE : 3;
  return [...element.childNodes].some((node) => (
    node.nodeType === textNodeType && cleanEditableText(node.textContent).length > 1
  ));
}

function hasEditableTextChild(element) {
  return [...element.children].some((child) => isEditableTextElement(child));
}

function cleanEditableText(value) {
  return String(value || '').replace(/\s+/g, ' ').trim();
}

function textElementLabel(element, index = 0, elements = state.fields) {
  const text = cleanEditableText(element && element.textContent);
  const className = String(element && element.className || '').toLowerCase();
  const tag = String(element && element.tagName || '').toLowerCase();
  const id = String(element && element.id || '').toLowerCase();
  const signature = `${className} ${id} ${tag}`;

  if (/cta|button|btn|link|actie|aanmelden|solliciteer|download|bekijk/.test(signature) || /^(meld|bekijk|probeer|start|lees|ontdek|vraag|neem)\b/i.test(text)) return 'CTA';
  if (/url|site|domain|website|foot|footer|handle/.test(signature) || /\b[a-z0-9-]+\.(nl|com|be|de|eu)\b/i.test(text)) return 'Website';
  if (/quote|testimonial|review/.test(signature) || /^[“"']/.test(text)) return 'Quote';
  if (/byline|author|name|naam|client|klant/.test(signature)) return 'Naam';
  if (/role|functie|job|meta/.test(signature)) return 'Functie';
  if (/date|datum|time|tijd/.test(signature) || /\b(ma|di|wo|do|vr|za|zo)\b|\b\d{1,2}[:.]\d{2}\b/i.test(text)) return 'Datum';
  if (/price|prijs/.test(signature) || /€|\bvanaf\b|\bp\/d\b|\bper\b/i.test(text)) return 'Prijs';
  if (/stat|metric|num|cijfer|amount|percentage/.test(signature) || /^[€$]?\s?\d[\d.,]*\s?[%+]?/.test(text)) return 'Statistiek';
  if (/product|artikel|item/.test(signature) || /\s[-–]\s/.test(text)) return 'Producttitel';
  if (/eyebrow|kicker|label|badge|tag|pill|category|categorie/.test(signature)) return 'Label';
  if (text.length <= 22 && /^[A-ZÀ-Ỳ][\p{L}\s/&+-]+$/u.test(text) && !/[.!?]/.test(text)) return 'Categorie';
  if (/subtitle|subheading|intro|body|description|caption|lead|paragraph|copy/.test(signature)) return 'Subtitel';
  if (/title|headline|heading|h1|hero/.test(signature) || /^h[1-3]$/.test(tag)) return 'Titel';

  const orderedVisible = (elements || []).filter((item) => item && item.dataset.generatorVisible !== 'false');
  const visibleIndex = Math.max(0, orderedVisible.indexOf(element));
  if (visibleIndex === 0 && text.length <= 42 && text === text.toUpperCase() && /[A-Z]/.test(text)) return 'Label';
  if (visibleIndex === 0) return 'Titel';
  if (visibleIndex === 1 && text.length > 18) return 'Subtitel';
  if (text.length <= 24 && text === text.toUpperCase() && /[A-Z]/.test(text)) return 'Label';
  if (/[.!?]$/.test(text)) return 'Subtitel';
  return `Tekst ${index + 1}`;
}

function imageSlotLabel(slot, index = 0) {
  if (!slot) return `Afbeelding ${index + 1}`;
  if (slot.hasAttribute('data-generator-template-background-image')) {
    const raw = cleanEditableText(slot.getAttribute('placeholder') || slot.id || '');
    return raw && !/^sleep|drop|afbeelding|image/i.test(raw) ? raw : 'Achtergrondfoto';
  }
  if (slot.hasAttribute('data-generator-background-image')) return 'Achtergrondfoto';
  const raw = cleanEditableText(slot.getAttribute('placeholder') || slot.id || '');
  const value = raw.toLowerCase();
  if (/product|productfoto/.test(value)) return 'Productfoto';
  if (/avatar|portret|foto/.test(value) && /klant|persoon|team|avatar|portret/.test(value)) return 'Profielfoto';
  if (/logo/.test(value)) return 'Logo';
  if (/hero|cover|full|paginavullend|achtergrond/.test(value)) return 'Achtergrondfoto';
  if (/screenshot|app|dashboard|helios|myhome/.test(value)) return 'Screenshot';
  if (/collage|project/.test(value)) return `Collagefoto ${index + 1}`;
  if (raw && !/^sleep|drop|afbeelding|image/i.test(raw)) return raw;
  return `Afbeelding ${index + 1}`;
}

function logoSelector() {
  return APP_CONFIG.logoSelector || '.canvas [data-generator-logo], .canvas img[src*="logo"]';
}

function findBackgroundLayers(doc) {
  return [...doc.querySelectorAll('.canvas > *')].filter((element) => {
    if (element.matches('image-slot, img, svg')) return false;
    if (findEditableTextNodes(doc).some((textElement) => element.contains(textElement))) return false;
    if (/\b(scrim|pattern|diagonal|sky|logo|photo-fill)\b/.test(String(element.className))) return false;
    const style = element.getAttribute('style') || '';
    const fullBleed = /inset\s*:\s*0/.test(style) || (
      /left\s*:\s*0/.test(style) &&
      /top\s*:\s*0/.test(style) &&
      (/right\s*:\s*0/.test(style) || /width\s*:\s*100%/.test(style))
    );
    if (fullBleed && /background/.test(style)) return true;
    const rect = element.getBoundingClientRect();
    const canvas = doc.querySelector('.canvas');
    const canvasRect = canvas && canvas.getBoundingClientRect();
    if (!canvasRect) return false;
    const coversCanvas = Math.abs(rect.left - canvasRect.left) < 2 &&
      Math.abs(rect.top - canvasRect.top) < 2 &&
      Math.abs(rect.width - canvasRect.width) < 2 &&
      Math.abs(rect.height - canvasRect.height) < 2;
    if (!coversCanvas) return false;
    const computed = doc.defaultView.getComputedStyle(element);
    return computed.backgroundColor !== 'rgba(0, 0, 0, 0)' ||
      (computed.backgroundImage && computed.backgroundImage !== 'none');
  });
}

function buildTextFields(doc) {
  const elements = findEditableTextNodes(doc);
  state.fields = elements;
  if (!elements.length) {
    textFields.innerHTML = '<p class="empty-state">Geen tekstvelden gevonden.</p>';
    return;
  }
  textFields.innerHTML = elements.map((element, index) => {
    const label = textElementLabel(element, index, elements);
    const visible = element.dataset.generatorVisible !== 'false';
    const color = textElementColor(element);
    const values = textStyleValues(element);
    return `<div class="text-field" data-text-field-row="${index}">
      <div class="selected-badge">Geselecteerd</div>
      <div class="text-field-head">
        <label for="field-${index}">
          <span>${escapeHtml(label)}</span>
          <span>${escapeHtml(shortText(element.textContent) || `Tekst ${index + 1}`)}</span>
        </label>
        <label class="visibility-toggle" for="field-visible-${index}">
          <input id="field-visible-${index}" type="checkbox" data-visible-index="${index}" ${visible ? 'checked' : ''}>
          <span>${visible ? 'Aan' : 'Uit'}</span>
        </label>
      </div>
      <textarea id="field-${index}" data-index="${index}">${escapeHtml(element.textContent.trim())}</textarea>
      <details class="text-inline-edit">
        <summary>Bewerk tekst</summary>
        <div class="inline-control">
          <label for="field-size-${index}"><span>Grootte</span><span data-inline-size-value="${index}">${values.size}px</span></label>
          ${rangeWithNumber(
            `<input id="field-size-${index}" type="range" min="8" max="360" step="1" data-inline-size="${index}" value="${values.size}">`,
            `data-inline-size-number="${index}" min="8" max="360" step="1" value="${values.size}" aria-label="Grootte in pixels"`
          )}
        </div>
        <div class="inline-control">
          <label for="field-line-${index}"><span>Regelhoogte</span><span data-inline-line-value="${index}">${values.lineHeight}</span></label>
          <input id="field-line-${index}" type="range" min="0.75" max="2.4" step="0.05" data-inline-line="${index}" value="${values.lineHeight}">
        </div>
        <div class="inline-control">
          <label><span>Uitlijning</span><span>tekst</span></label>
          <div class="segmented compact-segmented" data-inline-align="${index}">
            <button type="button" data-align="left" class="${values.align === 'left' ? 'active' : ''}">Links</button>
            <button type="button" data-align="center" class="${values.align === 'center' ? 'active' : ''}">Midden</button>
            <button type="button" data-align="right" class="${values.align === 'right' ? 'active' : ''}">Rechts</button>
          </div>
        </div>
        <div class="inline-control">
          <label for="field-move-x-${index}"><span>Positie X</span><span data-inline-move-x-value="${index}">${values.moveX}px</span></label>
          ${rangeWithNumber(
            `<input id="field-move-x-${index}" type="range" min="-600" max="600" step="1" data-inline-move-x="${index}" value="${values.moveX}">`,
            `data-inline-move-x-number="${index}" min="-600" max="600" step="1" value="${values.moveX}" aria-label="Positie X in pixels"`
          )}
          <div class="step-row">
            <button type="button" data-inline-nudge="${index}" data-move-axis="x" data-move-step="-10">-10</button>
            <button type="button" data-inline-nudge="${index}" data-move-axis="x" data-move-step="-1">-1</button>
            <button type="button" data-inline-nudge="${index}" data-move-axis="x" data-move-step="1">+1</button>
            <button type="button" data-inline-nudge="${index}" data-move-axis="x" data-move-step="10">+10</button>
          </div>
        </div>
        <div class="inline-control">
          <label for="field-move-y-${index}"><span>Positie Y</span><span data-inline-move-y-value="${index}">${values.moveY}px</span></label>
          ${rangeWithNumber(
            `<input id="field-move-y-${index}" type="range" min="-600" max="600" step="1" data-inline-move-y="${index}" value="${values.moveY}">`,
            `data-inline-move-y-number="${index}" min="-600" max="600" step="1" value="${values.moveY}" aria-label="Positie Y in pixels"`
          )}
          <div class="step-row">
            <button type="button" data-inline-nudge="${index}" data-move-axis="y" data-move-step="-10">-10</button>
            <button type="button" data-inline-nudge="${index}" data-move-axis="y" data-move-step="-1">-1</button>
            <button type="button" data-inline-nudge="${index}" data-move-axis="y" data-move-step="1">+1</button>
            <button type="button" data-inline-nudge="${index}" data-move-axis="y" data-move-step="10">+10</button>
          </div>
        </div>
      </details>
      <button class="reset-button" type="button" data-fit-text="${index}">Maak tekst passend</button>
      <div class="text-field-tools">
        <label>Kleur</label>
        <div>
          <div class="text-color-swatches">
            ${textColorSwatches(index)}
          </div>
          <div class="mini-color-input">
            <input id="field-color-${index}" type="color" data-text-color-index="${index}" value="${color}">
            <input type="text" data-text-color-text="${index}" value="${color}" aria-label="Tekstkleur hex">
          </div>
        </div>
      </div>
      <button class="reset-button" type="button" data-reset-text="${index}">Reset tekst</button>
    </div>`;
  }).join('');

  textFields.querySelectorAll('textarea').forEach((textarea) => {
    textarea.addEventListener('input', () => {
      const index = Number(textarea.dataset.index);
      const element = state.fields[index];
      if (!element) return;
      setEditableTextValue(element, textarea.value);
      syncTextCardControls(index);
      syncSelectedStyleControls(index);
    });
    textarea.addEventListener('focus', () => {
      selectTextField(Number(textarea.dataset.index), { scrollSidebar: false });
      buildStyleControls();
    });
  });
  textFields.querySelectorAll('[data-fit-text]').forEach((button) => {
    button.addEventListener('click', () => fitTextElement(Number(button.dataset.fitText)));
  });
  textFields.querySelectorAll('[data-visible-index]').forEach((checkbox) => {
    checkbox.addEventListener('change', () => {
      const index = Number(checkbox.dataset.visibleIndex);
      const element = state.fields[index];
      if (!element) return;
      selectTextField(index, { scrollSidebar: false });
      setTextVisibility(element, checkbox.checked);
      checkbox.nextElementSibling.textContent = checkbox.checked ? 'Aan' : 'Uit';
      highlightSelectedField();
    });
  });
  textFields.querySelectorAll('[data-text-color-index]').forEach((colorInput) => {
    const index = Number(colorInput.dataset.textColorIndex);
    const textInput = textFields.querySelector(`[data-text-color-text="${index}"]`);
    bindColorElements(colorInput, textInput, (value) => {
      const element = state.fields[index];
      if (!element) return;
      selectTextField(index, { scrollSidebar: false });
      element.style.color = value;
      syncSelectedStyleColor(index, value);
    });
  });
  textFields.querySelectorAll('[data-text-color-swatch]').forEach((button) => {
    button.addEventListener('click', () => {
      const index = Number(button.dataset.textColorSwatch);
      setTextFieldColor(index, button.dataset.color);
    });
  });
  textFields.querySelectorAll('[data-reset-text]').forEach((button) => {
    button.addEventListener('click', () => {
      resetTextField(Number(button.dataset.resetText));
    });
  });
  textFields.querySelectorAll('[data-inline-size]').forEach((input) => {
    const index = Number(input.dataset.inlineSize);
    bindRangeNumberControls(
      textFields,
      `[data-inline-size="${index}"]`,
      `[data-inline-size-number="${index}"]`,
      (value) => setTextFontSize(index, value)
    );
  });
  textFields.querySelectorAll('[data-inline-line]').forEach((input) => {
    input.addEventListener('input', () => setTextLineHeight(Number(input.dataset.inlineLine), Number(input.value)));
  });
  textFields.querySelectorAll('[data-inline-align]').forEach((group) => {
    group.addEventListener('click', (event) => {
      const button = event.target.closest('[data-align]');
      if (!button) return;
      setTextAlign(Number(group.dataset.inlineAlign), button.dataset.align);
    });
  });
  textFields.querySelectorAll('[data-inline-move-x]').forEach((input) => {
    const index = Number(input.dataset.inlineMoveX);
    bindRangeNumberControls(
      textFields,
      `[data-inline-move-x="${index}"]`,
      `[data-inline-move-x-number="${index}"]`,
      (value) => setTextMove(index, { x: value })
    );
  });
  textFields.querySelectorAll('[data-inline-move-y]').forEach((input) => {
    const index = Number(input.dataset.inlineMoveY);
    bindRangeNumberControls(
      textFields,
      `[data-inline-move-y="${index}"]`,
      `[data-inline-move-y-number="${index}"]`,
      (value) => setTextMove(index, { y: value })
    );
  });
  textFields.querySelectorAll('[data-inline-nudge]').forEach((button) => {
    button.addEventListener('click', () => {
      nudgeText(Number(button.dataset.inlineNudge), button.dataset.moveAxis, Number(button.dataset.moveStep));
    });
  });

  state.selectedField = Math.min(state.selectedField, Math.max(0, elements.length - 1));
  buildStyleControls();
  highlightSelectedField();
}

function textColorSwatches(index) {
  return BRAND_COLORS.map((item) => (
    `<button class="text-color-swatch" type="button" data-text-color-swatch="${index}" data-color="${item.color}" title="${escapeHtml(item.label)} · ${item.color}" style="background:${item.color}"></button>`
  )).join('');
}

function setTextFieldColor(index, value) {
  const element = state.fields[index];
  const color = normalizeHex(value) || value;
  if (!element || !color) return;
  selectTextField(index, { scrollSidebar: false });
  element.style.color = color;
  const colorInput = textFields.querySelector(`[data-text-color-index="${index}"]`);
  const textInput = textFields.querySelector(`[data-text-color-text="${index}"]`);
  if (colorInput && normalizeHex(color)) colorInput.value = normalizeHex(color);
  if (textInput) textInput.value = color;
  syncSelectedStyleColor(index, color);
}

function setTextFontSize(index, value) {
  const element = state.fields[index];
  if (!element) return;
  const size = Math.max(8, Math.min(360, Math.round(Number(value) || 8)));
  selectTextField(index, { scrollSidebar: false });
  element.dataset.generatorUserFontSize = 'true';
  element.dataset.generatorFitMaxSize = String(size);
  element.style.fontSize = `${size}px`;
  syncTextCardControls(index);
  syncSelectedStyleControls(index);
}

function setTextLineHeight(index, value) {
  const element = state.fields[index];
  if (!element) return;
  const lineHeight = Math.max(0.75, Math.min(2.4, Number(value) || 1));
  selectTextField(index, { scrollSidebar: false });
  element.style.lineHeight = String(lineHeight);
  syncTextCardControls(index);
  syncSelectedStyleControls(index);
}

function setTextAlign(index, align) {
  const element = state.fields[index];
  if (!element) return;
  selectTextField(index, { scrollSidebar: false });
  element.style.textAlign = align;
  syncTextCardControls(index);
  syncSelectedStyleControls(index);
}

function setTextMove(index, partial) {
  const element = state.fields[index];
  if (!element) return;
  selectTextField(index, { scrollSidebar: false });
  if (partial.x !== undefined) element.dataset.generatorMoveX = String(clampMove(partial.x));
  if (partial.y !== undefined) element.dataset.generatorMoveY = String(clampMove(partial.y));
  applyTextMove(element);
  syncTextCardControls(index);
  syncSelectedStyleControls(index);
}

function nudgeText(index, axis, step) {
  const element = state.fields[index];
  if (!element) return;
  const key = axis === 'y' ? 'generatorMoveY' : 'generatorMoveX';
  const next = Number(element.dataset[key] || 0) + step;
  if (axis === 'y') setTextMove(index, { y: next });
  else setTextMove(index, { x: next });
}

function resetTextField(index) {
  const element = state.fields[index];
  if (!element) return;
  const originalStyle = element.dataset.generatorOriginalStyle || '';
  element.textContent = element.dataset.generatorOriginalText || '';
  if (originalStyle) element.setAttribute('style', originalStyle);
  else element.removeAttribute('style');
  enableTextLineBreaks(element);
  delete element.dataset.generatorUserFontSize;
  element.dataset.generatorBaseDisplay = element.dataset.generatorOriginalDisplay || '';
  setTextVisibility(element, true);
  selectTextField(index, { scrollSidebar: false });
  buildTextFields(element.ownerDocument);
  buildStyleControls();
}

function enableTextLineBreaks(element) {
  if (!element) return;
  if (!element.dataset.generatorOriginalWhiteSpace) {
    element.dataset.generatorOriginalWhiteSpace = element.style.whiteSpace || '';
  }
  element.style.whiteSpace = 'pre-line';
}

function setEditableTextValue(element, value) {
  if (!element) return;
  enableTextLineBreaks(element);
  element.textContent = value;
  fitTextToAvailableSpace(element);
}

function fitTextElement(index) {
  const element = state.fields[index];
  if (!element) return;
  fitTextToAvailableSpace(element, { force: true });
  syncTextCardControls(index);
  syncSelectedStyleControls(index);
}

function fitTextToAvailableSpace(element, options = {}) {
  if (!element || !element.ownerDocument) return false;
  const view = element.ownerDocument.defaultView;
  const computed = view && view.getComputedStyle(element);
  if (!computed || computed.display === 'none') return false;
  const currentSize = Math.round(parseFloat(element.style.fontSize || computed.fontSize || '16')) || 16;
  if (!element.dataset.generatorFitMaxSize || options.captureMax) {
    element.dataset.generatorFitMaxSize = String(currentSize);
  }
  const maxSize = Math.max(8, Math.min(360, Math.round(Number(element.dataset.generatorFitMaxSize) || currentSize)));
  const minSize = 8;
  element.style.fontSize = `${maxSize}px`;
  let size = maxSize;
  let changed = currentSize !== maxSize;
  let checkedContainer = false;
  while (size > minSize && textOverflowsAvailableSpace(element)) {
    const sizeBefore = size;
    const widthBefore = element.clientWidth;
    size -= size > 44 ? 4 : size > 24 ? 2 : 1;
    element.style.fontSize = `${Math.max(minSize, size)}px`;
    changed = true;
    if (!checkedContainer) {
      checkedContainer = true;
      const widthAfter = element.clientWidth;
      // A container sized in font-relative units (ch/em) shrinks in
      // lockstep with the font, so the text-to-box ratio never improves —
      // racing further down would just make the text unreadable for no
      // benefit. overflow-wrap (set in makeTemplateEditable) already stops
      // it from spilling past its own edge regardless.
      if (widthBefore > 0 && widthAfter > 0 && sizeBefore > 0) {
        const drift = Math.abs(widthAfter / widthBefore - size / sizeBefore);
        if (drift < 0.03) break;
      }
    }
  }
  if (!options.force && !changed) return false;
  return changed || textOverflowsAvailableSpace(element);
}

function textOverflowsAvailableSpace(element) {
  const bounds = textFitBounds(element);
  const rect = element.getBoundingClientRect();
  const visualOverflow = bounds && (
    rect.left < bounds.left - 1 ||
    rect.top < bounds.top - 1 ||
    rect.right > bounds.right + 1 ||
    rect.bottom > bounds.bottom + 1
  );
  const scrollOverflow = Boolean(element.clientWidth && element.scrollWidth > element.clientWidth + 1) ||
    Boolean(element.clientHeight && element.scrollHeight > element.clientHeight + 1);
  // Sommige templates begrenzen een tekstveld alleen in breedte (max-width),
  // niet in hoogte — dan zien bovenstaande checks geen overflow, ook al
  // neemt de tekst meer regels in dan het originele ontwerp voorzag. Dat
  // duwt het element buiten de bedoelde "safe zone" van het template.
  const originalLines = Number(element.dataset.generatorOriginalLines);
  const linesOverflow = Number.isFinite(originalLines) && originalLines > 0 &&
    estimatedLineCount(element) > originalLines;
  return visualOverflow || scrollOverflow || linesOverflow;
}

// Ruwe regelschatting op basis van gerenderde hoogte / regelhoogte — precies
// genoeg om te bepalen of tekst meer regels beslaat dan het origineel, zonder
// dat we echte tekstregels hoeven te tellen (lastig met wrapping/spans).
function estimatedLineCount(element) {
  const computed = element.ownerDocument.defaultView.getComputedStyle(element);
  const lineHeight = parseFloat(computed.lineHeight);
  const fontSize = parseFloat(computed.fontSize) || 16;
  const lh = Number.isFinite(lineHeight) ? lineHeight : fontSize * 1.2;
  if (!lh) return 1;
  return Math.max(1, Math.round(element.scrollHeight / lh));
}

function textFitBounds(element) {
  const doc = element.ownerDocument;
  const canvas = element.closest('.canvas');
  if (!canvas) return null;
  const canvasRect = canvas.getBoundingClientRect();
  let bounds = canvasRect;
  let parent = element.parentElement;
  while (parent && parent !== canvas && canvas.contains(parent)) {
    const rect = parent.getBoundingClientRect();
    const computed = doc.defaultView.getComputedStyle(parent);
    const isUsefulContainer = rect.width > 0 && rect.height > 0 &&
      rect.width <= canvasRect.width + 2 &&
      rect.height <= canvasRect.height + 2 &&
      rect.width >= element.getBoundingClientRect().width - 1 &&
      rect.height >= element.getBoundingClientRect().height - 1 &&
      (/absolute|fixed|relative/.test(computed.position) || /flex|grid/.test(computed.display) || computed.overflow !== 'visible');
    if (isUsefulContainer) {
      bounds = rect;
      break;
    }
    parent = parent.parentElement;
  }
  return bounds;
}

function textElementColor(element) {
  const view = element.ownerDocument.defaultView;
  const computed = view ? view.getComputedStyle(element) : null;
  return normalizeColor(element.style.color || (computed && computed.color) || state.colors.dark);
}

function textStyleValues(element) {
  const view = element.ownerDocument.defaultView;
  const computed = view ? view.getComputedStyle(element) : null;
  const fontSize = Math.round(parseFloat(element.style.fontSize || (computed && computed.fontSize) || '16'));
  const lineHeight = element.style.lineHeight && element.style.lineHeight !== 'normal'
    ? parseFloat(element.style.lineHeight)
    : Number((parseFloat(computed && computed.lineHeight || '16') / parseFloat(computed && computed.fontSize || '16')).toFixed(2)) || 1;
  return {
    size: fontSize,
    lineHeight,
    align: element.style.textAlign || (computed && computed.textAlign) || 'left',
    moveX: Number(element.dataset.generatorMoveX || 0),
    moveY: Number(element.dataset.generatorMoveY || 0),
  };
}

function syncSelectedStyleColor(index, value) {
  if (index !== state.selectedField) return;
  const colorInput = styleControls.querySelector('#textColor');
  const textInput = styleControls.querySelector('#textColorText');
  if (colorInput) colorInput.value = value;
  if (textInput) textInput.value = value;
}

function syncTextCardColor(index, value) {
  const colorInput = textFields.querySelector(`[data-text-color-index="${index}"]`);
  const textInput = textFields.querySelector(`[data-text-color-text="${index}"]`);
  const hex = normalizeHex(value);
  if (colorInput && hex) colorInput.value = hex;
  if (textInput) textInput.value = hex || value;
}

function syncTextCardControls(index) {
  const element = state.fields[index];
  if (!element) return;
  const values = textStyleValues(element);
  const sizeInput = textFields.querySelector(`[data-inline-size="${index}"]`);
  const sizeNumber = textFields.querySelector(`[data-inline-size-number="${index}"]`);
  const sizeValue = textFields.querySelector(`[data-inline-size-value="${index}"]`);
  const lineInput = textFields.querySelector(`[data-inline-line="${index}"]`);
  const lineValue = textFields.querySelector(`[data-inline-line-value="${index}"]`);
  const moveXInput = textFields.querySelector(`[data-inline-move-x="${index}"]`);
  const moveXNumber = textFields.querySelector(`[data-inline-move-x-number="${index}"]`);
  const moveXValue = textFields.querySelector(`[data-inline-move-x-value="${index}"]`);
  const moveYInput = textFields.querySelector(`[data-inline-move-y="${index}"]`);
  const moveYNumber = textFields.querySelector(`[data-inline-move-y-number="${index}"]`);
  const moveYValue = textFields.querySelector(`[data-inline-move-y-value="${index}"]`);
  if (sizeInput) sizeInput.value = String(values.size);
  if (sizeNumber) sizeNumber.value = String(values.size);
  if (sizeValue) sizeValue.textContent = `${values.size}px`;
  if (lineInput) lineInput.value = String(values.lineHeight);
  if (lineValue) lineValue.textContent = String(values.lineHeight);
  if (moveXInput) moveXInput.value = String(values.moveX);
  if (moveXNumber) moveXNumber.value = String(values.moveX);
  if (moveXValue) moveXValue.textContent = `${values.moveX}px`;
  if (moveYInput) moveYInput.value = String(values.moveY);
  if (moveYNumber) moveYNumber.value = String(values.moveY);
  if (moveYValue) moveYValue.textContent = `${values.moveY}px`;
  const alignGroup = textFields.querySelector(`[data-inline-align="${index}"]`);
  if (alignGroup) updateSegmented(alignGroup, values.align, 'align');
}

function syncSelectedStyleControls(index) {
  if (index !== state.selectedField) return;
  const element = state.fields[index];
  if (!element) return;
  const values = textStyleValues(element);
  const fontSizeInput = styleControls.querySelector('#fontSize');
  const fontSizeNumber = styleControls.querySelector('#fontSizeNumber');
  const fontSizeValue = styleControls.querySelector('#fontSizeValue');
  const lineInput = styleControls.querySelector('#lineHeight');
  const lineValue = styleControls.querySelector('#lineHeightValue');
  if (fontSizeInput) fontSizeInput.value = String(values.size);
  if (fontSizeNumber) fontSizeNumber.value = String(values.size);
  if (fontSizeValue) fontSizeValue.textContent = `${values.size}px`;
  if (lineInput) lineInput.value = String(values.lineHeight);
  if (lineValue) lineValue.textContent = String(values.lineHeight);
  updateSegmented(styleControls.querySelector('#textAlign'), values.align, 'align');
  syncMoveControls(element);
  const selectedSizeInput = selectedElementControls.querySelector('#selectedTextSize');
  const selectedSizeNumber = selectedElementControls.querySelector('#selectedTextSizeNumber');
  const selectedSizeValue = selectedElementControls.querySelector('#selectedTextSizeValue');
  const selectedLineInput = selectedElementControls.querySelector('#selectedTextLine');
  const selectedLineValue = selectedElementControls.querySelector('#selectedTextLineValue');
  const selectedMoveXInput = selectedElementControls.querySelector('#selectedTextMoveX');
  const selectedMoveXNumber = selectedElementControls.querySelector('#selectedTextMoveXNumber');
  const selectedMoveXValue = selectedElementControls.querySelector('#selectedTextMoveXValue');
  const selectedMoveYInput = selectedElementControls.querySelector('#selectedTextMoveY');
  const selectedMoveYNumber = selectedElementControls.querySelector('#selectedTextMoveYNumber');
  const selectedMoveYValue = selectedElementControls.querySelector('#selectedTextMoveYValue');
  if (selectedSizeInput) selectedSizeInput.value = String(values.size);
  if (selectedSizeNumber) selectedSizeNumber.value = String(values.size);
  if (selectedSizeValue) selectedSizeValue.textContent = `${values.size}px`;
  if (selectedLineInput) selectedLineInput.value = String(values.lineHeight);
  if (selectedLineValue) selectedLineValue.textContent = String(values.lineHeight);
  if (selectedMoveXInput) selectedMoveXInput.value = String(values.moveX);
  if (selectedMoveXNumber) selectedMoveXNumber.value = String(values.moveX);
  if (selectedMoveXValue) selectedMoveXValue.textContent = `${values.moveX}px`;
  if (selectedMoveYInput) selectedMoveYInput.value = String(values.moveY);
  if (selectedMoveYNumber) selectedMoveYNumber.value = String(values.moveY);
  if (selectedMoveYValue) selectedMoveYValue.textContent = `${values.moveY}px`;
}

function setTextVisibility(element, visible) {
  if (!Object.prototype.hasOwnProperty.call(element.dataset, 'generatorBaseDisplay')) {
    element.dataset.generatorBaseDisplay = element.style.display || '';
  }
  element.dataset.generatorVisible = visible ? 'true' : 'false';
  element.style.display = visible ? element.dataset.generatorBaseDisplay : 'none';
}

function selectTextField(index, options = {}) {
  state.selectedField = Math.max(0, Math.min(index, Math.max(0, state.fields.length - 1)));
  if (options.scrollSidebar) openSidebarBlock(textFields.closest('.control-block'));
  highlightSelectedField(options);
  if (options.scrollSidebar) scrollSidebarControl(textFields);
}

function buildImageControls() {
  const doc = preview.contentDocument;
  state.imageSlots = doc ? [...doc.querySelectorAll('.canvas image-slot')] : [];
  if (!state.imageSlots.length) {
    imageControls.innerHTML = '<p class="empty-state">Geen afbeeldingsvlakken in dit template.</p>';
    return;
  }

  state.selectedImageSlot = Math.max(0, Math.min(state.selectedImageSlot, state.imageSlots.length - 1));
  const slot = selectedImageSlot();
  syncSlotFilterState(slot);
  const view = slot && slot.getView ? slot.getView() : { s: 1, x: 0, y: 0 };
  const placeholder = slot.getAttribute('placeholder') || `Afbeelding ${state.selectedImageSlot + 1}`;
  const filled = slot.hasAttribute('data-filled');
  const isBackground = slot.hasAttribute('data-generator-background-image');
  const bgSlot = backgroundImageSlot();
  const bgFilled = bgSlot && bgSlot.hasAttribute('data-filled');
  const backgroundOpacity = backgroundImageOpacity(slot);
  const chooseLabel = isBackground
    ? bgFilled ? 'Achtergrondfoto vervangen' : 'Achtergrondfoto plaatsen'
    : filled ? 'Afbeelding vervangen' : 'Afbeelding kiezen';

  imageControls.innerHTML = `
    ${bgSlot && !isBackground ? `<button class="primary-action full" type="button" id="quickImageBackground">${bgFilled ? 'Achtergrondfoto vervangen' : 'Achtergrondfoto plaatsen'}</button>` : ''}
    <div class="selection-summary">
      <strong>${isBackground ? 'Achtergrondafbeelding geselecteerd' : 'Afbeeldingsvlak geselecteerd'}</strong>
      <span>${state.selectedImageSlot + 1}. ${escapeHtml(placeholder)}</span>
    </div>
    <button class="primary-action full" type="button" id="chooseImageSlot">${chooseLabel}</button>
    ${filled ? `<button class="reset-button full" type="button" id="removeImageSlot">${isBackground ? 'Achtergrondfoto verwijderen' : 'Afbeelding verwijderen'}</button>` : ''}
    <button class="reset-button full" type="button" id="resetImageSlot">${isBackground ? 'Reset achtergrondfoto' : 'Reset afbeelding'}</button>
    <div class="control-row">
      <label for="imageTarget"><span>Vlak</span><span>${escapeHtml(placeholder)}</span></label>
      <select id="imageTarget">
        ${state.imageSlots.map((item, index) => `<option value="${index}">${index + 1}. ${escapeHtml(imageSlotLabel(item, index))}</option>`).join('')}
      </select>
    </div>
    <div class="control-row">
      <label for="imageZoom"><span>Zoom foto</span><span id="imageZoomValue">${Math.round(view.s * 100)}%</span></label>
      <input id="imageZoom" type="range" min="100" max="500" step="1" value="${Math.round(view.s * 100)}">
    </div>
    <div class="control-row">
      <label for="imagePanX"><span>Schuif X</span><span id="imagePanXValue">${Math.round(view.x)}%</span></label>
      <input id="imagePanX" type="range" min="-50" max="50" step="1" value="${Math.round(view.x)}">
    </div>
    <div class="control-row">
      <label for="imagePanY"><span>Schuif Y</span><span id="imagePanYValue">${Math.round(view.y)}%</span></label>
      <input id="imagePanY" type="range" min="-50" max="50" step="1" value="${Math.round(view.y)}">
    </div>
    ${isBackground ? `<div class="control-row">
      <label for="backgroundImageOpacity"><span>Transparantie</span><span id="backgroundImageOpacityValue">${backgroundOpacity}%</span></label>
      <input id="backgroundImageOpacity" type="range" min="0" max="100" step="1" value="${backgroundOpacity}">
    </div>` : ''}
    <div class="control-row">
      <label><span>Filter</span><span>foto</span></label>
      <div class="segmented" id="slotFilter">
        <button type="button" data-slot-filter="brand">Brand</button>
        <button type="button" data-slot-filter="soft">Zacht</button>
        <button type="button" data-slot-filter="color">Kleur</button>
      </div>
    </div>
    <div class="control-row">
      <label for="slotFilterStrength"><span>Filtersterkte</span><span id="slotFilterStrengthValue">${state.imageFilterStrength}%</span></label>
      <input id="slotFilterStrength" type="range" min="0" max="150" step="1" value="${state.imageFilterStrength}">
    </div>
  `;

  const quickImageBackground = imageControls.querySelector('#quickImageBackground');
  if (quickImageBackground) quickImageBackground.addEventListener('click', () => {
    selectBackgroundImageSlot({ choose: true, scrollSidebar: false });
  });
  imageControls.querySelector('#chooseImageSlot').addEventListener('click', chooseSelectedImageSlot);
  const removeImageSlot = imageControls.querySelector('#removeImageSlot');
  if (removeImageSlot) removeImageSlot.addEventListener('click', removeSelectedImageSlot);
  imageControls.querySelector('#resetImageSlot').addEventListener('click', resetSelectedImageSlot);
  imageControls.querySelector('#imageTarget').value = String(state.selectedImageSlot);
  imageControls.querySelector('#imageTarget').addEventListener('change', (event) => {
    state.selectedImageSlot = Number(event.target.value);
    buildImageControls();
    highlightSelectedImageSlot();
  });

  imageControls.querySelector('#imageZoom').addEventListener('input', (event) => {
    updateSelectedImageView({ s: Number(event.target.value) / 100 });
    imageControls.querySelector('#imageZoomValue').textContent = `${event.target.value}%`;
  });
  imageControls.querySelector('#imagePanX').addEventListener('input', (event) => {
    updateSelectedImageView({ x: Number(event.target.value) });
    imageControls.querySelector('#imagePanXValue').textContent = `${event.target.value}%`;
  });
  imageControls.querySelector('#imagePanY').addEventListener('input', (event) => {
    updateSelectedImageView({ y: Number(event.target.value) });
    imageControls.querySelector('#imagePanYValue').textContent = `${event.target.value}%`;
  });
  const backgroundOpacityInput = imageControls.querySelector('#backgroundImageOpacity');
  if (backgroundOpacityInput) {
    backgroundOpacityInput.addEventListener('input', (event) => {
      const value = Number(event.target.value);
      setBackgroundImageOpacity(selectedImageSlot(), value);
      imageControls.querySelector('#backgroundImageOpacityValue').textContent = `${Math.round(value)}%`;
    });
  }
  imageControls.querySelector('#slotFilter').addEventListener('click', (event) => {
    const button = event.target.closest('[data-slot-filter]');
    if (!button) return;
    state.imageFilterPreset = button.dataset.slotFilter;
    updateSegmented(imageControls.querySelector('#slotFilter'), state.imageFilterPreset, 'slotFilter');
    applySlotFilter(selectedImageSlot());
  });
  imageControls.querySelector('#slotFilterStrength').addEventListener('input', (event) => {
    state.imageFilterStrength = Number(event.target.value);
    imageControls.querySelector('#slotFilterStrengthValue').textContent = `${state.imageFilterStrength}%`;
    syncImageFilterStrengthControls();
    applySlotFilter(selectedImageSlot());
  });
  updateSegmented(imageControls.querySelector('#slotFilter'), state.imageFilterPreset, 'slotFilter');
  highlightSelectedImageSlot();
}

function selectedImageSlot() {
  return state.imageSlots[state.selectedImageSlot] || null;
}

function backgroundImageSlot() {
  if (!state.imageSlots.length && preview.contentDocument) {
    state.imageSlots = [...preview.contentDocument.querySelectorAll('.canvas image-slot')];
  }
  const templateBackgrounds = state.imageSlots.filter((slot) => slot.hasAttribute('data-generator-template-background-image'));
  return templateBackgrounds.find((slot) => !slot.hasAttribute('data-filled')) ||
    templateBackgrounds[0] ||
    state.imageSlots.find((slot) => slot.hasAttribute('data-generator-background-image')) ||
    null;
}

function selectBackgroundImageSlot(options = {}) {
  const slot = backgroundImageSlot();
  if (!slot) return null;
  const index = state.imageSlots.indexOf(slot);
  if (index < 0) return null;
  state.selectedImageSlot = index;
  buildImageControls();
  highlightSelectedImageSlot({ selectSidebar: true });
  if (preview.contentDocument) selectPreviewElement(preview.contentDocument, slot, imageSlotLabel(slot, index));
  setSelectedElement('image', imageSlotLabel(slot, index), { scrollSidebar: options.scrollSidebar !== false });
  if (options.choose) window.setTimeout(chooseSelectedImageSlot, 0);
  return slot;
}

function updateSelectedImageView(partial) {
  const slot = selectedImageSlot();
  if (!slot || !slot.getView || !slot.setView) return;
  slot.setView({ ...slot.getView(), ...partial });
  if (slot.commitView) slot.commitView();
}

function highlightSelectedImageSlot(options = {}) {
  state.imageSlots.forEach((slot, index) => {
    slot.dataset.generatorImageSelected = index === state.selectedImageSlot ? 'true' : 'false';
  });
  if (options.selectSidebar) setSidebarSelection(imageControls);
}

function applySlotFilter(slot) {
  if (!slot) return;
  // Persist the choice on the slot itself so a later applyImageTreatment()
  // (triggered by any unrelated design change) doesn't wipe this slot's
  // custom filter back to the global default.
  slot.dataset.generatorFilterPreset = state.imageFilterPreset;
  slot.style.filter = imageFilterValue(state.imageFilterPreset, state.imageFilterStrength);
}

// Reads the filter preset that applies to this slot (its own override, or
// the global default) into state so the sidebar shows the right value when
// the selected slot changes.
function syncSlotFilterState(slot) {
  state.imageFilterPreset = (slot && slot.dataset.generatorFilterPreset) || state.imageFilter;
}

function backgroundImageOpacity(slot) {
  if (!slot || !slot.hasAttribute('data-generator-background-image')) return 100;
  const value = Number(slot.dataset.generatorBackgroundOpacity);
  return Number.isFinite(value) ? Math.max(0, Math.min(100, Math.round(value))) : 100;
}

function setBackgroundImageOpacity(slot, value = 100) {
  if (!slot || !slot.hasAttribute('data-generator-background-image')) return;
  const opacity = Math.max(0, Math.min(100, Math.round(Number(value) || 0)));
  slot.dataset.generatorBackgroundOpacity = String(opacity);
  slot.style.opacity = slot.hasAttribute('data-filled') ? String(opacity / 100) : '0';
}

function chooseSelectedImageSlot() {
  const slot = selectedImageSlot();
  const input = slot && slot.shadowRoot && slot.shadowRoot.querySelector('input[type="file"]');
  if (input) input.click();
}

function removeSelectedImageSlot() {
  const slot = selectedImageSlot();
  const clear = slot && slot.shadowRoot && slot.shadowRoot.querySelector('[data-act="clear"]');
  if (!clear) return;
  clear.click();
  window.setTimeout(() => buildImageControls(), 0);
}

function resetSelectedImageSlot() {
  const slot = selectedImageSlot();
  if (!slot) return;
  // Drop this slot's own filter override so it goes back to inheriting the
  // global default, without touching the global filter state itself (that
  // would have bled into every other image slot).
  delete slot.dataset.generatorFilterPreset;
  state.imageFilterStrength = DESIGN_BASELINE.imageFilterStrength;
  if (slot.setView) {
    slot.setView({ s: 1, x: 0, y: 0 });
    if (slot.commitView) slot.commitView();
  }
  setBackgroundImageOpacity(slot, 100);
  if (preview.contentDocument) applyImageTreatment(preview.contentDocument);
  buildImageControls();
  syncImageFilterStrengthControls();
}

function syncFieldFromPreview(index, element) {
  const textarea = textFields.querySelector(`textarea[data-index="${index}"]`);
  if (textarea) textarea.value = element.textContent;
}

// Raw text — callers building innerHTML must escapeHtml() it themselves;
// .textContent assignments (syncAiCurrentLayoutButton, the click handler's
// button reset) use it as-is since textContent doesn't interpret markup.
function aiCurrentLayoutButtonLabel() {
  return `Vul "${currentLayout().title}" met AI`;
}

// De labeltekst noemt de actieve layout bij naam — dit houdt hem in sync
// zonder het hele AI-paneel (en eventuele voorstellen) opnieuw te bouwen
// telkens als state.layout verandert (layoutwissel, carousel-slide,
// AI-toepassing, undo/redo, autosave-herstel — die lopen allemaal via
// loadTemplate()).
function syncAiCurrentLayoutButton() {
  const button = aiControls && aiControls.querySelector('#aiGenerateCurrent');
  if (button) button.textContent = aiCurrentLayoutButtonLabel();
}

function buildAiControls(results = []) {
  if (!aiControls) return;
  aiControls.innerHTML = `
    <div class="ai-box">
      <label for="aiCaption">Caption of briefing</label>
      <textarea id="aiCaption" placeholder="Plak hier je briefing, caption of LinkedIn-post. De AI kiest passende templates en vult de tekstlagen slim in."></textarea>
      <button class="primary-action full" type="button" id="aiGenerate">Kies templates + vul teksten</button>
      <button class="reset-button full" type="button" id="aiGenerateCarousel">Maak carousel met AI</button>
      <p class="ai-note">Start hier: de assistent kiest de beste layout, vult alle tekstlagen per template en laat jou daarna finetunen.</p>
      <div class="ai-current-layout-block">
        <button class="reset-button full" type="button" id="aiGenerateCurrent">${escapeHtml(aiCurrentLayoutButtonLabel())}</button>
        <p class="ai-note">Heb je deze layout al gekozen? Het ontwerp blijft dan exact zo — de AI schrijft alleen de tekst.</p>
      </div>
    </div>
    <div class="ai-results" id="aiResults">
      ${results.length ? results.map(aiCandidateCard).join('') : '<p class="empty-state">Nog geen voorstellen.</p>'}
    </div>
  `;

  aiControls.querySelector('#aiGenerateCurrent').addEventListener('click', async () => {
    const caption = aiControls.querySelector('#aiCaption').value.trim();
    const results = aiControls.querySelector('#aiResults');
    const button = aiControls.querySelector('#aiGenerateCurrent');
    if (!caption) {
      results.innerHTML = '<p class="empty-state">Plak eerst een caption of briefing.</p>';
      return;
    }
    button.disabled = true;
    button.textContent = 'AI vult deze layout...';
    results.innerHTML = `<p class="empty-state">AI schrijft tekst voor "${escapeHtml(currentLayout().title)}"...</p>`;
    const analysis = analyzeCaption(caption);
    try {
      const candidates = await requestAiCurrentLayoutCandidate(caption, analysis);
      results.innerHTML = candidates.map(aiCandidateCard).join('');
      bindAiCandidateButtons(candidates, analysis);
    } catch (error) {
      const candidate = {
        layout: state.layout,
        title: currentLayout().title,
        score: 70,
        reason: 'Lokaal voorstel (AI niet bereikbaar) voor de huidige layout.',
      };
      results.innerHTML = `
        <p class="empty-state">OpenAI is nog niet bereikbaar: ${escapeHtml(error.message)} Lokaal voorstel hieronder.</p>
        ${aiCandidateCard(candidate, 0)}
      `;
      bindAiCandidateButtons([candidate], analysis);
    } finally {
      button.disabled = false;
      button.textContent = aiCurrentLayoutButtonLabel();
    }
  });

  aiControls.querySelector('#aiGenerate').addEventListener('click', async () => {
    const caption = aiControls.querySelector('#aiCaption').value.trim();
    const results = aiControls.querySelector('#aiResults');
    const button = aiControls.querySelector('#aiGenerate');
    if (!caption) {
      results.innerHTML = '<p class="empty-state">Plak eerst een caption of briefing.</p>';
      return;
    }
    button.disabled = true;
    button.textContent = 'AI denkt mee...';
    results.innerHTML = '<p class="empty-state">AI maakt voorstellen...</p>';
    const analysis = analyzeCaption(caption);

    try {
      const candidates = await requestAiLayoutCandidates(caption, analysis);
      results.innerHTML = candidates.map(aiCandidateCard).join('');
      bindAiCandidateButtons(candidates, analysis);
    } catch (error) {
      const candidates = recommendAiLayouts(analysis).slice(0, 3);
      results.innerHTML = `
        <p class="empty-state">OpenAI is nog niet bereikbaar: ${escapeHtml(error.message)} Lokale voorstellen hieronder.</p>
        ${candidates.map(aiCandidateCard).join('')}
      `;
      bindAiCandidateButtons(candidates, analysis);
    } finally {
      button.disabled = false;
      button.textContent = 'Kies templates + vul teksten';
    }
  });

  aiControls.querySelector('#aiGenerateCarousel').addEventListener('click', async () => {
    const caption = aiControls.querySelector('#aiCaption').value.trim();
    const results = aiControls.querySelector('#aiResults');
    const button = aiControls.querySelector('#aiGenerateCarousel');
    if (!caption) {
      results.innerHTML = '<p class="empty-state">Plak eerst een caption of briefing.</p>';
      return;
    }
    button.disabled = true;
    button.textContent = 'Carousel maken...';
    results.innerHTML = '<p class="empty-state">AI maakt carousel-slides...</p>';
    const analysis = analyzeCaption(caption);
    try {
      const candidates = await requestAiCarouselCandidates(caption, analysis);
      createCarouselFromAiCandidates(candidates);
      results.innerHTML = `
        <p class="empty-state">Carousel gemaakt met ${candidates.length} slide${candidates.length === 1 ? '' : 's'}.</p>
        ${candidates.map(aiCandidateCard).join('')}
      `;
      bindAiCandidateButtons(candidates, analysis);
    } catch (error) {
      const candidates = localCarouselCandidates(analysis);
      createCarouselFromAiCandidates(candidates);
      results.innerHTML = `
        <p class="empty-state">OpenAI is nog niet bereikbaar: ${escapeHtml(error.message)} Lokale carousel gemaakt.</p>
        ${candidates.map(aiCandidateCard).join('')}
      `;
      bindAiCandidateButtons(candidates, analysis);
    } finally {
      button.disabled = false;
      button.textContent = 'Maak carousel met AI';
    }
  });

  if (results.length) {
    const caption = aiControls.querySelector('#aiCaption').value.trim();
    bindAiCandidateButtons(results, analyzeCaption(caption));
  }
}

function createCarouselFromAiCandidates(candidates) {
  const usable = candidates.filter((candidate) => LAYOUTS.some((layout) => layout.key === candidate.layout)).slice(0, 5);
  if (!usable.length) return;
  pushUndoCheckpoint();
  saveActiveCarouselSlide();
  state.carouselSlides = usable.map((candidate, index) => createCarouselSlide(
    index + 1,
    candidate.layout,
    state.format,
    null,
    candidate.draft || null
  ));
  state.carouselSlides.forEach((slide, index) => {
    slide.title = usable[index].slideTitle || usable[index].title || `Slide ${index + 1}`;
  });
  state.activeSlideIndex = 0;
  const first = activeCarouselSlide();
  state.layout = first.layout;
  state.format = first.format;
  pendingTemplateCarryover = null;
  pendingAiDraft = first.draft;
  pendingSidebarFocus = carouselControls;
  layoutSelect.value = state.layout;
  renderTemplateGallery();
  renderCarouselControls();
  loadTemplate();
  scheduleAutosave();
  showToast('Carousel vervangen door AI-voorstel', { onAction: undoLast });
}

function localCarouselCandidates(analysis) {
  const ranked = recommendAiLayouts(analysis).filter((candidate) => candidate.score > 0);
  const fallbackLayout = ranked[0] || recommendAiLayouts(analysis)[0] || LAYOUTS[0];
  const pick = (matcher, fallback = fallbackLayout) => (
    ranked.find((candidate) => matcher(`${candidate.layout} ${candidate.title}`.toLowerCase())) || fallback
  );
  const hookLayout = pick((value) => /quote|statement|thought|aankondiging|module|visual|foto/.test(value));
  const explainLayout = pick((value) => /tips|stappen|werkwijze|process|workflow|kennis|module|feature/.test(value));
  const proofLayout = pick((value) => /stat|cijfer|prijs|proof|review|testimonial|case/.test(value), explainLayout);
  const ctaLayout = pick((value) => /conversion|actie|aanbieding|event|webinar|vacature|demo|prijs/.test(value), hookLayout);
  const bullets = analysis.bullets && analysis.bullets.length ? analysis.bullets : [analysis.body, analysis.headline].filter(Boolean);
  const slides = [
    {
      source: hookLayout,
      slideTitle: 'Hook',
      reason: 'Sterke openingsslide met de kernboodschap.',
      draft: {
        ...analysis,
        eyebrow: analysis.eyebrow || 'Update',
        headline: smartTruncate(analysis.headline, 54),
        body: smartTruncate(analysis.body, 95),
        bullets,
      },
    },
    {
      source: explainLayout,
      slideTitle: 'Uitleg',
      reason: 'Verdiept de boodschap met korte uitleg of stappen.',
      draft: {
        ...analysis,
        eyebrow: 'Waarom dit telt',
        headline: smartTruncate(bullets[0] || analysis.headline, 58),
        body: smartTruncate(bullets[1] || analysis.body, 110),
        bullets,
      },
    },
    {
      source: proofLayout,
      slideTitle: analysis.number ? 'Bewijs' : 'Context',
      reason: analysis.number ? 'Gebruikt het cijfer als bewijs.' : 'Geeft extra context voor de lezer.',
      draft: {
        ...analysis,
        eyebrow: analysis.number ? 'In cijfers' : 'Context',
        headline: smartTruncate(analysis.number ? `${analysis.number} ${analysis.headline}` : (bullets[1] || analysis.headline), 58),
        body: smartTruncate(bullets[2] || analysis.body, 110),
        number: analysis.number,
        bullets,
      },
    },
    {
      source: ctaLayout,
      slideTitle: 'Afsluiter',
      reason: 'Sluit af met een duidelijke actie.',
      draft: {
        ...analysis,
        eyebrow: 'Volgende stap',
        headline: smartTruncate((analysis.cta || analysis.headline).replace(/\s*→$/, ''), 48),
        body: smartTruncate(analysis.body, 95),
        cta: analysis.cta,
        bullets,
      },
    },
  ];
  return slides.map((slide, index) => ({
    layout: slide.source.layout,
    title: slide.source.title,
    slideTitle: slide.slideTitle,
    score: Math.max(60, 92 - index * 6),
    reason: slide.reason,
    draft: normalizeAiDraft(slide.draft),
  }));
}

function selectImageSlotFromPreview(slot) {
  const index = state.imageSlots.indexOf(slot);
  if (index < 0) return null;
  state.selectedImageSlot = index;
  buildImageControls();
  highlightSelectedImageSlot({ selectSidebar: true });
  setSelectedElement('image', imageSlotLabel(slot, index), { scrollSidebar: true });
  return slot;
}

function selectLogoFromPreview(doc, logo) {
  if (!logo) return null;
  doc.querySelectorAll('[data-generator-logo]').forEach((item) => {
    item.dataset.generatorLogoSelected = item === logo ? 'true' : 'false';
  });
  selectPreviewElement(doc, logo, 'Logo');
  setSelectedElement('logo', 'Logo', { scrollSidebar: true });
  return logo;
}

function selectedLogoElement() {
  const doc = preview.contentDocument;
  if (!doc) return null;
  return doc.querySelector('[data-generator-logo-selected="true"]') ||
    doc.querySelector('[data-generator-element-selected="true"][data-generator-logo]') ||
    doc.querySelector(logoSelector());
}

async function requestAiLayoutCandidates(caption, fallbackAnalysis) {
  return requestAiCandidates(caption, fallbackAnalysis, 'single');
}

async function requestAiCarouselCandidates(caption, fallbackAnalysis) {
  return requestAiCandidates(caption, fallbackAnalysis, 'carousel');
}

// Beperkt de AI tot de al-gekozen layout: geen andere template kan terugkomen,
// het ontwerp blijft dus altijd behouden.
async function requestAiCurrentLayoutCandidate(caption, fallbackAnalysis) {
  return requestAiCandidates(caption, fallbackAnalysis, 'current', [currentLayout()]);
}

async function requestAiCandidates(caption, fallbackAnalysis, mode = 'single', layoutsOverride = null) {
  const layoutManifest = await buildAiLayoutManifest(layoutsOverride || LAYOUTS);
  const response = await fetch('/api/ai-fill', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      caption,
      brand: APP_CONFIG.brand?.name || state.brand,
      brandKey: state.brand,
      format: state.format,
      mode,
      maxSlides: mode === 'carousel' ? 5 : 3,
      layouts: layoutManifest,
    }),
  });

  const payload = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(payload.error || `API gaf status ${response.status}.`);
  }

  const limit = mode === 'carousel' ? 5 : mode === 'current' ? 1 : 3;
  return normalizeAiCandidates(payload, fallbackAnalysis, limit);
}

function normalizeAiCandidates(payload, fallbackAnalysis, limit = 3) {
  let source = payload;
  if (payload.text) {
    try {
      source = JSON.parse(payload.text);
    } catch {
      throw new Error('OpenAI gaf geen bruikbare JSON terug.');
    }
  }

  const candidates = Array.isArray(source.candidates) ? source.candidates : [];
  const normalized = candidates
    .map((candidate) => {
      const layout = LAYOUTS.find((item) => item.key === candidate.layout);
      if (!layout) return null;
      return {
        layout: layout.key,
        title: candidate.title || layout.title,
        slideTitle: candidate.slideTitle || candidate.slide_title || candidate.title || layout.title,
        reason: candidate.reason || 'OpenAI kiest deze layout als beste match.',
        score: Math.max(0, Math.min(100, Math.round(Number(candidate.score) || 0))),
        draft: normalizeAiDraft({ ...fallbackAnalysis, ...(candidate.draft || {}) }),
      };
    })
    .filter(Boolean)
    .slice(0, limit);

  if (!normalized.length) {
    throw new Error('OpenAI koos geen bestaande layout.');
  }

  return normalized;
}

async function buildAiLayoutManifest(layouts = LAYOUTS) {
  const basePath = APP_CONFIG.templates && APP_CONFIG.templates.basePath;
  const format = FORMATS.some((item) => item.key === state.format) ? state.format : (APP_CONFIG.defaults && APP_CONFIG.defaults.format) || 'square';
  const manifest = await Promise.all(layouts.map(async (layout) => {
    const fields = await readAiLayoutFields(basePath, layout.key, format);
    return {
      key: layout.key,
      title: layout.title,
      format,
      fields,
    };
  }));
  return manifest;
}

async function readAiLayoutFields(basePath, layoutKey, format) {
  if (!basePath || !layoutKey || !format) return [];
  try {
    const response = await fetch(`${basePath}/${layoutKey}/${format}.html`, { cache: 'no-store' });
    if (!response.ok) return [];
    const html = await response.text();
    const doc = new DOMParser().parseFromString(html, 'text/html');
    return aiFieldsFromDocument(doc).slice(0, 12);
  } catch {
    return [];
  }
}

function aiFieldsFromDocument(doc) {
  const selector = APP_CONFIG.textSelector || DEFAULT_TEXT_SELECTOR;
  const explicit = uniqueElements([...doc.querySelectorAll('[data-generator-text]'), ...doc.querySelectorAll(selector)]);
  return explicit
    .filter((element) => cleanEditableText(element.textContent).length > 1)
    .filter((element, index, elements) => !elements.some((other) => other !== element && element.contains(other) && !hasDirectText(element)))
    .map((element, index, elements) => {
      const label = textElementLabel(element, index, elements);
      const role = aiRoleForTextElement(element, index, elements.length, label);
      const current = cleanEditableText(element.textContent);
      return {
        id: `f${index}`,
        label,
        role,
        current,
        maxLength: aiMaxLengthForRole(role, current),
      };
    });
}

function aiRoleForTextElement(element, index, total, label = '') {
  const className = String(element && element.className || '').toLowerCase();
  const text = cleanEditableText(element && element.textContent);
  const signature = `${className} ${label}`.toLowerCase();
  if (/website|url|site|footer|handle/.test(signature) || /\b[a-z0-9-]+\.(nl|com|be|de|eu)\b/i.test(text)) return 'website';
  if (/cta|button|actie|link/.test(signature) || /^(meld|bekijk|probeer|start|lees|ontdek|vraag|neem)\b/i.test(text)) return 'cta';
  if (/stat|metric|cijfer|prijs|price|num/.test(signature) || /^[€$]?\s?\d[\d.,]*\s?[%+]?/.test(text)) return 'number';
  if (/quote|review|testimonial/.test(signature) || /^[“"']/.test(text)) return 'quote';
  if (/naam|name|byline|author/.test(signature)) return 'name';
  if (/functie|role|job|meta/.test(signature)) return 'role';
  if (/datum|date|time|tijd/.test(signature)) return 'date';
  if (/label|eyebrow|kicker|badge|tag|pill|categorie/.test(signature)) return 'eyebrow';
  if (/titel|title|headline|heading|hero/.test(signature) || index === 0 || (index === 1 && total <= 3)) return 'headline';
  if (/subtitel|subtitle|body|caption|intro|copy|paragraph|text/.test(signature)) return 'body';
  if (text.length <= 28 && text === text.toUpperCase() && /[A-Z]/.test(text)) return 'eyebrow';
  if (index === total - 1 && total > 3) return 'cta';
  return index <= 1 ? 'headline' : 'body';
}

function aiMaxLengthForRole(role, current = '') {
  if (role === 'eyebrow') return 28;
  if (role === 'headline') return Math.max(32, Math.min(72, current.length + 18));
  if (role === 'body') return 120;
  if (role === 'cta') return 26;
  if (role === 'number') return 18;
  if (role === 'quote') return 110;
  if (role === 'name') return 36;
  if (role === 'role') return 52;
  if (role === 'date') return 32;
  if (role === 'website') return 32;
  return 80;
}

function normalizeAiDraft(draft = {}) {
  const directFields = Object.fromEntries(Object.entries(draft).filter(([key, value]) => (
    /^f\d+$/.test(key) && typeof value === 'string' && value.trim()
  )));
  const nestedFields = draft.fields && typeof draft.fields === 'object' ? draft.fields : {};
  return {
    ...draft,
    bullets: Array.isArray(draft.bullets) ? draft.bullets.filter(Boolean) : [],
    fields: { ...directFields, ...nestedFields },
  };
}

function aiCandidateCard(candidate, index) {
  const score = candidate.score ? `<em>${candidate.score}% match</em>` : '';
  const fieldCount = candidate.draft && candidate.draft.fields ? Object.keys(candidate.draft.fields).length : 0;
  const details = fieldCount ? `<small>${fieldCount} tekstlagen gevuld</small>` : '';
  const title = candidate.slideTitle && candidate.slideTitle !== candidate.title
    ? `${candidate.slideTitle} · ${candidate.title}`
    : candidate.title;
  return `<button class="ai-candidate" type="button" data-ai-candidate="${index}">
    <strong>${escapeHtml(title)}${score}</strong>
    <span>${escapeHtml(candidate.reason)}</span>
    ${details}
  </button>`;
}

function bindAiCandidateButtons(candidates, analysis) {
  aiControls.querySelectorAll('[data-ai-candidate]').forEach((button) => {
    button.addEventListener('click', () => {
      const candidate = candidates[Number(button.dataset.aiCandidate)];
      if (!candidate) return;
      applyAiCandidate(candidate, analysis);
    });
  });
}

function analyzeCaption(caption) {
  const clean = caption.replace(/\s+/g, ' ').trim();
  const hashtags = [...clean.matchAll(/#[\p{L}\p{N}_-]+/gu)].map((match) => match[0]);
  const withoutTags = clean.replace(/#[\p{L}\p{N}_-]+/gu, '').trim();
  const sentences = withoutTags.split(/(?<=[.!?])\s+|\n+/).map((item) => item.trim()).filter(Boolean);
  const numbers = clean.match(/(?:€\s*)?\d+(?:[.,]\d+)?\s*(?:%|x|uur|uren|dagen|weken|maanden|jaar|\/\s*maand)?/gi) || [];
  const quoted = clean.match(/[“"]([^”"]{8,180})[”"]/);
  const lower = clean.toLowerCase();
  const bullets = sentences.slice(0, 4).map((item) => smartTruncate(stripLeadIn(item), 96));
  const headline = smartTruncate(stripLeadIn(sentences[0] || clean), 78);
  const body = smartTruncate(sentences.find((item) => item.length > headline.length + 12) || sentences[1] || clean, 150);
  const cta = inferCta(lower);
  const eyebrow = inferEyebrow(lower, hashtags);
  return {
    raw: caption,
    lower,
    headline,
    body,
    bullets,
    number: numbers[0] || '',
    quote: quoted ? smartTruncate(quoted[1], 150) : '',
    cta,
    eyebrow,
    tag: hashtags[0] ? hashtags[0].replace('#', '').replace(/[-_]/g, ' ') : eyebrow,
  };
}

function recommendAiLayouts(analysis) {
  const rules = [
    { match: ['vacature', 'werken bij', 'collega', 'team zoekt', 'solliciteer'], layout: ['vacature', 'team'], reason: 'De caption lijkt op recruitment of teamcommunicatie.' },
    { match: ['webinar', 'event', 'demo', 'meld je aan', 'sessie', 'training'], layout: ['webinar', 'event', 'demo'], reason: 'Er zit een evenement, demo of aanmeldmoment in.' },
    { match: ['tip', 'tips', 'stap', 'stappen', 'zo doe je', 'checklist'], layout: ['tips', 'stappen', 'werkwijze', 'process', 'kennis'], reason: 'De tekst is praktisch en werkt goed als tips of stappenplan.' },
    { match: ['review', 'klant', 'case', 'testimonial', 'ervaring', 'resultaat'], layout: ['review', 'testimonial', 'case', 'klant'], reason: 'De caption leest als klantbewijs of case.' },
    { match: ['€', 'prijs', 'maand', 'pakket', 'gratis', 'aanbieding', 'sales'], layout: ['prijs', 'aanbieding', 'conversion', 'zzp'], reason: 'De caption bevat aanbod-, prijs- of conversiesignalen.' },
    { match: ['module', 'feature', 'functie', 'nieuw', 'lancering', 'update'], layout: ['module', 'feature', 'aankondiging'], reason: 'De caption kondigt een productfunctie of module aan.' },
    { match: ['voor en na', 'before', 'after', 'vs', 'versus', 'vergelijk'], layout: ['before', 'after', 'vs', 'papier'], reason: 'De tekst vraagt om vergelijking of voor-na-opbouw.' },
    { match: ['foto', 'beeld', 'sfeer', 'collage', 'achter de schermen'], layout: ['foto', 'visual', 'collage'], reason: 'De caption is visueel en past bij een foto- of collage-template.' },
  ];

  return LAYOUTS.map((layout) => {
    const haystack = `${layout.key} ${layout.title}`.toLowerCase();
    let score = 0;
    const reasons = [];
    rules.forEach((rule) => {
      const captionHit = rule.match.some((word) => analysis.lower.includes(word));
      const layoutHit = rule.layout.some((word) => haystack.includes(word));
      if (captionHit && layoutHit) {
        score += 10;
        reasons.push(rule.reason);
      } else if (layoutHit) {
        score += 1;
      }
    });
    if (analysis.number && /\b(stat|cijfer|metric|proof|prijs|aanbieding)\b/.test(haystack)) {
      score += 8;
      reasons.push('Er staat een cijfer of prijs in de caption.');
    }
    if (analysis.quote && /\b(quote|review|testimonial|leadership)\b/.test(haystack)) {
      score += 8;
      reasons.push('Er staat een quote in de caption.');
    }
    if (!score && /\b(quote|thought|aankondiging|module|post)\b/.test(haystack)) score = 2;
    return {
      layout: layout.key,
      title: layout.title,
      score,
      reason: reasons[0] || 'Deze layout is breed inzetbaar voor de aangeleverde caption.',
    };
  }).sort((a, b) => b.score - a.score);
}

function applyAiCandidate(candidate, analysis) {
  saveActiveCarouselSlide();
  pendingTemplateCarryover = null;
  pendingAiDraft = candidate.draft || analysis;
  const sameLayout = state.layout === candidate.layout;
  state.layout = candidate.layout;
  const slide = activeCarouselSlide();
  if (slide) {
    slide.layout = state.layout;
    slide.format = state.format;
    slide.snapshot = null;
    slide.draft = pendingAiDraft;
  }
  layoutSelect.value = state.layout;
  updateTemplateGalleryActive();
  renderCarouselControls();
  if (sameLayout && preview.contentDocument) {
    applyAiDraftToCurrentTemplate(pendingAiDraft);
    if (slide) {
      slide.snapshot = captureTemplateCarryover(preview.contentDocument);
      slide.draft = null;
    }
    pendingAiDraft = null;
  } else {
    loadTemplate();
  }
  setSidebarSelection(aiControls);
}

function applyAiDraftToCurrentTemplate(analysis) {
  const doc = preview.contentDocument;
  if (!doc) return;
  const elements = findEditableTextNodes(doc);
  elements.forEach((element, index) => {
    const next = aiTextForElement(element, index, elements.length, analysis, elements);
    if (next) {
      setEditableTextValue(element, next);
      setTextVisibility(element, true);
    }
  });
  buildTextFields(doc);
  highlightSelectedField({ scrollSidebar: false });
  scrollSidebarControl(textFields);
}

function aiTextForElement(element, index, total, analysis, elements = state.fields) {
  const fields = analysis && analysis.fields && typeof analysis.fields === 'object' ? analysis.fields : {};
  const direct = fields[`f${index}`];
  if (typeof direct === 'string' && direct.trim()) return smartTruncate(direct, 160);
  const label = textElementLabel(element, index, elements);
  const role = aiRoleForTextElement(element, index, total, label);
  const className = String(element.className || '').toLowerCase();
  const current = cleanEditableText(element.textContent);
  const isTiny = current.length <= 4 || /^[0-9]{1,2}$/.test(current);
  if (/stars/.test(className) || /^★+$/.test(current)) return current;
  if (/mono/.test(className) && /^[0-9]{1,2}$/.test(current)) return current;
  if (role === 'website') return current;
  if (role === 'eyebrow') return smartTruncate(analysis.eyebrow || analysis.tag, 34).toUpperCase();
  if (role === 'number') {
    return smartTruncate(analysis.number || analysis.headline, 34);
  }
  if (role === 'quote') return analysis.quote ? `“${analysis.quote}”` : smartTruncate(analysis.headline, 120);
  if (role === 'name') return inferName(analysis.raw) || current || 'Naam Achternaam';
  if (role === 'role') return inferRole(analysis.raw) || current || 'Functie of team';
  if (role === 'date') return inferDate(analysis.raw) || current;
  if (role === 'cta') return analysis.cta;
  if (role === 'headline' || index === 0 || (index === 1 && isTiny)) return smartTruncate(analysis.headline, 72);
  if (role === 'body') {
    const bullet = analysis.bullets[Math.max(0, Math.min(index - 1, analysis.bullets.length - 1))];
    return smartTruncate(bullet || analysis.body, 132);
  }
  if (total > 5 && index > 1 && analysis.bullets[index - 2]) return analysis.bullets[index - 2];
  return index === total - 1 ? analysis.cta : smartTruncate(analysis.body, 120);
}

function inferEyebrow(lower, hashtags) {
  if (lower.includes('vacature') || lower.includes('collega')) return 'Vacature';
  if (lower.includes('webinar') || lower.includes('demo')) return 'Demo';
  if (lower.includes('tip') || lower.includes('stap')) return 'Tips';
  if (lower.includes('case') || lower.includes('klant')) return 'Klantcase';
  if (lower.includes('nieuw') || lower.includes('lancering')) return 'Nieuw';
  if (lower.includes('prijs') || lower.includes('gratis')) return 'Aanbieding';
  return hashtags[0] ? hashtags[0].replace('#', '') : 'Update';
}

function inferCta(lower) {
  if (lower.includes('solliciteer')) return 'Solliciteer nu →';
  if (lower.includes('meld je aan') || lower.includes('webinar')) return 'Meld je aan →';
  if (lower.includes('demo')) return 'Plan je demo →';
  if (lower.includes('download')) return 'Download nu →';
  if (lower.includes('lees')) return 'Lees meer →';
  if (lower.includes('gratis')) return 'Start gratis →';
  return 'Lees meer →';
}

function inferName(value) {
  const match = value.match(/\b(?:door|van)\s+([A-ZÀ-Ý][\p{L}'-]+(?:\s+[A-ZÀ-Ý][\p{L}'-]+){0,2})/u);
  return match ? match[1] : '';
}

function inferRole(value) {
  const match = value.match(/\b(?:functie|rol|team)\s*[:\-]\s*([^.\n]{3,60})/i);
  return match ? smartTruncate(match[1], 60) : '';
}

function inferDate(value) {
  const match = String(value || '').match(/\b(?:\d{1,2}\s+(?:jan|feb|mrt|apr|mei|jun|jul|aug|sep|okt|nov|dec)[a-z]*|\d{1,2}[/-]\d{1,2}(?:[/-]\d{2,4})?|\d{1,2}[:.]\d{2})\b/i);
  return match ? match[0] : '';
}

function stripLeadIn(value) {
  return String(value || '').replace(/^(nieuw|update|tip|case|vacature|webinar)\s*[:\-]\s*/i, '').trim();
}

function smartTruncate(value, max) {
  const text = cleanEditableText(value);
  if (text.length <= max) return text;
  const cut = text.slice(0, max + 1);
  const atSpace = cut.lastIndexOf(' ');
  return `${cut.slice(0, atSpace > max * 0.55 ? atSpace : max).replace(/[,.!?;:]$/, '')}...`;
}

function buildStaticControls() {
  const logos = currentTemplateLogos();
  logoControls.innerHTML = `
    <button class="reset-button full" type="button" id="resetLogo">Reset logo</button>
    ${logos.length ? `<div class="control-row">
      <label><span>Logo's in template</span><span>${logos.length}</span></label>
      <div class="logo-visibility-list">
        ${logos.map((logo, index) => {
          const visible = logo.dataset.generatorLogoVisible !== 'false';
          return `<label class="visibility-toggle logo-toggle" for="logo-visible-${index}">
            <input id="logo-visible-${index}" type="checkbox" data-logo-visible-index="${index}" ${visible ? 'checked' : ''}>
            <span>${visible ? 'Logo aan' : 'Logo uit'} ${logos.length > 1 ? index + 1 : ''}</span>
          </label>`;
        }).join('')}
      </div>
    </div>` : ''}
    <div class="control-row">
      <label for="logoScale"><span>Grootte</span><span id="logoScaleValue">${state.logoScale}%</span></label>
      <input id="logoScale" type="range" min="25" max="250" step="1" value="${state.logoScale}">
    </div>
    <div class="control-row">
      <label><span>Kleur</span><span>logo</span></label>
      <div class="color-input">
        <input id="logoColor" type="color" value="${state.logoColor}">
        <input id="logoColorText" type="text" value="${state.logoColor}">
      </div>
      ${brandSwatches('logo')}
    </div>
    <div class="control-row">
      <label><span>Weergave</span><span>kleur</span></label>
      <div class="segmented" id="logoMode">
        <button type="button" data-mode="original">Origineel</button>
        <button type="button" data-mode="color">Kleur</button>
        <button type="button" data-mode="white">Wit</button>
      </div>
    </div>
  `;

  colorControls.innerHTML = `
    <button class="reset-button full" type="button" id="resetColors">Reset kleuren</button>
    ${colorControl('rust', 'Accent', state.colors.rust)}
    ${colorControl('dark', 'Donker', state.colors.dark)}
    ${colorControl('stone', 'Stone', state.colors.stone)}
    ${colorControl('textSoft', 'Zachte tekst', state.colors.textSoft)}
  `;

  backgroundControls.innerHTML = `
    <button class="reset-button full" type="button" id="resetBackgroundColor">Reset achtergrondkleur</button>
    <div class="color-token-card">
      <div class="color-token-head">
        <span>Huidige achtergrond</span>
        <span class="color-token-value" id="backgroundColorValue">${state.colors.offwhite}</span>
      </div>
      <div class="token-swatches">
        ${tokenSwatches('offwhite')}
      </div>
      <details class="advanced-color">
        <summary>Eigen achtergrondkleur</summary>
        <div class="color-input">
          <input id="backgroundColor" type="color" value="${state.colors.offwhite}">
          <input id="backgroundColorText" type="text" value="${state.colors.offwhite}">
        </div>
      </details>
    </div>
  `;

  systemControls.innerHTML = `
    <button class="reset-button full" type="button" id="resetSystem">Reset design system</button>
    <div class="control-row">
      <label><span>Paletten</span><span>merk</span></label>
      <div class="preset-grid">
        ${Object.entries(SYSTEM_PRESETS).map(([key, preset]) => `<button class="preset-button" type="button" data-system-preset="${key}">
          <strong>${preset.label}</strong><span>${preset.note}</span>
        </button>`).join('')}
      </div>
    </div>
    <div class="control-row">
      <label><span>Domeinkleuren</span><span>accent</span></label>
      <div class="swatch-row">
        ${DOMAIN_COLORS.map((item) => `<button class="swatch" type="button" title="${item.label}" data-domain-color="${item.color}" style="background:${item.color}"></button>`).join('')}
      </div>
    </div>
    <div class="control-row">
      <label><span>Brandkleuren</span><span>accent</span></label>
      ${brandSwatches('accent')}
    </div>
    <div class="control-row">
      <label><span>Typografie</span><span>preset</span></label>
      <div class="preset-grid">
        <button class="preset-button" type="button" data-type-preset="display"><strong>Display</strong><span>bold · tight</span></button>
        <button class="preset-button" type="button" data-type-preset="eyebrow"><strong>Eyebrow</strong><span>caps · .3em</span></button>
        <button class="preset-button" type="button" data-type-preset="body"><strong>Body</strong><span>light · relaxed</span></button>
        <button class="preset-button" type="button" data-type-preset="quote"><strong>Quote</strong><span>italic only</span></button>
      </div>
    </div>
    <div class="control-row">
      <label><span>Fotobehandeling</span><span>brand</span></label>
      <div class="segmented" id="imageFilter">
        <button type="button" data-filter="brand">Brand</button>
        <button type="button" data-filter="soft">Zacht</button>
        <button type="button" data-filter="color">Kleur</button>
      </div>
    </div>
    <div class="control-row">
      <label for="globalImageFilterStrength"><span>Filtersterkte</span><span id="globalImageFilterStrengthValue">${state.imageFilterStrength}%</span></label>
      <input id="globalImageFilterStrength" type="range" min="0" max="150" step="1" value="${state.imageFilterStrength}">
    </div>
    <div class="control-row">
      <label for="accentWeight"><span>Accentbalk</span><span id="accentWeightValue">${state.accentWeight}px</span></label>
      <input id="accentWeight" type="range" min="0" max="18" step="1" value="${state.accentWeight}">
    </div>
    <div class="control-row">
      <label><span>Hoeken</span><span>merk</span></label>
      <div class="segmented" id="cornerStyle">
        <button type="button" data-corner="sharp">Scherp</button>
        <button type="button" data-corner="subtle">Subtiel</button>
        <button type="button" data-corner="pill">Rond</button>
      </div>
    </div>
  `;

  logoControls.querySelector('#resetLogo').addEventListener('click', resetLogoControls);
  logoControls.querySelectorAll('[data-logo-visible-index]').forEach((checkbox) => {
    checkbox.addEventListener('change', () => {
      const logo = currentTemplateLogos()[Number(checkbox.dataset.logoVisibleIndex)];
      if (!logo) return;
      setLogoVisibility(logo, checkbox.checked);
      checkbox.nextElementSibling.textContent = `${checkbox.checked ? 'Logo aan' : 'Logo uit'} ${currentTemplateLogos().length > 1 ? Number(checkbox.dataset.logoVisibleIndex) + 1 : ''}`;
      const selectedToggle = selectedElementControls.querySelector('#selectedLogoVisible');
      if (selectedToggle && logo.dataset.generatorLogoSelected === 'true') {
        selectedToggle.checked = checkbox.checked;
        selectedToggle.nextElementSibling.textContent = checkbox.checked ? 'Logo staat aan' : 'Logo staat uit';
      }
    });
  });
  colorControls.querySelector('#resetColors').addEventListener('click', resetColorControls);
  backgroundControls.querySelector('#resetBackgroundColor').addEventListener('click', resetBackgroundColor);
  systemControls.querySelector('#resetSystem').addEventListener('click', resetSystemControls);

  logoControls.querySelector('#logoScale').addEventListener('input', (event) => {
    state.logoScale = Number(event.target.value);
    logoControls.querySelector('#logoScaleValue').textContent = `${state.logoScale}%`;
    applyDesignControls(preview.contentDocument);
  });

  bindColorPair('logoColor', 'logoColorText', (value) => {
    state.logoColor = value;
    state.logoMode = 'color';
    updateSegmented(logoControls.querySelector('#logoMode'), state.logoMode);
    applyDesignControls(preview.contentDocument);
  });

  logoControls.querySelector('#logoMode').addEventListener('click', (event) => {
    const button = event.target.closest('[data-mode]');
    if (!button) return;
    state.logoMode = button.dataset.mode;
    updateSegmented(logoControls.querySelector('#logoMode'), state.logoMode);
    applyDesignControls(preview.contentDocument);
  });
  updateSegmented(logoControls.querySelector('#logoMode'), state.logoMode);
  logoControls.querySelectorAll('[data-brand-color][data-color-target="logo"]').forEach((button) => {
    button.addEventListener('click', () => {
      const value = button.dataset.brandColor;
      state.logoColor = value;
      state.logoMode = 'color';
      logoControls.querySelector('#logoColor').value = value;
      logoControls.querySelector('#logoColorText').value = value;
      updateSegmented(logoControls.querySelector('#logoMode'), state.logoMode);
      applyDesignControls(preview.contentDocument);
    });
  });

  colorControls.querySelectorAll('[data-color-key]').forEach((input) => {
    const text = colorControls.querySelector(`[data-color-text="${input.dataset.colorKey}"]`);
    bindColorElements(input, text, (value) => {
      state.colors[input.dataset.colorKey] = value;
      updateColorTokenLabel(input.dataset.colorKey, value);
      applyDesignControls(preview.contentDocument);
    });
  });
  colorControls.querySelectorAll('[data-color-token]').forEach((button) => {
    button.addEventListener('click', () => {
      setColorToken(button.dataset.colorToken, button.dataset.color);
    });
  });
  backgroundControls.querySelectorAll('[data-color-token="offwhite"]').forEach((button) => {
    button.addEventListener('click', () => {
      setBackgroundColor(button.dataset.color);
    });
  });
  colorControls.querySelectorAll('[data-brand-color][data-color-target="accent"]').forEach((button) => {
    button.addEventListener('click', () => {
      setAccentColor(button.dataset.brandColor);
    });
  });
  colorControls.querySelectorAll('[data-brand-color][data-color-target="background"]').forEach((button) => {
    button.addEventListener('click', () => {
      setBackgroundColor(button.dataset.brandColor);
    });
  });

  bindColorPair('backgroundColor', 'backgroundColorText', (value) => {
    setBackgroundColor(value);
  });

  systemControls.addEventListener('click', (event) => {
    const presetButton = event.target.closest('[data-system-preset]');
    if (presetButton) {
      applySystemPreset(presetButton.dataset.systemPreset);
      return;
    }
    const domainButton = event.target.closest('[data-domain-color]');
    if (domainButton) {
      setAccentColor(domainButton.dataset.domainColor);
      return;
    }
    const typeButton = event.target.closest('[data-type-preset]');
    if (typeButton) {
      applyTypePreset(typeButton.dataset.typePreset);
      return;
    }
    const filterButton = event.target.closest('[data-filter]');
    if (filterButton) {
      state.imageFilter = filterButton.dataset.filter;
      state.imageFilterPreset = state.imageFilter;
      updateSegmented(systemControls.querySelector('#imageFilter'), state.imageFilter, 'filter');
      const slotFilter = imageControls.querySelector('#slotFilter');
      if (slotFilter) updateSegmented(slotFilter, state.imageFilterPreset, 'slotFilter');
      applyDesignControls(preview.contentDocument);
      return;
    }
    const cornerButton = event.target.closest('[data-corner]');
    if (cornerButton) {
      state.cornerStyle = cornerButton.dataset.corner;
      updateSegmented(systemControls.querySelector('#cornerStyle'), state.cornerStyle, 'corner');
      applyDesignControls(preview.contentDocument);
    }
  });

  systemControls.querySelector('#accentWeight').addEventListener('input', (event) => {
    state.accentWeight = Number(event.target.value);
    systemControls.querySelector('#accentWeightValue').textContent = `${state.accentWeight}px`;
    applyDesignControls(preview.contentDocument);
  });
  systemControls.querySelector('#globalImageFilterStrength').addEventListener('input', (event) => {
    state.imageFilterStrength = Number(event.target.value);
    systemControls.querySelector('#globalImageFilterStrengthValue').textContent = `${state.imageFilterStrength}%`;
    syncImageFilterStrengthControls();
    applyDesignControls(preview.contentDocument);
  });
  updateSegmented(systemControls.querySelector('#imageFilter'), state.imageFilter, 'filter');
  updateSegmented(systemControls.querySelector('#cornerStyle'), state.cornerStyle, 'corner');
}

function colorControl(key, label, value) {
  return `<div class="color-token-card">
    <div class="color-token-head">
      <span>${label}</span>
      <span class="color-token-value" data-color-value-label="${key}">${value}</span>
    </div>
    <div class="token-swatches">
      ${tokenSwatches(key)}
    </div>
    <details class="advanced-color">
      <summary>Eigen kleur</summary>
      <div class="color-input">
        <input type="color" data-color-key="${key}" value="${value}">
        <input type="text" data-color-text="${key}" value="${value}">
      </div>
    </details>
  </div>`;
}

function buildStyleControls() {
  if (!state.fields.length) {
    styleControls.innerHTML = '<p class="empty-state">Geen stijlelementen gevonden.</p>';
    return;
  }
  const current = state.fields[state.selectedField] || state.fields[0];
  const computed = current.ownerDocument.defaultView.getComputedStyle(current);
  const values = textStyleValues(current);
  const color = normalizeColor(current.style.color || computed.color);
  const size = values.size;
  const lineHeight = values.lineHeight;
  const align = values.align;
  const moveX = values.moveX;
  const moveY = values.moveY;

  styleControls.innerHTML = `
    <button class="reset-button full" type="button" id="resetSelectedStyle">Reset elementstijl</button>
    <div class="control-row">
      <label for="styleTarget"><span>Element</span><span>tekstlaag</span></label>
      <select id="styleTarget">
        ${state.fields.map((element, index) => `<option value="${index}">${index + 1}. ${escapeHtml(textElementLabel(element, index, state.fields))} · ${escapeHtml(shortText(element.textContent))}</option>`).join('')}
      </select>
    </div>
    <div class="control-row">
      <label for="fontSize"><span>Tekstgrootte</span><span id="fontSizeValue">${size}px</span></label>
      ${rangeWithNumber(
        `<input id="fontSize" type="range" min="8" max="360" step="1" value="${size}">`,
        `id="fontSizeNumber" min="8" max="360" step="1" value="${size}" aria-label="Tekstgrootte in pixels"`
      )}
    </div>
    <div class="control-row">
      <label for="lineHeight"><span>Regelhoogte</span><span id="lineHeightValue">${lineHeight}</span></label>
      <input id="lineHeight" type="range" min="0.75" max="2.4" step="0.05" value="${lineHeight}">
    </div>
    <div class="control-row">
      <label><span>Tekstkleur</span><span>${color}</span></label>
      <div class="color-input">
        <input id="textColor" type="color" value="${color}">
        <input id="textColorText" type="text" value="${color}">
      </div>
      ${brandSwatches('text')}
    </div>
    <div class="control-row">
      <label><span>Uitlijning</span><span>tekst</span></label>
      <div class="segmented" id="textAlign">
        <button type="button" data-align="left">Links</button>
        <button type="button" data-align="center">Midden</button>
        <button type="button" data-align="right">Rechts</button>
      </div>
    </div>
    <div class="control-row">
      <label for="textMoveX"><span>Positie X</span><span id="textMoveXValue">${moveX}px</span></label>
      ${rangeWithNumber(
        `<input id="textMoveX" type="range" min="-600" max="600" step="1" value="${moveX}">`,
        `id="textMoveXNumber" min="-600" max="600" step="1" value="${moveX}" aria-label="Positie X in pixels"`
      )}
      <div class="step-row">
        <button type="button" data-move-axis="x" data-move-step="-10">-10</button>
        <button type="button" data-move-axis="x" data-move-step="-1">-1</button>
        <button type="button" data-move-axis="x" data-move-step="1">+1</button>
        <button type="button" data-move-axis="x" data-move-step="10">+10</button>
      </div>
    </div>
    <div class="control-row">
      <label for="textMoveY"><span>Positie Y</span><span id="textMoveYValue">${moveY}px</span></label>
      ${rangeWithNumber(
        `<input id="textMoveY" type="range" min="-600" max="600" step="1" value="${moveY}">`,
        `id="textMoveYNumber" min="-600" max="600" step="1" value="${moveY}" aria-label="Positie Y in pixels"`
      )}
      <div class="step-row">
        <button type="button" data-move-axis="y" data-move-step="-10">-10</button>
        <button type="button" data-move-axis="y" data-move-step="-1">-1</button>
        <button type="button" data-move-axis="y" data-move-step="1">+1</button>
        <button type="button" data-move-axis="y" data-move-step="10">+10</button>
      </div>
    </div>
  `;

  styleControls.querySelector('#resetSelectedStyle').addEventListener('click', resetSelectedTextStyle);
  styleControls.querySelector('#styleTarget').value = String(state.selectedField);
  styleControls.querySelector('#styleTarget').addEventListener('change', (event) => {
    selectTextField(Number(event.target.value), { scrollSidebar: true });
    buildStyleControls();
  });

  bindRangeNumberControls(styleControls, '#fontSize', '#fontSizeNumber', (value) => {
    setTextFontSize(state.selectedField, value);
  });

  styleControls.querySelector('#lineHeight').addEventListener('input', (event) => {
    setTextLineHeight(state.selectedField, Number(event.target.value));
  });

  bindColorPair('textColor', 'textColorText', (value) => {
    const element = selectedField();
    if (!element) return;
    element.style.color = value;
    syncTextCardColor(state.selectedField, value);
  });

  styleControls.querySelector('#textAlign').addEventListener('click', (event) => {
    const button = event.target.closest('[data-align]');
    if (!button) return;
    setTextAlign(state.selectedField, button.dataset.align);
  });
  updateSegmented(styleControls.querySelector('#textAlign'), align, 'align');
  bindRangeNumberControls(styleControls, '#textMoveX', '#textMoveXNumber', (value) => {
    setTextMove(state.selectedField, { x: value });
  });
  bindRangeNumberControls(styleControls, '#textMoveY', '#textMoveYNumber', (value) => {
    setTextMove(state.selectedField, { y: value });
  });
  styleControls.querySelectorAll('[data-move-axis]').forEach((button) => {
    button.addEventListener('click', () => {
      nudgeText(state.selectedField, button.dataset.moveAxis, Number(button.dataset.moveStep));
    });
  });
  styleControls.querySelectorAll('[data-brand-color][data-color-target="text"]').forEach((button) => {
    button.addEventListener('click', () => {
      const value = button.dataset.brandColor;
      const element = selectedField();
      if (element) element.style.color = value;
      styleControls.querySelector('#textColor').value = value;
      styleControls.querySelector('#textColorText').value = value;
      syncTextCardColor(state.selectedField, value);
    });
  });
  highlightSelectedField();
}

function selectedField() {
  return state.fields[state.selectedField] || null;
}

function resetSelectedTextStyle() {
  const element = selectedField();
  if (!element) return;
  const currentText = element.textContent;
  const originalStyle = element.dataset.generatorOriginalStyle || '';
  if (originalStyle) element.setAttribute('style', originalStyle);
  else element.removeAttribute('style');
  enableTextLineBreaks(element);
  element.textContent = currentText;
  delete element.dataset.generatorUserFontSize;
  element.dataset.generatorBaseDisplay = element.dataset.generatorOriginalDisplay || '';
  element.dataset.generatorBaseTransform = element.style.transform || '';
  element.dataset.generatorMoveX = '0';
  element.dataset.generatorMoveY = '0';
  applyTextMove(element);
  if (element.dataset.generatorVisible === 'false') {
    setTextVisibility(element, false);
  }
  syncFieldFromPreview(state.selectedField, element);
  buildTextFields(element.ownerDocument);
  buildStyleControls();
}

function setSelectedTextMove(partial) {
  const element = selectedField();
  if (!element) return;
  if (partial.x !== undefined) element.dataset.generatorMoveX = String(clampMove(partial.x));
  if (partial.y !== undefined) element.dataset.generatorMoveY = String(clampMove(partial.y));
  applyTextMove(element);
  syncMoveControls(element);
}

function nudgeSelectedText(axis, step) {
  const element = selectedField();
  if (!element) return;
  const key = axis === 'y' ? 'generatorMoveY' : 'generatorMoveX';
  const next = Number(element.dataset[key] || 0) + step;
  if (axis === 'y') setSelectedTextMove({ y: next });
  else setSelectedTextMove({ x: next });
}

function applyTextMove(element) {
  const x = Number(element.dataset.generatorMoveX || 0);
  const y = Number(element.dataset.generatorMoveY || 0);
  const base = element.dataset.generatorBaseTransform || '';
  const move = x || y ? ` translate(${x}px, ${y}px)` : '';
  element.style.transform = `${base}${move}`.trim();
}

function syncMoveControls(element) {
  const x = Number(element.dataset.generatorMoveX || 0);
  const y = Number(element.dataset.generatorMoveY || 0);
  const xInput = styleControls.querySelector('#textMoveX');
  const xNumber = styleControls.querySelector('#textMoveXNumber');
  const yInput = styleControls.querySelector('#textMoveY');
  const yNumber = styleControls.querySelector('#textMoveYNumber');
  const xValue = styleControls.querySelector('#textMoveXValue');
  const yValue = styleControls.querySelector('#textMoveYValue');
  if (xInput) xInput.value = String(x);
  if (xNumber) xNumber.value = String(x);
  if (yInput) yInput.value = String(y);
  if (yNumber) yNumber.value = String(y);
  if (xValue) xValue.textContent = `${x}px`;
  if (yValue) yValue.textContent = `${y}px`;
}

function clampMove(value) {
  return Math.max(-600, Math.min(600, Math.round(Number(value) || 0)));
}

function highlightSelectedField(options = {}) {
  state.fields.forEach((element, index) => {
    element.dataset.generatorSelected = index === state.selectedField ? 'true' : 'false';
  });
  if (options.scrollSidebar) setSidebarSelection(textFields);
  textFields.querySelectorAll('[data-text-field-row]').forEach((row) => {
    const active = Number(row.dataset.textFieldRow) === state.selectedField;
    row.classList.toggle('active', active);
    const details = row.querySelector('.text-inline-edit');
    if (details) details.open = active && Boolean(options.scrollSidebar);
    if (active && options.scrollSidebar) {
      row.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
      const textarea = row.querySelector('textarea');
      if (textarea) textarea.classList.add('pulse');
      window.setTimeout(() => textarea && textarea.classList.remove('pulse'), 450);
    }
  });
}

function applyDesignControls(doc) {
  if (!doc) return;
  applyColorVariables(doc);
  applyLogoControls(doc);
  markDirty();
}

function applyColorVariables(doc) {
  const root = doc.documentElement;
  root.style.setProperty('--color-rust', state.colors.rust);
  root.style.setProperty('--color-rust-deep', darkenHex(state.colors.rust, 0.14));
  root.style.setProperty('--color-dark', state.colors.dark);
  root.style.setProperty('--color-stone', state.colors.stone);
  root.style.setProperty('--color-offwhite', state.colors.offwhite);
  root.style.setProperty('--color-text-soft', state.colors.textSoft);
  root.style.setProperty('--color-red', state.colors.rust);
  root.style.setProperty('--color-black', state.colors.dark);
  root.style.setProperty('--color-smoke', state.colors.stone);
  root.style.setProperty('--color-sand', state.colors.offwhite);
  root.style.setProperty('--color-graphite', state.colors.textSoft);
  root.style.setProperty('--simpul-green', state.colors.rust);
  root.style.setProperty('--simpul-slate', state.colors.dark);
  root.style.setProperty('--simpul-border', state.colors.stone);
  root.style.setProperty('--simpul-cloud', state.colors.offwhite);
  root.style.setProperty('--simpul-muted', state.colors.textSoft);
  root.style.setProperty('--blue-900', state.colors.dark);
  root.style.setProperty('--blue-950', darkenHex(state.colors.dark, 0.18));
  root.style.setProperty('--blue-700', state.colors.textSoft);
  root.style.setProperty('--blue-50', state.colors.offwhite);
  root.style.setProperty('--blue-100', state.colors.stone);
  root.style.setProperty('--gold-500', state.colors.rust);
  root.style.setProperty('--gold-600', darkenHex(state.colors.rust, 0.1));
  root.style.setProperty('--gold-400', state.colors.rust);
  root.style.setProperty('--paper', state.colors.offwhite);
  root.style.setProperty('--ink', state.colors.dark);
  const canvas = doc.querySelector('.canvas');
  if (canvas) canvas.style.background = state.colors.offwhite;
  const explicitBackgroundLayers = [...doc.querySelectorAll('[data-generator-background]')];
  const detectedBackgroundLayers = state.backgroundColorOverride ? findBackgroundLayers(doc) : [];
  if (!state.backgroundColorOverride) {
    findBackgroundLayers(doc).forEach(restoreBackgroundLayerColor);
  }
  new Set([...explicitBackgroundLayers, ...detectedBackgroundLayers]).forEach((layer) => {
    applyBackgroundLayerColor(layer, state.colors.offwhite);
  });
  applyImageTreatment(doc);
  applyAccentBars(doc);
  applyCornerStyle(doc);
}

function applyBackgroundLayerColor(layer, color) {
  if (!Object.prototype.hasOwnProperty.call(layer.dataset, 'generatorBaseBackground')) {
    layer.dataset.generatorBaseBackground = layer.style.background || layer.style.backgroundColor || '';
  }
  layer.style.backgroundColor = color;
  layer.style.backgroundImage = 'none';
}

function restoreBackgroundLayerColor(layer) {
  const base = layer.dataset.generatorBaseBackground || '';
  if (base) layer.style.background = base;
  else {
    layer.style.removeProperty('background');
    layer.style.removeProperty('background-color');
    layer.style.removeProperty('background-image');
  }
}

function applyLogoControls(doc) {
  const logos = [...doc.querySelectorAll('.canvas img[data-generator-logo]')];
  logos.forEach((logo) => {
    const visible = logo.dataset.generatorLogoVisible !== 'false';
    const originalSrc = logo.dataset.originalSrc || logo.src;
    const baseWidth = Number(logo.dataset.baseWidth || 0);
    const baseHeight = Number(logo.dataset.baseHeight || 40);
    const scale = state.logoScale / 100;
    const scaledWidth = baseWidth ? baseWidth * scale : 0;
    const scaledHeight = baseHeight * scale;
    if (logo.dataset.logoScaleAxis === 'width' && baseWidth) {
      logo.style.width = `${scaledWidth}px`;
      logo.style.height = 'auto';
    } else {
      logo.style.height = `${scaledHeight}px`;
      if (baseWidth && logo.dataset.logoScaleAxis !== 'both') logo.style.width = 'auto';
    }
    setLogoVisibility(logo, visible);
    if (state.logoMode === 'original') {
      resetLogoColorStyle(logo);
      logo.src = originalSrc;
      logo.style.filter = logo.dataset.baseFilter || '';
      return;
    }
    const color = state.logoMode === 'white' ? '#FFFFFF' : state.logoColor;
    if (logoSupportsColor && logoSvgText) {
      resetLogoColorStyle(logo);
      logo.src = makeLogoDataUrl(color);
    } else {
      if (scaledWidth) logo.style.width = `${scaledWidth}px`;
      logo.style.height = `${scaledHeight}px`;
      applyLogoMaskColor(logo, originalSrc, color);
    }
    logo.style.filter = '';
  });
}

function currentTemplateLogos() {
  const doc = preview.contentDocument;
  return doc ? [...doc.querySelectorAll('.canvas img[data-generator-logo]')] : [];
}

function setLogoVisibility(logo, visible) {
  if (!logo) return;
  if (!Object.prototype.hasOwnProperty.call(logo.dataset, 'originalDisplay')) {
    logo.dataset.originalDisplay = logo.style.display || '';
  }
  logo.dataset.generatorLogoVisible = visible ? 'true' : 'false';
  logo.style.display = visible ? (logo.dataset.originalDisplay || '') : 'none';
}

function resetLogoColorStyle(logo) {
  logo.style.removeProperty('background-color');
  logo.style.removeProperty('mask-image');
  logo.style.removeProperty('mask-repeat');
  logo.style.removeProperty('mask-position');
  logo.style.removeProperty('mask-size');
  logo.style.removeProperty('-webkit-mask-image');
  logo.style.removeProperty('-webkit-mask-repeat');
  logo.style.removeProperty('-webkit-mask-position');
  logo.style.removeProperty('-webkit-mask-size');
  logo.style.removeProperty('opacity');
}

function applyLogoMaskColor(logo, src, color) {
  const url = cssUrl(src);
  logo.style.backgroundColor = color;
  logo.style.maskImage = url;
  logo.style.maskRepeat = 'no-repeat';
  logo.style.maskPosition = 'center';
  logo.style.maskSize = 'contain';
  logo.style.webkitMaskImage = url;
  logo.style.webkitMaskRepeat = 'no-repeat';
  logo.style.webkitMaskPosition = 'center';
  logo.style.webkitMaskSize = 'contain';
  logo.style.opacity = '1';
  logo.src = TRANSPARENT_PIXEL;
}

function cssUrl(value) {
  return `url("${String(value || '').replace(/"/g, '\\"')}")`;
}

function applySystemPreset(key) {
  const preset = SYSTEM_PRESETS[key];
  if (!preset) return;
  state.colors = { ...state.colors, ...preset.colors };
  syncColorControls();
  applyDesignControls(preview.contentDocument);
}

function resetLogoControls() {
  pushUndoCheckpoint();
  state.logoScale = DESIGN_BASELINE.logoScale;
  state.logoColor = DESIGN_BASELINE.logoColor;
  state.logoMode = DESIGN_BASELINE.logoMode;
  currentTemplateLogos().forEach((logo) => setLogoVisibility(logo, true));
  syncLogoControls();
  buildStaticControls();
  applyDesignControls(preview.contentDocument);
  scheduleAutosave();
  showToast('Logo gereset', { onAction: undoLast });
}

function syncLogoControls() {
  const scaleInput = logoControls.querySelector('#logoScale');
  const scaleValue = logoControls.querySelector('#logoScaleValue');
  const colorInput = logoControls.querySelector('#logoColor');
  const colorText = logoControls.querySelector('#logoColorText');
  if (scaleInput) scaleInput.value = String(state.logoScale);
  if (scaleValue) scaleValue.textContent = `${state.logoScale}%`;
  if (colorInput) colorInput.value = state.logoColor;
  if (colorText) colorText.value = state.logoColor;
  updateSegmented(logoControls.querySelector('#logoMode'), state.logoMode);
}

function resetColorControls() {
  pushUndoCheckpoint();
  state.colors = { ...DESIGN_BASELINE.colors };
  state.backgroundColorOverride = false;
  syncColorControls();
  applyDesignControls(preview.contentDocument);
  scheduleAutosave();
  showToast('Kleuren gereset', { onAction: undoLast });
}

function resetSystemControls() {
  pushUndoCheckpoint();
  state.colors = { ...DESIGN_BASELINE.colors };
  state.backgroundColorOverride = false;
  state.imageFilter = DESIGN_BASELINE.imageFilter;
  state.imageFilterPreset = DESIGN_BASELINE.imageFilterPreset;
  state.imageFilterStrength = DESIGN_BASELINE.imageFilterStrength;
  state.accentWeight = DESIGN_BASELINE.accentWeight;
  state.cornerStyle = DESIGN_BASELINE.cornerStyle;
  state.imageSlots.forEach((slot) => delete slot.dataset.generatorFilterPreset);
  syncColorControls();
  syncImageFilterStrengthControls();
  const accentInput = systemControls.querySelector('#accentWeight');
  const accentValue = systemControls.querySelector('#accentWeightValue');
  if (accentInput) accentInput.value = String(state.accentWeight);
  if (accentValue) accentValue.textContent = `${state.accentWeight}px`;
  updateSegmented(systemControls.querySelector('#imageFilter'), state.imageFilter, 'filter');
  updateSegmented(systemControls.querySelector('#cornerStyle'), state.cornerStyle, 'corner');
  const slotFilter = imageControls.querySelector('#slotFilter');
  if (slotFilter) updateSegmented(slotFilter, state.imageFilterPreset, 'slotFilter');
  applyDesignControls(preview.contentDocument);
  scheduleAutosave();
  showToast('Design system gereset', { onAction: undoLast });
}

function setAccentColor(color) {
  state.colors.rust = color;
  syncColorControls();
  applyDesignControls(preview.contentDocument);
}

function setBackgroundColor(color) {
  state.colors.offwhite = color;
  state.backgroundColorOverride = true;
  syncColorControls();
  setSidebarSelection(backgroundControls);
  applyDesignControls(preview.contentDocument);
}

function resetBackgroundColor() {
  pushUndoCheckpoint();
  state.colors.offwhite = DESIGN_BASELINE.colors.offwhite || DEFAULT_COLORS.offwhite;
  state.backgroundColorOverride = false;
  syncColorControls();
  setSidebarSelection(backgroundControls);
  applyDesignControls(preview.contentDocument);
  scheduleAutosave();
  showToast('Achtergrondkleur gereset', { onAction: undoLast });
}

function setColorToken(key, color) {
  if (!key || !color || !Object.prototype.hasOwnProperty.call(state.colors, key)) return;
  state.colors[key] = color;
  syncColorControls();
  applyDesignControls(preview.contentDocument);
}

function updateColorTokenLabel(key, value) {
  const valueLabel = colorControls.querySelector(`[data-color-value-label="${key}"]`);
  if (valueLabel) valueLabel.textContent = value;
}

function syncImageFilterStrengthControls() {
  const globalValue = systemControls.querySelector('#globalImageFilterStrengthValue');
  const globalInput = systemControls.querySelector('#globalImageFilterStrength');
  const slotValue = imageControls.querySelector('#slotFilterStrengthValue');
  const slotInput = imageControls.querySelector('#slotFilterStrength');
  if (globalValue) globalValue.textContent = `${state.imageFilterStrength}%`;
  if (globalInput) globalInput.value = String(state.imageFilterStrength);
  if (slotValue) slotValue.textContent = `${state.imageFilterStrength}%`;
  if (slotInput) slotInput.value = String(state.imageFilterStrength);
}

function brandSwatches(target) {
  return `<div class="brand-swatches">
    ${BRAND_COLORS.map((item) => `<button class="brand-swatch" type="button" title="${item.label} · ${item.color}" data-color-target="${target}" data-brand-color="${item.color}" style="background:${item.color}"></button>`).join('')}
  </div>`;
}

function tokenSwatches(key) {
  return BRAND_COLORS.map((item) => (
    `<button class="token-swatch" type="button" title="${escapeHtml(item.label)} · ${item.color}" data-color-token="${key}" data-color="${item.color}" style="background:${item.color}">
      <span>${escapeHtml(item.label)}</span>
    </button>`
  )).join('');
}

function syncColorControls() {
  Object.entries(state.colors).forEach(([key, value]) => {
    const colorInput = colorControls.querySelector(`[data-color-key="${key}"]`);
    const textInput = colorControls.querySelector(`[data-color-text="${key}"]`);
    const valueLabel = colorControls.querySelector(`[data-color-value-label="${key}"]`);
    if (colorInput) colorInput.value = value;
    if (textInput) textInput.value = value;
    if (valueLabel) valueLabel.textContent = value;
  });
  const backgroundColor = state.colors.offwhite;
  const backgroundInput = backgroundControls.querySelector('#backgroundColor');
  const backgroundText = backgroundControls.querySelector('#backgroundColorText');
  const backgroundLabel = backgroundControls.querySelector('#backgroundColorValue');
  if (backgroundInput) backgroundInput.value = backgroundColor;
  if (backgroundText) backgroundText.value = backgroundColor;
  if (backgroundLabel) backgroundLabel.textContent = backgroundColor;
}

function applyTypePreset(key) {
  const element = selectedField();
  if (!element) return;
  const presets = {
    display: { fontWeight: '700', lineHeight: '0.95', letterSpacing: '-0.02em', textTransform: 'none', fontStyle: 'normal' },
    eyebrow: { fontWeight: '700', lineHeight: '1', letterSpacing: '0.3em', textTransform: 'uppercase', fontStyle: 'normal', color: state.colors.rust },
    body: { fontWeight: '300', lineHeight: '1.75', letterSpacing: '0', textTransform: 'none', fontStyle: 'normal', color: state.colors.textSoft },
    quote: { fontWeight: '700', lineHeight: '1.15', letterSpacing: '-0.01em', textTransform: 'none', fontStyle: 'italic', color: state.colors.dark },
  };
  Object.assign(element.style, presets[key] || {});
  buildStyleControls();
}

function applyImageTreatment(doc) {
  doc.querySelectorAll('image-slot').forEach((slot) => {
    const preset = slot.dataset.generatorFilterPreset || state.imageFilter;
    slot.style.filter = imageFilterValue(preset, state.imageFilterStrength);
  });
}

function imageFilterValue(preset, strength = 100) {
  const mix = Math.max(0, Math.min(1.5, strength / 100));
  if (preset === 'color') return `grayscale(0) contrast(${round(1 + 0.08 * mix)}) brightness(1)`;
  if (preset === 'soft') return `grayscale(${round(0.75 * mix)}) contrast(${round(1 + 0.1 * mix)}) brightness(${round(1 - 0.05 * mix)})`;
  return `grayscale(${round(1 * mix)}) contrast(${round(1 + 0.25 * mix)}) brightness(${round(1 - 0.15 * mix)})`;
}

function applyAccentBars(doc) {
  doc.querySelectorAll('.photo-frame.bottom, .photo-frame.top, .photo-frame.left, .photo-frame.right').forEach((frame) => {
    frame.style.setProperty('--generator-accent-weight', `${state.accentWeight}px`);
  });
  let style = doc.querySelector('style[data-generator-system]');
  if (!style) {
    style = doc.createElement('style');
    style.dataset.generatorSystem = 'true';
    doc.head.appendChild(style);
  }
  style.textContent = `
    .photo-frame.bottom::after{height:var(--generator-accent-weight, 8px)!important;background:var(--color-rust)!important}
    .photo-frame.top::after{height:var(--generator-accent-weight, 8px)!important;background:var(--color-rust)!important}
    .photo-frame.left::after{width:var(--generator-accent-weight, 8px)!important;background:var(--color-rust)!important}
    .photo-frame.right::after{width:var(--generator-accent-weight, 8px)!important;background:var(--color-rust)!important}
    .accent-line{background:var(--color-rust)!important}
  `;
}

function applyCornerStyle(doc) {
  const radius = {
    sharp: '0',
    subtle: '8px',
    pill: '9999px',
  }[state.cornerStyle] || '0';
  doc.querySelectorAll('.canvas .eyebrow.boxed, .canvas .eyebrow.boxed-dark, .canvas .eyebrow.boxed-white, .canvas a, .canvas [style*="background:var(--color-offwhite)"], .canvas [style*="background:var(--color-white)"]').forEach((element) => {
    element.style.borderRadius = radius;
  });
}

async function loadLogoSvg() {
  const brand = APP_CONFIG.brand || {};
  const logoPath = brand.logo || 'assets/generic-logo.svg';
  logoSupportsColor = false;
  logoSvgText = '';
  if (!/\.svg(?:$|\?)/i.test(logoPath)) {
    applyDesignControls(preview.contentDocument);
    return;
  }
  try {
    logoSvgText = await fetch(logoPath).then((response) => response.text());
    logoSupportsColor = /<svg[\s>]/i.test(logoSvgText);
    applyDesignControls(preview.contentDocument);
  } catch {
    logoSvgText = '';
    logoSupportsColor = false;
  }
}

function makeLogoDataUrl(color) {
  const svg = logoSvgText
    .replace(/<defs>[\s\S]*?<\/defs>/, '')
    .replace(/fill="(?!none)[^"]*"/g, `fill="${color}"`)
    .replace(/style="([^"]*)fill:\s*(?!none)[^;"]+;?([^"]*)"/g, `style="$1fill:${color};$2"`)
    .replace(/<svg\b/, `<svg fill="${color}"`)
    .replace(/<\?xml[^>]*>\s*/, '');
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}

function bindColorPair(colorId, textId, onChange) {
  bindColorElements(document.getElementById(colorId), document.getElementById(textId), onChange);
}

function bindColorElements(colorInput, textInput, onChange) {
  if (!colorInput || !textInput) return;
  colorInput.addEventListener('input', () => {
    textInput.value = colorInput.value;
    onChange(colorInput.value);
  });
  textInput.addEventListener('input', () => {
    const value = normalizeHex(textInput.value);
    if (!value) return;
    colorInput.value = value;
    textInput.value = value;
    onChange(value);
  });
}

function updateSegmented(container, value, key = 'mode') {
  if (!container) return;
  container.querySelectorAll('button').forEach((button) => {
    button.classList.toggle('active', button.dataset[key] === value);
  });
}

function shortText(value) {
  const text = value.trim().replace(/\s+/g, ' ');
  return text.length > 34 ? `${text.slice(0, 31)}...` : text;
}

function normalizeHex(value) {
  const raw = value.trim();
  if (/^#[0-9a-f]{6}$/i.test(raw)) return raw.toUpperCase();
  if (/^[0-9a-f]{6}$/i.test(raw)) return `#${raw.toUpperCase()}`;
  return null;
}

function normalizeColor(value) {
  if (!value) return '#1D1D1C';
  const hex = normalizeHex(value);
  if (hex) return hex;
  const match = value.match(/rgba?\((\d+),\s*(\d+),\s*(\d+)/);
  if (!match) return '#1D1D1C';
  return `#${[match[1], match[2], match[3]].map((part) => Number(part).toString(16).padStart(2, '0')).join('').toUpperCase()}`;
}

function darkenHex(hex, amount) {
  const value = normalizeHex(hex) || '#A8543C';
  const parts = [1, 3, 5].map((index) => parseInt(value.slice(index, index + 2), 16));
  return `#${parts.map((part) => Math.max(0, Math.round(part * (1 - amount))).toString(16).padStart(2, '0')).join('')}`;
}

async function exportPng() {
  const doc = preview.contentDocument;
  const source = doc && doc.querySelector('.canvas');
  if (!source) return;
  saveActiveCarouselSlide();

  downloadPng.disabled = true;
  downloadPng.textContent = 'Exporteren...';
  try {
    const format = currentFormat();
    const clone = source.cloneNode(true);
    await prepareCloneForExport(doc, source, clone);
    normalizeExportClone(clone, format);

    const frameExporter = await ensureFrameExporter(doc);
    if (frameExporter && frameExporter.toBlob) {
      doc.body.appendChild(clone);
      try {
        await waitForExportLayout(doc);
        const blob = await frameExporter.toBlob(clone, {
          width: format.w,
          height: format.h,
          canvasWidth: format.w,
          canvasHeight: format.h,
          pixelRatio: 1,
          cacheBust: true,
        backgroundColor: state.colors.offwhite || '#F5F5F5',
        });
        if (!blob) throw new Error('html-to-image returned no PNG blob.');
        await saveBlob(blob, exportFileName(), 'image/png', ['.png']);
        return;
      } finally {
        clone.remove();
      }
    }

    const styleText = await collectStyles(doc);
    const xhtml = new XMLSerializer().serializeToString(clone);
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${format.w}" height="${format.h}">
      <foreignObject width="100%" height="100%">
        <div xmlns="http://www.w3.org/1999/xhtml">
          <style><![CDATA[${styleText}]]></style>
          ${xhtml}
        </div>
      </foreignObject>
    </svg>`;

    try {
      const img = await svgToImage(svg);
      const canvas = document.createElement('canvas');
      canvas.width = format.w;
      canvas.height = format.h;
      canvas.getContext('2d').drawImage(img, 0, 0);

      const blob = await canvasToBlob(canvas);
      await saveBlob(blob, exportFileName(), 'image/png', ['.png']);
    } catch (renderError) {
      console.error(renderError);
      const svgBlob = new Blob([svg], { type: 'image/svg+xml;charset=utf-8' });
      await saveBlob(svgBlob, exportFileName('svg'), 'image/svg+xml', ['.svg']);
      alert('PNG-rendering wordt door deze browser geblokkeerd. Ik heb daarom een SVG-export opgeslagen; die kun je openen en als PNG bewaren.');
    }
  } catch (error) {
    console.error(error);
    alert(`Exporteren is niet gelukt: ${error && error.message ? error.message : 'onbekende fout'}`);
  } finally {
    downloadPng.disabled = false;
    downloadPng.textContent = 'Download PNG';
  }
}

function exportPrefix() {
  return (APP_CONFIG.brand && APP_CONFIG.brand.exportPrefix) || 'social';
}

function exportFileName(extension = 'png') {
  const slidePart = state.carouselSlides.length > 1
    ? `-slide-${String(state.activeSlideIndex + 1).padStart(2, '0')}`
    : '';
  return `${exportPrefix()}-${state.layout}-${state.format}${slidePart}-${uniqueExportStamp()}.${extension}`;
}

// Tijdstempel + korte random suffix zodat opeenvolgende exports van dezelfde
// template/formaat elkaar nooit overschrijven, ook niet binnen dezelfde
// seconde (bv. bij snel meerdere formaten achter elkaar downloaden).
function uniqueExportStamp() {
  const now = new Date();
  const pad = (value) => String(value).padStart(2, '0');
  const date = `${now.getFullYear()}${pad(now.getMonth() + 1)}${pad(now.getDate())}`;
  const time = `${pad(now.getHours())}${pad(now.getMinutes())}${pad(now.getSeconds())}`;
  const rand = Math.random().toString(36).slice(2, 6);
  return `${date}-${time}-${rand}`;
}

function ensureFrameExporter(doc) {
  const win = doc.defaultView;
  if (!win) return Promise.resolve(null);
  if (win.htmlToImage && win.htmlToImage.toBlob) return Promise.resolve(win.htmlToImage);

  return new Promise((resolve, reject) => {
    const existing = doc.querySelector('script[data-generator-exporter]');
    if (existing) {
      existing.addEventListener('load', () => resolve(win.htmlToImage), { once: true });
      existing.addEventListener('error', () => reject(new Error('Kon exportbibliotheek niet laden in template.')), { once: true });
      return;
    }

    const script = doc.createElement('script');
    script.dataset.generatorExporter = 'true';
    script.src = `${APP_CONFIG.runtimeBasePath || '../../../../'}vendor/html-to-image/html-to-image.js`;
    script.onload = () => resolve(win.htmlToImage || null);
    script.onerror = () => reject(new Error('Kon exportbibliotheek niet laden in template.'));
    doc.head.appendChild(script);
  });
}

function normalizeExportClone(clone, format) {
  clone.removeAttribute('contenteditable');
  clone.querySelectorAll('[contenteditable]').forEach((element) => {
    element.removeAttribute('contenteditable');
  });
  clone.querySelectorAll('[data-generator-text]').forEach((element) => {
    element.removeAttribute('data-generator-text');
  });
  clone.querySelectorAll([
    '[data-generator-selected]',
    '[data-generator-element-selected]',
    '[data-generator-image-selected]',
    '[data-generator-logo-selected]',
    '[data-generator-selection-label]',
    '[data-editable]',
  ].join(',')).forEach((element) => {
    if (element.hasAttribute('data-generator-selection-label')) {
      element.remove();
      return;
    }
    element.removeAttribute('data-generator-selected');
    element.removeAttribute('data-generator-element-selected');
    element.removeAttribute('data-generator-element-label');
    element.removeAttribute('data-generator-image-selected');
    element.removeAttribute('data-generator-logo-selected');
    element.removeAttribute('data-editable');
  });
  clone.querySelectorAll('*').forEach((element) => {
    element.style.outline = 'none';
    element.style.outlineOffset = '0';
  });
  const exportStyle = clone.ownerDocument.createElement('style');
  exportStyle.dataset.generatorExportCleanup = 'true';
  exportStyle.textContent = `
    *, *::before, *::after {
      outline: none !important;
      outline-offset: 0 !important;
    }
    [data-generator-selected],
    [data-generator-element-selected],
    [data-generator-selection-label],
    [data-generator-image-selected],
    [contenteditable],
    image-slot {
      outline: none !important;
      box-shadow: none !important;
    }
  `;
  clone.prepend(exportStyle);
  clone.style.position = 'absolute';
  clone.style.left = '0';
  clone.style.top = '0';
  clone.style.width = `${format.w}px`;
  clone.style.height = `${format.h}px`;
  clone.style.transform = 'none';
  clone.style.boxShadow = 'none';
  clone.style.outline = 'none';
  clone.style.margin = '0';
  clone.style.zIndex = '9999';
  clone.style.pointerEvents = 'none';
}

async function waitForExportLayout(doc) {
  if (doc.fonts && doc.fonts.ready) {
    try { await doc.fonts.ready; } catch {}
  }
  const win = doc.defaultView || window;
  await new Promise((resolve) => win.requestAnimationFrame(resolve));
  await new Promise((resolve) => win.requestAnimationFrame(resolve));
}

async function prepareCloneForExport(doc, source, clone) {
  const sourceSlots = [...source.querySelectorAll('image-slot')];
  const cloneSlots = [...clone.querySelectorAll('image-slot')];
  cloneSlots.forEach((slot, index) => {
    slot.replaceWith(imageSlotExportNode(doc, sourceSlots[index]));
  });

  const images = [...clone.querySelectorAll('img')];
  await Promise.all(images.map(async (img) => {
    const src = img.getAttribute('src');
    if (!src || src.startsWith('data:')) return;
    img.setAttribute('src', await urlToDataUrl(new URL(src, doc.location.href).href));
  }));
}

function imageSlotExportNode(doc, slot) {
  const box = doc.createElement('div');
  const style = slot.getAttribute('style') || '';
  const frame = slot.shadowRoot && slot.shadowRoot.querySelector('.frame');
  const img = slot.shadowRoot && slot.shadowRoot.querySelector('.frame img');
  const src = img && img.getAttribute('src');
  box.setAttribute('style', `${style};position:${slot.style.position || 'relative'};overflow:hidden;background:#CFCEC7;`);
  box.className = slot.className || '';

  if (frame) {
    const radius = doc.defaultView.getComputedStyle(frame).borderRadius;
    if (radius) box.style.borderRadius = radius;
  }

  if (src) {
    const image = doc.createElement('img');
    image.src = src;
    image.alt = '';
    image.style.position = 'absolute';
    image.style.left = img.style.left || '50%';
    image.style.top = img.style.top || '50%';
    image.style.width = img.style.width || '100%';
    image.style.height = img.style.height || '100%';
    image.style.maxWidth = 'none';
    image.style.transform = img.style.transform || 'translate(-50%, -50%)';
    image.style.filter = doc.defaultView.getComputedStyle(slot).filter || '';
    box.appendChild(image);
  }
  return box;
}

async function collectStyles(doc) {
  const styles = [...doc.querySelectorAll('style')].map((node) => node.textContent).join('\n');
  const links = [...doc.querySelectorAll('link[rel="stylesheet"]')];
  const linked = await Promise.all(links.map(async (link) => {
    try {
      const url = new URL(link.getAttribute('href'), doc.location.href).href;
      let css = await fetch(url).then((response) => response.text());
      css = stripFontFaces(css);
      css = await inlineCssUrls(css, url);
      return css;
    } catch {
      return '';
    }
  }));
  return `${linked.join('\n')}\n${styles}\nbody{margin:0}.canvas{position:relative!important;left:auto!important;top:auto!important;transform:none!important;box-shadow:none!important;margin:0!important}`;
}

function stripFontFaces(css) {
  return css.replace(/@font-face\s*{[^}]*}/g, '');
}

async function inlineCssUrls(css, baseUrl) {
  const matches = [...css.matchAll(/url\(['"]?([^)'"]+)['"]?\)/g)];
  let output = css;
  for (const match of matches) {
    const path = match[1];
    if (!path || path.startsWith('data:')) continue;
    try {
      const absolute = path.startsWith('http') ? path : new URL(path, baseUrl).href;
      const dataUrl = await urlToDataUrl(absolute);
      output = output.replace(match[0], `url("${dataUrl}")`);
    } catch {
      const absolute = path.startsWith('http') ? path : new URL(path, baseUrl).href;
      output = output.replace(match[0], `url("${absolute}")`);
    }
  }
  return output;
}

function svgToImage(svg) {
  return new Promise((resolve, reject) => {
    const blob = new Blob([svg], { type: 'image/svg+xml;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(url);
      resolve(img);
    };
    img.onerror = reject;
    img.src = url;
  });
}

function canvasToBlob(canvas) {
  return new Promise((resolve, reject) => {
    canvas.toBlob((blob) => {
      if (blob) resolve(blob);
      else reject(new Error('Canvas export returned no PNG blob.'));
    }, 'image/png');
  });
}

async function saveBlob(blob, fileName, mimeType, extensions) {
  const link = document.createElement('a');
  link.download = fileName;
  link.href = URL.createObjectURL(blob);
  link.rel = 'noopener';
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(link.href), 1000);
}

async function urlToDataUrl(url) {
  const blob = await fetch(url).then((response) => response.blob());
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = reject;
    reader.readAsDataURL(blob);
  });
}

function escapeHtml(value) {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function round(value) {
  return Math.round(value * 100) / 100;
}

async function bootstrap() {
  await loadAppConfig();
  initControls();
  const restored = await maybeRestoreDraftForCurrentBrand();
  if (!restored) loadTemplate();
}

bootstrap();
