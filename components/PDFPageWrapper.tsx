import React, { useState, useMemo } from 'react';
import { Page } from 'react-pdf';
import { BBox, PageInfo, Block } from '../types';
import { getLayerType } from '../utils/colors';
import { OverlayBox } from './OverlayBox';

interface PDFPageWrapperProps {
  pageNumber: number; // 1-based page number for react-pdf
  pageInfo?: PageInfo; // Data from JSON
  scale: number;
  width?: number;
  onBlockSelect: (block: Block) => void;
  selectedBlock?: Block | null;
  visibleTypes: Set<string>;
}

export const PDFPageWrapper: React.FC<PDFPageWrapperProps> = ({ 
  pageNumber, 
  pageInfo, 
  scale, 
  width,
  onBlockSelect,
  selectedBlock,
  visibleTypes
}) => {
  // We store the original PDF dimensions to convert relative coordinates
  const [pageDimensions, setPageDimensions] = useState<{width: number, height: number} | null>(null);

  const allBlocks = useMemo(() => {
    if (!pageInfo) return [];

    return pageInfo.blocks
      .filter((block): block is Block & { bbox: BBox } => block.bbox !== null)
      .sort((a, b) => {
        const widthA = a.bbox[2] - a.bbox[0];
        const heightA = a.bbox[3] - a.bbox[1];
        const widthB = b.bbox[2] - b.bbox[0];
        const heightB = b.bbox[3] - b.bbox[1];
        return widthB * heightB - widthA * heightA;
      });
  }, [pageInfo]);

  const handlePageLoadSuccess = (page: any) => {
    // page.originalWidth/originalHeight are in PDF points (72dpi typically)
    setPageDimensions({ width: page.originalWidth, height: page.originalHeight });
  };

  return (
    <div className="relative mb-8 shadow-md border border-slate-200 bg-white inline-block">
      {/* PDF Layer */}
      <Page 
        pageNumber={pageNumber} 
        scale={scale} 
        width={width}
        renderTextLayer={false}
        renderAnnotationLayer={false}
        onLoadSuccess={handlePageLoadSuccess}
        className="block"
        loading={<div className="h-[800px] w-[600px] bg-slate-100 animate-pulse flex items-center justify-center text-slate-400">Loading Page {pageNumber}...</div>}
      />

      {/* Overlay Layer */}
      {pageInfo && (
        <div className="absolute inset-0 z-10 pointer-events-none">
           <div className="relative w-full h-full pointer-events-auto">
             {allBlocks.map((block, idx) => {
                const effectiveType = getLayerType(block.type);

                if (!visibleTypes.has(effectiveType) && !visibleTypes.has('all')) {
                   return null;
                }

                if (!pageDimensions) return null;

                const bbox: BBox = [
                  block.bbox[0] * pageDimensions.width,
                  block.bbox[1] * pageDimensions.height,
                  block.bbox[2] * pageDimensions.width,
                  block.bbox[3] * pageDimensions.height,
                ];
                const displayBlock = {
                  ...block,
                  bbox,
                };

                return (
                  <OverlayBox
                    key={`${pageInfo.page_idx}-${idx}-${typeof block.index === 'number' ? block.index : idx}`}
                    block={displayBlock}
                    scale={scale}
                    isSelected={selectedBlock === block}
                    onSelect={() => onBlockSelect(block)}
                  />
                );
             })}
           </div>
        </div>
      )}
      
      <div className="absolute -left-10 top-0 text-slate-400 font-bold text-lg">
        {pageNumber}
      </div>
    </div>
  );
};