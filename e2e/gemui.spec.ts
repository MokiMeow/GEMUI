import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';
import LZString from 'lz-string';

const API_KEY = 'browser-only-test-key';
const artifactHtml = await readFile(fileURLToPath(new URL('./fixtures/artifact.html', import.meta.url)), 'utf8');
const directions = [
    ['Editorial narrative', 'A chapter rail creates a calm reading path.'],
    ['Task workspace', 'A command strip keeps the primary task visible.'],
    ['Visual showcase', 'A focused stage leads with the most useful content.'],
].map(([name, signature], index) => ({
    name,
    rationale: `Direction ${index + 1} is specific to the requested workspace.`,
    signature,
    colors: [
        { name: 'Canvas', value: '#f4f7fb' },
        { name: 'Ink', value: '#172033' },
        { name: 'Action', value: '#315c8c' },
        { name: 'Rule', value: '#d9e1ec' },
    ],
    typography: { display: 'System sans', body: 'System sans' },
    layout: 'A responsive single-page workspace with one primary action.',
    motion: 'Subtle state changes with a reduced-motion fallback.',
}));

const geminiResponse = (text: string) => ({
    candidates: [{ content: { role: 'model', parts: [{ text }] }, finishReason: 'STOP' }],
});

const prepareApp = async (page: Page, options: { apiKey?: boolean; consent?: boolean } = {}) => {
    await page.addInitScript(({ key, apiKey, consent }) => {
        if (consent !== false) localStorage.setItem('flash-ui:privacy-consent', 'true');
        if (apiKey !== false) sessionStorage.setItem('flash-ui:api-key', key);
    }, { key: API_KEY, apiKey: options.apiKey, consent: options.consent });

    await page.route('https://generativelanguage.googleapis.com/**', async (route) => {
        const url = route.request().url();
        if (url.includes(':streamGenerateContent')) {
            await route.fulfill({
                status: 200,
                contentType: 'text/event-stream',
                body: `data: ${JSON.stringify(geminiResponse(artifactHtml))}\n\n`,
            });
            return;
        }
        if (url.includes(':generateContent')) {
            await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(geminiResponse(JSON.stringify(directions))) });
            return;
        }
        await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ models: [] }) });
    });
};

test('generates three safe directions and exports the selected viewport faithfully', async ({ page }) => {
    const requestedUrls: string[] = [];
    page.on('request', (request) => requestedUrls.push(request.url()));
    await prepareApp(page);
    await page.goto('/');

    const prompt = page.getByRole('textbox', { name: 'Describe the interface to generate' });
    await prompt.fill('A calm project planning workspace');
    await page.getByRole('button', { name: 'Send prompt' }).click();

    const cards = page.locator('.artifact-card');
    await expect(cards).toHaveCount(3);
    await expect(page.getByRole('button', { name: 'Open Editorial narrative design' })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Open Task workspace design' })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Open Visual showcase design' })).toBeVisible();
    expect(requestedUrls.some((url) => /vercel|analytics|insights/i.test(url))).toBe(false);
    expect(page.url()).not.toContain(API_KEY);

    const assetUrls = await page.evaluate(() => performance.getEntriesByType('resource')
        .map((entry) => entry.name)
        .filter((url) => new URL(url).origin === location.origin && /\.(?:js|css)(?:\?|$)/.test(url)));
    for (const url of assetUrls) {
        const response = await page.request.get(url);
        expect(await response.text()).not.toContain(API_KEY);
    }

    const firstCard = page.getByRole('button', { name: 'Open Editorial narrative design' });
    await firstCard.focus();
    await page.keyboard.press('Enter');
    await page.getByRole('radio', { name: 'Mobile 390 by 844' }).check();
    await expect(page.locator('.artifact-card.focused iframe')).toHaveCSS('width', '390px');
    await expect(page.locator('.artifact-card.focused iframe')).toHaveCSS('height', '844px');

    await page.getByRole('button', { name: 'Open export options' }).click();
    const htmlDownload = page.waitForEvent('download');
    await page.getByRole('button', { name: 'Download HTML' }).click();
    const htmlPath = await (await htmlDownload).path();
    expect(htmlPath).toBeTruthy();
    expect(await readFile(htmlPath as string, 'utf8')).toContain('Calm project workspace');

    const pngDownload = page.waitForEvent('download');
    await page.getByRole('button', { name: 'Download PNG' }).click();
    const pngPath = await (await pngDownload).path();
    const png = await readFile(pngPath as string);
    expect(png.readUInt32BE(16)).toBe(390);
    expect(png.readUInt32BE(20)).toBe(844);

    const accessibility = await new AxeBuilder({ page }).analyze();
    expect(accessibility.violations.filter((violation) => violation.impact === 'serious' || violation.impact === 'critical')).toEqual([]);
});

test('hydrates local projects before importing a v2 share and keeps dialogs keyboard-safe', async ({ page }) => {
    const persisted = {
        sessions: [{
            id: 'saved', prompt: 'Saved local project', timestamp: 1,
            artifacts: [{ id: 'saved-artifact', styleName: 'Saved direction', html: artifactHtml, status: 'complete' }],
        }],
        currentSessionIndex: 0,
    };
    const sharedHtml = artifactHtml.replace('Calm project workspace', 'Shared project workspace');
    const shared = LZString.compressToEncodedURIComponent(JSON.stringify({ p: 'Shared project', h: sharedHtml, s: 'Shared direction', v: 2 }));
    await page.addInitScript((legacy) => {
        localStorage.setItem('flash-ui:privacy-consent', 'true');
        localStorage.setItem('flash-ui:sessions:v1', JSON.stringify(legacy));
    }, persisted);
    await page.goto(`/#share=v2.${shared}`);

    const sharedCard = page.getByRole('button', { name: 'Open Shared direction design' });
    await expect(sharedCard).toBeVisible();
    expect(page.url()).not.toContain('#share=');
    await page.getByRole('button', { name: 'History' }).click();
    await expect(page.getByText('Saved local project')).toBeVisible();
    await expect(page.getByText('Shared project')).toBeVisible();
    await page.getByRole('button', { name: 'Close History' }).click();

    await sharedCard.focus();
    await page.keyboard.press('Enter');
    await expect(page.locator('.artifact-card.focused')).toHaveCount(1);

    await page.getByRole('textbox', { name: 'Describe a change to this design' }).focus();
    await page.keyboard.press('Control+k');
    const shortcuts = page.getByRole('dialog', { name: 'Keyboard Shortcuts' });
    await expect(shortcuts).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(shortcuts).toBeHidden();
    await expect(page.getByRole('textbox', { name: 'Describe a change to this design' })).toBeFocused();
});
