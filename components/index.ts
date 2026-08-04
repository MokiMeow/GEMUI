/**
 * Components barrel export
 */

// Existing components
export { default as ArtifactCard } from './ArtifactCard';
export { default as DottedGlowBackground } from './DottedGlowBackground';
export { default as SideDrawer } from './SideDrawer';

// New components
export { Header } from './Header';
export { ActionMenu } from './ActionMenu';
export { StyleChipsPanel } from './StyleChipsPanel';
export { ThemeDropdown } from './ThemeDropdown';
export { Toast } from './Toast';
export { EmptyState } from './EmptyState';
export { CreditsFooter } from './CreditsFooter';
export { VisualSidebar } from './VisualSidebar';
export { default as ImageGeneratorPanel } from './ImageGeneratorPanel';
export { default as ModelPicker } from './ModelPicker';
export { PromptHistory } from './PromptHistory';
export { InputOptionsMenu } from './InputOptionsMenu';
export { AttachmentTray } from './AttachmentTray';
export { ViewportSelector } from './ViewportSelector';
export { ExportSheet } from './ExportSheet';
export { ProjectMemoryPanel } from './ProjectMemoryPanel';
export type { ExperimentalExportId } from './ExportSheet';

// Modals
export { ApiKeyModal, ErrorModal, KeyboardShortcutsModal, PrivacyModal, Dialog, ConfirmDialog } from './modals';

// Icons
export * from './Icons';
