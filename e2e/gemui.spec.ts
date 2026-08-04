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

const prepareApp = async (page: Page, options: { apiKey?: boolean; consent?: boolean; streamStarts?: number[] } = {}) => {
    await page.addInitScript(({ key, apiKey, consent }) => {
        if (consent !== false) localStorage.setItem('flash-ui:privacy-consent', 'true');
        if (apiKey !== false) sessionStorage.setItem('flash-ui:api-key', key);
    }, { key: API_KEY, apiKey: options.apiKey, consent: options.consent });

    await page.route('https://generativelanguage.googleapis.com/**', async (route) => {
        const url = route.request().url();
        if (url.includes('/openai/chat/completions')) {
            const request = route.request();
            const body = request.postDataJSON() as { stream?: boolean };
            expect(request.headers().authorization).toBe(`Bearer ${API_KEY}`);
            expect(url).not.toContain(API_KEY);
            if (body.stream) {
                options.streamStarts?.push(Date.now());
                await new Promise((resolve) => setTimeout(resolve, 120));
                await route.fulfill({
                    status: 200,
                    contentType: 'text/event-stream',
                    body: `data: ${JSON.stringify({ choices: [{ delta: { content: artifactHtml } }] })}\n\ndata: [DONE]\n\n`,
                });
                return;
            }
            await route.fulfill({
                status: 200,
                contentType: 'application/json',
                body: JSON.stringify({ choices: [{ message: { content: JSON.stringify({ directions }) } }] }),
            });
            return;
        }
        await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ models: [] }) });
    });
};

test('generates three safe directions and exports the selected viewport faithfully', async ({ page }) => {
    const requestedUrls: string[] = [];
    const streamStarts: number[] = [];
    page.on('request', (request) => requestedUrls.push(request.url()));
    await prepareApp(page, { streamStarts });
    await page.goto('/');

    const prompt = page.getByRole('textbox', { name: 'Describe the interface to generate' });
    await prompt.fill('A calm project planning workspace');
    await page.getByRole('button', { name: 'Send prompt' }).click();

    const cards = page.locator('.artifact-card');
    await expect(cards).toHaveCount(3);
    await expect(page.getByRole('button', { name: 'Open Editorial narrative design' })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Open Task workspace design' })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Open Visual showcase design' })).toBeVisible();
    await expect(page.getByText('Fits viewport')).toHaveCount(0);
    expect(streamStarts).toHaveLength(3);
    expect(Math.max(...streamStarts) - Math.min(...streamStarts)).toBeLessThan(500);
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
    await firstCard.hover();
    expect(await firstCard.evaluate((element) => getComputedStyle(element).boxShadow)).toBe('none');
    await firstCard.focus();
    await page.keyboard.press('Enter');
    const [focusedBox, composerBox] = await Promise.all([
        page.locator('.artifact-card.focused').boundingBox(),
        page.locator('.bottom-bar').boundingBox(),
    ]);
    await expect(page.locator('.artifact-card.focused')).toHaveCSS('border-top-width', '0px');
    await expect(page.locator('.artifact-card.focused')).toHaveCSS('border-radius', '0px');
    expect(focusedBox).not.toBeNull();
    expect(composerBox).not.toBeNull();
    expect((focusedBox?.y || 0) + (focusedBox?.height || 0)).toBeLessThanOrEqual((composerBox?.y || 0) - 16);
    await page.getByRole('button', { name: 'Preview size: Laptop 1280 by 800' }).click();
    await page.getByRole('menuitemradio', { name: 'Mobile 390 by 844' }).click();
    await expect(page.locator('.artifact-card.focused iframe')).toHaveCSS('width', '390px');
    await expect(page.locator('.artifact-card.focused iframe')).toHaveCSS('height', '844px');

    const designActions = page.getByRole('navigation', { name: 'Design actions' });
    await expect(designActions.getByRole('button', { name: 'Style modifiers' })).toHaveCount(0);
    await designActions.getByRole('button', { name: 'More actions' }).click();
    await page.getByRole('menuitem', { name: 'Export' }).click();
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

