import { useState } from 'react';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { THEME_PRESETS, type ThemePreset } from '../constants/themes';
import { InputOptionsMenu } from './InputOptionsMenu';

const ThemeHarness = () => {
    const [theme, setTheme] = useState<ThemePreset>(THEME_PRESETS[0]);

    return (
        <InputOptionsMenu
            prompts={[]}
            selectedTheme={theme}
            onSelectPrompt={() => undefined}
            onSelectTheme={setTheme}
        />
    );
};

describe('InputOptionsMenu', () => {
    it('keeps the chosen generation theme visible after the menu closes', async () => {
        const user = userEvent.setup();
        render(<ThemeHarness />);

        await user.click(screen.getByRole('button', { name: 'Prompt and theme options' }));
        await user.click(screen.getByRole('button', { name: 'Theme' }));
        await user.click(screen.getByRole('button', { name: 'Forest' }));

        const trigger = screen.getByRole('button', { name: 'Prompt and theme options. Selected theme: Forest' });
        expect(trigger).toHaveTextContent('Forest');

        await user.click(trigger);
        await user.click(screen.getByRole('button', { name: 'Theme' }));
        expect(screen.getByRole('button', { name: 'Forest' })).toHaveAttribute('aria-pressed', 'true');
        expect(screen.getByText('Used for your next generation')).toBeInTheDocument();
    });
});
