/**
 * Code conversion utilities for Flash UI
 */

import { wrapHtmlDocument } from './download';
import { compressToBase64 } from 'lz-string';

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
