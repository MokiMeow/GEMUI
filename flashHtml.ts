import { generateId } from './utils';

export type LayerNode = {
  id: string;
  tag: string;
  name: string;
  children: LayerNode[];
};

const FLASH_ID_ATTR = 'data-flashui-id';
const FLASH_USER_STYLE_ATTR = 'data-flashui-user-style';

const stripFences = (s: string) => {
  let out = (s || '').trim();
  if (out.startsWith('```html')) out = out.slice(7).trimStart();
  if (out.startsWith('```')) out = out.slice(3).trimStart();
  if (out.endsWith('```')) out = out.slice(0, -3).trimEnd();
  return out.trim();
};

export const ensureHtmlDocument = (rawHtml: string) => {
  const html = stripFences(rawHtml);
  if (/<html[\s>]/i.test(html)) return html;
  return [
    '<!doctype html>',
    '<html>',
    '<head>',
    '<meta charset="utf-8" />',
    '<meta name="viewport" content="width=device-width, initial-scale=1" />',
    '</head>',
    '<body>',
    html,
    '</body>',
    '</html>',
  ].join('');
};

const serializeDoc = (doc: Document) => `<!doctype html>${doc.documentElement.outerHTML}`;

const getOrCreateUserStyleEl = (doc: Document) => {
  let el = doc.querySelector(`style[${FLASH_USER_STYLE_ATTR}="1"]`) as HTMLStyleElement | null;
  if (el) return el;
  el = doc.createElement('style');
  el.setAttribute(FLASH_USER_STYLE_ATTR, '1');
  el.textContent = '';
  (doc.head || doc.documentElement).appendChild(el);
  return el;
};

export const ensureStableIdsAndUserStyle = (rawHtml: string) => {
  const html = ensureHtmlDocument(rawHtml);
  const doc = new DOMParser().parseFromString(html, 'text/html');

  const walker = doc.createTreeWalker(doc.body, NodeFilter.SHOW_ELEMENT);
  let node = walker.currentNode as Element | null;
  while (node) {
    const el = node as HTMLElement;
    if (!el.hasAttribute(FLASH_ID_ATTR)) el.setAttribute(FLASH_ID_ATTR, generateId());
    node = walker.nextNode() as Element | null;
  }

  getOrCreateUserStyleEl(doc);
  return serializeDoc(doc);
};

export const getElementByFlashId = (doc: Document, id: string) =>
  doc.querySelector(`[${FLASH_ID_ATTR}="${CSS.escape(id)}"]`) as HTMLElement | null;

const getNameForNode = (el: HTMLElement) => {
  const aria = el.getAttribute('aria-label');
  if (aria) return aria;
  const id = el.getAttribute('id');
  if (id) return `#${id}`;
  const cls = (el.getAttribute('class') || '').trim().split(/\s+/).filter(Boolean)[0];
  if (cls) return `.${cls}`;
  const text = (el.textContent || '').trim().replace(/\s+/g, ' ');
  if (text) return text.length > 32 ? `${text.slice(0, 32)}…` : text;
  return '';
};

export const buildLayers = (rawHtml: string): LayerNode[] => {
  const doc = new DOMParser().parseFromString(ensureHtmlDocument(rawHtml), 'text/html');

  const walk = (el: Element): LayerNode | null => {
    if (!(el instanceof HTMLElement)) return null;
    const id = el.getAttribute(FLASH_ID_ATTR);
    if (!id) return null;
    const children: LayerNode[] = [];
    Array.from(el.children).forEach((c) => {
      const node = walk(c);
      if (node) children.push(node);
    });
    return { id, tag: el.tagName.toLowerCase(), name: getNameForNode(el), children };
  };

  return Array.from(doc.body.children)
    .map((c) => walk(c))
    .filter(Boolean) as LayerNode[];
};

type StyleMap = Record<string, Record<string, string>>;

const parseStyleMap = (cssText: string): StyleMap => {
  const map: StyleMap = {};
  const ruleRegex = /\[data-flashui-id="([^"]+)"\]\s*\{([\s\S]*?)\}/g;
  let match: RegExpExecArray | null;
  while ((match = ruleRegex.exec(cssText)) !== null) {
    const id = match[1];
    const body = match[2];
    const decls: Record<string, string> = {};
    body
      .split(';')
      .map((x) => x.trim())
      .filter(Boolean)
      .forEach((kv) => {
        const idx = kv.indexOf(':');
        if (idx <= 0) return;
        const k = kv.slice(0, idx).trim();
        const v = kv.slice(idx + 1).trim();
        if (k && v) decls[k] = v;
      });
    map[id] = decls;
  }
  return map;
};

const serializeStyleMap = (map: StyleMap) => {
  const ids = Object.keys(map);
  ids.sort();
  return ids
    .map((id) => {
      const decls = map[id];
      const keys = Object.keys(decls).filter((k) => decls[k]).sort();
      if (keys.length === 0) return '';
      const body = keys.map((k) => {
        const value = decls[k].replace(/\s*!important\s*$/i, '');
        return `  ${k}: ${value} !important;`;
      }).join('\n');
      return `[data-flashui-id="${id}"] {\n${body}\n}`;
    })
    .filter(Boolean)
    .join('\n\n');
};

