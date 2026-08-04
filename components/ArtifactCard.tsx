/**
 * Artifact Card Component
 * Displays generated UI artifacts with responsive preview support
 * @license SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Artifact } from '../types';
import { buildPreviewDocument } from '../services/artifacts/previewPolicy';

interface ArtifactCardProps {
    artifact: Artifact;
    artifactIndex: number;
    isFocused: boolean;
    onFocusIndex: (index: number) => void;
    srcDocOverride?: string;
}

const GRID_VIEWPORT = { width: 1280, height: 800 };
const FOCUS_VIEWPORT = { width: 1440, height: 900 };

const ArtifactCard = React.memo(({
    artifact,
    artifactIndex,
    isFocused,
    onFocusIndex,
    srcDocOverride,
}: ArtifactCardProps) => {
    const codeRef = useRef<HTMLPreElement>(null);
    const previewRef = useRef<HTMLDivElement>(null);
    const [previewScale, setPreviewScale] = useState(1);
    const rafRef = useRef<number | null>(null);

    // Auto-scroll logic for streaming code
    useEffect(() => {
        if (codeRef.current) {
            codeRef.current.scrollTop = codeRef.current.scrollHeight;
        }
    }, [artifact.html]);

    // Keep previews in a stable viewport and scale down to fit, so you can see the full layout consistently.
    useEffect(() => {
        const el = previewRef.current;
        if (!el) return;
        const viewport = isFocused ? FOCUS_VIEWPORT : GRID_VIEWPORT;

        const update = () => {
            if (rafRef.current) window.cancelAnimationFrame(rafRef.current);
            rafRef.current = window.requestAnimationFrame(() => {
                rafRef.current = null;
            const width = el.clientWidth || 1;
            const height = el.clientHeight || 1;
            const scale = Math.min(
                width / viewport.width,
                height / viewport.height
            );
            setPreviewScale(Math.max(0.1, Math.min(1, scale)));
            });
        };

        update();

        const ro = new ResizeObserver(() => update());
        ro.observe(el);
        return () => {
            ro.disconnect();
            if (rafRef.current) window.cancelAnimationFrame(rafRef.current);
            rafRef.current = null;
        };
    }, [isFocused]);

    const isStreaming = artifact.status === 'streaming';
    const isComplete = artifact.status === 'complete' && artifact.html.length > 0;
    const previewDocument = useMemo(
        () => buildPreviewDocument(srcDocOverride ?? artifact.html),
        [artifact.html, srcDocOverride],
    );

    return (
        <div
            className={`artifact-card ${isFocused ? 'focused' : ''} ${isStreaming ? 'generating' : ''}`}
            onClick={() => onFocusIndex(artifactIndex)}
        >
            {/* Header - hidden when focused */}
            <div className="artifact-header">
                <span className="artifact-style-tag">{artifact.styleName}</span>
                {isComplete && (
                    <div className="artifact-status-dot" />
                )}
            </div>

            {/* Content area */}
            <div className="artifact-card-inner" ref={previewRef}>
                {/* Streaming overlay with live code preview */}
                {isStreaming && (
                    <div className="generating-overlay">
                        <pre ref={codeRef} className="code-stream-preview">
                            {artifact.html}
                        </pre>
                        <div className="generating-indicator">
                            <div className="generating-pulse" />
                            <span>Generating...</span>
                        </div>
                    </div>
                )}

                {artifact.status === 'error' && (
                    <div className="artifact-error" role="alert">
                        <strong>Generation failed</strong>
                        <span>{artifact.error || 'This direction could not be generated. Try creating a new set.'}</span>
                    </div>
                )}

                {/* The actual iframe */}
                {previewDocument && artifact.status !== 'error' && <iframe
                    srcDoc={previewDocument}
                    title={artifact.id}
                    sandbox="allow-scripts"
                    referrerPolicy="no-referrer"
                    className="artifact-iframe"
                    style={{
                        width: (isFocused ? FOCUS_VIEWPORT : GRID_VIEWPORT).width,
                        height: (isFocused ? FOCUS_VIEWPORT : GRID_VIEWPORT).height,
                        left: '50%',
                        top: '50%',
                        transform: `translate(-50%, -50%) scale(${previewScale})`,
                        transformOrigin: '50% 50%',
                    }}
                />}
            </div>
        </div>
    );
});

ArtifactCard.displayName = 'ArtifactCard';

export default ArtifactCard;
