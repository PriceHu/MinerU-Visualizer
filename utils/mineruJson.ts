import type { BBox, Block, MinerUFormat, PageInfo, PDFParsingResult } from '../types.ts';

type JsonObject = Record<string, unknown>;

const SUPPORTED_FORMATS =
  'Supported JSON formats are legacy MinerU content_list.json v1 (flat block array) and MinerU 4 structured_content.json (pages[].blocks[]).';

const TYPE_ALIASES: Record<string, string> = {
  doc_title: 'title',
  paragraph_title: 'title',
  equation_interline: 'equation',
  interline_equation: 'equation',
  page_header: 'header',
  page_footer: 'footer',
  page_aside_text: 'aside_text',
  ref_text: 'text',
};

const isJsonObject = (value: unknown): value is JsonObject =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

const readPageIndex = (value: unknown, location: string): number => {
  if (typeof value !== 'number' || !Number.isInteger(value) || value < 0) {
    throw new Error(`${location} must be a non-negative integer.`);
  }
  return value;
};

const normalizeBBox = (
  value: unknown,
  coordinateMaximum: number,
  location: string,
): BBox | null => {
  if (value === undefined || value === null) return null;
  if (!Array.isArray(value) || value.length !== 4) {
    throw new Error(`${location} must be null or a four-number bounding box.`);
  }

  const coordinates: number[] = [];
  for (const coordinate of value) {
    if (typeof coordinate !== 'number' || !Number.isFinite(coordinate)) {
      throw new Error(`${location} must contain only finite numbers.`);
    }
    if (coordinate < 0 || coordinate > coordinateMaximum) {
      throw new Error(`${location} coordinates must be between 0 and ${coordinateMaximum}.`);
    }
    coordinates.push(coordinate);
  }

  const [x0, y0, x1, y1] = coordinates;
  if (x1 < x0 || y1 < y0) {
    throw new Error(`${location} must be ordered as [x0, y0, x1, y1].`);
  }
  if (x1 === x0 || y1 === y0) return null;

  return [
    x0 / coordinateMaximum,
    y0 / coordinateMaximum,
    x1 / coordinateMaximum,
    y1 / coordinateMaximum,
  ];
};

const normalizeBlockType = (
  block: JsonObject,
  format: MinerUFormat,
): { type: string; sourceType?: string } => {
  const originalType = block.type;
  if (typeof originalType !== 'string' || originalType.trim() === '') {
    throw new Error('Each content block must have a non-empty string type.');
  }

  let type = originalType.toLowerCase();
  if (
    format === 'content-list-v1' &&
    type === 'text' &&
    typeof block.text_level === 'number' &&
    block.text_level > 0
  ) {
    type = 'title';
  } else if (
    format === 'content-list-v1' &&
    type === 'code' &&
    typeof block.sub_type === 'string' &&
    block.sub_type.toLowerCase() === 'algorithm'
  ) {
    type = 'algorithm';
  } else {
    type = TYPE_ALIASES[type] ?? type;
  }

  return type === originalType
    ? { type }
    : { type, sourceType: originalType };
};

const normalizeBlock = (
  value: unknown,
  format: MinerUFormat,
  pageIndex: number,
  coordinateMaximum: number,
  location: string,
): Block => {
  if (!isJsonObject(value)) {
    throw new Error(`${location} must be a JSON object.`);
  }

  const { type, sourceType } = normalizeBlockType(value, format);
  const normalized: Block = {
    ...value,
    type,
    page_idx: pageIndex,
    bbox: normalizeBBox(value.bbox, coordinateMaximum, `${location}.bbox`),
  };
  if (sourceType) normalized.source_type = sourceType;
  return normalized;
};

const normalizeStructuredBlock = (
  value: unknown,
  pageIndex: number,
  location: string,
): Block[] => {
  if (!isJsonObject(value)) {
    throw new Error(`${location} must be a JSON object.`);
  }

  const parent = normalizeBlock(value, 'structured-content-v4', pageIndex, 1, location);
  const annotations: Block[] = [];

  for (const field of ['captions', 'footnotes'] as const) {
    const items = value[field];
    if (items === undefined) continue;
    if (!Array.isArray(items)) {
      throw new Error(`${location}.${field} must be an array.`);
    }

    items.forEach((item, annotationIndex) => {
      if (!isJsonObject(item)) {
        throw new Error(`${location}.${field}[${annotationIndex}] must be a JSON object.`);
      }
      const bbox = normalizeBBox(
        item.bbox,
        1,
        `${location}.${field}[${annotationIndex}].bbox`,
      );
      if (!bbox) return;
      if (typeof item.content !== 'string') {
        throw new Error(`${location}.${field}[${annotationIndex}].content must be a string.`);
      }

      annotations.push({
        ...item,
        type: field === 'captions' ? 'caption' : 'footnote',
        page_idx: pageIndex,
        bbox,
        parent_type: parent.type,
        parent_index: parent.index,
        annotation_index: annotationIndex,
      });
    });
  }

  return [parent, ...annotations];
};

