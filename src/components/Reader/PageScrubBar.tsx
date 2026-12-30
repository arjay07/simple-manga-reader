'use client';

import { useRef, useState, useCallback, useEffect } from 'react';
import type { DocumentSource } from './document-source';

interface PageScrubBarProps {
  currentPage: number;
  totalPages: number;
  pdfDocument: DocumentSource | null;
  onPageChange: (page: number) => void;
  direction: 'ltr' | 'rtl';
}

export default function PageScrubBar({
  currentPage,
  totalPages,
  pdfDocument,
  onPageChange,
  direction,
}: PageScrubBarProps) {
  const isRtl = direction === 'rtl';
  const barRef = useRef<HTMLDivElement>(null);
  const thumbnailCacheRef = useRef<Map<number, string>>(new Map());
  const [isDragging, setIsDragging] = useState(false);
  const [hoverPage, setHoverPage] = useState<number | null>(null);
  const [hoverX, setHoverX] = useState(0);
  const [thumbnailSrc, setThumbnailSrc] = useState<string | null>(null);
  const [thumbnailLoading, setThumbnailLoading] = useState(false);
  const renderingPageRef = useRef<number | null>(null);

  // During drag/hover, show the scrubbed position; otherwise show the actual page
  const displayPage = isDragging && hoverPage !== null ? hoverPage : currentPage;
  const progress = totalPages > 1 ? (displayPage - 1) / (totalPages - 1) : 0;

  const pageFromX = useCallback(
    (clientX: number) => {
      const bar = barRef.current;
      if (!bar || totalPages < 1) return 1;
      const rect = bar.getBoundingClientRect();
      let ratio = Math.max(0, Math.min(1, (clientX - rect.left) / rect.width));
      if (isRtl) ratio = 1 - ratio;
      return Math.max(1, Math.min(totalPages, Math.round(ratio * (totalPages - 1)) + 1));
    },
    [totalPages, isRtl],
  );

  // Convert a pointer's clientX into a position relative to the bar, captured
  // at event time so the tooltip never reads the ref during render.
  const relativeX = useCallback((clientX: number) => {
    const bar = barRef.current;
    if (!bar) return 0;
    const { left, width } = bar.getBoundingClientRect();
    // Keep the 120px-wide preview inside the bar at either end.
    return Math.min(Math.max(clientX - left, 60), width - 60);
  }, []);

  // Render thumbnail for a given page
  const renderThumbnail = useCallback(
    async (pageNum: number) => {
      if (!pdfDocument) return;

      const cached = thumbnailCacheRef.current.get(pageNum);
      if (cached) {
        setThumbnailSrc(cached);
        setThumbnailLoading(false);
        return;
      }

      renderingPageRef.current = pageNum;
      setThumbnailLoading(true);

      try {
        const page = await pdfDocument.getPage(pageNum);
        if (renderingPageRef.current !== pageNum) return;

        const viewport = page.getViewport({ scale: 1 });
        const targetWidth = 150;
        const scale = targetWidth / viewport.width;
        const scaledViewport = page.getViewport({ scale });

        const canvas = document.createElement('canvas');
        canvas.width = scaledViewport.width;
        canvas.height = scaledViewport.height;

        await page.render({ canvas, viewport: scaledViewport }).promise;
        if (renderingPageRef.current !== pageNum) return;

        const dataUrl = canvas.toDataURL();
        thumbnailCacheRef.current.set(pageNum, dataUrl);
        setThumbnailSrc(dataUrl);
        setThumbnailLoading(false);
      } catch {
        // render cancelled or failed
        if (renderingPageRef.current === pageNum) {
          setThumbnailLoading(false);
        }
      }
    },
    [pdfDocument],
  );

  // Update thumbnail when hover page changes; reset on hover-end via cleanup
  useEffect(() => {
    if (hoverPage === null) return;
    renderThumbnail(hoverPage);
    return () => {
      setThumbnailSrc(null);
      setThumbnailLoading(false);
      renderingPageRef.current = null;
    };
  }, [hoverPage, renderThumbnail]);

  // Mouse hover (no click)
  const handleMouseMove = useCallback(
    (e: React.MouseEvent) => {
      if (isDragging) return;
      const page = pageFromX(e.clientX);
      setHoverPage(page);
      setHoverX(relativeX(e.clientX));
    },
    [isDragging, pageFromX, relativeX],
  );

  const handleMouseLeave = useCallback(() => {
    if (!isDragging) {
      setHoverPage(null);
    }
  }, [isDragging]);

  // Click to jump
  const handleClick = useCallback(
    (e: React.MouseEvent) => {
      if (isDragging) return;
      e.stopPropagation();
      const page = pageFromX(e.clientX);
      onPageChange(page);
    },
    [isDragging, pageFromX, onPageChange],
  );

  // Mouse drag
  const handleMouseDown = useCallback(
    (e: React.MouseEvent) => {
      e.preventDefault();
      e.stopPropagation();
      setIsDragging(true);
      const page = pageFromX(e.clientX);
      setHoverPage(page);
      setHoverX(relativeX(e.clientX));
    },
    [pageFromX, relativeX],
  );

  useEffect(() => {
    if (!isDragging) return;

    const handleMove = (e: MouseEvent) => {
      const page = pageFromX(e.clientX);
      setHoverPage(page);
      setHoverX(relativeX(e.clientX));
    };

    const handleUp = (e: MouseEvent) => {
      const page = pageFromX(e.clientX);
      setIsDragging(false);
      setHoverPage(null);
      onPageChange(page);
    };

    document.addEventListener('mousemove', handleMove);
    document.addEventListener('mouseup', handleUp);
    return () => {
      document.removeEventListener('mousemove', handleMove);
      document.removeEventListener('mouseup', handleUp);
    };
  }, [isDragging, pageFromX, onPageChange, relativeX]);

  // Touch drag
  const handleTouchStart = useCallback(
    (e: React.TouchEvent) => {
      e.preventDefault();
      e.stopPropagation();
      setIsDragging(true);
      const touch = e.touches[0];
      const page = pageFromX(touch.clientX);
      setHoverPage(page);
      setHoverX(relativeX(touch.clientX));
    },
    [pageFromX, relativeX],
  );

  const handleTouchMove = useCallback(
    (e: React.TouchEvent) => {
      e.preventDefault();
      e.stopPropagation();
      const touch = e.touches[0];
      const page = pageFromX(touch.clientX);
      setHoverPage(page);
      setHoverX(relativeX(touch.clientX));
    },
    [pageFromX, relativeX],
  );

  const handleTouchEnd = useCallback(
    (e: React.TouchEvent) => {
      e.preventDefault();
      e.stopPropagation();
      const touch = e.changedTouches[0];
      const page = pageFromX(touch.clientX);
      setIsDragging(false);
      setHoverPage(null);
      onPageChange(page);
    },
    [pageFromX, onPageChange],
  );

  // hoverX is already stored relative to the bar (captured at event time)
  const tooltipLeft = hoverX;

  return (
    <div
      ref={barRef}
      className="relative mx-5 flex h-9 cursor-pointer items-end"
      style={{ touchAction: 'none' }}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      onClick={handleClick}
      onMouseDown={handleMouseDown}
      onTouchStart={handleTouchStart}
      onTouchMove={handleTouchMove}
      onTouchEnd={handleTouchEnd}
    >
      {/* Thumbnail tooltip */}
      {hoverPage !== null && (
        <div
          className="absolute bottom-full mb-2 flex flex-col items-center pointer-events-none"
          style={{
            left: `${tooltipLeft}px`,
            transform: 'translateX(-50%)',
          }}
        >
          <div className="rounded-lg overflow-hidden shadow-lg border border-border bg-surface">
            {thumbnailLoading || !thumbnailSrc ? (
              <div className="w-[120px] h-[170px] bg-white/10 animate-pulse" />
            ) : (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={thumbnailSrc} alt={`Page ${hoverPage}`} className="w-[120px] h-auto" />
            )}
          </div>
          <span className="mt-1 px-2 py-0.5 rounded bg-surface text-xs font-medium tabular-nums whitespace-nowrap">
            Page {hoverPage}
          </span>
        </div>
      )}

      {/* Track. The handle stays visible because touch screens have no hover. */}
      <div className="relative mb-1.5 h-1.5 w-full rounded-full bg-white/20">
        <div
          className={`absolute top-0 h-full rounded-full bg-accent ${isRtl ? 'right-0' : 'left-0'}`}
          style={{ width: `${progress * 100}%` }}
        />
        <div
          className="absolute top-1/2 h-4 w-4 rounded-full bg-white shadow-md"
          style={{
            [isRtl ? 'right' : 'left']: `${progress * 100}%`,
            transform: `translate(${isRtl ? '50%' : '-50%'}, -50%)`,
          }}
        />
      </div>
    </div>
  );
}
