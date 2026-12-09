# Scholarship Lens

An AI-powered tool for understanding scholarship announcements in PDF
format.

Upload a scholarship PDF to get a clear overview of its requirements,
deadlines, benefits, and application process. You can also ask questions
about the document and check the page references behind each answer.

Built for the **FRONTIER//26 SHIP Buildathon**.

## Features

-   Upload scholarship PDFs using drag and drop or the file picker.
-   Extract key information, including eligibility, academic
    requirements, required documents, deadlines, benefits, and
    application steps.
-   View page references and source excerpts for extracted information.
-   Ask questions about the uploaded document.
-   Get answers with citations to the relevant PDF pages.
-   Restore the current analysis and chat after refreshing the same
    browser tab.
-   Switch between light and dark themes.

When information cannot be found in the document, Scholarship Lens
reports that it is not specified instead of guessing.

## How It Works

1.  Upload a PDF.
2.  The server extracts text from each page.
3.  The extracted text is sent to Google Gemini for analysis.
4.  The response is validated and organized into sections.
5.  Each result is linked to its source page.
6.  Ask follow-up questions using the document chat.

The chat feature searches the extracted text using keyword matching and
text similarity. It also checks document coverage so information on
later pages is less likely to be missed.

## Tech Stack

  Technology        Purpose
  ----------------- ----------------------------------
  Next.js 15        Framework and API routes
  React 19          User interface
  TypeScript        Application code
  Tailwind CSS      Styling
  Radix UI          UI components
  Google Gemini     Document analysis and chat
  `@google/genai`   Gemini SDK
  `unpdf`           PDF text extraction
  Zod               Data validation
  Vercel            Hosting and serverless functions

The application uses Next.js route handlers on Vercel. It does not
require a separate backend server, database, or file storage service.

## Getting Started

### Requirements

-   Node.js 20 or newer
-   npm
-   A Google Gemini API key

### Installation

Clone the repository and install dependencies:

``` bash
git clone https://github.com/RenzMc/ScholarShipLens.git
cd ScholarShipLens
npm install
```

Create your local environment file:

``` bash
cp .env.example .env.local
```

Add your Gemini API key to `.env.local`:

``` env
GEMINI_API_KEY=your_api_key_here
GEMINI_MODEL=gemini-3.5-flash
```

Get an API key from [Google AI
Studio](https://aistudio.google.com/apikey).

Start the development server:

``` bash
npm run dev
```

Open <http://localhost:3000>.

### Available Scripts

  Command               Description
  --------------------- ------------------------------
  `npm run dev`         Start the development server
  `npm run build`       Build the application
  `npm run start`       Start the production server
  `npm run lint`        Run ESLint
  `npm run typecheck`   Check TypeScript types

## Environment Variables

  Variable           Required   Description
  ------------------ ---------- ------------------------
  `GEMINI_API_KEY`   Yes        Google Gemini API key.
  `GEMINI_MODEL`     No         Gemini model ID.

The API key is used by server-side code only. Do not expose it with a
`NEXT_PUBLIC_` variable.

## API Endpoints

### `POST /api/analyze`

Accepts a PDF file through `multipart/form-data`.

Returns the extracted page text and structured scholarship analysis.

### `POST /api/chat`

Accepts a question, the extracted document pages, and chat history.

Returns an answer with page citations and retrieval information.

### `GET /api/health`

Returns the application status, Gemini configuration status, and
configured limits.

## Deployment

Scholarship Lens can be deployed to Vercel.

1.  Push the repository to GitHub.
2.  Import the repository at [vercel.com/new](https://vercel.com/new).
3.  Add `GEMINI_API_KEY` in the project's environment variables.
4.  Optionally add `GEMINI_MODEL`.
5.  Deploy.

Vercel detects Next.js automatically. The API routes use the Node.js
runtime because PDF extraction depends on Node.js APIs.

After deployment, check the health endpoint:

``` text
https://your-domain.vercel.app/api/health
```

## Project Structure

``` text
scholarship-lens/
├── app/
│   ├── api/
│   │   ├── analyze/
│   │   │   └── route.ts
│   │   ├── chat/
│   │   │   └── route.ts
│   │   └── health/
│   │       └── route.ts
│   ├── analyze/
│   ├── layout.tsx
│   └── page.tsx
├── components/
│   ├── analyze/
│   ├── landing/
│   └── ui/
├── lib/
│   ├── api-client.ts
│   ├── errors.ts
│   ├── gemini.ts
│   ├── normalize.ts
│   ├── pdf.ts
│   ├── prompts.ts
│   ├── rate-limit.ts
│   ├── retrieval.ts
│   ├── session.ts
│   ├── types.ts
│   └── utils.ts
├── public/
├── .env.example
├── next.config.ts
└── package.json
```

## Privacy

-   Uploaded PDFs are processed in memory and are not saved on the
    server.
-   Extracted text and chat history are stored in the browser's
    `sessionStorage` for the current tab.
-   The session data is not kept after the tab is closed.
-   The Gemini API key stays on the server.
-   Document text is sent to Google's Gemini API for analysis and chat
    responses.

## Limits and Known Issues

-   Scanned PDFs are not supported because OCR is not included.
-   Maximum PDF size: 4 MB.
-   Maximum document length: 80 pages.
-   Maximum extracted text: 180,000 characters.
-   Longer documents may be truncated.
-   Rate limiting is stored in memory and is applied per serverless
    instance.
-   There are no user accounts or permanent analysis history.
-   Analysis and chat depend on Gemini API availability.

## License

This project is licensed under the [MIT License](LICENSE).
