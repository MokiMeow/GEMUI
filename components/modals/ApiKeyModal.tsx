/**
 * API Key Modal Component
 * With "Remember me" checkbox and key validation
 */

import React, { useRef } from 'react';
import { Dialog } from './Dialog';
import { PROVIDERS, getProvider, type ProviderId } from '../../services/ai/models';

const CheckIcon = () => (
    <svg viewBox="0 0 16 16" fill="none" aria-hidden="true">
        <path d="m3.25 8.25 3 3 6.5-6.5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
);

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
    provider: ProviderId;
    connectedProviders: ReadonlySet<ProviderId>;
    onProviderChange: (provider: ProviderId) => void;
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
    provider,
    connectedProviders,
    onProviderChange,
}) => {
    const inputRef = useRef<HTMLInputElement>(null);
    const config = getProvider(provider);

    const handleKeyDown = (e: React.KeyboardEvent) => {
        if (e.key === 'Enter' && !isValidating) {
            onSave();
        }
    };

    return (
        <Dialog
            isOpen={isOpen}
            title="AI provider keys"
            onClose={onClose}
            initialFocusRef={inputRef}
            contentClassName="modal-content provider-key-modal"
        >
                <div className="modal-body">
                    <div className="provider-key-tabs" role="tablist" aria-label="AI providers">
                        {PROVIDERS.map((item) => (
                            <button
                                type="button"
                                role="tab"
                                aria-label={`${item.label.replace('Google ', '').replace('Anthropic ', '')}, ${connectedProviders.has(item.id) ? 'Connected' : 'Not set'}`}
                                aria-selected={provider === item.id}
                                className={`provider-key-tab ${provider === item.id ? 'selected' : ''}`}
                                key={item.id}
                                onClick={() => onProviderChange(item.id)}
                            >
                                <span>{item.label.replace('Google ', '').replace('Anthropic ', '')}</span>
                                <span className={`provider-key-status ${connectedProviders.has(item.id) ? 'connected' : ''}`}>
                                    {connectedProviders.has(item.id) ? 'Connected' : 'Not set'}
                                </span>
                            </button>
                        ))}
                    </div>
                    <p className="modal-description">
                        Connect {config.label} to generate designs with its models. Create a key in{' '}
                        <a href={config.consoleUrl} target="_blank" rel="noreferrer">
                            {config.label}
                        </a>
                        .
                    </p>
                    <div className="api-key-input-group">
                        <input
                            ref={inputRef}
                            type="password"
                            aria-label={config.keyLabel}
                            className={`api-key-input ${validationError ? 'error' : ''}`}
                            value={inputValue}
                            onChange={(e) => onInputChange(e.target.value)}
                            placeholder={config.keyPlaceholder}
                            onKeyDown={handleKeyDown}
                            disabled={isValidating}
                        />
                        {isValidating && <div className="api-key-validating" />}
                        {validationError && (
                            <div className="api-key-error" role="alert">{validationError}</div>
                        )}
                    </div>
                    <label className="remember-me-label">
                        <input
                            type="checkbox"
                            checked={rememberMe}
                            onChange={(e) => onRememberMeChange(e.target.checked)}
                            disabled={isValidating}
                        />
                        <span className="remember-checkbox" aria-hidden="true"><CheckIcon /></span>
                        <span>Keep this key on this device</span>
                    </label>
                    <p className="security-notice">
                        {rememberMe
                            ? `Stored only in this browser. Requests go directly to ${config.label}; Flash UI has no key server.`
                            : `Session only. The key is cleared when this browser session ends, and requests go directly to ${config.label}.`}
                        {' '}<a href={config.termsUrl} target="_blank" rel="noreferrer">Provider terms</a>
                    </p>
                    <div className="modal-actions">
                        {hasExistingKey && (
                            <button className="modal-btn secondary" onClick={onClear}>
                                Remove {config.label} key
                            </button>
                        )}
                        <button className="modal-btn danger subtle" onClick={onWipeAll}>
                            Wipe Flash UI data
                        </button>
                        <button
                            className="modal-btn primary"
                            onClick={onSave}
                            disabled={!inputValue.trim() || isValidating}
                        >
                            {isValidating ? 'Checking key...' : `Save ${config.label} key`}
                        </button>
                    </div>
                </div>
        </Dialog>
    );
};

export default ApiKeyModal;
