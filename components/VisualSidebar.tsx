/**
 * Visual editing panel.
 */

import React from 'react';
import { VisualSelection } from '../visualEditor';
import { SparklesIcon } from './Icons';
import { cssColorToHex } from '../utils/colorUtils';

const ArrowLeftIcon = () => (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
        <line x1="19" y1="12" x2="5" y2="12" /><polyline points="12 19 5 12 12 5" />
    </svg>
);

const TrashIcon = () => (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
        <polyline points="3 6 5 6 21 6" /><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" />
    </svg>
);

export interface VisualEditDraft {
    textContent: string;
    color: string;
    backgroundColor: string;
    fontSize: string;
    fontWeight: string;
    padding: string;
    margin: string;
    borderRadius: string;
    border: string;
    opacity: string;
}

export interface VisualAiFeedback {
    tone: 'working' | 'success' | 'error';
    message: string;
}

interface VisualSidebarProps {
    isOpen: boolean;
    visualSelection: VisualSelection | null;
    visualEditDraft: VisualEditDraft;
    visualAiPrompt: string;
    visualXrayEnabled: boolean;
    isLoading: boolean;
    canUndo: boolean;
    canRedo: boolean;
    activeModelLabel: string;
    aiFeedback: VisualAiFeedback | null;
    onClose: () => void;
    onDraftChange: (draft: Partial<VisualEditDraft>) => void;
    onAiPromptChange: (prompt: string) => void;
    onApplyText: () => void;
    onApplyStyles: () => void;
    onRunAiEdit: () => void;
    onDeleteSelected: () => void;
    onUndo: () => void;
    onRedo: () => void;
    onToggleXray: () => void;
}

