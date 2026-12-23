import assert from 'node:assert/strict';
import { test } from 'node:test';
import { parseMineruJson } from './mineruJson.ts';

test('parses flat legacy Content List v1 and normalizes its coordinates', () => {
  const result = parseMineruJson([
    {
      type: 'text',
      text: 'Heading',
      text_level: 1,
      bbox: [100, 200, 500, 300],
      page_idx: 2,
    },
    {
      type: 'image',
      img_path: 'images/figure.png',
      bbox: [0, 100, 1000, 900],
      page_idx: 0,
    },
  ]);

  assert.equal(result.format, 'content-list-v1');
  assert.deepEqual(result.pages.map(page => page.page_idx), [0, 2]);
  assert.equal(result.pages[1].blocks[0].type, 'title');
  assert.equal(result.pages[1].blocks[0].source_type, 'text');
  assert.deepEqual(result.pages[1].blocks[0].bbox, [0.1, 0.2, 0.5, 0.3]);
});

test('parses MinerU 4 structured content and accepts missing geometry', () => {
  const result = parseMineruJson({
    pages: [
      {
        page_idx: 0,
        blocks: [
          {
            type: 'paragraph_title',
            content: 'Heading',
            bbox: [0.1, 0.2, 0.5, 0.3],
          },
          {
            type: 'image',
            content: '',
            bbox: null,
          },
          {
            type: 'table',
            content: '<table></table>',
            bbox: [0.2, 0.4, 0.8, 0.7],
            captions: [{ bbox: [0.2, 0.35, 0.8, 0.39], content: 'Table caption' }],
            footnotes: [{ bbox: [0.2, 0.71, 0.8, 0.75], content: 'Table footnote' }],
          },
        ],
      },
    ],
    metadata: { producer: { name: 'mineru', version: '4.0.0' } },
    extensions: {
      docvortex_layout: {
        version: 1,
        pages: [{ page_idx: 0, width_pt: 612, height_pt: 792 }],
      },
    },
    is_full_document: true,
  });

  assert.equal(result.format, 'structured-content-v4');
  assert.equal(result.pages[0].blocks[0].type, 'title');
  assert.deepEqual(result.pages[0].blocks[0].bbox, [0.1, 0.2, 0.5, 0.3]);
  assert.equal(result.pages[0].blocks[1].bbox, null);
  assert.equal(result.pages[0].blocks[3].type, 'caption');
  assert.equal(result.pages[0].blocks[3].parent_type, 'table');
  assert.deepEqual(result.pages[0].blocks[3].bbox, [0.2, 0.35, 0.8, 0.39]);
  assert.equal(result.pages[0].blocks[3].content, 'Table caption');
  assert.equal(result.pages[0].blocks[4].type, 'footnote');
  assert.equal(result.pages[0].blocks[4].content, 'Table footnote');
  assert.equal(result.extensions?.docvortex_layout !== undefined, true);
});

test('rejects MinerU formats outside the supported pair', () => {
  assert.throws(() => parseMineruJson({ pdf_info: [] }), /Supported JSON formats/);
  assert.throws(
    () => parseMineruJson([[{ type: 'text', bbox: [0, 0, 1, 1] }]]),
    /Nested arrays and model output are not supported/,
  );
  assert.throws(
    () => parseMineruJson({ schema: 'docvortex.middle', pages: [] }),
    /including middle_json\.json, is not supported/,
  );
});

test('rejects out-of-range and malformed bounding boxes', () => {
  assert.throws(
    () =>
      parseMineruJson([
        { type: 'text', text: 'Bad', bbox: [0, 0, 1001, 10], page_idx: 0 },
      ]),
    /between 0 and 1000/,
  );
  assert.throws(
    () =>
      parseMineruJson({
        pages: [{ page_idx: 0, blocks: [{ type: 'text', bbox: [0, 0, 2], content: 'Bad' }] }],
      }),
    /four-number bounding box/,
  );
});
