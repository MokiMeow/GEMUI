import { validateArtifactHtml, type ArtifactValidationReport } from './services/artifacts/validation';

export type ArtifactTokens = {
  colors: string[];
  fontFamilies: string[];
  fontSizes: string[];
  radii: string[];
  shadows: string[];
};

export type ArtifactA11yReport = {
  missingLang: boolean;
  imagesMissingAlt: number;
  inputsMissingLabel: number;
  buttonsMissingText: number;
};

export type ArtifactResources = {
  urls: string[];
  hasScriptTag: boolean;
  hasForms: boolean;
  externalHosts: string[];
};

export type ArtifactAnalysis = {
  tokens: ArtifactTokens;
  a11y: ArtifactA11yReport;
  resources: ArtifactResources;
  validation: ArtifactValidationReport;
};

const unique = (items: string[]) => Array.from(new Set(items)).filter(Boolean);

const extractCssFromHtml = (doc: Document) => {
  const styleBlocks = Array.from(doc.querySelectorAll('style'))
    .map((el) => el.textContent || '')
    .join('\n');
  const inlineStyles = Array.from(doc.querySelectorAll<HTMLElement>('[style]'))
    .map((el) => el.getAttribute('style') || '')
    .join('\n');
  return `${styleBlocks}\n${inlineStyles}`;
};

const extractUrlsFromCss = (cssText: string) => {
  const urls: string[] = [];
  const urlRegex = /url\(\s*(['"]?)(.*?)\1\s*\)/gi;
  let match: RegExpExecArray | null;
  while ((match = urlRegex.exec(cssText)) !== null) {
    const u = (match[2] || '').trim();
    if (u) urls.push(u);
  }
  const importRegex = /@import\s+(?:url\()?['"]([^'"]+)['"]\)?/gi;
  while ((match = importRegex.exec(cssText)) !== null) {
    const u = (match[1] || '').trim();
    if (u) urls.push(u);
  }
  return urls;
};

const extractTokensFromCss = (cssText: string): ArtifactTokens => {
  const colors: string[] = [];
  const fontFamilies: string[] = [];
  const fontSizes: string[] = [];
  const radii: string[] = [];
  const shadows: string[] = [];

  const colorRegex =
    /#[0-9a-f]{3,8}\b|rgba?\(\s*[\d.]+\s*,\s*[\d.]+\s*,\s*[\d.]+(?:\s*,\s*[\d.]+)?\s*\)|hsla?\(\s*[\d.]+\s*(?:deg)?\s*,\s*[\d.]+%\s*,\s*[\d.]+%(?:\s*,\s*[\d.]+)?\s*\)/gi;
  let match: RegExpExecArray | null;
  while ((match = colorRegex.exec(cssText)) !== null) colors.push(match[0]);

  const fontFamilyRegex = /font-family\s*:\s*([^;}{]+)[;}{]/gi;
  while ((match = fontFamilyRegex.exec(cssText)) !== null) {
    fontFamilies.push(match[1].trim());
  }

  const fontSizeRegex = /font-size\s*:\s*([^;}{]+)[;}{]/gi;
  while ((match = fontSizeRegex.exec(cssText)) !== null) fontSizes.push(match[1].trim());

  const radiusRegex = /border-radius\s*:\s*([^;}{]+)[;}{]/gi;
  while ((match = radiusRegex.exec(cssText)) !== null) radii.push(match[1].trim());

  const shadowRegex = /box-shadow\s*:\s*([^;}{]+)[;}{]/gi;
  while ((match = shadowRegex.exec(cssText)) !== null) shadows.push(match[1].trim());

  return {
    colors: unique(colors).slice(0, 24),
    fontFamilies: unique(fontFamilies).slice(0, 12),
    fontSizes: unique(fontSizes).slice(0, 16),
    radii: unique(radii).slice(0, 16),
    shadows: unique(shadows).slice(0, 12),
  };
};

const analyzeA11y = (doc: Document): ArtifactA11yReport => {
  const htmlEl = doc.querySelector('html');
  const missingLang = !htmlEl?.getAttribute('lang');

  const imagesMissingAlt = Array.from(doc.querySelectorAll('img')).filter((img) => !img.hasAttribute('alt')).length;

  const inputsMissingLabel = Array.from(doc.querySelectorAll('input, textarea, select')).filter((el) => {
    const element = el as HTMLElement;
    const ariaLabel = element.getAttribute('aria-label');
    const ariaLabelledBy = element.getAttribute('aria-labelledby');
    const id = element.getAttribute('id');
    const hasExplicitLabel = id ? Boolean(doc.querySelector(`label[for="${CSS.escape(id)}"]`)) : false;
    const hasWrappedLabel = Boolean(element.closest('label'));
    return !ariaLabel && !ariaLabelledBy && !hasExplicitLabel && !hasWrappedLabel;
  }).length;

  const buttonsMissingText = Array.from(doc.querySelectorAll('button, [role="button"]')).filter((el) => {
    const element = el as HTMLElement;
    const ariaLabel = element.getAttribute('aria-label');
    const text = (element.textContent || '').trim();
    return !ariaLabel && text.length === 0;
  }).length;

  return { missingLang, imagesMissingAlt, inputsMissingLabel, buttonsMissingText };
};

const analyzeResources = (doc: Document, cssText: string, validation: ArtifactValidationReport): ArtifactResources => {
  const urls: string[] = [];

  const push = (value: string | null) => {
    const v = (value || '').trim();
    if (!v) return;
    urls.push(v);
  };

  Array.from(doc.querySelectorAll('link[rel="stylesheet"]')).forEach((el) => push(el.getAttribute('href')));
  Array.from(doc.querySelectorAll('script')).forEach((el) => push((el as HTMLScriptElement).src || null));
  Array.from(doc.querySelectorAll('img')).forEach((el) => push((el as HTMLImageElement).src || null));
  Array.from(doc.querySelectorAll('video')).forEach((el) => push((el as HTMLVideoElement).src || null));
  Array.from(doc.querySelectorAll('source')).forEach((el) => push((el as HTMLSourceElement).src || null));

  extractUrlsFromCss(cssText).forEach((u) => urls.push(u));

  const hasScriptTag = doc.querySelectorAll('script').length > 0;

  return {
    urls: unique(urls).slice(0, 50),
    hasScriptTag,
    hasForms: validation.hasForms,
    externalHosts: validation.externalHosts,
  };
};

export const analyzeArtifactHtml = (rawHtml: string): ArtifactAnalysis => {
  const parser = new DOMParser();
  const doc = parser.parseFromString(rawHtml, 'text/html');
  const cssText = extractCssFromHtml(doc);
  const validation = validateArtifactHtml(rawHtml);
  return {
    tokens: extractTokensFromCss(cssText),
    a11y: analyzeA11y(doc),
    resources: analyzeResources(doc, cssText, validation),
    validation,
  };
};
