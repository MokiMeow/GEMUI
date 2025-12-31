"use strict";
const parseColor = (value) => {
    const v = (value || '').trim().toLowerCase();
    const rgb = v.match(/^rgba?\(\s*([\d.]+)\s*,\s*([\d.]+)\s*,\s*([\d.]+)(?:\s*,\s*([\d.]+))?\s*\)$/);
    if (!rgb)
        return null;
    const r = Math.max(0, Math.min(255, Math.round(Number(rgb[1])))) / 255;
    const g = Math.max(0, Math.min(255, Math.round(Number(rgb[2])))) / 255;
    const b = Math.max(0, Math.min(255, Math.round(Number(rgb[3])))) / 255;
    const a = rgb[4] === undefined ? 1 : Math.max(0, Math.min(1, Number(rgb[4])));
    return { r, g, b, a };
};
const parsePx = (value) => {
    const v = (value || '').trim().toLowerCase();
    const m = v.match(/^([\d.]+)px$/);
    if (!m)
        return null;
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
    if (msg.type !== 'import')
        return;
    let payload = null;
    try {
        payload = JSON.parse(String(msg.text || ''));
    }
    catch {
        figma.notify('Invalid JSON');
        return;
    }
    const nodes = Array.isArray(payload === null || payload === void 0 ? void 0 : payload.nodes) ? payload.nodes : [];
    if (nodes.length === 0) {
        figma.notify('No nodes found');
        return;
    }
    const minX = Math.min(...nodes.map((n) => { var _a, _b; return (_b = (_a = n.box) === null || _a === void 0 ? void 0 : _a.x) !== null && _b !== void 0 ? _b : 0; }));
    const minY = Math.min(...nodes.map((n) => { var _a, _b; return (_b = (_a = n.box) === null || _a === void 0 ? void 0 : _a.y) !== null && _b !== void 0 ? _b : 0; }));
    const map = new Map();
    nodes.forEach((n) => map.set(n.id, n));
    const created = new Map();
    const createNode = async (n) => {
        var _a, _b, _c, _d, _e, _f, _g, _h, _j, _k, _l, _m, _o;
        if (created.has(n.id))
            return created.get(n.id);
        const w = Math.max(1, (_b = (_a = n.box) === null || _a === void 0 ? void 0 : _a.width) !== null && _b !== void 0 ? _b : 1);
        const h = Math.max(1, (_d = (_c = n.box) === null || _c === void 0 ? void 0 : _c.height) !== null && _d !== void 0 ? _d : 1);
        let node;
        if (n.text && n.text.length > 0 && w > 10 && h > 10) {
            const t = figma.createText();
            const fw = ((_e = n.computed) === null || _e === void 0 ? void 0 : _e.fontWeight) ? Number(n.computed.fontWeight) : NaN;
            const font = !Number.isNaN(fw) && fw >= 600 ? { family: 'Inter', style: 'Bold' } : { family: 'Inter', style: 'Regular' };
            await figma.loadFontAsync(font);
            t.fontName = font;
            t.characters = n.text;
            const fs = parsePx((_f = n.computed) === null || _f === void 0 ? void 0 : _f.fontSize);
            if (fs)
                t.fontSize = Math.max(8, Math.min(96, fs));
            const c = parseColor((_g = n.computed) === null || _g === void 0 ? void 0 : _g.color);
            if (c)
                t.fills = [{ type: 'SOLID', color: { r: c.r, g: c.g, b: c.b }, opacity: c.a }];
            node = t;
        }
        else {
            const f = figma.createFrame();
            f.resizeWithoutConstraints(w, h);
            f.clipsContent = false;
            f.fills = [];
            const bg = parseColor((_h = n.computed) === null || _h === void 0 ? void 0 : _h.backgroundColor);
            if (bg && bg.a > 0.02) {
                f.fills = [{ type: 'SOLID', color: { r: bg.r, g: bg.g, b: bg.b }, opacity: bg.a }];
            }
            const r = parsePx((_j = n.computed) === null || _j === void 0 ? void 0 : _j.borderRadius);
            if (r)
                f.cornerRadius = Math.max(0, Math.min(80, r));
            node = f;
        }
        node.name = `${n.tagName}${n.text ? `: ${n.text.slice(0, 24)}` : ''}`.trim();
        node.x = ((_l = (_k = n.box) === null || _k === void 0 ? void 0 : _k.x) !== null && _l !== void 0 ? _l : 0) - minX;
        node.y = ((_o = (_m = n.box) === null || _m === void 0 ? void 0 : _m.y) !== null && _o !== void 0 ? _o : 0) - minY;
        created.set(n.id, node);
        if (n.parentId) {
            const parentData = map.get(n.parentId);
            if (parentData) {
                const parentNode = (await createNode(parentData));
                if ('appendChild' in parentNode)
                    parentNode.appendChild(node);
            }
        }
        else {
            figma.currentPage.appendChild(node);
        }
        return node;
    };
    const roots = nodes.filter((n) => !n.parentId);
    for (const r of roots)
        await createNode(r);
    figma.notify(`Imported ${nodes.length} nodes`);
};
