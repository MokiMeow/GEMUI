import { useRef } from 'react';
import { Dialog } from './Dialog';

interface ConfirmDialogProps {
    isOpen: boolean;
    title: string;
    description: string;
    confirmLabel: string;
    onConfirm: () => void;
    onCancel: () => void;
    tone?: 'danger' | 'primary';
}

export const ConfirmDialog = ({
    isOpen,
    title,
    description,
    confirmLabel,
    onConfirm,
    onCancel,
    tone = 'danger',
}: ConfirmDialogProps) => {
    const cancelRef = useRef<HTMLButtonElement>(null);
    const descriptionId = 'confirm-dialog-description';

    return (
        <Dialog
            isOpen={isOpen}
            title={title}
            onClose={onCancel}
            initialFocusRef={cancelRef}
            contentClassName="modal-content confirm-dialog"
            descriptionId={descriptionId}
        >
            <div className="modal-body">
                <p id={descriptionId} className="modal-description">{description}</p>
                <div className="modal-actions">
                    <button ref={cancelRef} type="button" className="modal-btn secondary" onClick={onCancel}>Cancel</button>
                    <button type="button" className={`modal-btn ${tone}`} onClick={onConfirm}>{confirmLabel}</button>
                </div>
            </div>
        </Dialog>
    );
};

export default ConfirmDialog;
