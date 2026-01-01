/**
 * Download utility functions for Flash UI
 */

/**
 * Wrap raw HTML in a proper document structure
 */
export const wrapHtmlDocument = (rawHtml: string): string => {
    const html = rawHtml.trim();
    if (/<html[\s>]/i.test(html)) return html;
    return `<!doctype html><html><head><meta charset="utf-8" /><meta name="viewport" content="width=device-width, initial-scale=1" /><title>Flash UI Export</title></head><body>${html}</body></html>`;
};

/**
 * Download HTML as a file
 */
export const downloadHtml = (filename: string, rawHtml: string): void => {
    const html = wrapHtmlDocument(rawHtml);
    const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 10_000);
};

/**
 * Download any text file
 */
export const downloadTextFile = (
    filename: string,
    contents: string,
    mimeType = 'text/plain;charset=utf-8'
): void => {
    const blob = new Blob([contents], { type: mimeType });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 10_000);
};

/**
 * Copy text to clipboard
 */
export const copyToClipboard = async (text: string): Promise<boolean> => {
    try {
        await navigator.clipboard.writeText(text);
        return true;
    } catch (e) {
        console.warn('Failed to copy to clipboard:', e);
        return false;
    }
};
