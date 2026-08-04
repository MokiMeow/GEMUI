/**
 * Constants barrel export
 */

export * from './themes';
export * from './styleChips';

// Re-export from root constants
export { INITIAL_PLACEHOLDERS } from '../constants';

// Storage keys
export const STORAGE_KEY = 'flash-ui:sessions:v1';
export const API_KEY_STORAGE_KEY = 'flash-ui:api-key';
export const API_KEY_REMEMBER_KEY = 'flash-ui:api-key-remember';
export const PROVIDER_KEY_STORAGE_PREFIX = 'flash-ui:provider-key:';
export const PROVIDER_KEY_REMEMBER_PREFIX = 'flash-ui:provider-key-remember:';
export const TEXT_MODEL_STORAGE_KEY = 'flash-ui:text-model';
export const PRIVACY_CONSENT_KEY = 'flash-ui:privacy-consent';

// Limits
export const MAX_SAVED_SESSIONS = 20;
