import React, { useEffect, useRef, useState } from 'react';
import { Document, pdfjs } from 'react-pdf';
import type { PDFDocumentProxy } from 'pdfjs-dist';
import pdfWorkerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url';
import { PDFParsingResult, Block, PageInfo } from '../types';
import { PDFPageWrapper } from './PDFPageWrapper';
import { ZoomIn, ZoomOut, Maximize, Loader2 } from 'lucide-react';
import { getAutoFitScale, getFitScale } from '../utils/pdfZoom';

pdfjs.GlobalWorkerOptions.workerSrc = pdfWorkerUrl;

const VIEWER_CONTENT_PADDING = 32;

let sharedPdfOptions: { worker: InstanceType<typeof pdfjs.PDFWorker> } | undefined;

function getSharedPdfOptions() {
  sharedPdfOptions ??= { worker: new pdfjs.PDFWorker() };
  return sharedPdfOptions;
}

interface PDFViewerProps {
  pdfUrl: string;
  parsingResult: PDFParsingResult | null;
  onBlockSelect: (block: Block) => void;
  selectedBlock: Block | null;
  visibleTypes: Set<string>;
}

export const PDFViewer: React.FC<PDFViewerProps> = ({ 
  pdfUrl, 
  parsingResult, 
  onBlockSelect,
  selectedBlock,
  visibleTypes 
}) => {
  const pdfOptions = getSharedPdfOptions();
  const [numPages, setNumPages] = useState<number>(0);
  const [scale, setScale] = useState<number>(1.2);
  const [pageSize, setPageSize] = useState<{ width: number; height: number } | null>(null);
  const viewerContentRef = useRef<HTMLDivElement>(null);
  const currentPdfUrlRef = useRef(pdfUrl);
  currentPdfUrlRef.current = pdfUrl;

  useEffect(() => {
    setNumPages(0);
    setPageSize(null);
  }, [pdfUrl]);

  const getAvailableViewerSize = () => {
    const content = viewerContentRef.current;
    if (!content) return null;

    const width = content.clientWidth - VIEWER_CONTENT_PADDING * 2;
    const height = content.clientHeight - VIEWER_CONTENT_PADDING * 2;
    return width > 0 && height > 0 ? { width, height } : null;
  };

  function onDocumentLoadSuccess(document: PDFDocumentProxy) {
    const sourceUrl = pdfUrl;
    if (currentPdfUrlRef.current !== sourceUrl) return;

    setNumPages(document.numPages);
    void document.getPage(1).then(page => {
      if (currentPdfUrlRef.current !== sourceUrl) return;

      const viewport = page.getViewport({ scale: 1 });
      const loadedPageSize = { width: viewport.width, height: viewport.height };
      setPageSize(loadedPageSize);

      const availableSize = getAvailableViewerSize();
      if (!availableSize) return;

      setScale(currentScale => getAutoFitScale(currentScale, loadedPageSize, availableSize));
    }).catch(error => {
      console.error('Failed to inspect the first page of the PDF.', error);
    });
  }

  const fitToWindow = () => {
    const availableSize = getAvailableViewerSize();
    if (!pageSize || !availableSize) return;
    setScale(getFitScale(pageSize, availableSize));
  }

  const getPageInfo = (pageIndex: number): PageInfo | undefined => {
    if (!parsingResult) return undefined;
    return parsingResult.pages.find(page => page.page_idx === pageIndex);
  };

  return (
    <div className="flex h-full min-h-0 min-w-0 flex-col bg-slate-100">
      {/* Toolbar */}
      <div className="sticky top-0 z-20 flex shrink-0 items-center justify-between border-b border-slate-200 bg-white px-6 py-3 shadow-sm">
        <div className="flex items-center gap-4">
          <span className="text-sm font-semibold text-slate-600">
            {numPages > 0 ? `${numPages} Pages` : 'Loading PDF...'}
          </span>
          {parsingResult && (
             <span className="text-xs bg-green-100 text-green-700 px-2 py-1 rounded-full font-medium">
               {parsingResult.format === 'content-list-v1'
                 ? 'Content List v1'
                 : 'Structured Content v4'}
             </span>
          )}
        </div>
        
        <div className="flex items-center gap-2 bg-slate-100 rounded-lg p-1">
          <button 
            onClick={() => setScale(s => s > 0.5 ? Math.max(0.5, s - 0.1) : Math.max(Number.MIN_VALUE, s * 0.9))}
            className="p-1.5 hover:bg-white rounded-md text-slate-600 transition-colors"
            title="Zoom Out"
            aria-label="Zoom out"
          >
            <ZoomOut size={18} />
          </button>
          <span className="text-xs font-medium w-12 text-center text-slate-600">
            {Math.round(scale * 100)}%
          </span>
          <button 
            onClick={() => setScale(s => Math.min(3.0, s < 0.5 ? s * 1.1 : s + 0.1))}
            className="p-1.5 hover:bg-white rounded-md text-slate-600 transition-colors"
            title="Zoom In"
            aria-label="Zoom in"
          >
            <ZoomIn size={18} />
          </button>
          <div className="w-px h-4 bg-slate-300 mx-1"></div>
          <button 
            onClick={fitToWindow}
            disabled={!pageSize}
            className="p-1.5 hover:bg-white rounded-md text-slate-600 transition-colors disabled:cursor-not-allowed disabled:opacity-40"
            title="Fit to Window"
            aria-label="Fit to window"
          >
            <Maximize size={18} />
          </button>
        </div>
      </div>

      {/* Content Area */}
      <div ref={viewerContentRef} className="min-h-0 min-w-0 flex-1 overflow-auto">
        <div className="flex min-h-full w-max min-w-full justify-center p-8">
          <Document
            file={pdfUrl}
            options={pdfOptions}
            onLoadSuccess={onDocumentLoadSuccess}
            className="flex flex-col items-center gap-8"
            loading={
              <div className="flex flex-col items-center gap-4 mt-20">
                <Loader2 className="animate-spin text-blue-500" size={40} />
                <p className="text-slate-500 font-medium">Processing Document...</p>
              </div>
            }
            error={
              <div className="mt-20 text-red-500 font-medium">
                Failed to load PDF file.
              </div>
            }
          >
            {Array.from(new Array(numPages), (el, index) => {
              const pageNum = index + 1;
              const pageInfo = getPageInfo(index);

              return (
                <PDFPageWrapper
                  key={`page_${pageNum}`}
                  pageNumber={pageNum}
                  pageInfo={pageInfo}
                  scale={scale}
                  onBlockSelect={onBlockSelect}
                  selectedBlock={selectedBlock}
                  visibleTypes={visibleTypes}
                />
              );
            })}
          </Document>
        </div>
      </div>
    </div>
  );
};