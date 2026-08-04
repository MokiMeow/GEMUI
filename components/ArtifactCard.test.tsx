import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import ArtifactCard from './ArtifactCard';

beforeEach(() => {
    vi.stubGlobal('ResizeObserver', class {
        observe() {}
        disconnect() {}
    });
    vi.stubGlobal('requestAnimationFrame', (callback: FrameRequestCallback) => {
        callback(0);
        return 1;
    });
    vi.stubGlobal('cancelAnimationFrame', vi.fn());
});

describe('ArtifactCard preview safety', () => {
    it('renders generation failures in the host instead of an iframe document', () => {
        render(<ArtifactCard
            artifact={{ id: 'broken', styleName: 'Direction', html: '', status: 'error', error: 'Generation stopped.' }}
            artifactIndex={0}
            isFocused={false}
            onFocusIndex={vi.fn()}
        />);

        expect(screen.getByRole('alert')).toHaveTextContent('Generation stopped.');
        expect(screen.queryByTitle('broken')).not.toBeInTheDocument();
    });

    it('uses a CSP-wrapped iframe without form permission', () => {
        render(<ArtifactCard
            artifact={{
                id: 'complete',
                styleName: 'Direction',
                html: '<!doctype html><html lang="en"><head><title>Demo</title></head><body><main>Demo</main></body></html>',
                status: 'complete',
            }}
            artifactIndex={0}
            isFocused={false}
            onFocusIndex={vi.fn()}
        />);

        const frame = screen.getByTitle('complete');
        expect(frame).toHaveAttribute('sandbox', 'allow-scripts');
        expect(frame.getAttribute('srcdoc')).toContain('Content-Security-Policy');
    });

    it('uses the selected viewport dimensions for preview parity', () => {
        render(<ArtifactCard
            artifact={{
                id: 'mobile-preview',
                styleName: 'Direction',
                html: '<!doctype html><html><head><title>Demo</title></head><body>Demo</body></html>',
                status: 'complete',
                viewportId: 'mobile',
            }}
            artifactIndex={0}
            isFocused
            onFocusIndex={vi.fn()}
        />);

        expect(screen.getByTitle('mobile-preview')).toHaveStyle({ width: '390px', height: '844px' });
    });

    it('opens from the keyboard with an accessible name', async () => {
        const user = userEvent.setup();
        const onFocusIndex = vi.fn();
        render(<ArtifactCard
            artifact={{ id: 'keyboard', styleName: 'Quiet Editorial', html: '<main>Demo</main>', status: 'complete' }}
            artifactIndex={2}
            isFocused={false}
            onFocusIndex={onFocusIndex}
        />);

        const card = screen.getByRole('button', { name: 'Open Quiet Editorial design' });
        card.focus();
        await user.keyboard('{Enter}');
        expect(onFocusIndex).toHaveBeenCalledWith(2);
    });
});

describe('ArtifactCard recovery', () => {
    it('explains a failed partial draft and retries only that direction', async () => {
        const onRetry = vi.fn();
        render(<ArtifactCard
            artifact={{
                id: 'failed-artifact',
                styleName: 'Editorial',
                html: '<main>Partial</main>',
                status: 'error',
                error: 'The provider timed out.',
                phase: 'failed',
            }}
            artifactIndex={2}
            isFocused={false}
            onFocusIndex={vi.fn()}
            onRetry={onRetry}
        />);

        expect(screen.getByText('The provider timed out.')).toBeInTheDocument();
        expect(screen.getByText('Partial draft preserved')).toBeInTheDocument();
        fireEvent.click(screen.getByRole('button', { name: 'Retry this direction' }));
        expect(onRetry).toHaveBeenCalledWith('failed-artifact');
    });
});
