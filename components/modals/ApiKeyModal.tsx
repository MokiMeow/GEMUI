/**
 * API Key Modal Component
 * With "Remember me" checkbox and key validation
 */

import React from 'react';

interface ApiKeyModalProps {
    isOpen: boolean;
    onClose: () => void;
    inputValue: string;
    onInputChange: (value: string) => void;
    rememberMe: boolean;
    onRememberMeChange: (value: boolean) => void;
    onSave: () => void;
    onClear: () => void;
    onWipeAll: () => void;
    hasExistingKey: boolean;
    isValidating: boolean;
    validationError: string | null;
}

export const ApiKeyModal: React.FC<ApiKeyModalProps> = ({
    isOpen,
    onClose,
    inputValue,
    onInputChange,
    rememberMe,
    onRememberMeChange,
    onSave,
    onClear,
    onWipeAll,
    hasExistingKey,
    isValidating,
    validationError,
}) => {
    if (!isOpen) return null;

    const handleKeyDown = (e: React.KeyboardEvent) => {
        if (e.key === 'Enter' && !isValidating) {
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
                            className={`api-key-input ${validationError ? 'error' : ''}`}
                            value={inputValue}
                            onChange={(e) => onInputChange(e.target.value)}
                            placeholder="Enter your Gemini API key..."
                            onKeyDown={handleKeyDown}
                            autoFocus
                            disabled={isValidating}
                        />
                        {isValidating && <div className="api-key-validating" />}
                        {validationError && (
                            <div className="api-key-error">{validationError}</div>
                        )}
                    </div>
                    <label className="remember-me-label">
                        <input
                            type="checkbox"
                            checked={rememberMe}
                            onChange={(e) => onRememberMeChange(e.target.checked)}
                            disabled={isValidating}
                        />
                        <span>Remember me</span>
                    </label>
                    <p className="security-notice">
                        {rememberMe
                            ? 'Your API key will be stored in your browser and persist across sessions.'
                            : 'Your API key will only be stored for this session and cleared when you close the browser.'}
                    </p>
                    <div className="modal-actions">
                        {hasExistingKey && (
                            <>
                                <button className="modal-btn secondary" onClick={onClear}>
                                    Remove Key
                                </button>
                                <button className="modal-btn danger" onClick={onWipeAll}>
                                    Wipe All Data
                                </button>
                            </>
                        )}
                        <button
                            className="modal-btn primary"
                            onClick={onSave}
                            disabled={!inputValue.trim() || isValidating}
                        >
                            {isValidating ? 'Validating...' : 'Save Key'}
                        </button>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default ApiKeyModal;
