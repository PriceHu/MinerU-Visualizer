export type BBox = [number, number, number, number];

export type MinerUFormat = 'content-list-v1' | 'structured-content-v4';

export interface Block {
  bbox: BBox | null;
  type: string;
  page_idx: number;
  source_type?: string;
  [key: string]: unknown;
}

export interface PageInfo {
  page_idx: number;
  blocks: Block[];
  [key: string]: unknown;
}

export interface PDFParsingResult {
  format: MinerUFormat;
  pages: PageInfo[];
  metadata?: Record<string, unknown>;
  extensions?: Record<string, unknown>;
  is_full_document?: boolean;
}
