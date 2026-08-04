/**
 * Input Options Menu Component
 * Combined dropdown for Prompt History and Theme selection
 */

import React, { useState, useRef, useEffect } from 'react';
import { ThemePreset, THEME_PRESETS } from '../constants/themes';

interface InputOptionsMenuProps {
    prompts: string[];
    selectedTheme: ThemePreset;
    onSelectPrompt: (prompt: string) => void;
    onSelectTheme: (theme: ThemePreset) => void;
    disabled?: boolean;
}

const SlidersIcon = () => (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <line x1="4" y1="21" x2="4" y2="14"/>
        <line x1="4" y1="10" x2="4" y2="3"/>
        <line x1="12" y1="21" x2="12" y2="12"/>
        <line x1="12" y1="8" x2="12" y2="3"/>
        <line x1="20" y1="21" x2="20" y2="16"/>
        <line x1="20" y1="12" x2="20" y2="3"/>
        <line x1="1" y1="14" x2="7" y2="14"/>
        <line x1="9" y1="8" x2="15" y2="8"/>
        <line x1="17" y1="16" x2="23" y2="16"/>
    </svg>
);

const HistoryIcon = () => (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
        <circle cx="12" cy="12" r="10"/>
        <polyline points="12 6 12 12 16 14"/>
    </svg>
);

const PaletteIcon = () => (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
        <circle cx="13.5" cy="6.5" r="1.5"/>
        <circle cx="17.5" cy="10.5" r="1.5"/>
        <circle cx="8.5" cy="7.5" r="1.5"/>
        <circle cx="6.5" cy="12.5" r="1.5"/>
        <path d="M12 2C6.5 2 2 6.5 2 12s4.5 10 10 10c.926 0 1.648-.746 1.648-1.688 0-.437-.18-.835-.437-1.125-.29-.289-.438-.652-.438-1.125a1.64 1.64 0 0 1 1.668-1.668h1.996c3.051 0 5.555-2.503 5.555-5.555C21.965 6.012 17.461 2 12 2z"/>
    </svg>
);

export const InputOptionsMenu: React.FC<InputOptionsMenuProps> = ({
    prompts,
    selectedTheme,
    onSelectPrompt,
    onSelectTheme,
    disabled = false,
}) => {
    const [isOpen, setIsOpen] = useState(false);
    const [activeTab, setActiveTab] = useState<'history' | 'theme'>('history');
    const dropdownRef = useRef<HTMLDivElement>(null);
    const hasSelectedTheme = selectedTheme.id !== 'default';

    // Get unique prompts, most recent first
    const uniquePrompts = [...new Set(prompts)].slice(0, 10);

    // Close on outside click
    useEffect(() => {
        const handleClickOutside = (e: MouseEvent) => {
            if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
                setIsOpen(false);
            }
        };
        if (isOpen) {
            document.addEventListener('mousedown', handleClickOutside);
        }
        return () => document.removeEventListener('mousedown', handleClickOutside);
    }, [isOpen]);

    return (
        <div className="input-options-menu" ref={dropdownRef}>
            <button
                className={`input-options-btn ${isOpen ? 'active' : ''} ${hasSelectedTheme ? 'has-theme' : ''}`}
                onClick={() => setIsOpen(!isOpen)}
                disabled={disabled}
                title={hasSelectedTheme ? `${selectedTheme.name} theme for the next generation` : 'Prompt and theme options'}
                aria-label={hasSelectedTheme
                    ? `Prompt and theme options. Selected theme: ${selectedTheme.name}`
                    : 'Prompt and theme options'}
                aria-expanded={isOpen}
                aria-haspopup="dialog"
            >
                {hasSelectedTheme ? (
                    <span className="selected-theme-icon" style={{ color: selectedTheme.colors[0] }}>
                        <PaletteIcon />
                    </span>
                ) : <SlidersIcon />}
                <span>{hasSelectedTheme ? selectedTheme.name : 'Options'}</span>
            </button>
            {isOpen && (
                <div className="input-options-dropdown" role="dialog" aria-label="Prompt and theme options">
                    <div className="input-options-tabs">
                        <button
                            className={`input-options-tab ${activeTab === 'history' ? 'active' : ''}`}
                            onClick={() => setActiveTab('history')}
                        >
                            <HistoryIcon /> History
                        </button>
                        <button
                            className={`input-options-tab ${activeTab === 'theme' ? 'active' : ''}`}
                            onClick={() => setActiveTab('theme')}
                        >
                            <PaletteIcon /> Theme
                        </button>
                    </div>

                    {activeTab === 'history' && (
                        <div className="input-options-content">
                            {uniquePrompts.length === 0 ? (
                                <div className="input-options-empty">No recent prompts</div>
                            ) : (
                                <div className="input-options-list">
                                    {uniquePrompts.map((prompt, index) => (
                                        <button
                                            key={index}
                                            className="input-options-item"
                                            onClick={() => {
                                                onSelectPrompt(prompt);
                                                setIsOpen(false);
                                            }}
                                        >
                                            <span className="input-options-item-text">{prompt}</span>
                                        </button>
                                    ))}
                                </div>
                            )}
                        </div>
                    )}

                    {activeTab === 'theme' && (
                        <div className="input-options-content">
                            <p className="input-options-selection-note">Used for your next generation</p>
                            <div className="input-options-list">
                                {THEME_PRESETS.map((theme) => (
                                    <button
                                        key={theme.id}
                                        className={`input-options-item theme-option ${selectedTheme.id === theme.id ? 'active' : ''}`}
                                        aria-pressed={selectedTheme.id === theme.id}
                                        onClick={() => {
                                            onSelectTheme(theme);
                                            setIsOpen(false);
                                        }}
                                    >
                                        <span className="theme-option-name">{theme.name}</span>
                                        <span className="theme-option-meta">
                                            <span className="theme-option-colors" aria-hidden="true">
                                                {theme.colors.slice(0, 3).map((color, i) => (
                                                    <span
                                                        key={i}
                                                        className="theme-color-dot"
                                                        style={{ backgroundColor: color }}
                                                    />
                                                ))}
                                            </span>
                                            <span className="theme-option-check" aria-hidden="true">
                                                {selectedTheme.id === theme.id ? '✓' : ''}
                                            </span>
                                        </span>
                                    </button>
                                ))}
                            </div>
                        </div>
                    )}
                </div>
            )}
        </div>
    );
};

export default InputOptionsMenu;
