/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
*/

import React from 'react';
import { Dialog } from './modals/Dialog';

interface SideDrawerProps {
    isOpen: boolean;
    onClose: () => void;
    title: string;
    children?: React.ReactNode;
}

const SideDrawer = ({ isOpen, onClose, title, children }: SideDrawerProps) => {
    return (
        <Dialog
            isOpen={isOpen}
            title={title}
            onClose={onClose}
            overlayClassName={`drawer-overlay ${title === 'Export' ? 'export-drawer-overlay' : ''}`}
            contentClassName={`drawer-content ${title === 'Export' ? 'export-drawer' : ''}`}
            headerClassName="drawer-header"
            closeButtonClassName="close-button"
        >
            <div className="drawer-body">{children}</div>
        </Dialog>
    );
};

export default SideDrawer;
