import { renderHook } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { useKeyboardShortcuts } from './useKeyboardShortcuts';

describe('useKeyboardShortcuts', () => {
    it('does not run a global Escape action after a dialog handles the event', () => {
        const onExitFocus = vi.fn();
        renderHook(() => useKeyboardShortcuts({
            drawerIsOpen: false,
            dropdownOpen: false,
            themeDropdownOpen: false,
            exportDropdownOpen: false,
            focusedArtifactIndex: 0,
            onCloseDrawer: vi.fn(),
            onCloseDropdown: vi.fn(),
            onExitFocus,
            onFocusInput: vi.fn(),
            onPrev: vi.fn(),
            onNext: vi.fn(),
        }));

        const event = new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true });
        event.preventDefault();
        window.dispatchEvent(event);
        expect(onExitFocus).not.toHaveBeenCalled();
    });
});