test('keeps every generated direction reachable on a narrow phone', async ({ page }) => {
    const generationRequests: string[] = [];
    page.on('request', (request) => {
        if (request.url().includes('/openai/chat/completions')) generationRequests.push(request.postData() || '');
    });
    await page.setViewportSize({ width: 320, height: 568 });
    await prepareApp(page);
    await page.goto('/');

    const [landingComposer, credits] = await Promise.all([
        page.locator('.bottom-bar').boundingBox(),
        page.locator('.credits-footer').boundingBox(),
    ]);
    expect(landingComposer).not.toBeNull();
    expect(credits).not.toBeNull();
    expect((credits?.y || 0) + (credits?.height || 0)).toBeLessThanOrEqual((landingComposer?.y || 0) - 8);

    await page.getByRole('button', { name: 'Prompt and theme options' }).click();
    await page.getByRole('button', { name: 'Theme', exact: true }).click();
    await page.getByRole('button', { name: 'Forest' }).click();
    await expect(page.getByRole('button', { name: 'Prompt and theme options. Selected theme: Forest' })).toBeVisible();

    await page.getByRole('textbox', { name: 'Describe the interface to generate' }).fill('A responsive project workspace');
    await page.getByRole('button', { name: 'Send prompt' }).click();

    const grid = page.locator('.artifact-grid');
    await expect(page.locator('.artifact-card')).toHaveCount(3);
    const geometry = await grid.evaluate((element) => ({
        top: element.getBoundingClientRect().top,
        bottom: element.getBoundingClientRect().bottom,
        clientHeight: element.clientHeight,
        scrollHeight: element.scrollHeight,
    }));
    expect(geometry.top).toBeGreaterThanOrEqual(0);
    expect(geometry.bottom).toBeLessThanOrEqual(568);
    expect(geometry.scrollHeight).toBeGreaterThan(geometry.clientHeight);

    const firstDirection = page.getByRole('button', { name: 'Open Editorial narrative design' });
    await firstDirection.scrollIntoViewIfNeeded();
    await expect(firstDirection).toBeVisible();
    await firstDirection.click();
    await expect(page.locator('.artifact-card.focused')).toBeVisible();
    expect(generationRequests.some((body) => body.includes('Forest') && body.includes('#22c55e'))).toBe(true);

    await page.setViewportSize({ width: 844, height: 390 });
    const [focusedPreview, actions, composer] = await Promise.all([
        page.locator('.artifact-card.focused').boundingBox(),
        page.getByRole('navigation', { name: 'Design actions' }).boundingBox(),
        page.locator('.bottom-bar').boundingBox(),
    ]);
    expect(focusedPreview).not.toBeNull();
    expect(actions).not.toBeNull();
    expect(composer).not.toBeNull();
    await expect(page.locator('.credits-footer')).toBeHidden();
    expect(focusedPreview?.y || 0).toBeGreaterThanOrEqual((actions?.y || 0) + (actions?.height || 0));
    expect((focusedPreview?.y || 0) + (focusedPreview?.height || 0)).toBeLessThanOrEqual((composer?.y || 0) - 8);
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

    const sharedHeading = page.frameLocator('.artifact-card.focused iframe').getByRole('heading', { name: 'Shared project workspace' });
    await expect(sharedHeading).toBeVisible();
    expect(page.url()).not.toContain('#share=');
    await page.getByRole('button', { name: 'History' }).click();
    await expect(page.getByText('Saved local project')).toBeVisible();
    await expect(page.getByText('Shared project')).toBeVisible();
    await page.getByRole('button', { name: 'Close History' }).click();

    await expect(page.locator('.artifact-card.focused')).toHaveCount(1);

    await page.getByRole('textbox', { name: 'Describe a change to this design' }).focus();
    await page.keyboard.press('Control+k');
    const shortcuts = page.getByRole('dialog', { name: 'Keyboard Shortcuts' });
    await expect(shortcuts).toBeVisible();
    await expect(shortcuts.getByRole('button', { name: 'Close Keyboard Shortcuts' })).toBeFocused();
    await page.keyboard.press('Escape');
    await expect(shortcuts).toBeHidden();
    await expect(page.getByRole('textbox', { name: 'Describe a change to this design' })).toBeFocused();
});

