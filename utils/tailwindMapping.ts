/**
 * CSS to Tailwind class mapping utilities for Flash UI
 */

// Tailwind spacing scale (in px): 0, 1, 2, 4, 6, 8, 10, 12, 14, 16, 20, 24, 28, 32, 36, 40, 44, 48, 52, 56, 60, 64, 72, 80, 96
const SPACING_SCALE: Record<number, string> = {
    0: '0',
    1: 'px',
    2: '0.5',
    4: '1',
    6: '1.5',
    8: '2',
    10: '2.5',
    12: '3',
    14: '3.5',
    16: '4',
    20: '5',
    24: '6',
    28: '7',
    32: '8',
    36: '9',
    40: '10',
    44: '11',
    48: '12',
    52: '13',
    56: '14',
    60: '15',
    64: '16',
    72: '18',
    80: '20',
    96: '24',
};

// Font size mappings
const FONT_SIZE_MAP: Record<string, string> = {
    '12px': 'text-xs',
    '14px': 'text-sm',
    '16px': 'text-base',
    '18px': 'text-lg',
    '20px': 'text-xl',
    '24px': 'text-2xl',
    '30px': 'text-3xl',
    '36px': 'text-4xl',
    '48px': 'text-5xl',
    '60px': 'text-6xl',
    '72px': 'text-7xl',
    '96px': 'text-8xl',
    '128px': 'text-9xl',
    '0.75rem': 'text-xs',
    '0.875rem': 'text-sm',
    '1rem': 'text-base',
    '1.125rem': 'text-lg',
    '1.25rem': 'text-xl',
    '1.5rem': 'text-2xl',
    '1.875rem': 'text-3xl',
    '2.25rem': 'text-4xl',
    '3rem': 'text-5xl',
    '3.75rem': 'text-6xl',
    '4.5rem': 'text-7xl',
    '6rem': 'text-8xl',
    '8rem': 'text-9xl',
};

// Font weight mappings
const FONT_WEIGHT_MAP: Record<string, string> = {
    '100': 'font-thin',
    '200': 'font-extralight',
    '300': 'font-light',
    '400': 'font-normal',
    '500': 'font-medium',
    '600': 'font-semibold',
    '700': 'font-bold',
    '800': 'font-extrabold',
    '900': 'font-black',
    thin: 'font-thin',
    extralight: 'font-extralight',
    light: 'font-light',
    normal: 'font-normal',
    medium: 'font-medium',
    semibold: 'font-semibold',
    bold: 'font-bold',
    extrabold: 'font-extrabold',
    black: 'font-black',
};

// Border radius mappings
const BORDER_RADIUS_MAP: Record<string, string> = {
    '0': 'rounded-none',
    '0px': 'rounded-none',
    '2px': 'rounded-sm',
    '4px': 'rounded',
    '6px': 'rounded-md',
    '8px': 'rounded-lg',
    '12px': 'rounded-xl',
    '16px': 'rounded-2xl',
    '24px': 'rounded-3xl',
    '9999px': 'rounded-full',
    '50%': 'rounded-full',
    '0.125rem': 'rounded-sm',
    '0.25rem': 'rounded',
    '0.375rem': 'rounded-md',
    '0.5rem': 'rounded-lg',
    '0.75rem': 'rounded-xl',
    '1rem': 'rounded-2xl',
    '1.5rem': 'rounded-3xl',
};

