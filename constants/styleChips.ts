/**
 * Quick AI style chips for Flash UI
 */

export interface StyleChip {
    id: string;
    label: string;
    prompt: string;
}

export const STYLE_CHIPS: StyleChip[] = [
    { id: 'minimal', label: 'Minimal', prompt: 'Make it more minimal and clean with lots of whitespace' },
    { id: 'glassmorphism', label: 'Glass', prompt: 'Add glassmorphism effects with blur and transparency' },
    { id: 'neumorphism', label: 'Soft UI', prompt: 'Apply neumorphism/soft UI style with subtle shadows' },
    { id: 'gradient', label: 'Gradients', prompt: 'Add beautiful gradient backgrounds and accents' },
    { id: 'animations', label: 'Animate', prompt: 'Add smooth micro-interactions and entrance animations' },
    { id: 'dark', label: 'Dark Mode', prompt: 'Convert to a sleek dark mode design' },
    { id: 'rounded', label: 'Rounded', prompt: 'Make all corners more rounded and soft' },
    { id: 'shadows', label: 'Depth', prompt: 'Add depth with layered shadows and elevation' },
    { id: 'neon', label: 'Neon', prompt: 'Add neon glow effects and cyberpunk vibes' },
    { id: 'retro', label: 'Retro', prompt: 'Apply retro/vintage design aesthetic' },
];
