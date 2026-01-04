/**
 * Flash UI - Entry Point
 * @license SPDX-License-Identifier: Apache-2.0
 * Created by Mohith | Original concept by Ammaar
 */

import React from 'react';
import ReactDOM from 'react-dom/client';
import { Analytics } from '@vercel/analytics/react';
import App from './App';

const rootElement = document.getElementById('root');
if (rootElement) {
    const root = ReactDOM.createRoot(rootElement);
    root.render(
        <React.StrictMode>
            <App />
            <Analytics />
        </React.StrictMode>
    );
}
