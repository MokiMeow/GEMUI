import { useEffect } from 'react';

export const useOutsideClickClose = (params: {
    dropdownOpen: boolean;
    themeDropdownOpen: boolean;
    exportDropdownOpen: boolean;
    closeDropdown: () => void;
    closeThemeDropdown: () => void;
    closeExportDropdown: () => void;
}) => {
    const {
        dropdownOpen,
        themeDropdownOpen,
        exportDropdownOpen,
        closeDropdown,
        closeThemeDropdown,
        closeExportDropdown,
    } = params;

    useEffect(() => {
        if (!dropdownOpen && !themeDropdownOpen && !exportDropdownOpen) return;
        const onClick = (e: MouseEvent) => {
            const target = e.target as HTMLElement;
            if (dropdownOpen && !target.closest('.action-dropdown')) closeDropdown();
            if (themeDropdownOpen && !target.closest('.theme-dropdown')) closeThemeDropdown();
            if (exportDropdownOpen && !target.closest('.export-dropdown')) closeExportDropdown();
        };
        document.addEventListener('click', onClick);
        return () => document.removeEventListener('click', onClick);
    }, [
        closeDropdown,
        closeExportDropdown,
        closeThemeDropdown,
        dropdownOpen,
        exportDropdownOpen,
        themeDropdownOpen,
    ]);
};

