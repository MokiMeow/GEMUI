/**
 * Theme Dropdown Component
 */

import React from 'react';
import { THEME_PRESETS, ThemePreset } from '../constants/themes';

// Icons
const PaletteIcon = () => (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
        <circle cx="13.5" cy="6.5" r="0.5" fill="currentColor"/><circle cx="17.5" cy="10.5" r="0.5" fill="currentColor"/>
        <circle cx="8.5" cy="7.5" r="0.5" fill="currentColor"/><circle cx="6.5" cy="12.5" r="0.5" fill="currentColor"/>
        <path d="M12 2C6.5 2 2 6.5 2 12s4.5 10 10 10c.926 0 1.648-.746 1.648-1.688 0-.437-.18-.835-.437-1.125-.29-.289-.438-.652-.438-1.125a1.64 1.64 0 0 1 1.668-1.668h1.996c3.051 0 5.555-2.503 5.555-5.555C21.965 6.012 17.461 2 12 2z"/>
    </svg>
);

const ChevronDownIcon = () => (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
        <polyline points="6 9 12 15 18 9"/>
    </svg>
);

interface ThemeDropdownProps {
    selectedTheme: ThemePreset;
    isOpen: boolean;
    isDisabled: boolean;
    onToggle: () => void;
    onSelect: (theme: ThemePreset) => void;
}

export const ThemeDropdown: React.FC<ThemeDropdownProps> = ({
    selectedTheme,
    isOpen,
    isDisabled,
    onToggle,
    onSelect,
}) => {
    return (
        <div className="theme-dropdown">
            <button
                className="theme-trigger"
                onClick={onToggle}
                disabled={isDisabled}
                aria-expanded={isOpen}
                aria-haspopup="menu"
                aria-controls="theme-menu"
            >
                {selectedTheme.id !== 'default' ? (
                    <>
                        <div className="theme-trigger-colors">
                            {selectedTheme.colors.map((color, i) => (
                                <span key={i} className="theme-color-dot" style={{ backgroundColor: color }} />
                            ))}
                        </div>
                        <span>{selectedTheme.name}</span>
                    </>
                ) : (
                    <>
                        <PaletteIcon />
                        <span>Theme</span>
                    </>
                )}
                <ChevronDownIcon />
            </button>
            <div id="theme-menu" className={`theme-menu ${isOpen ? 'open' : ''}`} role="menu" hidden={!isOpen}>
                <div className="theme-menu-header">
                    <input
                        type="text"
                        placeholder="Search themes..."
                        className="theme-search"
                        aria-label="Search themes"
                    />
                </div>
                <div className="theme-menu-section">Default themes</div>
                {THEME_PRESETS.map((theme) => (
                    <button
                        role="menuitem"
                        key={theme.id}
                        className={`theme-item ${selectedTheme.id === theme.id ? 'active' : ''}`}
                        onClick={() => onSelect(theme)}
                    >
                        <span className="theme-name">{theme.name}</span>
                        <div className="theme-colors">
                            {theme.colors.map((color, i) => (
                                <span
                                    key={i}
                                    className="theme-color-dot"
                                    style={{ backgroundColor: color }}
                                />
                            ))}
                        </div>
                    </button>
                ))}
            </div>
        </div>
    );
};

export default ThemeDropdown;