// Common color mappings (hex to Tailwind)
const COLOR_MAP: Record<string, string> = {
    '#000': 'black',
    '#000000': 'black',
    '#fff': 'white',
    '#ffffff': 'white',
    'transparent': 'transparent',
    '#f8fafc': 'slate-50',
    '#f1f5f9': 'slate-100',
    '#e2e8f0': 'slate-200',
    '#cbd5e1': 'slate-300',
    '#94a3b8': 'slate-400',
    '#64748b': 'slate-500',
    '#475569': 'slate-600',
    '#334155': 'slate-700',
    '#1e293b': 'slate-800',
    '#0f172a': 'slate-900',
    '#f9fafb': 'gray-50',
    '#f3f4f6': 'gray-100',
    '#e5e7eb': 'gray-200',
    '#d1d5db': 'gray-300',
    '#9ca3af': 'gray-400',
    '#6b7280': 'gray-500',
    '#4b5563': 'gray-600',
    '#374151': 'gray-700',
    '#1f2937': 'gray-800',
    '#111827': 'gray-900',
    '#fef2f2': 'red-50',
    '#fee2e2': 'red-100',
    '#fecaca': 'red-200',
    '#fca5a5': 'red-300',
    '#f87171': 'red-400',
    '#ef4444': 'red-500',
    '#dc2626': 'red-600',
    '#b91c1c': 'red-700',
    '#991b1b': 'red-800',
    '#7f1d1d': 'red-900',
    '#eff6ff': 'blue-50',
    '#dbeafe': 'blue-100',
    '#bfdbfe': 'blue-200',
    '#93c5fd': 'blue-300',
    '#60a5fa': 'blue-400',
    '#3b82f6': 'blue-500',
    '#2563eb': 'blue-600',
    '#1d4ed8': 'blue-700',
    '#1e40af': 'blue-800',
    '#1e3a8a': 'blue-900',
    '#f0fdf4': 'green-50',
    '#dcfce7': 'green-100',
    '#bbf7d0': 'green-200',
    '#86efac': 'green-300',
    '#4ade80': 'green-400',
    '#22c55e': 'green-500',
    '#16a34a': 'green-600',
    '#15803d': 'green-700',
    '#166534': 'green-800',
    '#14532d': 'green-900',
    '#fefce8': 'yellow-50',
    '#fef9c3': 'yellow-100',
    '#fef08a': 'yellow-200',
    '#fde047': 'yellow-300',
    '#facc15': 'yellow-400',
    '#eab308': 'yellow-500',
    '#ca8a04': 'yellow-600',
    '#a16207': 'yellow-700',
    '#854d0e': 'yellow-800',
    '#713f12': 'yellow-900',
    '#fdf4ff': 'purple-50',
    '#fae8ff': 'purple-100',
    '#f5d0fe': 'purple-200',
    '#f0abfc': 'purple-300',
    '#e879f9': 'purple-400',
    '#d946ef': 'purple-500',
    '#c026d3': 'purple-600',
    '#a21caf': 'purple-700',
    '#86198f': 'purple-800',
    '#701a75': 'purple-900',
    // Pink
    '#fdf2f8': 'pink-50',
    '#fce7f3': 'pink-100',
    '#fbcfe8': 'pink-200',
    '#f9a8d4': 'pink-300',
    '#f472b6': 'pink-400',
    '#ec4899': 'pink-500',
    '#db2777': 'pink-600',
    '#be185d': 'pink-700',
    '#9d174d': 'pink-800',
    '#831843': 'pink-900',
    // Indigo
    '#eef2ff': 'indigo-50',
    '#e0e7ff': 'indigo-100',
    '#c7d2fe': 'indigo-200',
    '#a5b4fc': 'indigo-300',
    '#818cf8': 'indigo-400',
    '#6366f1': 'indigo-500',
    '#4f46e5': 'indigo-600',
    '#4338ca': 'indigo-700',
    '#3730a3': 'indigo-800',
    '#312e81': 'indigo-900',
    // Cyan
    '#ecfeff': 'cyan-50',
    '#cffafe': 'cyan-100',
    '#a5f3fc': 'cyan-200',
    '#67e8f9': 'cyan-300',
    '#22d3ee': 'cyan-400',
    '#06b6d4': 'cyan-500',
    '#0891b2': 'cyan-600',
    '#0e7490': 'cyan-700',
    '#155e75': 'cyan-800',
    '#164e63': 'cyan-900',
    // Teal
    '#f0fdfa': 'teal-50',
    '#ccfbf1': 'teal-100',
    '#99f6e4': 'teal-200',
    '#5eead4': 'teal-300',
    '#2dd4bf': 'teal-400',
    '#14b8a6': 'teal-500',
    '#0d9488': 'teal-600',
    '#0f766e': 'teal-700',
    '#115e59': 'teal-800',
    '#134e4a': 'teal-900',
    // Orange
    '#fff7ed': 'orange-50',
    '#ffedd5': 'orange-100',
    '#fed7aa': 'orange-200',
    '#fdba74': 'orange-300',
    '#fb923c': 'orange-400',
    '#f97316': 'orange-500',
    '#ea580c': 'orange-600',
    '#c2410c': 'orange-700',
    '#9a3412': 'orange-800',
    '#7c2d12': 'orange-900',
    // Zinc (common for dark UIs)
    '#fafafa': 'zinc-50',
    '#f4f4f5': 'zinc-100',
    '#e4e4e7': 'zinc-200',
    '#d4d4d8': 'zinc-300',
    '#a1a1aa': 'zinc-400',
    '#71717a': 'zinc-500',
    '#52525b': 'zinc-600',
    '#3f3f46': 'zinc-700',
    '#27272a': 'zinc-800',
    '#18181b': 'zinc-900',
    // Neutral (note: some colors overlap with zinc, using zinc preferred)
    // '#fafafa': 'neutral-50', // same as zinc-50
    '#f5f5f5': 'neutral-100',
    '#e5e5e5': 'neutral-200',
    '#d4d4d4': 'neutral-300',
    '#a3a3a3': 'neutral-400',
    '#737373': 'neutral-500',
    '#525252': 'neutral-600',
    '#404040': 'neutral-700',
    '#262626': 'neutral-800',
    '#171717': 'neutral-900',
};

