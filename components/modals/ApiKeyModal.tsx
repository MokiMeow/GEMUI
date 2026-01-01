/**
 * API Key Modal Component
 */

import React from 'react';

interface ApiKeyModalProps {
    isOpen: boolean;
    onClose: () => void;
    inputValue: string;
    onInputChange: (value: string) => void;
    onSave: () => void;
    onClear: () => void;
    hasExistingKey: boolean;
}

export const ApiKeyModal: React.FC<ApiKeyModalProps> = ({
    isOpen,
    onClose,
    inputValue,
    onInputChange,
    onSave,
    onClear,
    hasExistingKey,
}) => {
    if (!isOpen) return null;

    const handleKeyDown = (e: React.KeyboardEvent) => {
        if (e.key === 'Enter') {
            onSave();
        }
    };

    return (
        <div className="modal-overlay" onClick={onClose}>
            <div className="modal-content" onClick={(e) => e.stopPropagation()}>
                <div className="modal-header">
                    <h2>Gemini API Key</h2>
                    <button className="modal-close" onClick={onClose}>×</button>
                </div>
                <div className="modal-body">
                    <p className="modal-description">
                        Enter your Gemini API key to use Flash UI. Get your free API key from{' '}
                        <a href="https://aistudio.google.com/apikey" target="_blank" rel="noreferrer">
                            Google AI Studio
                        </a>
                    </p>
                    <div className="api-key-input-group">
                        <input
                            type="password"
                            className="api-key-input"
                            value={inputValue}
                            onChange={(e) => onInputChange(e.target.value)}
                            placeholder="Enter your Gemini API key..."
                            onKeyDown={handleKeyDown}
                            autoFocus
                        />
                    </div>
                    <div className="modal-actions">
                        {hasExistingKey && (
                            <button className="modal-btn secondary" onClick={onClear}>
                                Remove Key
                            </button>
                        )}
                        <button
                            className="modal-btn primary"
                            onClick={onSave}
                            disabled={!inputValue.trim()}
                        >
                            Save Key
                        </button>
                    </div>
                    <p className="modal-hint">
                        Your API key is stored locally in your browser and never sent to our servers.
                    </p>
                </div>
            </div>
        </div>
    );
};

export default ApiKeyModal;
