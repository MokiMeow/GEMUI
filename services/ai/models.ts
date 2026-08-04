export type ProviderId = 'google' | 'openai' | 'anthropic' | 'deepseek' | 'kimi';
export type ModelIntent = 'fast' | 'balanced' | 'quality';

export type TextModelId =
    | 'gemini-3.5-flash-lite'
    | 'gemini-3.6-flash'
    | 'gemini-3.1-pro-preview'
    | 'gpt-5.6-luna'
    | 'gpt-5.6-terra'
    | 'gpt-5.6-sol'
    | 'claude-haiku-4-5-20251001'
    | 'claude-sonnet-5'
    | 'claude-opus-5'
    | 'deepseek-v4-flash'
    | 'deepseek-v4-pro'
    | 'kimi-k2.7-code-highspeed'
    | 'kimi-k3';

export interface ProviderConfig {
    id: ProviderId;
    label: string;
    keyLabel: string;
    keyPlaceholder: string;
    consoleUrl: string;
    termsUrl: string;
    pricingUrl: string;
    validationUrl: string;
}

export interface TextModel {
    id: TextModelId;
    provider: ProviderId;
    label: string;
    shortLabel: string;
    intent: ModelIntent;
    description: string;
    inputUsdPerMillion: number;
    outputUsdPerMillion: number;
    cachedInputUsdPerMillion?: number;
    contextTokens: number;
    supportsVision: boolean;
    stability: 'stable' | 'preview';
    priceNote?: string;
    recommended?: boolean;
}

export const MODEL_CATALOG_UPDATED_AT = '2026-08-04';
export const DEFAULT_TEXT_MODEL_ID: TextModelId = 'gemini-3.6-flash';

export const PROVIDERS: readonly ProviderConfig[] = Object.freeze([
    Object.freeze({
        id: 'google' as const,
        label: 'Google Gemini',
        keyLabel: 'Gemini API key',
        keyPlaceholder: 'Enter your Gemini API key',
        consoleUrl: 'https://aistudio.google.com/apikey',
        termsUrl: 'https://ai.google.dev/gemini-api/terms',
        pricingUrl: 'https://ai.google.dev/gemini-api/docs/pricing',
        validationUrl: 'https://generativelanguage.googleapis.com/v1beta/models',
    }),
    Object.freeze({
        id: 'openai' as const,
        label: 'OpenAI',
        keyLabel: 'OpenAI API key',
        keyPlaceholder: 'Enter your OpenAI API key',
        consoleUrl: 'https://platform.openai.com/api-keys',
        termsUrl: 'https://openai.com/policies/services-agreement/',
        pricingUrl: 'https://developers.openai.com/api/docs/pricing',
        validationUrl: 'https://api.openai.com/v1/models',
    }),
    Object.freeze({
        id: 'anthropic' as const,
        label: 'Anthropic Claude',
        keyLabel: 'Claude API key',
        keyPlaceholder: 'Enter your Claude API key',
        consoleUrl: 'https://console.anthropic.com/settings/keys',
        termsUrl: 'https://www.anthropic.com/legal/commercial-terms',
        pricingUrl: 'https://platform.claude.com/docs/en/about-claude/pricing',
        validationUrl: 'https://api.anthropic.com/v1/models',
    }),
    Object.freeze({
        id: 'deepseek' as const,
        label: 'DeepSeek',
        keyLabel: 'DeepSeek API key',
        keyPlaceholder: 'Enter your DeepSeek API key',
        consoleUrl: 'https://platform.deepseek.com/api_keys',
        termsUrl: 'https://cdn.deepseek.com/policies/en-US/deepseek-open-platform-terms-of-use.html',
        pricingUrl: 'https://api-docs.deepseek.com/quick_start/pricing',
        validationUrl: 'https://api.deepseek.com/models',
    }),
    Object.freeze({
        id: 'kimi' as const,
        label: 'Kimi',
        keyLabel: 'Kimi API key',
        keyPlaceholder: 'Enter your Kimi API key',
        consoleUrl: 'https://platform.kimi.ai/console/api-keys',
        termsUrl: 'https://platform.kimi.ai/docs/agreement/modeluse',
        pricingUrl: 'https://platform.kimi.ai/docs/pricing/chat',
        validationUrl: 'https://api.moonshot.ai/v1/models',
    }),
]);

