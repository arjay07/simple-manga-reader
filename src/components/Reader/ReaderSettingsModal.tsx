'use client';

import type { ReaderSettings, ReadingDirection, PageMode } from '@/lib/reader-settings';
import { Dialog } from '@/components/ui/Dialog';
import { SwitchRow } from '@/components/ui/Switch';

interface ReaderSettingsModalProps {
  open: boolean;
  onClose: () => void;
  settings: ReaderSettings;
  onSettingsChange: (settings: ReaderSettings) => void;
  isWideViewport: boolean;
  smartPanelZoom: boolean;
  onSmartPanelZoomChange: (value: boolean) => void;
  hasPanelData: boolean;
  focusMode: boolean;
  onFocusModeChange: (value: boolean) => void;
  debugMode: boolean;
  onDebugModeChange: (value: boolean) => void;
}

const DIRECTIONS: { value: ReadingDirection; label: string }[] = [
  { value: 'rtl', label: 'Right to left' },
  { value: 'ltr', label: 'Left to right' },
  { value: 'vertical', label: 'Vertical' },
];

const PAGE_MODES: { value: PageMode; label: string }[] = [
  { value: 'single', label: 'One page' },
  { value: 'spread', label: 'Two pages' },
];

function Segmented<T extends string>({
  label,
  options,
  value,
  onChange,
}: {
  label: string;
  options: { value: T; label: string }[];
  value: T;
  onChange: (value: T) => void;
}) {
  return (
    <div role="group" aria-label={label} className="py-2">
      <p className="mb-2 text-sm font-medium">{label}</p>
      <div className="flex gap-1 rounded-xl bg-background p-1">
        {options.map((option) => (
          <button
            key={option.value}
            type="button"
            aria-pressed={value === option.value}
            onClick={() => onChange(option.value)}
            className={`min-h-10 flex-1 rounded-lg px-2 text-[13px] font-medium transition-colors ${
              value === option.value
                ? 'bg-surface-elevated text-foreground'
                : 'text-muted hover:text-foreground'
            }`}
          >
            {option.label}
          </button>
        ))}
      </div>
    </div>
  );
}

export default function ReaderSettingsModal({
  open,
  onClose,
  settings,
  onSettingsChange,
  isWideViewport,
  smartPanelZoom,
  onSmartPanelZoomChange,
  hasPanelData,
  focusMode,
  onFocusModeChange,
  debugMode,
  onDebugModeChange,
}: ReaderSettingsModalProps) {
  const isVertical = settings.readingDirection === 'vertical';
  const update = (patch: Partial<ReaderSettings>) => onSettingsChange({ ...settings, ...patch });

  return (
    <Dialog open={open} onClose={onClose} title="Reading settings">
      <Segmented
        label="Direction"
        options={DIRECTIONS}
        value={settings.readingDirection}
        onChange={(readingDirection) =>
          update({
            readingDirection,
            ...(readingDirection === 'vertical' && { pageMode: 'single' as const }),
          })
        }
      />

      {!isVertical && isWideViewport && (
        <Segmented
          label="Pages shown"
          options={PAGE_MODES}
          value={settings.pageMode}
          onChange={(pageMode) => update({ pageMode })}
        />
      )}

      {isVertical ? (
        <SwitchRow
          label="Snap to pages"
          checked={settings.verticalSnap}
          onChange={(verticalSnap) => update({ verticalSnap })}
        />
      ) : (
        <>
          <SwitchRow
            label="Tap to turn page"
            description="Tap the left or right edge of the screen."
            checked={settings.tapToTurn}
            onChange={(tapToTurn) => update({ tapToTurn })}
          />
          <SwitchRow
            label="Smart Panel Zoom"
            description={
              smartPanelZoom && !hasPanelData
                ? 'This one has no panel data yet, so pages show in full.'
                : 'Moves through the page one panel at a time.'
            }
            checked={smartPanelZoom}
            onChange={onSmartPanelZoomChange}
          />
          {smartPanelZoom && (
            <div className="ml-1 border-l-2 border-border pl-4">
              <SwitchRow
                label="Tap to advance panel"
                description="Tap anywhere for the next panel. Swipe or use the arrow keys to go back. The tab at the top shows the controls."
                checked={settings.tapToAdvancePanel}
                onChange={(tapToAdvancePanel) => update({ tapToAdvancePanel })}
              />
              <SwitchRow
                label="Focus mode"
                description="Blacks out everything around the current panel."
                checked={focusMode}
                onChange={onFocusModeChange}
              />
              <SwitchRow
                label="Debug mode"
                description="Outlines detected panels with their reading order."
                checked={debugMode}
                onChange={onDebugModeChange}
              />
            </div>
          )}
        </>
      )}
    </Dialog>
  );
}