// Display mappings
const DISPLAY_MAP: Record<string, string> = {
    block: 'block',
    inline: 'inline',
    'inline-block': 'inline-block',
    flex: 'flex',
    'inline-flex': 'inline-flex',
    grid: 'grid',
    'inline-grid': 'inline-grid',
    none: 'hidden',
};

// Flex direction mappings
const FLEX_DIRECTION_MAP: Record<string, string> = {
    row: 'flex-row',
    'row-reverse': 'flex-row-reverse',
    column: 'flex-col',
    'column-reverse': 'flex-col-reverse',
};

// Justify content mappings
const JUSTIFY_CONTENT_MAP: Record<string, string> = {
    'flex-start': 'justify-start',
    'flex-end': 'justify-end',
    center: 'justify-center',
    'space-between': 'justify-between',
    'space-around': 'justify-around',
    'space-evenly': 'justify-evenly',
};

// Align items mappings
const ALIGN_ITEMS_MAP: Record<string, string> = {
    'flex-start': 'items-start',
    'flex-end': 'items-end',
    center: 'items-center',
    baseline: 'items-baseline',
    stretch: 'items-stretch',
};

// Text align mappings
const TEXT_ALIGN_MAP: Record<string, string> = {
    left: 'text-left',
    center: 'text-center',
    right: 'text-right',
    justify: 'text-justify',
};

// Position mappings
const POSITION_MAP: Record<string, string> = {
    static: 'static',
    relative: 'relative',
    absolute: 'absolute',
    fixed: 'fixed',
    sticky: 'sticky',
};

/**
 * Convert px value to closest Tailwind spacing class
 */
export const pxToSpacing = (value: string): string | null => {
    const match = value.match(/^(-?\d+(?:\.\d+)?)\s*px$/i);
    if (!match) return null;
    const px = Math.round(parseFloat(match[1]));
    if (SPACING_SCALE[px] !== undefined) {
        return SPACING_SCALE[px];
    }
    // Find closest
    const keys = Object.keys(SPACING_SCALE).map(Number).sort((a, b) => a - b);
    const closest = keys.reduce((prev, curr) =>
        Math.abs(curr - px) < Math.abs(prev - px) ? curr : prev
    );
    return SPACING_SCALE[closest];
};

/**
 * Convert color value to Tailwind color class
 */
export const colorToTailwind = (
    value: string,
    prefix: 'text' | 'bg' | 'border'
): string | null => {
    const normalized = value.toLowerCase().trim();
    if (COLOR_MAP[normalized]) {
        return `${prefix}-${COLOR_MAP[normalized]}`;
    }
    // For arbitrary colors, use square bracket notation
    if (normalized.startsWith('#') || normalized.startsWith('rgb') || normalized.startsWith('hsl')) {
        return `${prefix}-[${normalized.replace(/\s+/g, '_')}]`;
    }
    return null;
};

/**
 * Parse inline style string to object
 */
export const parseInlineStyle = (styleAttr: string): Record<string, string> => {
    const styles: Record<string, string> = {};
    const declarations = styleAttr.split(';').filter(Boolean);
    for (const decl of declarations) {
        const colonIndex = decl.indexOf(':');
        if (colonIndex === -1) continue;
        const prop = decl.slice(0, colonIndex).trim();
        const value = decl.slice(colonIndex + 1).trim();
        if (prop && value) {
            styles[prop] = value;
        }
    }
    return styles;
};

/**
 * Convert a single CSS property/value to Tailwind class
 */
