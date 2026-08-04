import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { PrivacyModal } from './PrivacyModal';

describe('PrivacyModal', () => {
  it('accurately explains the tracking-free direct-to-Google data flow', () => {
    render(<PrivacyModal isOpen onAccept={vi.fn()} />);

    expect(screen.getByText('No GEMUI tracking')).toBeInTheDocument();
    expect(
      screen.getByText(/does not use analytics or tracking cookies/i),
    ).toBeInTheDocument();
    expect(
      screen.getByText(/sent directly to Google Gemini/i),
    ).toBeInTheDocument();
  });
});

