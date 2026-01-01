/**
 * Code conversion utilities for Flash UI
 */

import { wrapHtmlDocument } from './download';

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

    const params = new URLSearchParams({
        parameters: btoa(JSON.stringify({ files })),
    });

    window.open(`https://codesandbox.io/api/v1/sandboxes/define?${params}`, '_blank');
};
