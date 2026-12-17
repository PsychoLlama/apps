/**
 * Self-contained settings controls. Each reads and writes its own
 * preference; the host page arranges them and owns the surrounding
 * layout.
 */

export { AppearanceToggle } from './appearance/appearance-toggle';
export { ThemeSettings } from './theme/theme-settings';
export { AppearanceSettings } from './appearance/appearance-settings';
export { MotionSettings } from './motion/motion-settings';
export { LogFilterSettings } from './log-filter/log-filter-settings';
export { LogStorageSettings } from './log-storage/log-storage-settings';
export { SettingsSection, type SettingsSectionProps } from './settings-section';