export const TEXT_MODELS: readonly TextModel[] = Object.freeze([
    Object.freeze({ id: 'gemini-3.5-flash-lite' as const, provider: 'google' as const, label: 'Gemini 3.5 Flash-Lite', shortLabel: 'Gemini Lite', intent: 'fast' as const, description: 'Google\'s lowest-cost current model for quick design exploration.', inputUsdPerMillion: 0.3, outputUsdPerMillion: 2.5, contextTokens: 1_000_000, supportsVision: true, stability: 'stable' as const, priceNote: 'Free API tier available. Limits apply per Google Cloud project.' }),
    Object.freeze({ id: 'gemini-3.6-flash' as const, provider: 'google' as const, label: 'Gemini 3.6 Flash', shortLabel: 'Gemini 3.6', intent: 'balanced' as const, description: 'Fast, production-ready UI generation with strong multimodal reasoning.', inputUsdPerMillion: 1.5, outputUsdPerMillion: 7.5, contextTokens: 1_000_000, supportsVision: true, stability: 'stable' as const, priceNote: 'Free API tier available. Limits apply per Google Cloud project.', recommended: true }),
    Object.freeze({ id: 'gemini-3.1-pro-preview' as const, provider: 'google' as const, label: 'Gemini 3.1 Pro', shortLabel: 'Gemini Pro', intent: 'quality' as const, description: 'Google\'s deeper option for complex layouts and high-detail design systems.', inputUsdPerMillion: 2, outputUsdPerMillion: 12, contextTokens: 1_000_000, supportsVision: true, stability: 'preview' as const, priceNote: 'Paid API project required. Price shown is for prompts up to 200K tokens.' }),
    Object.freeze({ id: 'gpt-5.6-luna' as const, provider: 'openai' as const, label: 'GPT-5.6 Luna', shortLabel: 'GPT Luna', intent: 'fast' as const, description: 'OpenAI\'s lowest-cost current model for quick, high-volume interface work.', cachedInputUsdPerMillion: 0.02, inputUsdPerMillion: 0.2, outputUsdPerMillion: 1.2, contextTokens: 1_050_000, supportsVision: true, stability: 'stable' as const, priceNote: 'Standard price through 272K input tokens; higher long-context rates apply.', recommended: true }),
    Object.freeze({ id: 'gpt-5.6-terra' as const, provider: 'openai' as const, label: 'GPT-5.6 Terra', shortLabel: 'GPT Terra', intent: 'balanced' as const, description: 'Balanced design judgment, coding strength, and cost.', cachedInputUsdPerMillion: 0.2, inputUsdPerMillion: 2, outputUsdPerMillion: 12, contextTokens: 1_050_000, supportsVision: true, stability: 'stable' as const, priceNote: 'Standard price through 272K input tokens; higher long-context rates apply.' }),
    Object.freeze({ id: 'gpt-5.6-sol' as const, provider: 'openai' as const, label: 'GPT-5.6 Sol', shortLabel: 'GPT Sol', intent: 'quality' as const, description: 'OpenAI\'s flagship for demanding professional design and code.', cachedInputUsdPerMillion: 0.5, inputUsdPerMillion: 5, outputUsdPerMillion: 30, contextTokens: 1_050_000, supportsVision: true, stability: 'stable' as const, priceNote: 'Standard price through 272K input tokens; higher long-context rates apply.' }),
    Object.freeze({ id: 'claude-haiku-4-5-20251001' as const, provider: 'anthropic' as const, label: 'Claude Haiku 4.5', shortLabel: 'Haiku 4.5', intent: 'fast' as const, description: 'Anthropic\'s fastest economical option with strong instruction following.', inputUsdPerMillion: 1, outputUsdPerMillion: 5, contextTokens: 200_000, supportsVision: true, stability: 'stable' as const }),
    Object.freeze({ id: 'claude-sonnet-5' as const, provider: 'anthropic' as const, label: 'Claude Sonnet 5', shortLabel: 'Sonnet 5', intent: 'balanced' as const, description: 'Strong frontend generation with a practical speed and quality balance.', inputUsdPerMillion: 2, outputUsdPerMillion: 10, contextTokens: 1_000_000, supportsVision: true, stability: 'stable' as const, priceNote: 'Introductory price through August 31, 2026; then $3 input and $15 output.' }),
    Object.freeze({ id: 'claude-opus-5' as const, provider: 'anthropic' as const, label: 'Claude Opus 5', shortLabel: 'Opus 5', intent: 'quality' as const, description: 'Anthropic\'s complex coding and enterprise work model.', inputUsdPerMillion: 5, outputUsdPerMillion: 25, contextTokens: 1_000_000, supportsVision: true, stability: 'stable' as const }),
    Object.freeze({ id: 'deepseek-v4-flash' as const, provider: 'deepseek' as const, label: 'DeepSeek V4 Flash', shortLabel: 'DS V4 Flash', intent: 'fast' as const, description: 'Very low-cost, fast generation with optional reasoning disabled for latency.', cachedInputUsdPerMillion: 0.0028, inputUsdPerMillion: 0.14, outputUsdPerMillion: 0.28, contextTokens: 1_000_000, supportsVision: false, stability: 'stable' as const }),
    Object.freeze({ id: 'deepseek-v4-pro' as const, provider: 'deepseek' as const, label: 'DeepSeek V4 Pro', shortLabel: 'DS V4 Pro', intent: 'balanced' as const, description: 'Higher-capability DeepSeek coding model at a low list price.', cachedInputUsdPerMillion: 0.003625, inputUsdPerMillion: 0.435, outputUsdPerMillion: 0.87, contextTokens: 1_000_000, supportsVision: false, stability: 'stable' as const }),
    Object.freeze({ id: 'kimi-k2.7-code-highspeed' as const, provider: 'kimi' as const, label: 'Kimi K2.7 Code HighSpeed', shortLabel: 'Kimi Code HS', intent: 'fast' as const, description: 'Dedicated high-speed coding model with visual input and long context.', cachedInputUsdPerMillion: 0.38, inputUsdPerMillion: 1.9, outputUsdPerMillion: 8, contextTokens: 262_144, supportsVision: true, stability: 'stable' as const }),
    Object.freeze({ id: 'kimi-k3' as const, provider: 'kimi' as const, label: 'Kimi K3', shortLabel: 'Kimi K3', intent: 'quality' as const, description: 'Kimi\'s flagship for long-horizon coding and visual knowledge work.', cachedInputUsdPerMillion: 0.3, inputUsdPerMillion: 3, outputUsdPerMillion: 15, contextTokens: 1_048_576, supportsVision: true, stability: 'stable' as const, recommended: true }),
]);

