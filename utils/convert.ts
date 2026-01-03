/**
 * Code conversion utilities for Flash UI
 */

import { wrapHtmlDocument } from './download';
import { compressToBase64 } from 'lz-string';
import { parseInlineStyle, stylesToTailwindClasses } from './tailwindMapping';

const getCodeSandboxParameters = (payload: any): string => {
    const raw = compressToBase64(JSON.stringify(payload));
    // CodeSandbox expects a URL-safe base64 variant.
    return raw.replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '');
};

/**
 * Convert HTML to React component
 */
export const convertToReact = (html: string): string => {
    const componentName = 'GeneratedComponent';
    let jsx = html
        .replace(/class=/g, 'className=')
        .replace(/for=/g, 'htmlFor=')
        .replace(/<!--[\s\S]*?-->/g, '')
        .replace(/<style>([\s\S]*?)<\/style>/gi, () => {
            return `{/* Styles moved to CSS file or styled-components */}`;
        });

    return `import React from 'react';

const ${componentName} = () => {
  return (
    <>
${jsx.split('\n').map(line => '      ' + line).join('\n')}
    </>
  );
};

export default ${componentName};`;
};

/**
 * Convert HTML to Vue component
 */
export const convertToVue = (html: string): string => {
    const styleMatch = html.match(/<style>([\s\S]*?)<\/style>/gi);
    const styles = styleMatch ? styleMatch.join('\n').replace(/<\/?style>/gi, '') : '';
    const template = html.replace(/<style>[\s\S]*?<\/style>/gi, '');

    return `<template>
${template.split('\n').map(line => '  ' + line).join('\n')}
</template>

<script setup>
// Add your component logic here
</script>

<style scoped>
${styles}
</style>`;
};

/**
 * Open code in CodeSandbox
 */
export const openInCodeSandbox = (html: string): void => {
    const files = {
        'index.html': {
            content: wrapHtmlDocument(html),
        },
        'package.json': {
            content: JSON.stringify({
                name: 'flash-ui-export',
                version: '1.0.0',
                description: 'Exported from Flash UI',
                main: 'index.html',
            }, null, 2),
        },
    };

    const parameters = getCodeSandboxParameters({ files, template: 'static' });

    const form = document.createElement('form');
    form.method = 'POST';
    form.action = 'https://codesandbox.io/api/v1/sandboxes/define';
    form.target = '_blank';

    const input = document.createElement('input');
    input.type = 'hidden';
    input.name = 'parameters';
    input.value = parameters;
    form.appendChild(input);

    const query = document.createElement('input');
    query.type = 'hidden';
    query.name = 'query';
    query.value = 'file=/index.html';
    form.appendChild(query);

    document.body.appendChild(form);
    form.submit();
    form.remove();
};

/**
 * Extract style content from HTML
 */
const extractStyleFromHtml = (html: string): string => {
    const matches = html.match(/<style[^>]*>([\s\S]*?)<\/style>/gi);
    if (!matches) return '';
    return matches.map(s => s.replace(/<\/?style[^>]*>/gi, '')).join('\n');
};

/**
 * Extract inline script content from HTML (excludes external scripts)
 */
const extractScriptFromHtml = (html: string): string => {
    const matches = html.match(/<script[^>]*>([\s\S]*?)<\/script>/gi);
    if (!matches) return '';
    return matches
        .filter(s => !s.includes('src='))
        .map(s => s.replace(/<\/?script[^>]*>/gi, ''))
        .join('\n');
};

/**
 * Open code in StackBlitz
 */
export const openInStackBlitz = (html: string): void => {
    const wrappedHtml = wrapHtmlDocument(html);
    const styles = extractStyleFromHtml(html);
    const scripts = extractScriptFromHtml(html);

    // Create form for StackBlitz POST
    const form = document.createElement('form');
    form.method = 'POST';
    form.action = 'https://stackblitz.com/run';
    form.target = '_blank';

    // Helper to add form input
    const addInput = (name: string, value: string) => {
        const input = document.createElement('input');
        input.type = 'hidden';
        input.name = name;
        input.value = value;
        form.appendChild(input);
    };

    // Add project files
    addInput('project[files][index.html]', wrappedHtml);
    if (styles) {
        addInput('project[files][style.css]', styles);
    }
    if (scripts) {
        addInput('project[files][script.js]', scripts);
    }

    // Add project metadata
    addInput('project[title]', 'Flash UI Export');
    addInput('project[description]', 'Exported from Flash UI');
    addInput('project[template]', 'html');

    document.body.appendChild(form);
    form.submit();
    form.remove();
};

