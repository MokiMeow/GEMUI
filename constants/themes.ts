/**
 * Theme presets for Flash UI
 */

export interface ThemePreset {
    id: string;
    name: string;
    colors: string[];
    description: string;
}

export const THEME_PRESETS: ThemePreset[] = [
    { id: 'default', name: 'Default', colors: ['#3b82f6', '#8b5cf6', '#06b6d4'], description: 'Clean and modern' },
    { id: 'glacier', name: 'Glacier', colors: ['#0ea5e9', '#38bdf8', '#7dd3fc'], description: 'Cool ice blues' },
    { id: 'harvest', name: 'Harvest', colors: ['#f59e0b', '#d97706', '#92400e'], description: 'Warm autumn tones' },
    { id: 'lavender', name: 'Lavender', colors: ['#a78bfa', '#8b5cf6', '#7c3aed'], description: 'Soft purples' },
    { id: 'brutalist', name: 'Brutalist', colors: ['#18181b', '#27272a', '#f4f4f5'], description: 'Raw & minimal' },
    { id: 'obsidian', name: 'Obsidian', colors: ['#1e1b4b', '#312e81', '#4338ca'], description: 'Deep dark mode' },
    { id: 'orchid', name: 'Orchid', colors: ['#ec4899', '#db2777', '#be185d'], description: 'Vibrant pinks' },
    { id: 'solar', name: 'Solar', colors: ['#fbbf24', '#f59e0b', '#ea580c'], description: 'Bright & energetic' },
    { id: 'forest', name: 'Forest', colors: ['#22c55e', '#16a34a', '#15803d'], description: 'Natural greens' },
    { id: 'midnight', name: 'Midnight', colors: ['#1e3a5f', '#0f172a', '#64748b'], description: 'Night sky' },
];
