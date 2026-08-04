/** Experimental conversion utilities. Every converter returns review warnings. */

import { compressToBase64 } from 'lz-string';
import { wrapHtmlDocument } from './download';
import { parseInlineStyle, stylesToTailwindClasses } from './tailwindMapping';
import { getExportWarnings } from '../services/artifacts/export';

export interface ConversionResult {
    code: string;
    warnings: string[];
}

const unique = (values: string[]) => Array.from(new Set(values));

const sourceWarnings = (html: string): string[] => {
    const warnings = getExportWarnings(html).map((warning) => warning.message);
    const doc = new DOMParser().parseFromString(html, 'text/html');
    if (doc.querySelector('[style]')) warnings.push('Inline styles are approximated and should be reviewed.');
    return unique(warnings);
};

const jsxAttributes = (html: string) => html
    .replace(/(\s)class=/g, '$1className=')
    .replace(/(\s)for=/g, '$1htmlFor=')
    .replace(/<!--([\s\S]*?)-->/g, '{/*$1*/}');

const jsxStyleBlocks = (html: string) => html.replace(/<style([^>]*)>([\s\S]*?)<\/style>/gi, (_, attrs: string, css: string) => {
    const escaped = css.replace(/`/g, '\\`').replace(/\$\{/g, '\\${');
    return `<style${attrs}>{\`${escaped}\`}</style>`;
});

const closeVoidElements = (html: string) => html.replace(
    /<(area|base|br|col|embed|hr|img|input|link|meta|param|source|track|wbr)(\s[^>]*?)?>/gi,
    (match) => match.endsWith('/>') ? match : `${match.slice(0, -1)} />`,
);

const documentComponentSource = (html: string) => {
    const doc = new DOMParser().parseFromString(html, 'text/html');
    const headAssets = Array.from(doc.head.querySelectorAll('style, link')).map((element) => element.outerHTML).join('\n');
    return [headAssets, doc.body.innerHTML].filter(Boolean).join('\n');
};

export const convertToReact = (html: string): ConversionResult => {
    const source = closeVoidElements(jsxStyleBlocks(jsxAttributes(documentComponentSource(html))));
    return {
        code: `import React from 'react';

export default function GeneratedComponent() {
  return (
    <>
${source.split('\n').map((line) => `      ${line}`).join('\n')}
    </>
  );
}`,
        warnings: unique([
            ...sourceWarnings(html),
            'This conversion preserves source markup but does not translate imperative DOM behavior into React state.',
        ]),
    };
};

export const convertToVue = (html: string): ConversionResult => {
    const doc = new DOMParser().parseFromString(html, 'text/html');
    const styles = Array.from(doc.querySelectorAll('style')).map((style) => style.textContent || '').join('\n');
    doc.querySelectorAll('style').forEach((style) => style.remove());
    return {
        code: `<template>
${doc.body.innerHTML.split('\n').map((line) => `  ${line}`).join('\n')}
</template>

<script setup>
// Translate imperative source behavior into Vue state and handlers.
</script>

<style scoped>
${styles}
</style>`,
        warnings: unique([...sourceWarnings(html), 'Scripts and event handlers require manual Vue translation.']),
    };
};

export const convertToTailwind = (html: string): ConversionResult => {
    const doc = new DOMParser().parseFromString(html, 'text/html');
    let convertedInlineStyles = false;
    doc.querySelectorAll('[style]').forEach((element) => {
        const style = element.getAttribute('style') || '';
        const classes = stylesToTailwindClasses(parseInlineStyle(style));
        if (classes.length) {
            convertedInlineStyles = true;
            element.classList.add(...classes);
        }
        // Keep the original declaration so unsupported values are never lost.
    });
    const styles = Array.from(doc.querySelectorAll('style')).map((style) => style.outerHTML).join('\n');
    const warnings = sourceWarnings(html);
    if (styles) warnings.push('Existing style blocks were preserved because arbitrary selectors cannot be converted safely.');
    if (convertedInlineStyles) warnings.push('Tailwind classes were added, with original inline styles retained as a fidelity fallback.');
    return {
        code: `<!-- Add Tailwind CSS: https://cdn.tailwindcss.com -->
<script src="https://cdn.tailwindcss.com"></script>
${styles}
${doc.body.innerHTML}`.trim(),
        warnings: unique(warnings),
    };
};

export const convertToShadcn = (html: string): ConversionResult => {
    const tailwind = convertToTailwind(html);
    let jsx = tailwind.code
        .replace(/<!-- Add Tailwind CSS:[\s\S]*?-->\s*/g, '')
        .replace(/<script src="https:\/\/cdn\.tailwindcss\.com"><\/script>\s*/g, '');
    const imports: string[] = [];
    if (/<button(?:\s|>)/i.test(jsx)) {
        imports.push('import { Button } from "@/components/ui/button";');
        jsx = jsx.replace(/<button(\s[^>]*)?>/gi, '<Button$1>').replace(/<\/button>/gi, '</Button>');
    }
    if (/<input(?:\s|>)/i.test(jsx)) {
        imports.push('import { Input } from "@/components/ui/input";');
        jsx = jsx.replace(/<input(\s[^>]*)?>/gi, '<Input$1 />');
    }
    if (/<label(?:\s|>)/i.test(jsx)) {
        imports.push('import { Label } from "@/components/ui/label";');
        jsx = jsx.replace(/<label(\s[^>]*)?>/gi, '<Label$1>').replace(/<\/label>/gi, '</Label>');
    }
    jsx = closeVoidElements(jsxStyleBlocks(jsxAttributes(jsx)));
    return {
        code: `${imports.join('\n')}

export function GeneratedComponent() {
  return (
    <>
${jsx.split('\n').map((line) => `      ${line}`).join('\n')}
    </>
  );
}`,
        warnings: unique([...tailwind.warnings, 'Only button, input, and label elements are mapped to shadcn/ui components.']),
    };
};

const textOrChildren = (element: Element, render: (element: Element) => string): string => (
    Array.from(element.childNodes).map((node) => {
        if (node.nodeType === Node.TEXT_NODE) return node.textContent || '';
        return node instanceof Element ? render(node) : '';
    }).join('')
);

const classProp = (element: Element) => element.getAttribute('class')
    ? ` className="${element.getAttribute('class')}"`
    : '';

const styleObject = (element: Element, spacingBase: number) => {
    const entries = Object.entries(parseInlineStyle(element.getAttribute('style') || '')).map(([property, value]) => {
        const key = property.replace(/-([a-z])/g, (_, character: string) => character.toUpperCase());
        if (/^(?:padding|margin|gap)/.test(property) && /^\d+px$/.test(value)) {
            return `${key}: ${Math.round(Number.parseInt(value, 10) / spacingBase)}`;
        }
        return `${key}: ${JSON.stringify(value)}`;
    });
    return entries.length ? ` sx={{ ${entries.join(', ')} }}` : '';
};

export const convertToMUI = (html: string): ConversionResult => {
    const doc = new DOMParser().parseFromString(html, 'text/html');
    const imports = new Set(['Box']);
    const render = (element: Element): string => {
        const tag = element.tagName.toLowerCase();
        const classes = classProp(element);
        const sx = styleObject(element, 8);
        if (tag === 'img') return `<Box component="img" src="${element.getAttribute('src') || ''}" alt="${element.getAttribute('alt') || ''}"${classes}${sx} />`;
        if (tag === 'input') {
            imports.add('TextField');
            return `<TextField type="${element.getAttribute('type') || 'text'}" placeholder="${element.getAttribute('placeholder') || ''}"${classes}${sx} />`;
        }
        let component = 'Box';
        let props = ` component="${tag}"`;
        if (tag === 'button') { component = 'Button'; props = ''; imports.add('Button'); }
        else if (/^h[1-6]$/.test(tag) || tag === 'p') { component = 'Typography'; props = ` component="${tag}"`; imports.add('Typography'); }
        const children = textOrChildren(element, render);
        return `<${component}${props}${classes}${sx}>${children}</${component}>`;
    };
    const content = Array.from(doc.body.childNodes).map((node) => node instanceof Element ? render(node) : node.textContent || '').join('\n');
    return {
        code: `import { ${Array.from(imports).sort().join(', ')} } from '@mui/material';

export default function GeneratedComponent() {
  return (<>
${content.split('\n').map((line) => `    ${line}`).join('\n')}
  </>);
}`,
        warnings: unique([...sourceWarnings(html), 'MUI component and spacing choices are approximations; class-based CSS is preserved but must be supplied separately.']),
    };
};

const chakraStyleProps = (element: Element) => Object.entries(parseInlineStyle(element.getAttribute('style') || ''))
    .map(([property, value]) => `${property.replace(/-([a-z])/g, (_, character: string) => character.toUpperCase())}=${JSON.stringify(value)}`)
    .join(' ');

export const convertToChakra = (html: string): ConversionResult => {
    const doc = new DOMParser().parseFromString(html, 'text/html');
    const imports = new Set(['Box']);
    const render = (element: Element): string => {
        const tag = element.tagName.toLowerCase();
        const classes = classProp(element);
        const styles = chakraStyleProps(element);
        const styleProps = styles ? ` ${styles}` : '';
        if (tag === 'img') { imports.add('Image'); return `<Image src="${element.getAttribute('src') || ''}" alt="${element.getAttribute('alt') || ''}"${classes}${styleProps} />`; }
        if (tag === 'input') { imports.add('Input'); return `<Input placeholder="${element.getAttribute('placeholder') || ''}"${classes}${styleProps} />`; }
        let component = 'Box';
        let props = ` as="${tag}"`;
        if (tag === 'button') { component = 'Button'; props = ''; imports.add('Button'); }
        else if (/^h[1-6]$/.test(tag)) { component = 'Heading'; props = ` as="${tag}"`; imports.add('Heading'); }
        else if (tag === 'p' || tag === 'span' || tag === 'strong') { component = 'Text'; props = ` as="${tag}"`; imports.add('Text'); }
        const children = textOrChildren(element, render);
        return `<${component}${props}${classes}${styleProps}>${children}</${component}>`;
    };
    const content = Array.from(doc.body.childNodes).map((node) => node instanceof Element ? render(node) : node.textContent || '').join('\n');
    return {
        code: `import { ${Array.from(imports).sort().join(', ')} } from '@chakra-ui/react';

export function GeneratedComponent() {
  return (<>
${content.split('\n').map((line) => `    ${line}`).join('\n')}
  </>);
}`,
        warnings: unique([...sourceWarnings(html), 'Chakra component and style-prop choices are approximations; class-based CSS must be supplied separately.']),
    };
};

const getCodeSandboxParameters = (payload: unknown): string => {
    const raw = compressToBase64(JSON.stringify(payload));
    return raw.replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '');
};

export const openInCodeSandbox = (html: string): void => {
    const files = {
        'index.html': { content: wrapHtmlDocument(html) },
        'package.json': { content: JSON.stringify({ name: 'flash-ui-export', version: '1.0.0', description: 'Exported from Flash UI', main: 'index.html' }, null, 2) },
    };
    const form = document.createElement('form');
    form.method = 'POST';
    form.action = 'https://codesandbox.io/api/v1/sandboxes/define';
    form.target = '_blank';
    const add = (name: string, value: string) => {
        const input = document.createElement('input');
        input.type = 'hidden'; input.name = name; input.value = value; form.appendChild(input);
    };
    add('parameters', getCodeSandboxParameters({ files, template: 'static' }));
    add('query', 'file=/index.html');
    document.body.appendChild(form); form.submit(); form.remove();
};

export const buildStackBlitzProject = (html: string) => ({
    files: { 'index.html': wrapHtmlDocument(html) },
    title: 'Flash UI Export',
    description: 'Exported from Flash UI',
    template: 'html',
});

export const openInStackBlitz = (html: string): void => {
    const project = buildStackBlitzProject(html);
    const form = document.createElement('form');
    form.method = 'POST'; form.action = 'https://stackblitz.com/run'; form.target = '_blank';
    const add = (name: string, value: string) => {
        const input = document.createElement('input');
        input.type = 'hidden'; input.name = name; input.value = value; form.appendChild(input);
    };
    add('project[files][index.html]', project.files['index.html']);
    add('project[title]', project.title);
    add('project[description]', project.description);
    add('project[template]', project.template);
    document.body.appendChild(form); form.submit(); form.remove();
};
