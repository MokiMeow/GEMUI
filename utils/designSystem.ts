/**
 * Design System Export utilities for Flash UI
 * Exports extracted design tokens as CSS variables or JSON
 */

import { downloadTextFile } from './download';

export type DesignTokens = {
    colors: string[];
    fontFamilies: string[];
    fontSizes: string[];
    radii: string[];
    shadows: string[];
};

/**
 * Format tokens as CSS :root variables
 */
export const formatTokensAsCss = (tokens: DesignTokens): string => {
    const lines: string[] = ['/* Flash UI Design Tokens */', ':root {'];

    // Colors
    if (tokens.colors.length > 0) {
        lines.push('  /* Colors */');
        tokens.colors.forEach((color, i) => {
            lines.push(`  --color-${i + 1}: ${color};`);
        });
    }

    // Font families
    if (tokens.fontFamilies.length > 0) {
        lines.push('');
        lines.push('  /* Typography - Font Families */');
        tokens.fontFamilies.forEach((font, i) => {
            const name = font
                .split(',')[0]
                .replace(/['"]/g, '')
                .trim()
                .toLowerCase()
                .replace(/\s+/g, '-');
            lines.push(`  --font-${name || `family-${i + 1}`}: ${font};`);
        });
    }

    // Font sizes
    if (tokens.fontSizes.length > 0) {
        lines.push('');
        lines.push('  /* Typography - Font Sizes */');
        tokens.fontSizes.forEach((size, i) => {
            lines.push(`  --font-size-${i + 1}: ${size};`);
        });
    }

    // Border radii
    if (tokens.radii.length > 0) {
        lines.push('');
        lines.push('  /* Border Radii */');
        tokens.radii.forEach((radius, i) => {
            lines.push(`  --radius-${i + 1}: ${radius};`);
        });
    }

    // Shadows
    if (tokens.shadows.length > 0) {
        lines.push('');
        lines.push('  /* Shadows */');
        tokens.shadows.forEach((shadow, i) => {
            lines.push(`  --shadow-${i + 1}: ${shadow};`);
        });
    }

    lines.push('}');
    return lines.join('\n');
};

/**
 * Format tokens as JSON design system
 */
export const formatTokensAsJson = (tokens: DesignTokens): string => {
    const designSystem = {
        $schema: 'https://design-tokens.github.io/community-group/format/',
        name: 'Flash UI Export',
        timestamp: new Date().toISOString(),
        tokens: {
            colors: tokens.colors.reduce(
                (acc, color, i) => {
                    acc[`color-${i + 1}`] = { $value: color, $type: 'color' };
                    return acc;
                },
                {} as Record<string, { $value: string; $type: string }>
            ),
            typography: {
                fontFamilies: tokens.fontFamilies.reduce(
                    (acc, font, i) => {
                        const name = font
                            .split(',')[0]
                            .replace(/['"]/g, '')
                            .trim()
                            .toLowerCase()
                            .replace(/\s+/g, '-');
                        acc[name || `family-${i + 1}`] = { $value: font, $type: 'fontFamily' };
                        return acc;
                    },
                    {} as Record<string, { $value: string; $type: string }>
                ),
                fontSizes: tokens.fontSizes.reduce(
                    (acc, size, i) => {
                        acc[`size-${i + 1}`] = { $value: size, $type: 'dimension' };
                        return acc;
                    },
                    {} as Record<string, { $value: string; $type: string }>
                ),
            },
            radii: tokens.radii.reduce(
                (acc, radius, i) => {
                    acc[`radius-${i + 1}`] = { $value: radius, $type: 'dimension' };
                    return acc;
                },
                {} as Record<string, { $value: string; $type: string }>
            ),
            shadows: tokens.shadows.reduce(
                (acc, shadow, i) => {
                    acc[`shadow-${i + 1}`] = { $value: shadow, $type: 'shadow' };
                    return acc;
                },
                {} as Record<string, { $value: string; $type: string }>
            ),
        },
    };
    return JSON.stringify(designSystem, null, 2);
};

/**
 * Download design tokens as CSS file
 */
export const downloadTokensAsCss = (
    tokens: DesignTokens,
    filename = 'design-tokens.css'
): void => {
    const css = formatTokensAsCss(tokens);
    downloadTextFile(filename, css, 'text/css;charset=utf-8');
};

/**
 * Download design tokens as JSON file
 */
export const downloadTokensAsJson = (
    tokens: DesignTokens,
    filename = 'design-tokens.json'
): void => {
    const json = formatTokensAsJson(tokens);
    downloadTextFile(filename, json, 'application/json;charset=utf-8');
};
