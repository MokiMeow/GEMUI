import { useEffect, useRef, useState } from 'react';
import {
    PROVIDERS,
    MODEL_CATALOG_UPDATED_AT,
    formatModelPrice,
    getTextModel,
    modelsByProvider,
    recommendedModels,
    type ProviderId,
    type TextModel,
    type TextModelId,
} from '../services/ai/models';

const catalogDate = new Intl.DateTimeFormat('en', { month: 'short', day: 'numeric' })
    .format(new Date(`${MODEL_CATALOG_UPDATED_AT}T12:00:00Z`));

const ChevronIcon = ({ open }: { open: boolean }) => (
    <svg className={open ? 'open' : ''} width="12" height="12" viewBox="0 0 12 12" fill="none" aria-hidden="true">
        <path d="m3 4.5 3 3 3-3" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
);

const ModelOption = ({
    model,
    selected,
    connected,
    onSelect,
}: {
    model: TextModel;
    selected: boolean;
    connected: boolean;
    onSelect: (model: TextModel) => void;
}) => (
    <button
        type="button"
        className={`model-option ${selected ? 'selected' : ''}`}
        onClick={() => onSelect(model)}
        aria-label={`${model.label}, ${model.intent}, ${formatModelPrice(model)}`}
        aria-pressed={selected}
    >
        <span className="model-option-copy">
            <span className="model-option-name">
                {model.label}
                {model.stability === 'preview' && <span className="model-preview-badge">Preview</span>}
                {!model.supportsVision && <span className="model-preview-badge neutral">Text only</span>}
            </span>
            <span className="model-option-description">{model.description}</span>
            <span className="model-option-price">{formatModelPrice(model)}</span>
            {model.priceNote && <span className="model-option-note">{model.priceNote}</span>}
        </span>
        <span className={`model-connection ${connected ? 'connected' : ''}`}>
            {connected ? 'Connected' : 'Needs key'}
        </span>
    </button>
);

export const ModelPicker = ({
    value,
    connectedProviders,
    onChange,
}: {
    value: TextModelId;
    connectedProviders: ReadonlySet<ProviderId>;
    onChange: (model: TextModelId) => void;
}) => {
    const [open, setOpen] = useState(false);
    const [showAll, setShowAll] = useState(false);
    const rootRef = useRef<HTMLDivElement>(null);
    const selected = getTextModel(value);

    useEffect(() => {
        if (!open) return;
        const onPointerDown = (event: PointerEvent) => {
            if (!rootRef.current?.contains(event.target as Node)) setOpen(false);
        };
        const onKeyDown = (event: KeyboardEvent) => {
            if (event.key === 'Escape') {
                event.preventDefault();
                setOpen(false);
            }
        };
        document.addEventListener('pointerdown', onPointerDown);
        document.addEventListener('keydown', onKeyDown);
        return () => {
            document.removeEventListener('pointerdown', onPointerDown);
            document.removeEventListener('keydown', onKeyDown);
        };
    }, [open]);

    const choose = (model: TextModel) => {
        onChange(model.id);
        setOpen(false);
    };

    return (
        <div className="model-picker" ref={rootRef}>
            <button
                type="button"
                className="model-picker-trigger"
                onClick={() => setOpen((current) => !current)}
                aria-label={`Model: ${selected.label}`}
                aria-expanded={open}
                aria-haspopup="dialog"
            >
                <span className="model-picker-label">{selected.shortLabel}</span>
                <ChevronIcon open={open} />
            </button>

            {open && (
                <div className="model-picker-popover" role="dialog" aria-label="Choose generation model">
                    <div className="model-picker-heading">
                        <div>
                            <strong>Choose model</strong>
                            <span>Keys stay in this browser and requests go directly to the provider.</span>
                        </div>
                        <span className="model-catalog-date">Prices checked {catalogDate}</span>
                    </div>

                    <section className="model-picker-section" aria-labelledby="recommended-models-title">
                        <h3 id="recommended-models-title">Recommended</h3>
                        <div className="model-recommendations">
                            {recommendedModels.map((model) => (
                                <ModelOption
                                    key={model.id}
                                    model={model}
                                    selected={model.id === value}
                                    connected={connectedProviders.has(model.provider)}
                                    onSelect={choose}
                                />
                            ))}
                        </div>
                    </section>

                    <button type="button" className="model-show-all" onClick={() => setShowAll((current) => !current)} aria-expanded={showAll}>
                        {showAll ? 'Hide provider catalog' : 'Show all provider models'}
                        <ChevronIcon open={showAll} />
                    </button>

                    {showAll && (
                        <div className="model-provider-groups">
                            {PROVIDERS.map((provider) => (
                                <section key={provider.id} className="model-provider-group" aria-labelledby={`provider-${provider.id}`}>
                                    <div className="model-provider-heading">
                                        <h3 id={`provider-${provider.id}`}>{provider.label}</h3>
                                        <span>
                                            {connectedProviders.has(provider.id) ? 'Connected' : 'Key required'}
                                            {' · '}
                                            <a href={provider.pricingUrl} target="_blank" rel="noreferrer">Pricing</a>
                                        </span>
                                    </div>
                                    {modelsByProvider(provider.id).map((model) => (
                                        <ModelOption
                                            key={model.id}
                                            model={model}
                                            selected={model.id === value}
                                            connected={connectedProviders.has(model.provider)}
                                            onSelect={choose}
                                        />
                                    ))}
                                </section>
                            ))}
                        </div>
                    )}
                </div>
            )}
        </div>
    );
};

export default ModelPicker;
