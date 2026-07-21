export type VisualSelection = {
  artifactId: string;
  flashId: string;
  tagName: string;
  outerHTML: string;
  textContent: string;
  hasElementChildren: boolean;
  computed: Partial<Record<string, string>>;
  box?: { x: number; y: number; width: number; height: number };
};

const stripFences = (s: string) => {
  let out = s.trim();
  if (out.startsWith('```html')) out = out.slice(7).trimStart();
  if (out.startsWith('```')) out = out.slice(3).trimStart();
  if (out.endsWith('```')) out = out.slice(0, -3).trimEnd();
  return out.trim();
};

export const injectVisualEditor = (rawHtml: string, artifactId: string) => {
  const html = rawHtml || '';
  const marker = 'data-flashui-visual-editor="1"';
  if (html.includes(marker)) return html;

  const script = `
<script ${marker}>
(() => {
  const artifactId = ${JSON.stringify(artifactId)};
  const SELECTED_ATTR = 'data-flashui-selected';
  const HOVER_ATTR = 'data-flashui-hover';
  const HOVER_STYLE_ID = 'flashui-visual-style';
  const IGNORE_ATTR = 'data-flashui-ignore';
  const FLASH_ID_ATTR = 'data-flashui-id';
  const XRAY_ATTR = 'data-flashui-xray';

  const ensureStyle = () => {
    let el = document.getElementById(HOVER_STYLE_ID);
    if (el) return el;
    el = document.createElement('style');
    el.id = HOVER_STYLE_ID;
    el.textContent = \`
      [\${HOVER_ATTR}="1"]{
        outline: 2px solid rgba(0,170,255,0.7);
        outline-offset: 2px;
        cursor: pointer;
      }
      [\${SELECTED_ATTR}="1"]{
        outline: 2px solid rgba(0,170,255,1);
        outline-offset: 2px;
        box-shadow: 0 0 0 4px rgba(0,170,255,0.15), 0 0 12px rgba(0,170,255,0.25);
        position: relative;
      }
      [\${SELECTED_ATTR}="1"]::before {
        content: '';
        position: absolute;
        inset: -2px;
        border: 1px dashed rgba(0,170,255,0.4);
        pointer-events: none;
        border-radius: inherit;
      }
      html[\${XRAY_ATTR}="1"] * {
        outline: 1px dashed rgba(34,197,94,0.6) !important;
        outline-offset: -1px;
      }
      html[\${XRAY_ATTR}="1"] script,
      html[\${XRAY_ATTR}="1"] style,
      html[\${XRAY_ATTR}="1"] [data-flashui-ignore="1"],
      html[\${XRAY_ATTR}="1"] [data-flashui-ignore="1"] * {
        outline: none !important;
      }
      html[\${XRAY_ATTR}="1"] [\${HOVER_ATTR}="1"] {
        background: rgba(34,197,94,0.15) !important;
        outline: 2px solid rgba(34,197,94,1) !important;
      }
    \`;
    document.head.appendChild(el);
    return el;
  };

  ensureStyle();

  const getPathFromBody = (node) => {
    const path = [];
    let current = node;
    while (current && current !== document.body) {
      const parent = current.parentElement;
      if (!parent) break;
      const children = Array.from(parent.children);
      const idx = children.indexOf(current);
      if (idx < 0) break;
      path.push(idx);
      current = parent;
    }
    return path.reverse();
  };

  const collectComputed = (node) => {
    const cs = window.getComputedStyle(node);
    const pick = (k) => cs.getPropertyValue(k) || (cs[k] || '');
    return {
      color: pick('color').trim(),
      backgroundColor: pick('background-color').trim(),
      fontSize: pick('font-size').trim(),
      fontWeight: pick('font-weight').trim(),
      padding: pick('padding').trim(),
      margin: pick('margin').trim(),
      borderRadius: pick('border-radius').trim(),
      border: pick('border').trim(),
      opacity: pick('opacity').trim(),
    };
  };

  const getBox = (el) => {
    const r = el.getBoundingClientRect();
    return { x: r.x, y: r.y, width: r.width, height: r.height };
  };

  const isIgnored = (el) => Boolean(el.closest(\`[\${IGNORE_ATTR}="1"]\`));

  let selected = null;

  const clearAttr = (attr) => {
    const prev = document.querySelector(\`[\${attr}="1"]\`);
    if (prev) prev.removeAttribute(attr);
  };

  const setHover = (el) => {
    clearAttr(HOVER_ATTR);
    if (el) el.setAttribute(HOVER_ATTR, '1');
  };

  const setSelected = (el) => {
    clearAttr(SELECTED_ATTR);
    if (!el) return;
    el.setAttribute(SELECTED_ATTR, '1');
    selected = el;
    const flashId = el.getAttribute(FLASH_ID_ATTR) || '';
    const textContent = (el.textContent || '').trim();
    const hasElementChildren = el.children && el.children.length > 0;
    const payload = {
      type: 'flashui:select',
      artifactId,
      flashId,
      tagName: (el.tagName || '').toLowerCase(),
      outerHTML: el.outerHTML,
      textContent,
      hasElementChildren,
      computed: collectComputed(el),
      box: getBox(el),
    };
    window.parent?.postMessage(payload, '*');
  };

  const selectParent = () => {
    if (!selected) return;
    const p = selected.parentElement;
    if (!p || p === document.body) return;
    setSelected(p);
  };

  window.addEventListener('message', (e) => {
    const d = e.data;
    if (!d || typeof d !== 'object') return;
    if (d.type === 'flashui:select-parent' && d.artifactId === artifactId) selectParent();
    if (d.type === 'flashui:select-by-id' && d.artifactId === artifactId) {
      const el = document.querySelector(\`[\${FLASH_ID_ATTR}="\${CSS.escape(d.flashId || '')}"]\`);
      if (el instanceof HTMLElement) setSelected(el);
    }
    if (d.type === 'flashui:set-xray' && d.artifactId === artifactId) {
      if (d.enabled) document.documentElement.setAttribute(XRAY_ATTR, '1');
      else document.documentElement.removeAttribute(XRAY_ATTR);
    }
    if (d.type === 'flashui:export-tree' && d.artifactId === artifactId) {
      const root = document.body;
      const nodes = [];
      const walk = (el, parentId) => {
        if (!(el instanceof HTMLElement)) return;
        if (isIgnored(el)) return;
        const id = el.getAttribute(FLASH_ID_ATTR);
        if (!id) return;
        const children = Array.from(el.children)
          .map((c) => (c instanceof HTMLElement ? c.getAttribute(FLASH_ID_ATTR) : null))
          .filter(Boolean);
        nodes.push({
          id,
          parentId: parentId || null,
          tagName: (el.tagName || '').toLowerCase(),
          text: (el.children.length === 0 ? (el.textContent || '').trim() : ''),
          box: getBox(el),
          computed: collectComputed(el),
          children,
        });
        Array.from(el.children).forEach((c) => walk(c, id));
      };
      Array.from(root.children).forEach((c) => walk(c, null));
      window.parent?.postMessage({ type: 'flashui:export-tree-result', artifactId, nodes }, '*');
    }
    if (d.type === 'flashui:clear-selection' && d.artifactId === artifactId) {
      clearAttr(SELECTED_ATTR);
      clearAttr(HOVER_ATTR);
      selected = null;
    }
  });

  document.addEventListener('mousemove', (e) => {
    const t = e.target;
    if (!(t instanceof HTMLElement)) return;
    if (t.tagName === 'SCRIPT' || t.tagName === 'STYLE') return;
    if (isIgnored(t)) return;
    setHover(t);
  }, { passive: true });

  document.addEventListener('mouseleave', () => setHover(null), { passive: true });

  document.addEventListener('click', (e) => {
    const t = e.target;
    if (!(t instanceof HTMLElement)) return;
    if (t.tagName === 'SCRIPT' || t.tagName === 'STYLE') return;
    if (isIgnored(t)) return;
    e.preventDefault();
    e.stopPropagation();
    setSelected(t);
  }, true);

  // Signal that the visual editor is ready
  window.parent?.postMessage({ type: 'flashui:ready', artifactId }, '*');
})();
</script>
`.trim();

  const trimmed = html.trim();
  const hasHtmlTag = /<html[\s>]/i.test(trimmed);
  if (!hasHtmlTag) {
    return [
      '<!doctype html>',
      '<html>',
      '<head>',
      '<meta charset="utf-8" />',
      '<meta name="viewport" content="width=device-width, initial-scale=1" />',
      '</head>',
      '<body>',
      trimmed,
      script,
      '</body>',
      '</html>',
    ].join('');
  }

  // Best-effort injection: append to end of body if present, else append at end.
  if (/<\/body>/i.test(trimmed)) {
    return trimmed.replace(/<\/body>/i, `${script}</body>`);
  }
  return `${trimmed}\n${script}`;
};

export const parseSingleRootOuterHtml = (maybeHtml: string) => {
  const cleaned = stripFences(maybeHtml);
  const parser = new DOMParser();
  const doc = parser.parseFromString(cleaned, 'text/html');
  const el = doc.body.firstElementChild;
  if (!el) return null;
  if (doc.body.children.length !== 1) return null;
  return el.outerHTML;
};

export const patchHtmlAtBodyPath = (
  rawHtml: string,
  path: number[],
  patch: (element: HTMLElement) => void
) => {
  const parser = new DOMParser();
  const doc = parser.parseFromString(rawHtml, 'text/html');
  let current: Element | null = doc.body;
  for (const idx of path) {
    if (!current) return null;
    const nextElement: Element | null = current.children.item(idx);
    current = nextElement;
  }
  if (!(current instanceof HTMLElement)) return null;
  patch(current);
  return doc.documentElement?.outerHTML ? `<!doctype html>${doc.documentElement.outerHTML}` : doc.body.innerHTML;
};
