import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { ApiKeyModal } from './ApiKeyModal';

const baseProps = {
    isOpen: true,
    onClose: vi.fn(),
    inputValue: '',
    onInputChange: vi.fn(),
    rememberMe: false,
    onRememberMeChange: vi.fn(),
    onSave: vi.fn(),
    onClear: vi.fn(),
    onWipeAll: vi.fn(),
    hasExistingKey: false,
    isValidating: false,
    validationError: null,
    provider: 'google' as const,
    connectedProviders: new Set(['google' as const]),
    onProviderChange: vi.fn(),
};

describe('ApiKeyModal', () => {
    it('shows compact provider choices and connection status', () => {
        render(<ApiKeyModal {...baseProps} />);

        expect(screen.getByRole('dialog', { name: 'Connections' })).toBeInTheDocument();
        expect(screen.getByRole('tab', { name: /Gemini, Connected/i })).toHaveAttribute('aria-selected', 'true');
        expect(screen.getByRole('tab', { name: /OpenAI, Not set/i })).toBeInTheDocument();
        expect(screen.getByLabelText('Gemini API key')).toBeInTheDocument();
        expect(screen.getByRole('link', { name: 'Get Google Gemini key' })).toHaveAttribute('href', 'https://aistudio.google.com/apikey');
    });

    it('keeps validation feedback in the save action instead of covering the key field', () => {
        render(<ApiKeyModal {...baseProps} inputValue="test-key" isValidating />);

        const save = screen.getByRole('button', { name: 'Checking Google Gemini access' });
        expect(save).toHaveAttribute('aria-busy', 'true');
        expect(screen.getByRole('status')).toHaveTextContent('Checking access directly with Google Gemini');
        expect(document.querySelector('.api-key-validating')).not.toBeInTheDocument();
    });

    it('switches providers without exposing a key in a link', () => {
        render(<ApiKeyModal {...baseProps} />);
        fireEvent.click(screen.getByRole('tab', { name: /Claude, Not set/i }));
        expect(baseProps.onProviderChange).toHaveBeenCalledWith('anthropic');
        expect(screen.getByRole('link', { name: 'Google Gemini' })).not.toHaveAttribute('href', expect.stringContaining('key='));
    });
});
