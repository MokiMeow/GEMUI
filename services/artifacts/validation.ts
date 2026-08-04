export type ArtifactFindingSeverity = 'error' | 'warning' | 'info';

export interface ArtifactValidationFinding {
    severity: ArtifactFindingSeverity;
    code: string;
    message: string;
    count?: number;
}

export interface ArtifactValidationReport {
    isValid: boolean;
    findings: ArtifactValidationFinding[];
    externalHosts: string[];
    hasScripts: boolean;
    hasForms: boolean;
}

const parse = (html: string): Document => new DOMParser().parseFromString(html, 'text/html');

const hasAccessibleName = (element: Element, doc: Document): boolean => {
    if ((element.getAttribute('aria-label') || '').trim()) return true;
    if ((element.getAttribute('title') || '').trim()) return true;
    const labelledBy = (element.getAttribute('aria-labelledby') || '').trim();
    if (labelledBy && labelledBy.split(/\s+/).some((id) => Boolean(doc.getElementById(id)?.textContent?.trim()))) return true;
    const id = element.getAttribute('id');
    if (id && Array.from(doc.querySelectorAll('label')).some((label) => label.htmlFor === id)) return true;
    return Boolean(element.closest('label')?.textContent?.trim());
};

const externalHosts = (doc: Document): string[] => {
    const hosts = new Set<string>();
    const attributes = ['src', 'href', 'action', 'poster'];
    for (const element of Array.from(doc.querySelectorAll('*'))) {
        for (const attribute of attributes) {
            const value = element.getAttribute(attribute);
            if (!value) continue;
            try {
                const url = new URL(value, window.location.href);
                if (url.protocol === 'http:' || url.protocol === 'https:') hosts.add(url.hostname);
            } catch {
                // Invalid and relative URLs do not identify an external host.
            }
        }
    }

    const css = Array.from(doc.querySelectorAll('style, [style]'))
        .map((element) => element.textContent || element.getAttribute('style') || '')
        .join('\n');
    for (const match of css.matchAll(/(?:url\(|@import\s+)(?:['"]?)(https?:\/\/[^'"\s)]+)/gi)) {
        try { hosts.add(new URL(match[1]).hostname); } catch { /* Ignore malformed CSS URLs. */ }
    }
    return Array.from(hosts).sort();
};

export const validateArtifactHtml = (rawHtml: string): ArtifactValidationReport => {
    const html = rawHtml.trim();
    if (!html) {
        return {
            isValid: false,
            findings: [{ severity: 'error', code: 'empty-output', message: 'The artifact is empty.' }],
            externalHosts: [],
            hasScripts: false,
            hasForms: false,
        };
    }

    const doc = parse(html);
    const findings: ArtifactValidationFinding[] = [];
    const add = (severity: ArtifactFindingSeverity, code: string, message: string, count?: number) => {
        findings.push({ severity, code, message, ...(count === undefined ? {} : { count }) });
    };

    if (!/^\s*<!doctype\s+html/i.test(rawHtml)) add('error', 'missing-doctype', 'Add an HTML5 doctype.');
    if (!/<html(?:\s|>)/i.test(rawHtml)) add('error', 'missing-html-element', 'Return a complete HTML document.');
    if (!/<body(?:\s|>)/i.test(rawHtml)) add('error', 'missing-body', 'Add an explicit body element.');
    if (!(doc.documentElement.getAttribute('lang') || '').trim()) add('error', 'missing-lang', 'Set the document language.');
    if (!doc.querySelector('meta[name="viewport"]')) add('error', 'missing-viewport', 'Add a responsive viewport meta tag.');
    if (!(doc.querySelector('title')?.textContent || '').trim()) add('error', 'missing-title', 'Add a descriptive document title.');

    const unlabeledControls = Array.from(doc.querySelectorAll('input, textarea, select')).filter(
        (element) => !hasAccessibleName(element, doc),
    ).length;
    if (unlabeledControls) add('error', 'unlabeled-control', `${unlabeledControls} form control(s) lack an accessible name.`, unlabeledControls);

    const unnamedButtons = Array.from(doc.querySelectorAll('button, [role="button"]')).filter((element) => {
        return !(element.textContent || '').trim() && !hasAccessibleName(element, doc);
    }).length;
    if (unnamedButtons) add('error', 'unnamed-button', `${unnamedButtons} button(s) lack an accessible name.`, unnamedButtons);

    const imagesMissingAlt = Array.from(doc.images).filter((image) => !image.hasAttribute('alt')).length;
    if (imagesMissingAlt) add('error', 'image-missing-alt', `${imagesMissingAlt} image(s) lack alt text.`, imagesMissingAlt);

    const hosts = externalHosts(doc);
    if (hosts.length) add('warning', 'external-resource', `Loads resources from ${hosts.join(', ')}.`, hosts.length);

    const hasForms = Boolean(doc.querySelector('form'));
    const hasScripts = Boolean(doc.querySelector('script'));
    if (hasForms) add('warning', 'form-present', 'Contains a form; preview submission is blocked.');
    if (hasScripts) add('warning', 'script-present', 'Contains script; preview execution is sandboxed.');
    if (/__GEMUI_REFERENCE_\d+__/.test(html)) add('error', 'unresolved-reference', 'Contains an unresolved reference placeholder.');

    return {
        isValid: !findings.some((finding) => finding.severity === 'error'),
        findings,
        externalHosts: hosts,
        hasScripts,
        hasForms,
    };
};

export const normalizeArtifactHtml = (
    rawHtml: string,
    fallbackTitle = 'Flash UI artifact',
    options: { requireComplete?: boolean } = {},
): string => {
    if (!rawHtml.trim()) return '';
    if (options.requireComplete) {
        const hasCompleteStructure = /^\s*<!doctype\s+html/i.test(rawHtml)
            && /<html(?:\s|>)/i.test(rawHtml)
            && /<body(?:\s|>)/i.test(rawHtml)
            && /<\/body\s*>/i.test(rawHtml)
            && /<\/html\s*>\s*$/i.test(rawHtml);
        if (!hasCompleteStructure) return '';
    }
    const doc = parse(rawHtml);
    doc.documentElement.setAttribute('lang', doc.documentElement.getAttribute('lang') || 'en');

    if (!doc.head.querySelector('meta[charset]')) {
        const charset = doc.createElement('meta');
        charset.setAttribute('charset', 'utf-8');
        doc.head.prepend(charset);
    }
    if (!doc.head.querySelector('meta[name="viewport"]')) {
        const viewport = doc.createElement('meta');
        viewport.setAttribute('name', 'viewport');
        viewport.setAttribute('content', 'width=device-width, initial-scale=1');
        doc.head.append(viewport);
    }
    if (!(doc.title || '').trim()) doc.title = fallbackTitle;

    return `<!doctype html>\n${doc.documentElement.outerHTML}`;
};
