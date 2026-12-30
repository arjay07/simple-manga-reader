'use client';

import { useEffect, useRef, useCallback } from 'react';
import type { DocumentSource } from './document-source';

const BUFFER_PAGES = 3;
const RESIZE_DEBOUNCE_MS = 300;

interface VerticalScrollViewProps {
  pdfDocument: DocumentSource;
  totalPages: number;
  /** Page to show. Scrolls there on load and whenever it changes from outside. */
  currentPage: number;
  onPageChange: (page: number) => void;
  snapEnabled?: boolean;
}

export default function VerticalScrollView({
  pdfDocument,
  totalPages,
  currentPage,
  onPageChange,
  snapEnabled = false,
}: VerticalScrollViewProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const canvasRefs = useRef<(HTMLCanvasElement | null)[]>([]);
  const renderedPages = useRef<Set<number>>(new Set());
  const visiblePages = useRef<Set<number>>(new Set());
  const aspectRatio = useRef<number>(1.4); // default until measured
  const targetPage = useRef(currentPage);
  // Last page reported by scrolling; null until the first scroll into place, so
  // the top of the document is never mistaken for the reader's position.
  const reportedPage = useRef<number | null>(null);

  // Apply placeholder dimensions to all canvases based on stored aspect ratio
  const applyPlaceholderSizes = useCallback(() => {
    const container = containerRef.current;
    if (!container) return;

    const width = container.clientWidth;
    const height = Math.round(width * aspectRatio.current);

    for (const canvas of canvasRefs.current) {
      if (canvas && !renderedPages.current.has(Number(canvas.dataset.page))) {
        canvas.width = width;
        canvas.height = height;
        canvas.style.width = `${width}px`;
        canvas.style.height = `${height}px`;
      }
    }
  }, []);

  const scrollToPage = useCallback((pageNum: number) => {
    const container = containerRef.current;
    const canvas = canvasRefs.current[pageNum - 1];
    if (!container || !canvas) return;
    reportedPage.current = pageNum;
    container.scrollTop +=
      canvas.getBoundingClientRect().top - container.getBoundingClientRect().top;
  }, []);

  useEffect(() => {
    targetPage.current = currentPage;
    if (reportedPage.current !== null && reportedPage.current !== currentPage) {
      scrollToPage(currentPage);
    }
  }, [currentPage, scrollToPage]);

  // The current page is the one crossing the middle of the viewport.
  const handleScroll = useCallback(() => {
    const container = containerRef.current;
    if (!container || reportedPage.current === null) return;
    const rect = container.getBoundingClientRect();
    const middle = rect.top + rect.height / 2;
    const index = canvasRefs.current.findIndex(
      (canvas) => canvas && canvas.getBoundingClientRect().bottom > middle,
    );
    if (index >= 0 && index + 1 !== reportedPage.current) {
      reportedPage.current = index + 1;
      onPageChange(index + 1);
    }
  }, [onPageChange]);

  // Measure page 1 aspect ratio and set all placeholder dimensions
  useEffect(() => {
    let cancelled = false;

    async function init() {
      const page = await pdfDocument.getPage(1);
      if (cancelled) return;

      const vp = page.getViewport({ scale: 1 });
      aspectRatio.current = vp.height / vp.width;
      applyPlaceholderSizes();
      scrollToPage(targetPage.current);
    }

    init();
    return () => {
      cancelled = true;
    };
  }, [pdfDocument, totalPages, applyPlaceholderSizes, scrollToPage]);

  // Render a single page onto its canvas
  const renderPage = useCallback(
    async (pageNum: number, canvas: HTMLCanvasElement) => {
      if (renderedPages.current.has(pageNum)) return;
      renderedPages.current.add(pageNum);

      const page = await pdfDocument.getPage(pageNum);
      const container = containerRef.current;
      if (!container) return;

      const dpr = window.devicePixelRatio || 1;
      const containerWidth = container.clientWidth;
      const vp = page.getViewport({ scale: 1 });
      const scale = (containerWidth / vp.width) * dpr;
      const scaledViewport = page.getViewport({ scale });

      canvas.width = scaledViewport.width;
      canvas.height = scaledViewport.height;
      canvas.style.width = `${scaledViewport.width / dpr}px`;
      canvas.style.height = `${scaledViewport.height / dpr}px`;

      try {
        await page.render({ canvas, viewport: scaledViewport }).promise;
      } catch {
        // render cancelled
      }
    },
    [pdfDocument],
  );

  // Clear a rendered page canvas back to placeholder dimensions
  const clearPage = useCallback((pageNum: number, canvas: HTMLCanvasElement) => {
    if (!renderedPages.current.has(pageNum)) return;
    renderedPages.current.delete(pageNum);

    const container = containerRef.current;
    if (!container) return;

    const width = container.clientWidth;
    const height = Math.round(width * aspectRatio.current);

    canvas.width = width;
    canvas.height = height;
    canvas.style.width = `${width}px`;
    canvas.style.height = `${height}px`;
  }, []);

  // IntersectionObserver for lazy rendering
  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    // Compute rootMargin based on buffer: approximate page height × BUFFER_PAGES
    const pageHeight = container.clientWidth * aspectRatio.current;
    const margin = Math.round(pageHeight * BUFFER_PAGES);

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          const pageNum = Number(entry.target.getAttribute('data-page'));
          if (!pageNum) continue;
          const canvas = entry.target as HTMLCanvasElement;

          if (entry.isIntersecting) {
            visiblePages.current.add(pageNum);
            renderPage(pageNum, canvas);
          } else {
            visiblePages.current.delete(pageNum);
            clearPage(pageNum, canvas);
          }
        }
      },
      {
        root: container,
        rootMargin: `${margin}px 0px ${margin}px 0px`,
      },
    );

    const canvases = canvasRefs.current;
    for (const canvas of canvases) {
      if (canvas) observer.observe(canvas);
    }

    return () => observer.disconnect();
  }, [pdfDocument, totalPages, renderPage, clearPage]);

  // Debounced resize: update placeholders and re-render buffered pages only
  useEffect(() => {
    let timer: ReturnType<typeof setTimeout>;

    const onResize = () => {
      clearTimeout(timer);
      timer = setTimeout(() => {
        // Clear all rendered state so pages re-render at new size
        renderedPages.current.clear();
        applyPlaceholderSizes();

        // Re-render only pages currently in the buffer
        for (const pageNum of visiblePages.current) {
          const canvas = canvasRefs.current[pageNum - 1];
          if (canvas) renderPage(pageNum, canvas);
        }
      }, RESIZE_DEBOUNCE_MS);
    };

    window.addEventListener('resize', onResize);
    return () => {
      clearTimeout(timer);
      window.removeEventListener('resize', onResize);
    };
  }, [pdfDocument, totalPages, renderPage, applyPlaceholderSizes]);

  // Touch snap handler
  const handleTouchEnd = useCallback(() => {
    if (!snapEnabled) return;

    const container = containerRef.current;
    if (!container) return;

    const containerRect = container.getBoundingClientRect();
    const viewportCenterY = containerRect.top + container.clientHeight / 2;

    let nearestCanvas: HTMLCanvasElement | null = null;
    let nearestDist = Infinity;

    for (const canvas of canvasRefs.current) {
      if (!canvas) continue;
      const canvasRect = canvas.getBoundingClientRect();
      const canvasCenterY = canvasRect.top + canvas.offsetHeight / 2;
      const dist = Math.abs(canvasCenterY - viewportCenterY);
      if (dist < nearestDist) {
        nearestDist = dist;
        nearestCanvas = canvas;
      }
    }

    if (nearestCanvas) {
      const canvasRect = nearestCanvas.getBoundingClientRect();
      const scrollTarget = container.scrollTop + (canvasRect.top - containerRect.top);
      container.scrollTo({ top: scrollTarget, behavior: 'smooth' });
    }
  }, [snapEnabled]);

  return (
    <div
      ref={containerRef}
      data-reader-surface
      onScroll={handleScroll}
      className="w-full h-full overflow-y-auto overflow-x-hidden"
      onTouchEnd={snapEnabled ? handleTouchEnd : undefined}
    >
      <div className="flex flex-col items-center">
        {Array.from({ length: totalPages }, (_, i) => (
          <canvas
            key={i}
            ref={(el) => {
              canvasRefs.current[i] = el;
            }}
            data-page={i + 1}
            className="w-full max-w-full"
          />
        ))}
      </div>
    </div>
  );
}
