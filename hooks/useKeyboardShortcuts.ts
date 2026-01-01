import { useEffect } from 'react';

export const useKeyboardShortcuts = (params: {
    drawerIsOpen: boolean;
    dropdownOpen: boolean;
    themeDropdownOpen: boolean;
    exportDropdownOpen: boolean;
    focusedArtifactIndex: number | null;
    onCloseDrawer: () => void;
    onCloseDropdown: () => void;
    onExitFocus: () => void;
    onFocusInput: () => void;
    onPrev: () => void;
    onNext: () => void;
}) => {
    const {
        drawerIsOpen,
        dropdownOpen,
        themeDropdownOpen,
        exportDropdownOpen,
        focusedArtifactIndex,
        onCloseDrawer,
        onCloseDropdown,
        onExitFocus,
        onFocusInput,
        onPrev,
        onNext,
    } = params;

    useEffect(() => {
        const onKeyDown = (e: KeyboardEvent) => {
            const target = e.target as HTMLElement | null;
            const isTypingContext = Boolean(
                target &&
                (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || (target as any).isContentEditable)
            );

            if (e.key === 'Escape') {
                if (drawerIsOpen) onCloseDrawer();
                else if (dropdownOpen) onCloseDropdown();
                else if (focusedArtifactIndex !== null) onExitFocus();
            }

            if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
                e.preventDefault();
                onFocusInput();
            }

            if (
                !isTypingContext &&
                !drawerIsOpen &&
                !dropdownOpen &&
                !themeDropdownOpen &&
                !exportDropdownOpen &&
                focusedArtifactIndex !== null
            ) {
                if (e.key === 'ArrowLeft') { e.preventDefault(); onPrev(); }
                if (e.key === 'ArrowRight') { e.preventDefault(); onNext(); }
            }
        };

        window.addEventListener('keydown', onKeyDown);
        return () => window.removeEventListener('keydown', onKeyDown);
    }, [
        drawerIsOpen,
        dropdownOpen,
        exportDropdownOpen,
        focusedArtifactIndex,
        onCloseDrawer,
        onCloseDropdown,
        onExitFocus,
        onFocusInput,
        onNext,
        onPrev,
        themeDropdownOpen,
    ]);
};

