import { normalizeArtifactHtml, validateArtifactHtml } from './validation';
import { getViewport, type PreviewViewportId } from './viewports';

export interface ExportWarning {
    code: 'external-assets' | 'scripts' | 'forms';
    message: string;
}

export const getExportWarnings = (html: string): ExportWarning[] => {
    const report = validateArtifactHtml(html);
    const warnings: ExportWarning[] = [];
    if (report.externalHosts.length) warnings.push({
        code: 'external-assets',
        message: `External assets from ${report.externalHosts.join(', ')} may render differently offline.`,
    });
    if (report.hasScripts) warnings.push({
        code: 'scripts',
        message: 'Scripts and interactive state are preserved in HTML but omitted from PNG capture.',
    });
    if (report.hasForms) warnings.push({
        code: 'forms',
        message: 'Review form destinations before publishing the downloaded HTML.',
    });
    return warnings;
};

export const buildHtmlExport = (html: string, title = 'Flash UI export'): string => (
    normalizeArtifactHtml(html, title)
);

interface ZipArtifactInput {
    filename: string;
    html: string;
    viewportId?: PreviewViewportId;
}

const sha256 = async (value: string): Promise<string> => {
    const bytes = new TextEncoder().encode(value);
    const digest = await crypto.subtle.digest('SHA-256', bytes);
    return Array.from(new Uint8Array(digest), (byte) => byte.toString(16).padStart(2, '0')).join('');
};

export const buildZipManifest = async (artifacts: readonly ZipArtifactInput[]) => ({
    format: 'gemui-export',
    version: 2,
    artifacts: await Promise.all(artifacts.map(async (artifact) => {
        const viewport = getViewport(artifact.viewportId);
        return {
            filename: artifact.filename,
            bytes: new TextEncoder().encode(artifact.html).byteLength,
            sha256: await sha256(artifact.html),
            viewport: { id: viewport.id, width: viewport.width, height: viewport.height },
            warnings: getExportWarnings(artifact.html).map((warning) => warning.message),
        };
    })),
});

export const buildCaptureHtml = (html: string): { html: string; warnings: string[] } => {
    const warnings = getExportWarnings(html).map((warning) => warning.message);
    const doc = new DOMParser().parseFromString(buildHtmlExport(html), 'text/html');
    doc.querySelectorAll('script').forEach((script) => script.remove());
    for (const element of Array.from(doc.querySelectorAll('*'))) {
        for (const attribute of Array.from(element.attributes)) {
            if (/^on/i.test(attribute.name)) element.removeAttribute(attribute.name);
            if (/^(?:href|src|action|formaction)$/i.test(attribute.name) && /^\s*javascript:/i.test(attribute.value)) {
                element.removeAttribute(attribute.name);
            }
        }
    }
    return { html: `<!doctype html>\n${doc.documentElement.outerHTML}`, warnings };
};

export const captureArtifactPng = async (options: {
    html: string;
    viewportId: PreviewViewportId;
    filename?: string;
}): Promise<{ warnings: string[] }> => {
    const viewport = getViewport(options.viewportId);
    const capture = buildCaptureHtml(options.html);
    if (!capture.html.trim()) throw new Error('Cannot capture an empty artifact.');

    const frame = document.createElement('iframe');
    frame.title = 'Flash UI PNG capture';
    frame.setAttribute('sandbox', 'allow-same-origin');
    frame.style.position = 'fixed';
    frame.style.left = '-100000px';
    frame.style.top = '0';
    frame.style.width = `${viewport.width}px`;
    frame.style.height = `${viewport.height}px`;
    frame.style.border = '0';
    const loaded = new Promise<void>((resolve, reject) => {
        const timeout = window.setTimeout(() => reject(new Error('PNG capture timed out.')), 10_000);
        frame.onload = () => {
            window.clearTimeout(timeout);
            resolve();
        };
    });
    try {
        frame.srcdoc = capture.html;
        document.body.appendChild(frame);
        await loaded;
        const captureDocument = frame.contentDocument;
        if (!captureDocument?.body || (!captureDocument.body.textContent?.trim() && captureDocument.body.children.length === 0)) {
            throw new Error('Cannot capture a blank artifact.');
        }
        await captureDocument.fonts?.ready;
        const { toPng } = await import('html-to-image');
        const dataUrl = await toPng(captureDocument.body, {
            width: viewport.width,
            height: viewport.height,
            canvasWidth: viewport.width,
            canvasHeight: viewport.height,
            pixelRatio: 1,
            cacheBust: true,
        });
        if (!dataUrl.startsWith('data:image/png')) throw new Error('PNG capture returned no image.');
        const anchor = document.createElement('a');
        anchor.href = dataUrl;
        anchor.download = options.filename || `flash-ui-${viewport.id}.png`;
        anchor.click();
        return { warnings: capture.warnings };
    } finally {
        frame.remove();
    }
};
