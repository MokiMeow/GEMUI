import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { VisualSidebar, type VisualEditDraft } from './VisualSidebar';

const draft: VisualEditDraft = {
    textContent: 'Quarterly revenue',
    color: '#f5f5f5',
    backgroundColor: '#161616',
    fontSize: '24px',
    fontWeight: '600',
    padding: '12px',
    margin: '0px',
    borderRadius: '8px',
    border: '1px solid #333',
    opacity: '0.8',
};

const selection = {
    artifactId: 'artifact-1',
    flashId: 'node-1',
    tagName: 'h2',
    outerHTML: '<h2>Quarterly revenue</h2>',
    textContent: 'Quarterly revenue',
    hasElementChildren: false,
    computed: {},
};

const baseProps = {
    isOpen: true,
    visualSelection: selection,
    visualEditDraft: draft,
    visualAiPrompt: '',
    visualXrayEnabled: false,
    isLoading: false,
    canUndo: true,
    canRedo: false,
    activeModelLabel: 'GPT Luna',
    aiFeedback: { tone: 'success' as const, message: 'Changed font size and margin.' },
    onClose: vi.fn(),
    onDraftChange: vi.fn(),
    onAiPromptChange: vi.fn(),
    onApplyText: vi.fn(),
    onApplyStyles: vi.fn(),
    onRunAiEdit: vi.fn(),
    onDeleteSelected: vi.fn(),
    onUndo: vi.fn(),
    onRedo: vi.fn(),
    onToggleXray: vi.fn(),
};

describe('VisualSidebar', () => {
    it('groups the complete editor into clear user-facing sections', () => {
        render(<VisualSidebar {...baseProps} />);

        expect(screen.getByRole('complementary', { name: 'Visual edit panel' })).toBeInTheDocument();
        expect(screen.getByRole('button', { name: 'Show outlines' })).toHaveAttribute('aria-pressed', 'false');
        expect(screen.getByRole('textbox', { name: /^Text$/ })).toHaveValue('Quarterly revenue');
        expect(screen.getByRole('button', { name: 'Apply appearance' })).toBeEnabled();
        expect(screen.getByRole('textbox', { name: 'Describe one change' })).toBeInTheDocument();
        expect(screen.getByText('Edits this element with GPT Luna')).toBeInTheDocument();
        expect(screen.getByText('Changed font size and margin.')).toHaveAttribute('role', 'status');
        expect(screen.getByRole('button', { name: 'Delete selected element' })).toBeInTheDocument();
        expect(screen.queryByText('Quick Actions')).not.toBeInTheDocument();
        expect(screen.queryByText('Spacing')).not.toBeInTheDocument();
        expect(screen.queryByText('X-ray')).not.toBeInTheDocument();
    });

    it('shows one clear selection instruction before editing controls', () => {
        render(<VisualSidebar {...baseProps} visualSelection={null} />);

        expect(screen.getByText('Choose an element in the preview')).toBeInTheDocument();
        expect(screen.getByText(/hover to inspect/i)).toBeInTheDocument();
        expect(screen.queryByRole('button', { name: 'Apply appearance' })).not.toBeInTheDocument();
        expect(screen.getByRole('button', { name: 'Show outlines' })).toBeInTheDocument();
    });
});
