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

export const buildPreviewDocument = (rawHtml: string): string => {
    const normalized = normalizeArtifactHtml(rawHtml, 'GEMUI preview');
    if (!normalized) return '';
    const doc = new DOMParser().parseFromString(normalized, 'text/html');
    doc.querySelectorAll('meta[http-equiv="Content-Security-Policy" i]').forEach((element) => element.remove());
    const policy = doc.createElement('meta');
    policy.setAttribute('http-equiv', 'Content-Security-Policy');
    policy.setAttribute('content', PREVIEW_CSP);
    doc.head.prepend(policy);
    return `<!doctype html>\n${doc.documentElement.outerHTML}`;
};
