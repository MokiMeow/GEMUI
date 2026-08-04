/**
 * Visual Editing Sidebar Component
 */

import React from 'react';
import { VisualSelection } from '../visualEditor';
import { SparklesIcon } from './Icons';
import { cssColorToHex } from '../utils/colorUtils';

// Icons
const ArrowLeftIcon = () => (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
        <line x1="19" y1="12" x2="5" y2="12"/><polyline points="12 19 5 12 12 5"/>
    </svg>
);

const TrashIcon = () => (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
        <polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/>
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

interface VisualSidebarProps {
    isOpen: boolean;
    visualSelection: VisualSelection | null;
    visualEditDraft: VisualEditDraft;
    visualAiPrompt: string;
    visualXrayEnabled: boolean;
    isLoading: boolean;
    canUndo: boolean;
    canRedo: boolean;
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
    return (
        <>
            {/* Backdrop for mobile */}
            <div
                className={`sidebar-backdrop ${isOpen ? 'visible' : ''}`}
                onClick={onClose}
            />

            {/* Sidebar */}
            <div className={`visual-sidebar ${isOpen ? 'open' : ''}`}>
                <div className="sidebar-header">
                    <button className="back-to-chat" onClick={onClose}>
                        <ArrowLeftIcon /> Back to Chat
                    </button>
                </div>
                <div className="sidebar-body">
                    {/* Selection Info */}
                    <div className="sidebar-section">
                        <div className="section-title">Selection</div>
                        {visualSelection ? (
                            <div className="selection-indicator">
                                <span className="selection-tag">&lt;{visualSelection.tagName}&gt;</span>
                                <span className="selection-name">
                                    {visualSelection.textContent.slice(0, 20) || 'No text'}
                                </span>
                            </div>
                        ) : (
                            <div className="drawer-hint">
                                Click an element in the preview to select it.
                            </div>
                        )}
                    </div>

                    {/* Quick Actions */}
                    <div className="sidebar-section">
                        <div className="section-title">Quick Actions</div>
                        <div className="quick-actions">
                            <button className="quick-btn" onClick={onUndo} disabled={!canUndo}>
                                Undo
                            </button>
                            <button className="quick-btn" onClick={onRedo} disabled={!canRedo}>
                                Redo
                            </button>
                            <button
                                className={`quick-btn ${visualXrayEnabled ? 'active' : ''}`}
                                onClick={onToggleXray}
                                aria-pressed={visualXrayEnabled}
                            >
                                X-ray
                            </button>
                        </div>
                    </div>

                    {/* Text */}
                    {visualSelection && !visualSelection.hasElementChildren && (
                        <div className="sidebar-section">
                            <div className="section-title">Text</div>
                            <div className="property-group">
                                <textarea
                                    className="property-textarea"
                                    aria-label="Selected text"
                                    value={visualEditDraft.textContent}
                                    onChange={(e) => onDraftChange({ textContent: e.target.value })}
                                    placeholder="Edit text..."
                                />
                                <button className="sidebar-btn secondary" onClick={onApplyText}>
                                    Apply text
                                </button>
                            </div>
                        </div>
                    )}

                    {/* Colors */}
                    {visualSelection && (
                        <div className="sidebar-section">
                            <div className="section-title">Colors</div>
                            <div className="property-group">
                                <label className="property-label">Text color</label>
                                <div className="color-input-row">
                                    <div className="color-swatch">
                                        <input
                                            type="color"
                                            aria-label="Text color picker"
                                            value={cssColorToHex(visualEditDraft.color) || '#ffffff'}
                                            onChange={(e) => onDraftChange({ color: e.target.value })}
                                        />
                                    </div>
                                    <input
                                        className="property-input"
                                        aria-label="Text color value"
                                        value={visualEditDraft.color}
                                        onChange={(e) => onDraftChange({ color: e.target.value })}
                                        placeholder="#fff"
                                    />
                                </div>
                            </div>
                            <div className="property-group">
                                <label className="property-label">Background</label>
                                <div className="color-input-row">
                                    <div className="color-swatch">
                                        <input
                                            type="color"
                                            aria-label="Background color picker"
                                            value={cssColorToHex(visualEditDraft.backgroundColor) || '#000000'}
                                            onChange={(e) => onDraftChange({ backgroundColor: e.target.value })}
                                        />
                                    </div>
                                    <input
                                        className="property-input"
                                        aria-label="Background color value"
                                        value={visualEditDraft.backgroundColor}
                                        onChange={(e) => onDraftChange({ backgroundColor: e.target.value })}
                                        placeholder="rgba(0,0,0,.5)"
                                    />
                                </div>
                            </div>
                        </div>
                    )}

                    {/* Spacing */}
                    {visualSelection && (
                        <div className="sidebar-section">
                            <div className="section-title">Spacing</div>
                            <div className="spacing-grid">
                                <div className="property-group">
                                    <label className="property-label">Padding</label>
                                    <input
                                        className="property-input"
                                        aria-label="Padding"
                                        value={visualEditDraft.padding}
                                        onChange={(e) => onDraftChange({ padding: e.target.value })}
                                        placeholder="12px"
                                    />
                                </div>
                                <div className="property-group">
                                    <label className="property-label">Margin</label>
                                    <input
                                        className="property-input"
                                        aria-label="Margin"
                                        value={visualEditDraft.margin}
                                        onChange={(e) => onDraftChange({ margin: e.target.value })}
                                        placeholder="8px"
                                    />
                                </div>
                                <div className="property-group">
                                    <label className="property-label">Font size</label>
                                    <input
                                        className="property-input"
                                        aria-label="Font size"
                                        value={visualEditDraft.fontSize}
                                        onChange={(e) => onDraftChange({ fontSize: e.target.value })}
                                        placeholder="16px"
                                    />
                                </div>
                                <div className="property-group">
                                    <label className="property-label">Font weight</label>
                                    <select
                                        className="property-input"
                                        aria-label="Font weight"
                                        value={visualEditDraft.fontWeight}
                                        onChange={(e) => onDraftChange({ fontWeight: e.target.value })}
                                    >
                                        <option value="">Default</option>
                                        <option value="300">Light</option>
                                        <option value="400">Normal</option>
                                        <option value="500">Medium</option>
                                        <option value="600">Semibold</option>
                                        <option value="700">Bold</option>
                                    </select>
                                </div>
                                <div className="property-group">
                                    <label className="property-label">Radius</label>
                                    <input
                                        className="property-input"
                                        aria-label="Border radius"
                                        value={visualEditDraft.borderRadius}
                                        onChange={(e) => onDraftChange({ borderRadius: e.target.value })}
                                        placeholder="8px"
                                    />
                                </div>
                                <div className="property-group">
                                    <label className="property-label">Border</label>
                                    <input
                                        className="property-input"
                                        aria-label="Border"
                                        value={visualEditDraft.border}
                                        onChange={(e) => onDraftChange({ border: e.target.value })}
                                        placeholder="1px solid #fff"
                                    />
                                </div>
                                <div className="property-group">
                                    <label className="property-label">Opacity</label>
                                    <input
                                        className="property-input"
                                        aria-label="Opacity"
                                        type="range"
                                        min="0"
                                        max="1"
                                        step="0.1"
                                        value={visualEditDraft.opacity || '1'}
                                        onChange={(e) => onDraftChange({ opacity: e.target.value })}
                                    />
                                </div>
                            </div>
                            <button
                                className="sidebar-btn"
                                onClick={onApplyStyles}
                                disabled={!visualSelection}
                                style={{ marginTop: 12 }}
                            >
                                Apply styles
                            </button>
                        </div>
                    )}

                    {/* AI Edit */}
                    {visualSelection && (
                        <div className="sidebar-section">
                            <div className="section-title">Ask AI</div>
                            <div className="property-group">
                                <input
                                    className="property-input"
                                    aria-label="AI edit instruction"
                                    value={visualAiPrompt}
                                    onChange={(e) => onAiPromptChange(e.target.value)}
                                    placeholder="Make it bolder..."
                                    disabled={isLoading}
                                />
                                <button
                                    className="sidebar-btn"
                                    onClick={onRunAiEdit}
                                    disabled={isLoading || !visualAiPrompt.trim()}
                                >
                                    <SparklesIcon /> Apply AI edit
                                </button>
                            </div>
                        </div>
                    )}

                    {/* Delete */}
                    {visualSelection && (
                        <div className="sidebar-actions">
                            <button className="sidebar-btn danger" onClick={onDeleteSelected}>
                                <TrashIcon /> Delete element
                            </button>
                        </div>
                    )}
                </div>
            </div>
        </>
    );
};

export default VisualSidebar;
