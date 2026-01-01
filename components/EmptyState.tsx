/**
 * Empty State Component
 */

import React from 'react';
import { SparklesIcon } from './Icons';

const KeyIcon = () => (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
        <path d="M21 2l-2 2m-7.61 7.61a5.5 5.5 0 1 1-7.778 7.778 5.5 5.5 0 0 1 7.777-7.777zm0 0L15.5 7.5m0 0l3 3L22 7l-3-3m-3.5 3.5L19 4"/>
    </svg>
);

interface EmptyStateProps {
    hasStarted: boolean;
    hasApiKey: boolean;
    isLoading: boolean;
    onAddApiKey: () => void;
    onSurpriseMe: () => void;
}

export const EmptyState: React.FC<EmptyStateProps> = ({
    hasStarted,
    hasApiKey,
    isLoading,
    onAddApiKey,
    onSurpriseMe,
}) => {
    return (
        <div className={`empty-state ${hasStarted ? 'fade-out' : ''}`}>
            <div className="empty-content">
                <h1>Flash UI</h1>
                <p>Creative UI generation in a flash</p>
                {!hasApiKey ? (
                    <div className="api-key-prompt">
                        <p className="api-key-prompt-text">Add your Gemini API key to get started</p>
                        <button className="api-key-prompt-btn" onClick={onAddApiKey}>
                            <KeyIcon /> Add API Key
                        </button>
                        <a
                            href="https://aistudio.google.com/apikey"
                            target="_blank"
                            rel="noreferrer"
                            className="api-key-prompt-link"
                        >
                            Get free API key →
                        </a>
                    </div>
                ) : (
                    <button className="surprise-button" onClick={onSurpriseMe} disabled={isLoading}>
                        <SparklesIcon /> Surprise Me
                    </button>
                )}
            </div>
        </div>
    );
};

export default EmptyState;
