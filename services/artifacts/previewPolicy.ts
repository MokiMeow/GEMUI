import { normalizeArtifactHtml } from './validation';

export const PREVIEW_CSP = [
    "default-src 'none'",
    "script-src 'unsafe-inline'",
    "style-src 'unsafe-inline' https:",
    "font-src data: https:",
    "img-src data: blob: https:",
    "media-src data: blob: https:",
    "connect-src 'none'",
    "frame-src 'none'",
    "object-src 'none'",
    "base-uri 'none'",
    "form-action 'none'",
    "navigate-to 'none'",
].join('; ');

export const buildPreviewDocument = (rawHtml: string, measurementId?: string): string => {
    const normalized = normalizeArtifactHtml(rawHtml, 'Flash UI preview');
    if (!normalized) return '';
    const doc = new DOMParser().parseFromString(normalized, 'text/html');
    doc.querySelectorAll('meta[http-equiv="Content-Security-Policy" i]').forEach((element) => element.remove());
    const policy = doc.createElement('meta');
    policy.setAttribute('http-equiv', 'Content-Security-Policy');
    policy.setAttribute('content', PREVIEW_CSP);
    doc.head.prepend(policy);
    if (measurementId) {
        const metrics = doc.createElement('script');
        metrics.textContent = `(() => {
            const send = () => {
                const root = document.documentElement;
                const body = document.body;
                const clientWidth = root.clientWidth;
                const scrollWidth = Math.max(root.scrollWidth, body ? body.scrollWidth : 0);
                parent.postMessage({
                    type: 'gemui:preview-metrics',
                    artifactId: ${JSON.stringify(measurementId)},
                    clientWidth,
                    scrollWidth,
                    overflowX: Math.max(0, scrollWidth - clientWidth)
                }, '*');
            };
            addEventListener('load', send, { once: true });
            addEventListener('resize', send);
            if ('ResizeObserver' in window) new ResizeObserver(send).observe(document.documentElement);
            setTimeout(send, 120);
        })();`;
        doc.body.append(metrics);
    }
    return `<!doctype html>\n${doc.documentElement.outerHTML}`;
};
