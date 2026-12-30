'use client';

import { useEffect, useRef, type ReactNode, type SyntheticEvent } from 'react';
import { CloseIcon } from './icons';

const stop = (e: SyntheticEvent) => e.stopPropagation();

interface DialogProps {
  open: boolean;
  onClose: () => void;
  title: string;
  children: ReactNode;
  footer?: ReactNode;
  /** Tailwind max-width applied from the `sm` breakpoint up. */
  width?: string;
}

/**
 * Bottom sheet on phones, centred dialog from `sm` up. Built on the native
 * modal <dialog>, which supplies the focus trap, Escape and inert background.
 * The body scrolls, so a short window never hides controls.
 */
export function Dialog({
  open,
  onClose,
  title,
  children,
  footer,
  width = 'sm:max-w-md',
}: DialogProps) {
  const ref = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    if (!open) return;
    ref.current?.showModal();
  }, [open]);

  if (!open) return null;

  return (
    <dialog
      ref={ref}
      aria-label={title}
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      // React events bubble to React ancestors, and the reader treats touches,
      // clicks and arrow keys as page turns.
      onClick={(e) => {
        e.stopPropagation();
        if (e.target === e.currentTarget) onClose();
      }}
      onKeyDown={(e) => {
        e.stopPropagation();
        e.nativeEvent.stopPropagation();
      }}
      onTouchStart={stop}
      onTouchMove={stop}
      onTouchEnd={stop}
      style={{ animation: 'slideUp 0.2s ease-out' }}
      className={`mx-auto mb-0 mt-auto w-full max-w-none touch-auto overflow-hidden rounded-t-2xl bg-surface p-0 text-foreground shadow-2xl backdrop:bg-black/60 sm:my-auto sm:rounded-2xl ${width}`}
    >
      <div className="flex max-h-[85dvh] flex-col">
        <div className="flex shrink-0 items-center justify-between gap-4 pb-2 pl-5 pr-3 pt-3">
          <h2 className="text-base font-semibold">{title}</h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="flex h-10 w-10 items-center justify-center rounded-full text-muted transition-colors hover:bg-surface-elevated hover:text-foreground"
          >
            <CloseIcon />
          </button>
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-5 pb-5">
          {children}
        </div>
        {footer && (
          <div className="flex shrink-0 justify-end gap-2 border-t border-border px-5 py-3">
            {footer}
          </div>
        )}
      </div>
    </dialog>
  );
}
