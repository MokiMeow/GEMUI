import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { ActionMenu } from './ActionMenu';

describe('ActionMenu', () => {
    it('opens the labeled export sheet without presenting conversions as direct exports', async () => {
        const user = userEvent.setup();
        const onOpenExport = vi.fn();
        render(<ActionMenu
            isVisualMode={false}
            showStyleChips={false}
            isFavorite={false}
            moreDropdownOpen={false}
            onGridView={vi.fn()}
            onToggleVisualMode={vi.fn()}
            onToggleStyleChips={vi.fn()}
            onToggleFavorite={vi.fn()}
            onOpenExport={onOpenExport}
            onToggleMoreDropdown={vi.fn()}
            onGenerateVariations={vi.fn()}
            onShowCode={vi.fn()}
            onShowInspect={vi.fn()}
            onExportFigma={vi.fn()}
            canExportFigma
            isExportingFigma={false}
        />);

        expect(screen.queryByText(/copy as react/i)).not.toBeInTheDocument();
        await user.click(screen.getByRole('button', { name: 'Open export options' }));
        expect(onOpenExport).toHaveBeenCalledOnce();
    });

    it('exposes its overflow actions as a labelled menu', () => {
        const onExportFigma = vi.fn();
        render(<ActionMenu
            isVisualMode={false}
            showStyleChips={false}
            isFavorite={false}
            moreDropdownOpen
            onGridView={vi.fn()}
            onToggleVisualMode={vi.fn()}
            onToggleStyleChips={vi.fn()}
            onToggleFavorite={vi.fn()}
            onOpenExport={vi.fn()}
            onToggleMoreDropdown={vi.fn()}
            onGenerateVariations={vi.fn()}
            onShowCode={vi.fn()}
            onShowInspect={vi.fn()}
            onExportFigma={onExportFigma}
            canExportFigma
            isExportingFigma={false}
        />);

        expect(screen.getByRole('navigation', { name: 'Design actions' })).toBeInTheDocument();
        expect(screen.getByRole('menu')).toBeInTheDocument();
        expect(screen.getAllByRole('menuitem')).toHaveLength(4);
        screen.getByRole('menuitem', { name: 'Figma JSON' }).click();
        expect(onExportFigma).toHaveBeenCalledOnce();
    });
});