/**
 * Convert HTML with inline styles to Tailwind CSS
 */
export const convertToTailwind = (html: string): string => {
    const parser = new DOMParser();
    const doc = parser.parseFromString(html, 'text/html');

    // Process all elements with style attributes
    const elementsWithStyle = doc.querySelectorAll('[style]');
    elementsWithStyle.forEach((el) => {
        const styleAttr = el.getAttribute('style') || '';
        const styles = parseInlineStyle(styleAttr);
        const tailwindClasses = stylesToTailwindClasses(styles);

        if (tailwindClasses.length > 0) {
            const existingClasses = el.getAttribute('class') || '';
            const newClasses = existingClasses
                ? `${existingClasses} ${tailwindClasses.join(' ')}`
                : tailwindClasses.join(' ');
            el.setAttribute('class', newClasses);
            el.removeAttribute('style');
        }
    });

    // Get the modified HTML
    const body = doc.body;
    let result = body.innerHTML;

    // Remove any remaining style blocks (Tailwind handles styling via classes)
    result = result.replace(/<style[^>]*>[\s\S]*?<\/style>/gi, '');

    // Add Tailwind CDN comment at the top
    const tailwindComment = `<!-- Add Tailwind CSS: https://cdn.tailwindcss.com -->
<script src="https://cdn.tailwindcss.com"></script>

`;

    return tailwindComment + result.trim();
};

/**
 * Convert HTML to shadcn/ui component
 */
export const convertToShadcn = (html: string): string => {
    // First convert to Tailwind
    const tailwindHtml = convertToTailwind(html);

    // Remove the CDN script comment
    let jsx = tailwindHtml
        .replace(/<!-- Add Tailwind CSS:.*?-->\n?/g, '')
        .replace(/<script src="https:\/\/cdn\.tailwindcss\.com"><\/script>\n?/g, '');

    // Convert HTML attributes to JSX
    jsx = jsx
        .replace(/class=/g, 'className=')
        .replace(/for=/g, 'htmlFor=')
        .replace(/<!--[\s\S]*?-->/g, '');

    // Detect and suggest shadcn components
    const componentImports: Set<string> = new Set();
    const componentSuggestions: string[] = [];

    if (/<button/i.test(jsx)) {
        componentImports.add('Button');
        componentSuggestions.push('// Consider replacing <button> with <Button> from shadcn/ui');
    }
    if (/<input/i.test(jsx)) {
        componentImports.add('Input');
        componentSuggestions.push('// Consider replacing <input> with <Input> from shadcn/ui');
    }
    if (/<label/i.test(jsx)) {
        componentImports.add('Label');
        componentSuggestions.push('// Consider replacing <label> with <Label> from shadcn/ui');
    }
    if (/card|panel/i.test(jsx)) {
        componentImports.add('Card');
        componentSuggestions.push('// Consider using <Card> from shadcn/ui for card-like elements');
    }

    const imports = componentImports.size > 0
        ? `import { ${Array.from(componentImports).join(', ')} } from "@/components/ui/${Array.from(componentImports)[0].toLowerCase()}";\n`
        : '';

    const suggestions = componentSuggestions.length > 0
        ? `\n${componentSuggestions.join('\n')}\n`
        : '';

    return `import { cn } from "@/lib/utils";
${imports}
export function GeneratedComponent() {
  return (
    <>${suggestions}
${jsx.split('\n').map(line => '      ' + line).join('\n')}
    </>
  );
}`;
};

/**
 * Convert HTML to Material UI component
 */