export const cssToTailwindClass = (property: string, value: string): string | null => {
    const prop = property.toLowerCase().trim();
    const val = value.trim();

    switch (prop) {
        // Display
        case 'display':
            return DISPLAY_MAP[val] || null;

        // Flexbox
        case 'flex-direction':
            return FLEX_DIRECTION_MAP[val] || null;
        case 'justify-content':
            return JUSTIFY_CONTENT_MAP[val] || null;
        case 'align-items':
            return ALIGN_ITEMS_MAP[val] || null;
        case 'flex-wrap':
            return val === 'wrap' ? 'flex-wrap' : val === 'nowrap' ? 'flex-nowrap' : null;
        case 'flex':
            return val === '1' ? 'flex-1' : val === 'auto' ? 'flex-auto' : val === 'none' ? 'flex-none' : null;
        case 'gap': {
            const gapSpacing = pxToSpacing(val);
            return gapSpacing ? `gap-${gapSpacing}` : `gap-[${val}]`;
        }

        // Position
        case 'position':
            return POSITION_MAP[val] || null;

        // Spacing
        case 'padding': {
            const pSpacing = pxToSpacing(val);
            return pSpacing ? `p-${pSpacing}` : `p-[${val}]`;
        }
        case 'padding-top': {
            const ptSpacing = pxToSpacing(val);
            return ptSpacing ? `pt-${ptSpacing}` : `pt-[${val}]`;
        }
        case 'padding-right': {
            const prSpacing = pxToSpacing(val);
            return prSpacing ? `pr-${prSpacing}` : `pr-[${val}]`;
        }
        case 'padding-bottom': {
            const pbSpacing = pxToSpacing(val);
            return pbSpacing ? `pb-${pbSpacing}` : `pb-[${val}]`;
        }
        case 'padding-left': {
            const plSpacing = pxToSpacing(val);
            return plSpacing ? `pl-${plSpacing}` : `pl-[${val}]`;
        }
        case 'margin': {
            const mSpacing = pxToSpacing(val);
            return mSpacing ? `m-${mSpacing}` : `m-[${val}]`;
        }
        case 'margin-top': {
            const mtSpacing = pxToSpacing(val);
            return mtSpacing ? `mt-${mtSpacing}` : `mt-[${val}]`;
        }
        case 'margin-right': {
            const mrSpacing = pxToSpacing(val);
            return mrSpacing ? `mr-${mrSpacing}` : `mr-[${val}]`;
        }
        case 'margin-bottom': {
            const mbSpacing = pxToSpacing(val);
            return mbSpacing ? `mb-${mbSpacing}` : `mb-[${val}]`;
        }
        case 'margin-left': {
            const mlSpacing = pxToSpacing(val);
            return mlSpacing ? `ml-${mlSpacing}` : `ml-[${val}]`;
        }

        // Sizing
        case 'width':
            if (val === '100%') return 'w-full';
            if (val === 'auto') return 'w-auto';
            if (val === 'fit-content') return 'w-fit';
            if (val === 'max-content') return 'w-max';
            if (val === 'min-content') return 'w-min';
            return `w-[${val}]`;
        case 'height':
            if (val === '100%') return 'h-full';
            if (val === 'auto') return 'h-auto';
            if (val === 'fit-content') return 'h-fit';
            if (val === '100vh') return 'h-screen';
            return `h-[${val}]`;
        case 'min-width':
            return `min-w-[${val}]`;
        case 'max-width':
            return `max-w-[${val}]`;
        case 'min-height':
            return `min-h-[${val}]`;
        case 'max-height':
            return `max-h-[${val}]`;

        // Typography
        case 'font-size':
            return FONT_SIZE_MAP[val] || `text-[${val}]`;
        case 'font-weight':
            return FONT_WEIGHT_MAP[val] || null;
        case 'text-align':
            return TEXT_ALIGN_MAP[val] || null;
        case 'line-height':
            if (val === '1') return 'leading-none';
            if (val === '1.25') return 'leading-tight';
            if (val === '1.375') return 'leading-snug';
            if (val === '1.5') return 'leading-normal';
            if (val === '1.625') return 'leading-relaxed';
            if (val === '2') return 'leading-loose';
            return `leading-[${val}]`;
        case 'letter-spacing':
            return `tracking-[${val}]`;
        case 'text-transform':
            if (val === 'uppercase') return 'uppercase';
            if (val === 'lowercase') return 'lowercase';
            if (val === 'capitalize') return 'capitalize';
            if (val === 'none') return 'normal-case';
            return null;

        // Colors
        case 'color':
            return colorToTailwind(val, 'text');
        case 'background-color':
        case 'background':
            if (val.startsWith('linear-gradient') || val.startsWith('radial-gradient')) {
                return null; // Gradients need special handling
            }
            return colorToTailwind(val, 'bg');

        // Borders
        case 'border-radius':
            return BORDER_RADIUS_MAP[val] || `rounded-[${val}]`;
        case 'border-color':
            return colorToTailwind(val, 'border');
        case 'border-width':
            if (val === '0' || val === '0px') return 'border-0';
            if (val === '1px') return 'border';
            if (val === '2px') return 'border-2';
            if (val === '4px') return 'border-4';
            if (val === '8px') return 'border-8';
            return `border-[${val}]`;
        case 'border':
            // Simple border parsing
            if (val === 'none') return 'border-0';
            return 'border';

        // Shadow
        case 'box-shadow':
            if (val === 'none') return 'shadow-none';
            // Approximate shadow mappings
            if (val.includes('0 1px 2px')) return 'shadow-sm';
            if (val.includes('0 1px 3px')) return 'shadow';
            if (val.includes('0 4px 6px')) return 'shadow-md';
            if (val.includes('0 10px 15px')) return 'shadow-lg';
            if (val.includes('0 20px 25px')) return 'shadow-xl';
            if (val.includes('0 25px 50px')) return 'shadow-2xl';
            return `shadow-[${val.replace(/\s+/g, '_')}]`;

        // Opacity
        case 'opacity': {
            const opacity = Math.round(parseFloat(val) * 100);
            return `opacity-${opacity}`;
        }

        // Overflow
        case 'overflow':
            return `overflow-${val}`;
        case 'overflow-x':
            return `overflow-x-${val}`;
        case 'overflow-y':
            return `overflow-y-${val}`;

        // Cursor
        case 'cursor':
            return `cursor-${val}`;

        // Z-index
        case 'z-index':
            return `z-${val}`;

        // Inset properties (top, right, bottom, left)
        case 'top':
            if (val === '0' || val === '0px') return 'top-0';
            if (val === '50%') return 'top-1/2';
            if (val === '100%') return 'top-full';
            if (val === 'auto') return 'top-auto';
            return `top-[${val}]`;
        case 'right':
            if (val === '0' || val === '0px') return 'right-0';
            if (val === '50%') return 'right-1/2';
            if (val === '100%') return 'right-full';
            if (val === 'auto') return 'right-auto';
            return `right-[${val}]`;
        case 'bottom':
            if (val === '0' || val === '0px') return 'bottom-0';
            if (val === '50%') return 'bottom-1/2';
            if (val === '100%') return 'bottom-full';
            if (val === 'auto') return 'bottom-auto';
            return `bottom-[${val}]`;
        case 'left':
            if (val === '0' || val === '0px') return 'left-0';
            if (val === '50%') return 'left-1/2';
            if (val === '100%') return 'left-full';
            if (val === 'auto') return 'left-auto';
            return `left-[${val}]`;
        case 'inset':
            if (val === '0' || val === '0px') return 'inset-0';
            return `inset-[${val}]`;

        // Flex grow/shrink
        case 'flex-grow':
            if (val === '0') return 'grow-0';
            if (val === '1') return 'grow';
            return null;
        case 'flex-shrink':
            if (val === '0') return 'shrink-0';
            if (val === '1') return 'shrink';
            return null;
        case 'order':
            return `order-${val}`;
        case 'align-self':
            if (val === 'flex-start') return 'self-start';
            if (val === 'flex-end') return 'self-end';
            if (val === 'center') return 'self-center';
            if (val === 'stretch') return 'self-stretch';
            if (val === 'auto') return 'self-auto';
            return null;

        // Grid
        case 'grid-template-columns':
            if (val.startsWith('repeat(')) {
                const match = val.match(/repeat\((\d+),/);
                if (match) return `grid-cols-${match[1]}`;
            }
            return `grid-cols-[${val.replace(/\s+/g, '_')}]`;
        case 'grid-template-rows':
            if (val.startsWith('repeat(')) {
                const match = val.match(/repeat\((\d+),/);
                if (match) return `grid-rows-${match[1]}`;
            }
            return `grid-rows-[${val.replace(/\s+/g, '_')}]`;
        case 'grid-column':
            if (val === 'span 1') return 'col-span-1';
            if (val === 'span 2') return 'col-span-2';
            if (val === 'span 3') return 'col-span-3';
            if (val === 'span 4') return 'col-span-4';
            if (val === 'span full' || val === '1 / -1') return 'col-span-full';
            return `col-[${val}]`;
        case 'grid-row':
            if (val === 'span 1') return 'row-span-1';
            if (val === 'span 2') return 'row-span-2';
            if (val === 'span 3') return 'row-span-3';
            return `row-[${val}]`;

        // Object fit
        case 'object-fit':
            return `object-${val}`;
        case 'object-position':
            return `object-${val.replace(/\s+/g, '-')}`;

        // Whitespace
        case 'white-space':
            if (val === 'nowrap') return 'whitespace-nowrap';
            if (val === 'pre') return 'whitespace-pre';
            if (val === 'pre-line') return 'whitespace-pre-line';
            if (val === 'pre-wrap') return 'whitespace-pre-wrap';
            if (val === 'normal') return 'whitespace-normal';
            return null;

        // Text decoration
        case 'text-decoration':
        case 'text-decoration-line':
            if (val === 'underline') return 'underline';
            if (val === 'line-through') return 'line-through';
            if (val === 'none') return 'no-underline';
            if (val === 'overline') return 'overline';
            return null;

        // Transition
        case 'transition':
            if (val === 'none') return 'transition-none';
            if (val.includes('all')) return 'transition-all';
            if (val.includes('color') || val.includes('background')) return 'transition-colors';
            if (val.includes('opacity')) return 'transition-opacity';
            if (val.includes('transform')) return 'transition-transform';
            return 'transition';
        case 'transition-duration':
            if (val === '75ms') return 'duration-75';
            if (val === '100ms') return 'duration-100';
            if (val === '150ms') return 'duration-150';
            if (val === '200ms') return 'duration-200';
            if (val === '300ms') return 'duration-300';
            if (val === '500ms') return 'duration-500';
            if (val === '700ms') return 'duration-700';
            if (val === '1000ms' || val === '1s') return 'duration-1000';
            return `duration-[${val}]`;
        case 'transition-timing-function':
            if (val === 'ease-in') return 'ease-in';
            if (val === 'ease-out') return 'ease-out';
            if (val === 'ease-in-out') return 'ease-in-out';
            if (val === 'linear') return 'ease-linear';
            return null;

        // Transform
        case 'transform':
            if (val === 'none') return null;
            // Parse common transforms
            if (val.includes('translateX(-50%)') && val.includes('translateY(-50%)')) {
                return '-translate-x-1/2 -translate-y-1/2';
            }
            if (val.includes('translateX(-50%)')) return '-translate-x-1/2';
            if (val.includes('translateY(-50%)')) return '-translate-y-1/2';
            if (val.includes('rotate(')) {
                const rotMatch = val.match(/rotate\((-?\d+)deg\)/);
                if (rotMatch) return `rotate-${rotMatch[1]}`;
            }
            if (val.includes('scale(')) {
                const scaleMatch = val.match(/scale\(([\d.]+)\)/);
                if (scaleMatch) {
                    const scale = Math.round(parseFloat(scaleMatch[1]) * 100);
                    return `scale-${scale}`;
                }
            }
            return null;

        // Visibility
        case 'visibility':
            if (val === 'hidden') return 'invisible';
            if (val === 'visible') return 'visible';
            return null;

        // Pointer events
        case 'pointer-events':
            return `pointer-events-${val}`;

        // User select
        case 'user-select':
            return `select-${val}`;

        // Word break
        case 'word-break':
            if (val === 'break-all') return 'break-all';
            if (val === 'keep-all') return 'break-keep';
            return null;
        case 'overflow-wrap':
        case 'word-wrap':
            if (val === 'break-word') return 'break-words';
            return null;

        // List style
        case 'list-style-type':
            if (val === 'none') return 'list-none';
            if (val === 'disc') return 'list-disc';
            if (val === 'decimal') return 'list-decimal';
            return null;

        // Aspect ratio
        case 'aspect-ratio':
            if (val === '1 / 1' || val === '1/1') return 'aspect-square';
            if (val === '16 / 9' || val === '16/9') return 'aspect-video';
            if (val === 'auto') return 'aspect-auto';
            return `aspect-[${val.replace(/\s+/g, '')}]`;

        default:
            return null;
    }
};

/**
 * Convert style object to array of Tailwind classes
 */
export const stylesToTailwindClasses = (styles: Record<string, string>): string[] => {
    const classes: string[] = [];
    for (const [prop, value] of Object.entries(styles)) {
        const twClass = cssToTailwindClass(prop, value);
        if (twClass) {
            classes.push(twClass);
        }
    }
    return classes;
};
