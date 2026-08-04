/**
 * Prompt History Dropdown Component
 * Shows recent prompts for quick reuse
 */

import React, { useState, useRef, useEffect } from 'react';

interface PromptHistoryProps {
    prompts: string[];
    onSelectPrompt: (prompt: string) => void;
    disabled?: boolean;
}

const HistoryIcon = () => (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
        <circle cx="12" cy="12" r="10"/>
        <polyline points="12 6 12 12 16 14"/>
    </svg>
);

export const PromptHistory: React.FC<PromptHistoryProps> = ({
    prompts,
    onSelectPrompt,
    disabled = false,
}) => {
    const [isOpen, setIsOpen] = useState(false);
    const dropdownRef = useRef<HTMLDivElement>(null);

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

    // Get unique prompts, most recent first
    const uniquePrompts = [...new Set(prompts)].slice(0, 10);

    if (uniquePrompts.length === 0) {
        return null;
    }

    return (
        <div className="prompt-history" ref={dropdownRef}>
            <button
                className="prompt-history-btn"
                onClick={() => setIsOpen(!isOpen)}
                disabled={disabled}
                title="Recent prompts"
                aria-label="Recent prompts"
                aria-expanded={isOpen}
                aria-haspopup="menu"
                aria-controls="recent-prompts-menu"
            >
                <HistoryIcon />
            </button>
            {isOpen && (
                <div id="recent-prompts-menu" className="prompt-history-dropdown" role="menu">
                    <div className="prompt-history-header">Recent Prompts</div>
                    <div className="prompt-history-list">
                        {uniquePrompts.map((prompt, index) => (
                            <button
                                role="menuitem"
                                key={index}
                                className="prompt-history-item"
                                onClick={() => {
                                    onSelectPrompt(prompt);
                                    setIsOpen(false);
                                }}
                            >
                                <span className="prompt-history-text">{prompt}</span>
                            </button>
                        ))}
                    </div>
                </div>
            )}
        </div>
    );
};

export default PromptHistory;
