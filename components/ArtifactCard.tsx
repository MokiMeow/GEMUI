/**
 * Artifact Card Component
 * Displays generated UI artifacts with responsive preview support
 * @license SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Artifact } from '../types';
import { buildPreviewDocument } from '../services/artifacts/previewPolicy';
import { getViewport } from '../services/artifacts/viewports';

interface ArtifactCardProps {
    artifact: Artifact;
    artifactIndex: number;
    isFocused: boolean;
    onFocusIndex: (index: number) => void;
    srcDocOverride?: string;
    onRetry?: (artifactId: string) => void;
    onRepairResponsive?: (artifactId: string, overflowX: number) => void;
}

const ArtifactCard = React.memo(({
    artifact,
    artifactIndex,
    isFocused,
    onFocusIndex,
    srcDocOverride,
    onRetry,
    onRepairResponsive,
}: ArtifactCardProps) => {
    const codeRef = useRef<HTMLPreElement>(null);
    const previewRef = useRef<HTMLDivElement>(null);
    const iframeRef = useRef<HTMLIFrameElement>(null);
    const [previewScale, setPreviewScale] = useState(1);
    const [now, setNow] = useState(() => Date.now());
    const [overflowX, setOverflowX] = useState<number | null>(null);
    const rafRef = useRef<number | null>(null);
    const viewport = getViewport(artifact.viewportId);

    useEffect(() => {
        if (artifact.status !== 'streaming' || !artifact.startedAt) return;
        const timer = window.setInterval(() => setNow(Date.now()), 1000);
        return () => window.clearInterval(timer);
    }, [artifact.startedAt, artifact.status]);

    useEffect(() => {
        setOverflowX(null);
        const receiveMetrics = (event: MessageEvent) => {
            if (event.source !== iframeRef.current?.contentWindow) return;
            const data = event.data as { type?: unknown; artifactId?: unknown; overflowX?: unknown } | null;
            if (!data || data.type !== 'gemui:preview-metrics' || data.artifactId !== artifact.id) return;
            if (typeof data.overflowX !== 'number' || !Number.isFinite(data.overflowX)) return;
            setOverflowX(Math.max(0, Math.round(data.overflowX)));
        };
        window.addEventListener('message', receiveMetrics);
        return () => window.removeEventListener('message', receiveMetrics);
    }, [artifact.html, artifact.id, artifact.viewportId]);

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
    }, [viewport.height, viewport.width]);

    const isStreaming = artifact.status === 'streaming';
    const isComplete = artifact.status === 'complete' && artifact.html.length > 0;
    const elapsedSeconds = artifact.startedAt
        ? Math.max(0, Math.round(((artifact.finishedAt || now) - artifact.startedAt) / 1000))
        : 0;
    const previewDocument = useMemo(
        () => buildPreviewDocument(srcDocOverride ?? artifact.html, artifact.id),
        [artifact.html, artifact.id, srcDocOverride],
    );

    return (
        <div
            className={`artifact-card ${isFocused ? 'focused' : ''} ${isStreaming ? 'generating' : ''}`}
        >
            {!isFocused && (
                <button
                    type="button"
                    className="artifact-open-hit"
                    onClick={() => onFocusIndex(artifactIndex)}
                    aria-label={`Open ${artifact.styleName} design${isStreaming ? ', generating' : ''}`}
                />
            )}
            {/* Header - hidden when focused */}
            <div className="artifact-header">
                <span className="artifact-style-tag">{artifact.styleName}</span>
                {isComplete && onRetry && (
                    <button
                        type="button"
                        className="artifact-regenerate-btn"
                        aria-label={`Regenerate ${artifact.styleName} direction`}
                        onClick={() => onRetry(artifact.id)}
                    >
                        Regenerate
                    </button>
                )}
            </div>

            {/* Content area */}
            <div className="artifact-card-inner" ref={previewRef}>
                {isComplete && overflowX !== null && overflowX > 1 && (
                    <div className="preview-overflow-warning" role="status">
                        <span>{`Layout overflow ${overflowX}px`}</span>
                        {onRepairResponsive && (
                            <button
                                type="button"
                                aria-label="Fix overflow"
                                onClick={(event) => {
                                    event.stopPropagation();
                                    onRepairResponsive(artifact.id, overflowX);
                                }}
                            >
                                Fix
                            </button>
                        )}
                    </div>
                )}
                {/* Streaming overlay with live code preview */}
                {isStreaming && (
                    <div className="generating-overlay">
                        <pre ref={codeRef} className="code-stream-preview">
                            {artifact.html}
                        </pre>
                        <div className="generating-indicator" role="status" aria-live="polite">
                            <div className="generating-pulse" />
                            <span>{artifact.phase === 'planning' ? 'Planning 3 directions' : 'Building this direction'}{elapsedSeconds ? ` · ${elapsedSeconds}s` : ''}</span>
                        </div>
                    </div>
                )}

                {artifact.status === 'error' && (
                    <div className="artifact-error" role="alert">
                        <strong>Generation failed</strong>
                        <span>{artifact.error || 'This direction could not be generated. Try creating a new set.'}</span>
                        {artifact.html && <small>Partial draft preserved</small>}
                        {onRetry && (
                            <button
                                type="button"
                                className="artifact-retry-btn"
                                onClick={(event) => {
                                    event.stopPropagation();
                                    onRetry(artifact.id);
                                }}
                            >
                                Retry this direction
                            </button>
                        )}
                    </div>
                )}

                {/* The actual iframe */}
                {previewDocument && artifact.status !== 'error' && <iframe
                    ref={iframeRef}
                    srcDoc={previewDocument}
                    title={artifact.id}
                    sandbox="allow-scripts"
                    referrerPolicy="no-referrer"
                    className="artifact-iframe"
                    style={{
                        width: viewport.width,
                        height: viewport.height,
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
