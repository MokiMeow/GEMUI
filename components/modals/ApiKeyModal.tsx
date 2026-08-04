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

const SpinnerIcon = () => <span className="button-spinner" aria-hidden="true" />;

const providerShortName = (label: string) => label
    .replace('Google ', '')
    .replace('Anthropic ', '');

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
            title="Connections"
            onClose={onClose}
            initialFocusRef={inputRef}
            contentClassName="modal-content provider-key-modal"
        >
                <div className="modal-body provider-key-layout">
                    <div className="provider-key-tabs" role="tablist" aria-label="AI providers">
                        {PROVIDERS.map((item) => (
                            <button
                                type="button"
                                role="tab"
                                aria-label={`${providerShortName(item.label)}, ${connectedProviders.has(item.id) ? 'Connected' : 'Not set'}`}
                                aria-selected={provider === item.id}
                                className={`provider-key-tab ${provider === item.id ? 'selected' : ''}`}
                                key={item.id}
                                onClick={() => onProviderChange(item.id)}
                            >
                                <span className={`provider-status-dot ${connectedProviders.has(item.id) ? 'connected' : ''}`} aria-hidden="true" />
                                <span className="provider-tab-copy">
                                    <strong>{providerShortName(item.label)}</strong>
                                    <small>{connectedProviders.has(item.id) ? 'Connected' : 'Not set'}</small>
                                </span>
                            </button>
                        ))}
                    </div>
                    <section className="provider-key-form" aria-label={`${config.label} connection`}>
                        <div className="provider-detail-header">
                            <div>
                                <span className="provider-eyebrow">Selected provider</span>
                                <h3>{config.label}</h3>
                            </div>
                            <a className="provider-key-link" href={config.consoleUrl} target="_blank" rel="noreferrer" aria-label={`Get ${config.label} key`}>
                                Get key <span aria-hidden="true">↗</span>
                            </a>
                        </div>
                        <p className="provider-detail-copy">
                            Connect <a href={config.consoleUrl} target="_blank" rel="noreferrer">{config.label}</a> to use its models. Your key is sent only to the provider.
                        </p>
                        <div className="api-key-input-group">
                            <label className="api-key-label" htmlFor={`provider-key-${provider}`}>{config.keyLabel}</label>
                            <input
                                ref={inputRef}
                                id={`provider-key-${provider}`}
                                type="password"
                                aria-label={config.keyLabel}
                                className={`api-key-input ${validationError ? 'error' : ''}`}
                                value={inputValue}
                                onChange={(e) => onInputChange(e.target.value)}
                                placeholder={config.keyPlaceholder}
                                onKeyDown={handleKeyDown}
                                disabled={isValidating}
                                autoComplete="off"
                            />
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
                                ? `Stored only in this browser. Requests go directly to ${config.label}. Flash UI has no key server.`
                                : `Session only. The key is cleared when this browser session ends, and requests go directly to ${config.label}.`}
                        </p>
                        {isValidating && (
                            <p className="provider-validation-status" role="status">
                                Checking access directly with {config.label}
                            </p>
                        )}
                        <div className="provider-key-actions">
                            {hasExistingKey && (
                                <button className="modal-btn secondary" onClick={onClear} disabled={isValidating}>
                                    Remove key
                                </button>
                            )}
                            <button
                                className="modal-btn primary provider-save-btn"
                                onClick={onSave}
                                disabled={!inputValue.trim() || isValidating}
                                aria-busy={isValidating || undefined}
                                aria-label={isValidating ? `Checking ${config.label} access` : undefined}
                            >
                                {isValidating && <SpinnerIcon />}
                                {isValidating ? 'Checking access' : `Save ${config.label} key`}
                            </button>
                        </div>
                        <div className="provider-data-row">
                            <span>
                                <a href={config.pricingUrl} target="_blank" rel="noreferrer">Pricing</a>
                                <a href={config.termsUrl} target="_blank" rel="noreferrer">Terms</a>
                            </span>
                            <button type="button" onClick={onWipeAll} disabled={isValidating}>Erase all local Flash UI data</button>
                        </div>
                    </section>
                </div>
        </Dialog>
    );
};

export default ApiKeyModal;