export const convertToMUI = (html: string): string => {
    const parser = new DOMParser();
    const doc = parser.parseFromString(html, 'text/html');

    // Collect unique MUI imports needed
    const muiImports: Set<string> = new Set(['Box']);

    // Process elements and convert to MUI sx prop format
    const processElement = (el: Element): string => {
        const tagName = el.tagName.toLowerCase();
        const styleAttr = el.getAttribute('style') || '';
        const classAttr = el.getAttribute('class') || '';
        const styles = parseInlineStyle(styleAttr);

        // Convert styles to sx prop format
        const sxProps: string[] = [];
        for (const [prop, value] of Object.entries(styles)) {
            const camelProp = prop.replace(/-([a-z])/g, (_, c) => c.toUpperCase());
            // Convert px values to MUI spacing where appropriate
            if (['padding', 'margin', 'gap'].some(p => prop.includes(p))) {
                const pxMatch = value.match(/^(\d+)px$/);
                if (pxMatch) {
                    const spacing = Math.round(parseInt(pxMatch[1]) / 8);
                    sxProps.push(`${camelProp}: ${spacing}`);
                    continue;
                }
            }
            sxProps.push(`${camelProp}: '${value}'`);
        }

        // Determine MUI component to use
        let muiComponent = 'Box';
        let extraProps = '';

        if (tagName === 'button') {
            muiComponent = 'Button';
            muiImports.add('Button');
            extraProps = ' variant="contained"';
        } else if (tagName === 'input') {
            muiComponent = 'TextField';
            muiImports.add('TextField');
            extraProps = ` type="${el.getAttribute('type') || 'text'}"`;
            if (el.getAttribute('placeholder')) {
                extraProps += ` placeholder="${el.getAttribute('placeholder')}"`;
            }
        } else if (tagName === 'h1' || tagName === 'h2' || tagName === 'h3' || tagName === 'h4' || tagName === 'h5' || tagName === 'h6' || tagName === 'p') {
            muiComponent = 'Typography';
            muiImports.add('Typography');
            const variant = tagName === 'p' ? 'body1' : tagName;
            extraProps = ` variant="${variant}"`;
        } else if (tagName === 'img') {
            return `<Box component="img" src="${el.getAttribute('src') || ''}" alt="${el.getAttribute('alt') || ''}"${sxProps.length ? ` sx={{ ${sxProps.join(', ')} }}` : ''} />`;
        }

        // Build children content
        let children = '';
        if (el.children.length > 0) {
            children = Array.from(el.children).map(processElement).join('\n');
        } else if (el.textContent?.trim()) {
            children = el.textContent.trim();
        }

        const sxProp = sxProps.length > 0 ? ` sx={{ ${sxProps.join(', ')} }}` : '';

        if (children) {
            return `<${muiComponent}${extraProps}${sxProp}>${children}</${muiComponent}>`;
        }
        return `<${muiComponent}${extraProps}${sxProp} />`;
    };

    // Process body content
    const bodyChildren = Array.from(doc.body.children);
    const processedContent = bodyChildren.length > 0
        ? bodyChildren.map(processElement).join('\n')
        : doc.body.textContent || '';

    const importLine = `import { ${Array.from(muiImports).sort().join(', ')} } from '@mui/material';`;

    return `${importLine}

export default function GeneratedComponent() {
  return (
    <>
${processedContent.split('\n').map(line => '      ' + line).join('\n')}
    </>
  );
}`;
};

/**
 * Convert HTML to Chakra UI component
 */
