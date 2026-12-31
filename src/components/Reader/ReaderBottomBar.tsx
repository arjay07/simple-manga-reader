'use client';

import { useState, useCallback } from 'react';
import type { DocumentSource } from './document-source';
import { ChevronUpIcon } from '@/components/ui/icons';
import PageScrubBar from './PageScrubBar';
import PageSelectorDropdown from './PageSelectorDropdown';

interface ReaderBottomBarProps {
  visible: boolean;
  currentPage: number;
  totalPages: number;
  spreadMode: boolean;
  pdfDocument: DocumentSource | null;
  onPageChange: (page: number) => void;
  isVertical: boolean;
  direction: 'ltr' | 'rtl';
}

export default function ReaderBottomBar({
  visible,
  currentPage,
  totalPages,
  spreadMode,
  pdfDocument,
  onPageChange,
  isVertical,
  direction,
}: ReaderBottomBarProps) {
  const isRtl = direction === 'rtl';
  const [dropdownOpen, setDropdownOpen] = useState(false);

  const pageText =
    spreadMode && currentPage + 1 <= totalPages
      ? `Pages ${currentPage}–${currentPage + 1} of ${totalPages}`
      : `Page ${currentPage} of ${totalPages}`;

  const progress = totalPages > 1 ? (currentPage - 1) / (totalPages - 1) : 0;

  const toggleDropdown = useCallback((e: React.MouseEvent) => {
    e.stopPropagation();
    setDropdownOpen((v) => !v);
  }, []);

  return (
    <>
      {/* Thin persistent progress line - always visible in paginated mode */}
      {!isVertical && (
        <div
          className={`absolute bottom-0 left-0 right-0 z-20 h-[2px] transition-opacity duration-300 ${
            visible ? 'opacity-0' : 'opacity-100'
          }`}
        >
          <div
            className={`h-full bg-accent transition-[width] duration-200 ${isRtl ? 'ml-auto' : ''}`}
            style={{ width: `${progress * 100}%` }}
          />
        </div>
      )}

      {/* Full bottom bar */}
      <div
        inert={!visible}
        className={`glass-dense absolute inset-x-3 bottom-3 z-30 mx-auto max-w-2xl rounded-3xl text-foreground transition duration-300 ease-out ${
          visible ? 'translate-y-0 opacity-100' : 'translate-y-[calc(100%+1rem)] opacity-0'
        }`}
        onClick={(e) => e.stopPropagation()}
      >
        {!isVertical && (
          <PageScrubBar
            currentPage={currentPage}
            totalPages={totalPages}
            pdfDocument={pdfDocument}
            onPageChange={onPageChange}
            direction={direction}
          />
        )}

        <div className="relative flex items-center justify-center pb-1.5">
          <button
            onClick={toggleDropdown}
            aria-expanded={dropdownOpen}
            aria-label={`${pageText}. Choose a page`}
            className="flex min-h-11 items-center gap-1.5 rounded-lg px-4 text-sm font-medium tabular-nums transition-colors hover:bg-white/10"
          >
            {pageText}
            <ChevronUpIcon size={16} className="text-muted" />
          </button>

          <PageSelectorDropdown
            open={dropdownOpen}
            onClose={() => setDropdownOpen(false)}
            currentPage={currentPage}
            totalPages={totalPages}
            onPageChange={onPageChange}
          />
        </div>
      </div>
    </>
  );
}
