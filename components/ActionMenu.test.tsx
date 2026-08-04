import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { ActionMenu } from './ActionMenu';

const props = (overrides: Partial<Parameters<typeof ActionMenu>[0]> = {}): Parameters<typeof ActionMenu>[0] => ({
    viewportControl: <button type="button" aria-label="Preview size">Viewport</button>,
    isVisualMode: false,
    showStyleChips: false,
    isFavorite: false,
    moreDropdownOpen: true,
    onGridView: vi.fn(),
    onToggleVisualMode: vi.fn(),
    onToggleStyleChips: vi.fn(),
    onToggleFavorite: vi.fn(),
    onOpenExport: vi.fn(),
    onOpenMemory: vi.fn(),
    onToggleMoreDropdown: vi.fn(),
    onGenerateVariations: vi.fn(),
    onShowCode: vi.fn(),
    onShowInspect: vi.fn(),
    onExportFigma: vi.fn(),
    canExportFigma: true,
    isExportingFigma: false,
    ...overrides,
});

describe('ActionMenu', () => {
    it('opens the labeled export sheet from More without presenting conversions as direct exports', async () => {
        const user = userEvent.setup();
        const onOpenExport = vi.fn();
        render(<ActionMenu {...props({ onOpenExport })} />);

        expect(screen.queryByText(/copy as react/i)).not.toBeInTheDocument();
        await user.click(screen.getByRole('menuitem', { name: 'Export' }));
        expect(onOpenExport).toHaveBeenCalledOnce();
    });

    it('exposes its secondary actions as a labelled menu', () => {
        const onExportFigma = vi.fn();
        render(<ActionMenu {...props({ onExportFigma })} />);

        expect(screen.getByRole('navigation', { name: 'Design actions' })).toBeInTheDocument();
        expect(screen.getByRole('menu')).toBeInTheDocument();
        expect(screen.getAllByRole('menuitem')).toHaveLength(8);
        expect(screen.getByRole('menuitem', { name: 'Project memory' })).toBeInTheDocument();
        screen.getByRole('menuitem', { name: 'Figma JSON' }).click();
        expect(onExportFigma).toHaveBeenCalledOnce();
    });

    it('keeps secondary actions out of the primary toolbar', () => {
        render(<ActionMenu {...props()} />);

        const toolbar = screen.getByRole('navigation', { name: 'Design actions' });
        expect(within(toolbar).queryByRole('button', { name: 'Style modifiers' })).not.toBeInTheDocument();
        expect(within(toolbar).queryByRole('button', { name: 'Add favorite' })).not.toBeInTheDocument();
        expect(within(toolbar).queryByRole('button', { name: 'Open export options' })).not.toBeInTheDocument();
        expect(screen.getByRole('menuitem', { name: 'Style modifiers' })).toBeInTheDocument();
        expect(screen.getByRole('menuitem', { name: 'Add favorite' })).toBeInTheDocument();
        expect(screen.getByRole('menuitem', { name: 'Export' })).toBeInTheDocument();
    });
});