export const getProvider = (id: ProviderId): ProviderConfig => {
    const provider = PROVIDERS.find((candidate) => candidate.id === id);
    if (!provider) throw new Error(`Unsupported provider: ${id}`);
    return provider;
};

export const getTextModel = (id: string): TextModel => {
    const model = TEXT_MODELS.find((candidate) => candidate.id === id);
    if (!model) throw new Error(`Unsupported text model: ${id}`);
    return model;
};

export const isTextModelId = (id: string): id is TextModelId => TEXT_MODELS.some((model) => model.id === id);

export const recommendedModels = (['fast', 'balanced', 'quality'] as const).map((intent) => {
    const model = TEXT_MODELS.find((candidate) => candidate.intent === intent && candidate.recommended);
    if (!model) throw new Error(`Missing ${intent} model recommendation`);
    return model;
});

export const modelsByProvider = (provider: ProviderId): TextModel[] => (
    TEXT_MODELS.filter((model) => model.provider === provider)
);

const formatUsd = (value: number): string => Number.isInteger(value) ? value.toFixed(0) : String(value);

export const formatModelPrice = (model: TextModel): string => {
    const standard = `$${formatUsd(model.inputUsdPerMillion)} in / $${formatUsd(model.outputUsdPerMillion)} out per 1M tokens`;
    return model.cachedInputUsdPerMillion === undefined
        ? standard
        : `$${formatUsd(model.cachedInputUsdPerMillion)} cached / ${standard}`;
};
