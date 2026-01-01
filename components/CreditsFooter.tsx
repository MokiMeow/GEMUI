/**
 * Credits Footer Component
 */

import React from 'react';

export const CreditsFooter: React.FC = () => {
    return (
        <div className="credits-footer">
            <a href="https://smohith.vercel.app/" target="_blank" rel="noreferrer" className="credits-link">
                By Mohith
            </a>
            <span className="credits-divider">·</span>
            <a href="https://x.com/ammaar" target="_blank" rel="noreferrer" className="credits-link">
                Credits to Ammaar
            </a>
        </div>
    );
};

export default CreditsFooter;