export const convertToChakra = (html: string): string => {
    const parser = new DOMParser();
    const doc = parser.parseFromString(html, 'text/html');

    // Collect Chakra imports
    const chakraImports: Set<string> = new Set(['Box']);

    // Convert CSS property to Chakra prop
    const cssToChakraProp = (prop: string, value: string): [string, string] => {
        const propMap: Record<string, string> = {
            'padding': 'p',
            'padding-top': 'pt',
            'padding-right': 'pr',
            'padding-bottom': 'pb',
            'padding-left': 'pl',
            'padding-x': 'px',
            'padding-y': 'py',
            'margin': 'm',
            'margin-top': 'mt',
            'margin-right': 'mr',
            'margin-bottom': 'mb',
            'margin-left': 'ml',
            'background-color': 'bg',
            'background': 'bg',
            'color': 'color',
            'font-size': 'fontSize',
            'font-weight': 'fontWeight',
            'border-radius': 'borderRadius',
            'width': 'w',
            'height': 'h',
            'display': 'display',
            'flex-direction': 'flexDirection',
            'justify-content': 'justifyContent',
            'align-items': 'alignItems',
            'gap': 'gap',
        };

        const chakraProp = propMap[prop] || prop.replace(/-([a-z])/g, (_, c) => c.toUpperCase());

        // Convert px to Chakra spacing scale
        if (['p', 'pt', 'pr', 'pb', 'pl', 'px', 'py', 'm', 'mt', 'mr', 'mb', 'ml', 'gap'].includes(chakraProp)) {
            const pxMatch = value.match(/^(\d+)px$/);
            if (pxMatch) {
                const spacing = Math.round(parseInt(pxMatch[1]) / 4);
                return [chakraProp, String(spacing)];
            }
        }

        return [chakraProp, `"${value}"`];
    };

    // Process elements
    const processElement = (el: Element): string => {
        const tagName = el.tagName.toLowerCase();
        const styleAttr = el.getAttribute('style') || '';
        const styles = parseInlineStyle(styleAttr);

        // Convert styles to Chakra props
        const chakraProps: string[] = [];
        for (const [prop, value] of Object.entries(styles)) {
            const [chakraProp, chakraValue] = cssToChakraProp(prop, value);
            chakraProps.push(`${chakraProp}={${chakraValue}}`);
        }

        // Determine Chakra component
        let chakraComponent = 'Box';
        let extraProps = '';

        if (tagName === 'button') {
            chakraComponent = 'Button';
            chakraImports.add('Button');
            extraProps = ' colorScheme="blue"';
        } else if (tagName === 'input') {
            chakraComponent = 'Input';
            chakraImports.add('Input');
            if (el.getAttribute('placeholder')) {
                extraProps = ` placeholder="${el.getAttribute('placeholder')}"`;
            }
        } else if (tagName === 'span' || tagName === 'p') {
            chakraComponent = 'Text';
            chakraImports.add('Text');
        } else if (tagName === 'h1' || tagName === 'h2' || tagName === 'h3' || tagName === 'h4' || tagName === 'h5' || tagName === 'h6') {
            chakraComponent = 'Heading';
            chakraImports.add('Heading');
            const sizeMap: Record<string, string> = { h1: '2xl', h2: 'xl', h3: 'lg', h4: 'md', h5: 'sm', h6: 'xs' };
            extraProps = ` as="${tagName}" size="${sizeMap[tagName]}"`;
        } else if (tagName === 'img') {
            chakraComponent = 'Image';
            chakraImports.add('Image');
            return `<Image src="${el.getAttribute('src') || ''}" alt="${el.getAttribute('alt') || ''}" ${chakraProps.join(' ')} />`;
        } else if (tagName === 'a') {
            chakraComponent = 'Link';
            chakraImports.add('Link');
            extraProps = ` href="${el.getAttribute('href') || '#'}"`;
        }

        // Build children
        let children = '';
        if (el.children.length > 0) {
            children = Array.from(el.children).map(processElement).join('\n');
        } else if (el.textContent?.trim()) {
            children = el.textContent.trim();
        }

        const propsStr = chakraProps.length > 0 ? ' ' + chakraProps.join(' ') : '';

        if (children) {
            return `<${chakraComponent}${extraProps}${propsStr}>${children}</${chakraComponent}>`;
        }
        return `<${chakraComponent}${extraProps}${propsStr} />`;
    };

    // Process body content
    const bodyChildren = Array.from(doc.body.children);
    const processedContent = bodyChildren.length > 0
        ? bodyChildren.map(processElement).join('\n')
        : doc.body.textContent || '';

    const importLine = `import { ${Array.from(chakraImports).sort().join(', ')} } from '@chakra-ui/react';`;

    return `${importLine}

export function GeneratedComponent() {
  return (
    <>
${processedContent.split('\n').map(line => '      ' + line).join('\n')}
    </>
  );
}`;
};