export const VisualSidebar: React.FC<VisualSidebarProps> = ({
    isOpen,
    visualSelection,
    visualEditDraft,
    visualAiPrompt,
    visualXrayEnabled,
    isLoading,
    canUndo,
    canRedo,
    activeModelLabel,
    aiFeedback,
    onClose,
    onDraftChange,
    onAiPromptChange,
    onApplyText,
    onApplyStyles,
    onRunAiEdit,
    onDeleteSelected,
    onUndo,
    onRedo,
    onToggleXray,
}) => {
    const opacity = Number.parseFloat(visualEditDraft.opacity || '1');
    const opacityPercent = Number.isFinite(opacity) ? Math.round(opacity * 100) : 100;

    return (
        <>
            <div className={`sidebar-backdrop ${isOpen ? 'visible' : ''}`} onClick={onClose} />

            <aside className={`visual-sidebar ${isOpen ? 'open' : ''}`} aria-label="Visual edit panel" aria-hidden={!isOpen} inert={!isOpen ? true : undefined}>
                <div className="sidebar-header">
                    <div className="sidebar-heading">
                        <strong>Visual edit</strong>
                        <span>Edit the selected preview element.</span>
                    </div>
                    <button className="back-to-chat" onClick={onClose} aria-label="Close visual editor">
                        <ArrowLeftIcon /> Done
                    </button>
                </div>

                <div className="sidebar-body">
                    <section className="sidebar-section" aria-labelledby="visual-selection-title">
                        <div className="section-title" id="visual-selection-title">Selection</div>
                        {visualSelection ? (
                            <div className="selection-indicator">
                                <span className="selection-tag">&lt;{visualSelection.tagName}&gt;</span>
                                <span className="selection-name" title={visualSelection.textContent || 'Selected element'}>
                                    {visualSelection.textContent.slice(0, 36) || 'Selected element'}
                                </span>
                            </div>
                        ) : (
                            <div className="visual-empty-state">
                                <strong>Choose an element in the preview</strong>
                                <span>Hover to inspect, then click the element you want to change.</span>
                            </div>
                        )}
                    </section>

                    <section className="sidebar-section" aria-labelledby="visual-tools-title">
                        <div className="section-title" id="visual-tools-title">Editor tools</div>
                        <div className="visual-tool-row">
                            <div className="quick-actions" aria-label="Edit history">
                                <button className="quick-btn" onClick={onUndo} disabled={!canUndo}>Undo</button>
                                <button className="quick-btn" onClick={onRedo} disabled={!canRedo}>Redo</button>
                            </div>
                            <button
                                className={`outline-toggle ${visualXrayEnabled ? 'active' : ''}`}
                                onClick={onToggleXray}
                                aria-pressed={visualXrayEnabled}
                            >
                                Show outlines
                            </button>
                        </div>
                    </section>

                    {visualSelection && !visualSelection.hasElementChildren && (
                        <section className="sidebar-section" aria-labelledby="visual-content-title">
                            <div className="section-title" id="visual-content-title">Content</div>
                            <div className="property-group">
                                <label className="property-label" htmlFor="visual-selected-text">Text</label>
                                <textarea
                                    id="visual-selected-text"
                                    className="property-textarea"
                                    value={visualEditDraft.textContent}
                                    onChange={(event) => onDraftChange({ textContent: event.target.value })}
                                    placeholder="Edit selected text"
                                />
                                <button className="sidebar-btn secondary" onClick={onApplyText}>Apply text</button>
                            </div>
                        </section>
                    )}

                    {visualSelection && (
                        <section className="sidebar-section" aria-labelledby="visual-appearance-title">
                            <div className="section-title" id="visual-appearance-title">Appearance</div>

                            <div className="property-subsection">
                                <div className="property-subtitle">Color</div>
                                <div className="property-grid">
                                    <div className="property-group">
                                        <label className="property-label" htmlFor="visual-text-color">Text color</label>
                                        <div className="color-input-row">
                                            <div className="color-swatch">
                                                <input
                                                    type="color"
                                                    aria-label="Text color picker"
                                                    value={cssColorToHex(visualEditDraft.color) || '#ffffff'}
                                                    onChange={(event) => onDraftChange({ color: event.target.value })}
                                                />
                                            </div>
                                            <input
                                                id="visual-text-color"
                                                className="property-input"
                                                value={visualEditDraft.color}
                                                onChange={(event) => onDraftChange({ color: event.target.value })}
                                                placeholder="#ffffff"
                                            />
                                        </div>
                                    </div>
                                    <div className="property-group">
                                        <label className="property-label" htmlFor="visual-background-color">Background color</label>
                                        <div className="color-input-row">
                                            <div className="color-swatch">
                                                <input
                                                    type="color"
                                                    aria-label="Background color picker"
                                                    value={cssColorToHex(visualEditDraft.backgroundColor) || '#000000'}
                                                    onChange={(event) => onDraftChange({ backgroundColor: event.target.value })}
                                                />
                                            </div>
                                            <input
                                                id="visual-background-color"
                                                className="property-input"
                                                value={visualEditDraft.backgroundColor}
                                                onChange={(event) => onDraftChange({ backgroundColor: event.target.value })}
                                                placeholder="transparent"
                                            />
                                        </div>
                                    </div>
                                </div>
                            </div>

                            <div className="property-subsection">
                                <div className="property-subtitle">Layout</div>
                                <div className="property-grid">
                                    <div className="property-group">
                                        <label className="property-label" htmlFor="visual-padding">Padding</label>
                                        <input id="visual-padding" className="property-input" value={visualEditDraft.padding} onChange={(event) => onDraftChange({ padding: event.target.value })} placeholder="12px" />
                                    </div>
                                    <div className="property-group">
                                        <label className="property-label" htmlFor="visual-margin">Margin</label>
                                        <input id="visual-margin" className="property-input" value={visualEditDraft.margin} onChange={(event) => onDraftChange({ margin: event.target.value })} placeholder="8px" />
                                    </div>
                                </div>
                            </div>

                            <div className="property-subsection">
                                <div className="property-subtitle">Type and shape</div>
                                <div className="property-grid">
                                    <div className="property-group">
                                        <label className="property-label" htmlFor="visual-font-size">Font size</label>
                                        <input id="visual-font-size" className="property-input" value={visualEditDraft.fontSize} onChange={(event) => onDraftChange({ fontSize: event.target.value })} placeholder="16px" />
                                    </div>
                                    <div className="property-group">
                                        <label className="property-label" htmlFor="visual-font-weight">Font weight</label>
                                        <select id="visual-font-weight" className="property-input" value={visualEditDraft.fontWeight} onChange={(event) => onDraftChange({ fontWeight: event.target.value })}>
                                            <option value="">Default</option>
                                            <option value="300">Light</option>
                                            <option value="400">Normal</option>
                                            <option value="500">Medium</option>
                                            <option value="600">Semibold</option>
                                            <option value="700">Bold</option>
                                        </select>
                                    </div>
                                    <div className="property-group">
                                        <label className="property-label" htmlFor="visual-radius">Radius</label>
                                        <input id="visual-radius" className="property-input" value={visualEditDraft.borderRadius} onChange={(event) => onDraftChange({ borderRadius: event.target.value })} placeholder="8px" />
                                    </div>
                                    <div className="property-group">
                                        <label className="property-label" htmlFor="visual-opacity">Opacity</label>
                                        <div className="range-row">
                                            <input id="visual-opacity" className="property-range" type="range" min="0" max="1" step="0.1" value={visualEditDraft.opacity || '1'} onChange={(event) => onDraftChange({ opacity: event.target.value })} />
                                            <output htmlFor="visual-opacity">{opacityPercent}%</output>
                                        </div>
                                    </div>
                                </div>
                                <div className="property-group">
                                    <label className="property-label" htmlFor="visual-border">Border</label>
                                    <input id="visual-border" className="property-input" value={visualEditDraft.border} onChange={(event) => onDraftChange({ border: event.target.value })} placeholder="1px solid #ffffff" />
                                </div>
                            </div>

                            <button className="sidebar-btn" onClick={onApplyStyles}>Apply appearance</button>
                        </section>
                    )}

                    {visualSelection && (
                        <section className="sidebar-section" aria-labelledby="visual-ai-title">
                            <div className="section-title" id="visual-ai-title">AI adjustment</div>
                            <div className="property-group">
                                <label className="property-label" htmlFor="visual-ai-prompt">Describe one change</label>
                                <p className="visual-ai-scope">Edits this element with {activeModelLabel}</p>
                                <textarea
                                    id="visual-ai-prompt"
                                    className="property-textarea compact"
                                    value={visualAiPrompt}
                                    onChange={(event) => onAiPromptChange(event.target.value)}
                                    placeholder="Make this heading quieter and more compact"
                                    disabled={isLoading}
                                />
                                <button className="sidebar-btn" onClick={onRunAiEdit} disabled={isLoading || !visualAiPrompt.trim()}>
                                    <SparklesIcon /> {isLoading ? 'Applying change...' : 'Apply AI change'}
                                </button>
                                {aiFeedback && (
                                    <div className={`visual-ai-feedback ${aiFeedback.tone}`} role="status" aria-live="polite">
                                        {aiFeedback.message}
                                    </div>
                                )}
                                <p className="visual-ai-hint">For section or page-wide changes, use the main prompt.</p>
                            </div>
                        </section>
                    )}

                    {visualSelection && (
                        <div className="sidebar-actions">
                            <button className="sidebar-btn danger" onClick={onDeleteSelected}>
                                <TrashIcon /> Delete selected element
                            </button>
                        </div>
                    )}
                </div>
            </aside>
        </>
    );
};

export default VisualSidebar;
