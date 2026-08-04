import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { CreditsFooter } from './CreditsFooter';

describe('CreditsFooter', () => {
    it('attributes the public app only to its owner', () => {
        render(<CreditsFooter />);

        expect(screen.getByRole('link', { name: 'By Mohith' })).toBeInTheDocument();
        expect(screen.getAllByRole('link')).toHaveLength(1);
        expect(screen.queryByText('Credits to Ammaar')).not.toBeInTheDocument();
    });
});
