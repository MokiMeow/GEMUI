type ExportNode = {
  id: string;
  parentId: string | null;
  tagName: string;
  text: string;
  box: { x: number; y: number; width: number; height: number };
  computed: {
    color?: string;
    backgroundColor?: string;
    fontSize?: string;
    fontWeight?: string;
    borderRadius?: string;
  };
  children: string[];
};

type Payload = { nodes: ExportNode[] };

const parseColor = (value: string | undefined) => {
  const v = (value || '').trim().toLowerCase();
  const rgb = v.match(/^rgba?\(\s*([\d.]+)\s*,\s*([\d.]+)\s*,\s*([\d.]+)(?:\s*,\s*([\d.]+))?\s*\)$/);
  if (!rgb) return null;
  const r = Math.max(0, Math.min(255, Math.round(Number(rgb[1])))) / 255;
  const g = Math.max(0, Math.min(255, Math.round(Number(rgb[2])))) / 255;
  const b = Math.max(0, Math.min(255, Math.round(Number(rgb[3])))) / 255;
  const a = rgb[4] === undefined ? 1 : Math.max(0, Math.min(1, Number(rgb[4])));
  return { r, g, b, a };
};

const parsePx = (value: string | undefined) => {
  const v = (value || '').trim().toLowerCase();
  const m = v.match(/^([\d.]+)px$/);
  if (!m) return null;
  return Number(m[1]);
};

figma.showUI(`<html><body style="font: 12px Inter, sans-serif; padding: 12px;">
<div style="opacity:.8; margin-bottom: 8px;">Paste Flash UI JSON export:</div>
<textarea id="t" style="width:100%;height:240px;border:1px solid #ddd;border-radius:8px;padding:8px;"></textarea>
<div style="display:flex;gap:8px;margin-top:10px;">
  <button id="b" style="flex:1;height:36px;border-radius:8px;border:1px solid #ddd;background:#111;color:#fff;">Import</button>
</div>
<script>
document.getElementById('b').onclick = () => {
  parent.postMessage({ pluginMessage: { type: 'import', text: document.getElementById('t').value } }, '*');
};
</script>
</body></html>`, { width: 420, height: 360 });

figma.ui.onmessage = async (msg) => {
  if (msg.type !== 'import') return;
  let payload: Payload | null = null;
  try {
    payload = JSON.parse(String(msg.text || '')) as Payload;
  } catch {
    figma.notify('Invalid JSON');
    return;
  }
  const nodes = Array.isArray(payload?.nodes) ? payload.nodes : [];
  if (nodes.length === 0) {
    figma.notify('No nodes found');
    return;
  }

  const minX = Math.min(...nodes.map((n) => n.box?.x ?? 0));
  const minY = Math.min(...nodes.map((n) => n.box?.y ?? 0));

  const map = new Map<string, ExportNode>();
  nodes.forEach((n) => map.set(n.id, n));

  const created = new Map<string, SceneNode>();

  const createNode = async (n: ExportNode) => {
    if (created.has(n.id)) return created.get(n.id)!;

    const w = Math.max(1, n.box?.width ?? 1);
    const h = Math.max(1, n.box?.height ?? 1);

    let node: SceneNode;
    if (n.text && n.text.length > 0 && w > 10 && h > 10) {
      const t = figma.createText();
      const fw = n.computed?.fontWeight ? Number(n.computed.fontWeight) : NaN;
      const font = !Number.isNaN(fw) && fw >= 600 ? { family: 'Inter', style: 'Bold' } : { family: 'Inter', style: 'Regular' };
      await figma.loadFontAsync(font);
      t.fontName = font;
      t.characters = n.text;
      const fs = parsePx(n.computed?.fontSize);
      if (fs) t.fontSize = Math.max(8, Math.min(96, fs));
      const c = parseColor(n.computed?.color);
      if (c) t.fills = [{ type: 'SOLID', color: { r: c.r, g: c.g, b: c.b }, opacity: c.a }];
      node = t;
    } else {
      const f = figma.createFrame();
      f.resizeWithoutConstraints(w, h);
      f.clipsContent = false;
      f.fills = [];
      const bg = parseColor(n.computed?.backgroundColor);
      if (bg && bg.a > 0.02) {
        f.fills = [{ type: 'SOLID', color: { r: bg.r, g: bg.g, b: bg.b }, opacity: bg.a }];
      }
      const r = parsePx(n.computed?.borderRadius);
      if (r) f.cornerRadius = Math.max(0, Math.min(80, r));
      node = f;
    }

    node.name = `${n.tagName}${n.text ? `: ${n.text.slice(0, 24)}` : ''}`.trim();
    node.x = (n.box?.x ?? 0) - minX;
    node.y = (n.box?.y ?? 0) - minY;

    created.set(n.id, node);

    if (n.parentId) {
      const parentData = map.get(n.parentId);
      if (parentData) {
        const parentNode = (await createNode(parentData)) as FrameNode;
        if ('appendChild' in parentNode) parentNode.appendChild(node);
      }
    } else {
      figma.currentPage.appendChild(node);
    }

    return node;
  };

  const roots = nodes.filter((n) => !n.parentId);
  for (const r of roots) await createNode(r);

  figma.notify(`Imported ${nodes.length} nodes`);
};
