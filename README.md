# MinerU Visualizer

> **Note:** This project was created using Google AI Studio with the Gemini 3 Pro model.

MinerU Visualizer is a web-based tool designed to visualize layout analysis results on PDF documents. It allows users to overlay bounding boxes from a JSON parser output (specifically formatted for MinerU) onto the original PDF document to inspect detection accuracy and structure.

## Features

- **PDF & JSON Upload**: Upload a PDF file and its corresponding JSON analysis result.
- **Layout Visualization**: Overlays colored bounding boxes for different content types (Text, Title, Table, Image, Formula, etc.).
- **Interactive Inspection**: Click on any bounding box to view detailed information, including coordinates, raw content, and HTML representation (for tables).
- **Layer Control**: Toggle visibility for specific content types to focus on specific elements.
- **Zoom & Navigation**: Standard PDF navigation tools including zoom in/out.

## Getting Started

1. Open the application in your browser.
2. **Upload PDF**: Click on the first upload box to select your source PDF document.
3. **Upload JSON**: Click on the second upload box to select the parsing result JSON file.
   - The tool supports legacy MinerU `content_list.json` v1 and MinerU 4 `structured_content.json`.
4. The PDF will render in the main view with overlays.
5. Use the sidebar to toggle layers or inspect specific blocks.

## JSON Format

The visualizer requires the original PDF and one of these JSON formats.

### Legacy Content List v1

This is a flat array of content blocks. Each block has a zero-based `page_idx`;
v1 bboxes use the 0–1000 coordinate range.

```json
[
  {
    "type": "text",
    "text": "Example paragraph",
    "bbox": [50, 100, 500, 120],
    "page_idx": 0
  }
]
```

### MinerU 4 Structured Content

MinerU 4 `structured_content.json` groups blocks by page. Bboxes are normalized
to the 0–1 range and may be null when geometry is unavailable. PDF page
dimensions are available in `extensions.docvortex_layout`.
Caption and footnote entries with their own bboxes are displayed as separate
overlays in addition to their parent visual block.

```json
{
  "pages": [
    {
      "page_idx": 0,
      "blocks": [
        {
          "type": "text",
          "content": "Example paragraph",
          "bbox": [0.05, 0.1, 0.5, 0.2]
        }
      ]
    }
  ],
  "metadata": {},
  "extensions": {}
}
```

Other MinerU JSON formats, including `pdf_info`, `middle_json.json`, Content List
v2, and model output, are not supported.

## Technologies

- **React**: UI Framework.
- **react-pdf**: For rendering PDF documents.
- **Tailwind CSS**: For styling.
- **Lucide React**: For icons.

## Privacy & Local Processing

This application is designed with privacy in mind. All file processing and visualization happens **locally in your browser**:

- **No Cloud Uploads**: Files you upload (PDF and JSON) never leave your device. They are processed entirely client-side using the browser's FileReader API.
- **Local Rendering**: PDF rendering is handled locally by PDF.js.
- **No External APIs**: The application does not make any API calls to external services for processing your documents.
- **Offline Capable**: Once loaded, the application works offline (except for initial loading of UI libraries from CDN).

The only external resources loaded are standard frontend libraries (Tailwind CSS, fonts, React, and PDF.js worker) which are typical for modern web applications and do not have access to your uploaded files.

## License

MIT