export const setUserStyles = (rawHtml: string, id: string, style: Record<string, string>) => {
  const doc = new DOMParser().parseFromString(ensureHtmlDocument(rawHtml), 'text/html');
  const el = getElementByFlashId(doc, id);
  if (!el) return null;

  const styleEl = getOrCreateUserStyleEl(doc);
  const map = parseStyleMap(styleEl.textContent || '');
  const prev = map[id] || {};
  map[id] = { ...prev, ...style };
  styleEl.textContent = serializeStyleMap(map);
  return serializeDoc(doc);
};

export const extractCssForExport = (rawHtml: string) => {
  const doc = new DOMParser().parseFromString(ensureHtmlDocument(rawHtml), 'text/html');
  const styleBlocks = Array.from(doc.querySelectorAll('style'))
    .map((s) => s.textContent || '')
    .filter(Boolean)
    .join('\n\n');
  return styleBlocks.trim();
};

export const extractBodyInnerHtmlForExport = (rawHtml: string) => {
  const doc = new DOMParser().parseFromString(ensureHtmlDocument(rawHtml), 'text/html');
  // Remove scripts for safer exports.
  Array.from(doc.querySelectorAll('script')).forEach((s) => s.remove());
  return (doc.body?.innerHTML || '').trim();
};

export const setTextById = (rawHtml: string, id: string, text: string) => {
  const doc = new DOMParser().parseFromString(ensureHtmlDocument(rawHtml), 'text/html');
  const el = getElementByFlashId(doc, id);
  if (!el) return null;
  el.textContent = text;
  return serializeDoc(doc);
};

export const deleteById = (rawHtml: string, id: string) => {
  const doc = new DOMParser().parseFromString(ensureHtmlDocument(rawHtml), 'text/html');
  const el = getElementByFlashId(doc, id);
  if (!el) return null;
  el.remove();
  return serializeDoc(doc);
};

export const moveById = (rawHtml: string, id: string, direction: 'up' | 'down') => {
  const doc = new DOMParser().parseFromString(ensureHtmlDocument(rawHtml), 'text/html');
  const el = getElementByFlashId(doc, id);
  if (!el) return null;
  const parent = el.parentElement;
  if (!parent) return null;
  const siblings = Array.from(parent.children);
  const idx = siblings.indexOf(el);
  if (idx < 0) return null;
  if (direction === 'up' && idx > 0) {
    parent.insertBefore(el, siblings[idx - 1]);
    return serializeDoc(doc);
  }
  if (direction === 'down' && idx < siblings.length - 1) {
    parent.insertBefore(siblings[idx + 1], el);
    return serializeDoc(doc);
  }
  return null;
};

export const insertHtmlIntoId = (rawHtml: string, parentId: string, htmlToInsert: string, position: 'start' | 'end' = 'end') => {
  const doc = new DOMParser().parseFromString(ensureHtmlDocument(rawHtml), 'text/html');
  const parent = getElementByFlashId(doc, parentId);
  if (!parent) return null;
  const parsed = new DOMParser().parseFromString(ensureHtmlDocument(stripFences(htmlToInsert)), 'text/html');
  const child = parsed.body.firstElementChild;
  if (!child || parsed.body.children.length !== 1) return null;
  const imported = doc.importNode(child, true) as HTMLElement;
  if (!imported.hasAttribute(FLASH_ID_ATTR)) imported.setAttribute(FLASH_ID_ATTR, generateId());
  if (position === 'start') parent.insertBefore(imported, parent.firstElementChild);
  else parent.appendChild(imported);
  return serializeDoc(doc);
};

export const replaceOuterHtmlById = (rawHtml: string, id: string, newOuterHtml: string) => {
  const doc = new DOMParser().parseFromString(ensureHtmlDocument(rawHtml), 'text/html');
  const el = getElementByFlashId(doc, id);
  if (!el) return null;
  const cleaned = stripFences(newOuterHtml);
  const parsed = new DOMParser().parseFromString(ensureHtmlDocument(cleaned), 'text/html');
  const next = parsed.body.firstElementChild;
  if (!next || parsed.body.children.length !== 1) return null;
  // Preserve stable id on replacement.
  (next as HTMLElement).setAttribute(FLASH_ID_ATTR, id);
  el.replaceWith(doc.importNode(next, true));
  return serializeDoc(doc);
};

export const getComputedDraftFromDoc = (rawHtml: string, id: string) => {
  const doc = new DOMParser().parseFromString(ensureHtmlDocument(rawHtml), 'text/html');
  const el = getElementByFlashId(doc, id);
  if (!el) return null;
  const text = (el.textContent || '').trim();
  const hasElementChildren = el.children.length > 0;
  return { tagName: el.tagName.toLowerCase(), textContent: text, hasElementChildren };
};
