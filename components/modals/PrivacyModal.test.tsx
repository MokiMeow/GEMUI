import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { PrivacyModal } from './PrivacyModal';

describe('PrivacyModal', () => {
  it('accurately explains the tracking-free direct-to-provider data flow', () => {
    render(<PrivacyModal isOpen onAccept={vi.fn()} />);

    expect(screen.getByText('No Flash UI tracking')).toBeInTheDocument();
    expect(
      screen.getByText(/does not use analytics or tracking cookies/i),
    ).toBeInTheDocument();
    expect(
      screen.getByText(/directly to the AI provider you choose/i),
    ).toBeInTheDocument();
    expect(screen.getByText(/Flash UI has no proxy server/i)).toBeInTheDocument();
  });
});