test('opens on the landing screen while keeping saved projects in History', async ({ page }) => {
    const persisted = {
        sessions: [{
            id: 'saved', prompt: 'Saved local project', timestamp: 1,
            artifacts: [{ id: 'saved-artifact', styleName: 'Saved direction', html: artifactHtml, status: 'complete' }],
        }],
        currentSessionIndex: 0,
    };
    await page.addInitScript((legacy) => {
        localStorage.setItem('flash-ui:privacy-consent', 'true');
        localStorage.setItem('flash-ui:sessions:v1', JSON.stringify(legacy));
    }, persisted);
    await page.goto('/');

    await expect(page.getByRole('textbox', { name: 'Describe the interface to generate' })).toBeVisible();
    await expect(page.getByText('Creative UI generation in a flash')).toBeVisible();
    await expect(page.getByRole('button', { name: 'Open Saved direction design' })).toBeHidden();
    await page.getByRole('button', { name: 'History' }).click();
    await expect(page.getByText('Saved local project')).toBeVisible();
});

test('keeps long prompts readable and uses restrained composer controls', async ({ page }) => {
    await prepareApp(page);
    await page.goto('/');

    const assertTooltipBelowAndInsideViewport = async (buttonName: string | RegExp) => {
        const button = page.getByRole('button', { name: buttonName });
        await button.hover();
        const tooltip = page.getByRole('tooltip');
        await expect(tooltip).toBeVisible();
        const [buttonBox, tooltipBox] = await Promise.all([button.boundingBox(), tooltip.boundingBox()]);
        expect(buttonBox).not.toBeNull();
        expect(tooltipBox).not.toBeNull();
        expect(tooltipBox?.y || 0).toBeGreaterThanOrEqual((buttonBox?.y || 0) + (buttonBox?.height || 0));
        expect(tooltipBox?.x || 0).toBeGreaterThanOrEqual(8);
        expect((tooltipBox?.x || 0) + (tooltipBox?.width || 0)).toBeLessThanOrEqual(1432);
        await page.mouse.move(720, 400);
        await expect(tooltip).toBeHidden();
    };

    await assertTooltipBelowAndInsideViewport('New design');
    await assertTooltipBelowAndInsideViewport(/API Key configured/i);

    const prompt = page.getByRole('textbox', { name: 'Describe the interface to generate' });
    expect(await prompt.evaluate((element) => element.tagName)).toBe('TEXTAREA');
    await prompt.fill('Create a calm portfolio dashboard with a detailed holdings table, clear risk indicators, a compact watchlist, and responsive navigation that remains easy to scan on a laptop.');
    expect(await prompt.evaluate((element) => element.scrollHeight > 46 && getComputedStyle(element).whiteSpace === 'pre-wrap')).toBe(true);

    await page.locator('.stage-container').click({ position: { x: 300, y: 260 } });
    const inputContainer = page.locator('.input-container');
    const restingShadow = await inputContainer.evaluate((element) => getComputedStyle(element).boxShadow);
    await prompt.focus();
    await expect(prompt).toHaveCSS('outline-style', 'none');
    expect(await inputContainer.evaluate((element) => getComputedStyle(element).boxShadow)).toBe(restingShadow);

    const addImage = page.getByText('Add image', { exact: true });
    await expect(addImage).toBeVisible();
    const addImageBox = await addImage.locator('..').boundingBox();
    expect(addImageBox).not.toBeNull();
    expect(addImageBox?.width || 0).toBeGreaterThan(addImageBox?.height || 0);

    await page.getByRole('button', { name: /Model: Gemini 3.6 Flash/i }).click();
    const modelDialog = page.getByRole('dialog', { name: 'Choose generation model' });
    await expect(modelDialog).toBeVisible();
    await expect(modelDialog.locator('.model-recommendations .model-option')).toHaveCount(3);
    await expect(modelDialog.getByText(/\$1\.5 in \/ \$7\.5 out per 1M tokens/i)).toBeVisible();
    await page.keyboard.press('Escape');

    await page.getByRole('button', { name: 'Generate images' }).click();
    const modelField = page.locator('.image-gen-model-field');
    const aspectField = page.locator('.image-gen-field').filter({ hasText: 'Aspect' });
    const [modelBox, aspectBox] = await Promise.all([modelField.boundingBox(), aspectField.boundingBox()]);
    expect(modelBox).not.toBeNull();
    expect(aspectBox).not.toBeNull();
    expect((modelBox?.y || 0) + (modelBox?.height || 0)).toBeLessThanOrEqual((aspectBox?.y || 0) + 2);
    expect(modelBox?.width || 0).toBeGreaterThan(aspectBox?.width || 0);
    expect(await modelField.getByRole('radiogroup').evaluate((element) => element.clientWidth >= 300)).toBe(true);
    await expect(modelField.getByRole('radio', { name: /GPT Image 2/i })).toBeVisible();
    const drawerAccessibility = await new AxeBuilder({ page }).include('.drawer-content').analyze();
    expect(drawerAccessibility.violations.filter((violation) => violation.impact === 'serious' || violation.impact === 'critical')).toEqual([]);
});

