/**
 * Keyboard Shortcuts Modal
 * Shows all available keyboard shortcuts
 */

import React from 'react';

interface KeyboardShortcutsModalProps {
    isOpen: boolean;
    onClose: () => void;
}

interface ShortcutItem {
    keys: string[];
    description: string;
}

interface ShortcutGroup {
    title: string;
    shortcuts: ShortcutItem[];
}

const shortcutGroups: ShortcutGroup[] = [
    {
        title: 'General',
        shortcuts: [
            { keys: ['Ctrl', 'K'], description: 'Show keyboard shortcuts' },
            { keys: ['Escape'], description: 'Close modal / Exit focus mode' },
            { keys: ['Enter'], description: 'Send prompt (when input focused)' },
        ],
    },
    {
        title: 'Navigation',
        shortcuts: [
            { keys: ['←'], description: 'Previous design variation' },
            { keys: ['→'], description: 'Next design variation' },
            { keys: ['Click'], description: 'Focus on a design' },
        ],
    },
    {
        title: 'Visual Editing',
        shortcuts: [
            { keys: ['Click'], description: 'Select element in visual mode' },
            { keys: ['Delete'], description: 'Delete selected element' },
            { keys: ['Ctrl', 'Z'], description: 'Undo visual edit' },
            { keys: ['Ctrl', 'Shift', 'Z'], description: 'Redo visual edit' },
        ],
    },
    {
        title: 'Export',
        shortcuts: [
            { keys: ['Ctrl', 'C'], description: 'Copy selected text' },
        ],
    },
];

const KeyIcon: React.FC<{ keyName: string }> = ({ keyName }) => {
    // Handle special key display
    const displayKey = keyName === 'Ctrl' && navigator.platform.includes('Mac') ? '⌘' : keyName;

    return (
        <kbd className="keyboard-key">
            {displayKey}
        </kbd>
    );
};

export const KeyboardShortcutsModal: React.FC<KeyboardShortcutsModalProps> = ({
    isOpen,
    onClose,
}) => {
    if (!isOpen) return null;

    return (
        <div className="modal-overlay" onClick={onClose}>
            <div className="modal-content shortcuts-modal" onClick={(e) => e.stopPropagation()}>
                <div className="modal-header">
                    <h2>Keyboard Shortcuts</h2>
                    <button className="modal-close" onClick={onClose}>×</button>
                </div>
                <div className="shortcuts-content">
                    {shortcutGroups.map((group) => (
                        <div key={group.title} className="shortcut-group">
                            <h3 className="shortcut-group-title">{group.title}</h3>
                            <div className="shortcut-list">
                                {group.shortcuts.map((shortcut, index) => (
                                    <div key={index} className="shortcut-item">
                                        <div className="shortcut-keys">
                                            {shortcut.keys.map((key, keyIndex) => (
                                                <React.Fragment key={keyIndex}>
                                                    <KeyIcon keyName={key} />
                                                    {keyIndex < shortcut.keys.length - 1 && (
                                                        <span className="key-separator">+</span>
                                                    )}
                                                </React.Fragment>
                                            ))}
                                        </div>
                                        <span className="shortcut-description">{shortcut.description}</span>
                                    </div>
                                ))}
                            </div>
                        </div>
                    ))}
                </div>
                <div className="shortcuts-footer">
                    <span className="shortcuts-tip">Press <KeyIcon keyName="?" /> anytime to show this panel</span>
                </div>
            </div>
        </div>
    );
};

export default KeyboardShortcutsModal;