const parseContentListV1 = (value: unknown[]): PDFParsingResult => {
  const blocksByPage = new Map<number, Block[]>();
  value.forEach((item, itemIndex) => {
    if (!isJsonObject(item)) {
      throw new Error(`content_list[${itemIndex}] must be a JSON object. ${SUPPORTED_FORMATS}`);
    }
    const pageIndex = readPageIndex(item.page_idx, `content_list[${itemIndex}].page_idx`);
    const block = normalizeBlock(
      item,
      'content-list-v1',
      pageIndex,
      1000,
      `content_list[${itemIndex}]`,
    );
    const pageBlocks = blocksByPage.get(pageIndex) ?? [];
    pageBlocks.push(block);
    blocksByPage.set(pageIndex, pageBlocks);
  });

  const pages: PageInfo[] = [...blocksByPage.entries()]
    .sort(([left], [right]) => left - right)
    .map(([page_idx, blocks]) => ({ page_idx, blocks }));

  return { format: 'content-list-v1', pages };
};

const parseStructuredContentV4 = (value: JsonObject): PDFParsingResult => {
  if ('schema' in value || 'schema_version' in value) {
    throw new Error(`Schema-identified JSON, including middle_json.json, is not supported. ${SUPPORTED_FORMATS}`);
  }
  if (!Array.isArray(value.pages)) {
    throw new Error(SUPPORTED_FORMATS);
  }
  if (value.metadata !== undefined && !isJsonObject(value.metadata)) {
    throw new Error('structured_content.json metadata must be a JSON object.');
  }
  if (value.extensions !== undefined && !isJsonObject(value.extensions)) {
    throw new Error('structured_content.json extensions must be a JSON object.');
  }
  if (value.is_full_document !== undefined && typeof value.is_full_document !== 'boolean') {
    throw new Error('structured_content.json is_full_document must be a boolean.');
  }

  const seenPageIndices = new Set<number>();
  const pages = value.pages.map((pageValue, pagePosition): PageInfo => {
    if (!isJsonObject(pageValue)) {
      throw new Error(`pages[${pagePosition}] must be a JSON object.`);
    }
    const pageIndex = readPageIndex(pageValue.page_idx, `pages[${pagePosition}].page_idx`);
    if (seenPageIndices.has(pageIndex)) {
      throw new Error(`structured_content.json contains duplicate page_idx ${pageIndex}.`);
    }
    seenPageIndices.add(pageIndex);
    if (!Array.isArray(pageValue.blocks)) {
      throw new Error(`pages[${pagePosition}].blocks must be an array.`);
    }

    return {
      ...pageValue,
      page_idx: pageIndex,
      blocks: pageValue.blocks.flatMap((block, blockIndex) =>
        normalizeStructuredBlock(
          block,
          pageIndex,
          `pages[${pagePosition}].blocks[${blockIndex}]`,
        ),
      ),
    };
  });

  const result: PDFParsingResult = { format: 'structured-content-v4', pages };
  if (isJsonObject(value.metadata)) result.metadata = value.metadata;
  if (isJsonObject(value.extensions)) result.extensions = value.extensions;
  if (typeof value.is_full_document === 'boolean') {
    result.is_full_document = value.is_full_document;
  }
  return result;
};

export const parseMineruJson = (value: unknown): PDFParsingResult => {
  if (Array.isArray(value)) {
    if (value.length === 0) return parseContentListV1(value);
    if (
      value.every(
        item =>
          isJsonObject(item) &&
          typeof item.type === 'string' &&
          typeof item.page_idx === 'number',
      )
    ) {
      return parseContentListV1(value);
    }
    throw new Error(`Expected a flat content_list v1 array. Nested arrays and model output are not supported. ${SUPPORTED_FORMATS}`);
  }

  if (isJsonObject(value) && Array.isArray(value.pages)) {
    return parseStructuredContentV4(value);
  }

  throw new Error(SUPPORTED_FORMATS);
};
