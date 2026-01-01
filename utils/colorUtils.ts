/**
 * Color utility functions for Flash UI
 */

// Memoized color conversion cache
const colorConversionCache = new Map<string, string>();

/**
 * Convert CSS color values to hex format
 */
export const cssColorToHex = (value: string): string => {
    const v = (value || '').trim().toLowerCase();
    if (!v) return '';

    if (colorConversionCache.has(v)) {
        return colorConversionCache.get(v)!;
    }

    let result = '';

    if (v.startsWith('#')) {
        if (v.length === 4) {
            const r = v[1], g = v[2], b = v[3];
            result = `#${r}${r}${g}${g}${b}${b}`;
        } else if (v.length === 7) {
            result = v;
        }
    } else {
        const m = v.match(/^rgba?\(\s*([\d.]+)\s*,\s*([\d.]+)\s*,\s*([\d.]+)(?:\s*,\s*[\d.]+)?\s*\)$/);
        if (m) {
            const toHex = (n: number) => n.toString(16).padStart(2, '0');
            const r = Math.max(0, Math.min(255, Math.round(Number(m[1]))));
            const g = Math.max(0, Math.min(255, Math.round(Number(m[2]))));
            const b = Math.max(0, Math.min(255, Math.round(Number(m[3]))));
            result = `#${toHex(r)}${toHex(g)}${toHex(b)}`;
        }
    }

    // Limit cache size
    if (colorConversionCache.size > 500) {
        const firstKey = colorConversionCache.keys().next().value;
        if (firstKey) colorConversionCache.delete(firstKey);
    }

    colorConversionCache.set(v, result);
    return result;
};
