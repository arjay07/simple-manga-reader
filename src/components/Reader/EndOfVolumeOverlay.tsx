'use client';

import { useEffect, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { buttonStyles } from '@/components/ui/button-styles';
import { CheckIcon } from '@/components/ui/icons';
import { unitNoun } from '@/lib/unit-label';
import type { SeriesKind } from '@/types';

interface EndOfVolumeOverlayProps {
  seriesId: string;
  kind: SeriesKind;
  direction: 'end' | 'start';
  nextVolumeId?: string;
  nextVolumeTitle?: string;
  prevVolumeId?: string;
  prevVolumeTitle?: string;
  onDismiss: () => void;
}

export default function EndOfVolumeOverlay({
  seriesId,
  kind,
  direction,
  nextVolumeId,
  nextVolumeTitle,
  prevVolumeId,
  prevVolumeTitle,
  onDismiss,
}: EndOfVolumeOverlayProps) {
  const router = useRouter();

  const isEnd = direction === 'end';
  const targetId = isEnd ? nextVolumeId : prevVolumeId;
  const targetTitle = isEnd ? nextVolumeTitle : prevVolumeTitle;
  const noun = unitNoun(kind);
  const nounLower = noun.toLowerCase();

  const handleKeyDown = useCallback(
    (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onDismiss();
      }
    },
    [onDismiss],
  );

  useEffect(() => {
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [handleKeyDown]);

  return (
    <div
      className="absolute inset-0 z-40 flex items-end justify-center pb-32"
      onClick={(e) => {
        e.stopPropagation();
        onDismiss();
      }}
    >
      <div
        role="dialog"
        aria-label={isEnd ? `End of ${nounLower}` : `Start of ${nounLower}`}
        data-animate
        className="mx-4 w-full max-w-sm glass-dense rounded-3xl p-6 text-center text-foreground"
        style={{ animation: 'slideUp 0.3s ease-out' }}
        onClick={(e) => e.stopPropagation()}
      >
        {isEnd && !targetId && (
          <>
            <CheckIcon size={28} className="mx-auto mb-2 text-accent" />
            <h3 className="mb-1 text-xl font-semibold tracking-tight">Series complete</h3>
            <p className="mb-5 text-sm text-muted">You&apos;ve finished the last {nounLower}.</p>
          </>
        )}

        {isEnd && targetId && (
          <>
            <p className="mb-1 text-sm text-muted">Up next</p>
            <h3 className="mb-5 text-xl font-semibold tracking-tight">{targetTitle}</h3>
          </>
        )}

        {!isEnd && targetId && (
          <>
            <p className="mb-1 text-sm text-muted">Previous {nounLower}</p>
            <h3 className="mb-5 text-xl font-semibold tracking-tight">{targetTitle}</h3>
          </>
        )}

        <div className="flex flex-col gap-2">
          {targetId && (
            <button
              onClick={(e) => {
                e.stopPropagation();
                router.push(`/read/${seriesId}/${targetId}`);
              }}
              className={`${buttonStyles.primary} w-full`}
            >
              {isEnd ? 'Keep reading' : `Go to ${targetTitle}`}
            </button>
          )}
          <button
            onClick={(e) => {
              e.stopPropagation();
              router.push(`/library/${seriesId}`);
            }}
            className={`${buttonStyles.secondary} w-full`}
          >
            Back to series
          </button>
        </div>
      </div>
    </div>
  );
}