test('keeps design-action labels on screen and presents a clear visual editor', async ({ page }) => {
    await prepareApp(page);
    await page.goto('/');

    await page.getByRole('textbox', { name: 'Describe the interface to generate' }).fill('A calm project planning workspace');
    await page.getByRole('button', { name: 'Send prompt' }).click();
    await page.getByRole('button', { name: 'Open Editorial narrative design' }).click();

    const moreActions = page.locator('.action-menu').getByRole('button', { name: 'More actions' });
    await moreActions.hover();
    const moreTooltip = page.getByRole('tooltip', { name: 'More actions' });
    await expect(moreTooltip).toBeVisible();
    const [actionBox, tooltipBox] = await Promise.all([moreActions.boundingBox(), moreTooltip.boundingBox()]);
    expect(tooltipBox?.y || 0).toBeGreaterThanOrEqual((actionBox?.y || 0) + (actionBox?.height || 0));
    expect((tooltipBox?.x || 0) + (tooltipBox?.width || 0)).toBeLessThanOrEqual(1432);
    await page.mouse.move(720, 400);

    await page.locator('.action-menu').getByRole('button', { name: 'Visual edit' }).click();
    const visualPanel = page.getByRole('complementary', { name: 'Visual edit panel' });
    await expect(visualPanel).toBeVisible();
    await expect(page.locator('.bottom-bar')).toBeHidden();
    await expect(visualPanel.getByText('Choose an element in the preview')).toBeVisible();
    await expect(visualPanel.getByRole('button', { name: 'Show outlines' })).toBeVisible();
    await expect(visualPanel.getByText('Quick Actions')).toHaveCount(0);
    await expect(visualPanel.getByText('Spacing', { exact: true })).toHaveCount(0);

    await page.frameLocator('.artifact-card.focused iframe').getByRole('heading', { name: 'Calm project workspace' }).click();
    await expect(visualPanel.getByText('<h1>')).toBeVisible();
    await expect(visualPanel.getByRole('textbox', { name: 'Text', exact: true })).toHaveValue('Calm project workspace');
    await expect(visualPanel.getByRole('button', { name: 'Apply appearance' })).toBeVisible();
    await expect(visualPanel.getByRole('textbox', { name: 'Describe one change' })).toBeVisible();
    await expect(visualPanel.getByRole('button', { name: 'Delete selected element' })).toBeVisible();

    const visualAccessibility = await new AxeBuilder({ page }).include('.visual-sidebar').analyze();
    expect(visualAccessibility.violations.filter((violation) => violation.impact === 'serious' || violation.impact === 'critical')).toEqual([]);
});

test('opens a clean share without editor chrome, prompt, or a close control', async ({ page }) => {
    const cleanShare = LZString.compressToEncodedURIComponent(JSON.stringify({
        p: '',
        h: artifactHtml,
        s: 'Clean presentation',
        m: 'clean',
        i: false,
        v: 3,
    }));
    await page.addInitScript(() => localStorage.setItem('flash-ui:privacy-consent', 'true'));
    await page.goto(`/#share=v3.${cleanShare}`);

    await expect(page.getByRole('main', { name: 'Clean presentation' })).toBeVisible();
    await expect(page.getByTitle('Clean presentation')).toBeVisible();
    await expect(page.getByRole('button', { name: /close/i })).toHaveCount(0);
    await expect(page.getByRole('button', { name: 'History' })).toHaveCount(0);
    await expect(page.getByText('Shared project')).toHaveCount(0);
});
