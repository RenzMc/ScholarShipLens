Scholarship Lens

Scholarship Lens is a web app that helps students understand scholarship announcements in PDF format.

Upload a scholarship PDF, and the app will extract important information such as eligibility, academic requirements, required documents, deadlines, benefits, and application steps.

You can also ask questions about the PDF and get answers with references to the original pages.

Built for the FRONTIER//26 SHIP Buildathon.

Features

- PDF Upload – Upload a scholarship PDF using drag and drop or the file picker.
- Scholarship Analysis – Get a summary of the important information in the document.
- Page References – Each extracted detail includes the page it came from, so you can check the original information.
- Ask Questions – Ask follow-up questions about the scholarship document.
- Source Quotes – View the original text used to support an answer.
- Session History – Your current analysis and chat are restored when you refresh the page in the same tab.
- Dark Mode – Switch between light and dark themes.

Information Extracted

Scholarship Lens looks for the following information:

Category| Description
Scholarship Name| Name of the scholarship
Provider| Organization providing the scholarship
Overview| General information about the program
Eligibility| Who can apply
Academic Requirements| GPA, grades, majors, and other requirements
Required Documents| Documents applicants need to prepare
Deadline| Application deadline
Benefits| Tuition fees, funding, and other benefits
Application Steps| How to apply
Important Notes| Additional rules and restrictions

The app only uses information found in the PDF. When something is missing, it will show "Not specified in the document" instead of making up an answer.

How It Works

1. Upload a scholarship PDF.
2. The server extracts the text from each page.
3. The extracted text is sent to Google Gemini for analysis.
4. The response is checked and organized into sections.
5. Each result includes a page reference.
6. You can ask questions about the document through the chat feature.

For chat, the app searches the extracted document text to find relevant information. It uses a combination of keyword matching and text similarity, then sends the relevant content to Gemini.

If the first search does not find enough information, the app can check a condensed version of the full document before answering.

Tech Stack

Technology| Purpose
Next.js 15| Web framework and API routes
React 19| User interface
TypeScript| Application logic
Tailwind CSS| Styling
Radix UI| UI components
Google Gemini| PDF analysis and chat
"@google/genai"| Gemini API integration
"unpdf"| Extracting PDF text
Zod| Data validation
Vercel| Hosting and serverless functions

The project does not require a database or a separate backend server. PDF processing and AI requests are handled through Next.js API routes.

Getting Started

Requirements

- Node.js 20 or newer
- npm
- Google Gemini API key

Installation

Clone the repository:

git clone https://github.com/RenzMc/ScholarShipLens.git
cd ScholarShipLens

Install dependencies:

npm install

Create your environment file:

cp .env.example .env.local

Add your Gemini API key to ".env.local":

GEMINI_API_KEY=your_api_key_here
GEMINI_MODEL=gemini-3.5-flash

Start the development server:

npm run dev

Open "http://localhost:3000" (http://localhost:3000).

Available Commands

Command| Description
"npm run dev"| Start the development server
"npm run build"| Build the application
"npm run start"| Start the production server
"npm run lint"| Run ESLint
"npm run typecheck"| Check TypeScript types

Environment Variables

Variable| Required| Description
"GEMINI_API_KEY"| Yes| Google Gemini API key
"GEMINI_MODEL"| No| Gemini model to use

You can get an API key from "Google AI Studio" (https://aistudio.google.com/apikey).

The API key must stay on the server. Do not use the "NEXT_PUBLIC_" prefix.

API Endpoints

"POST /api/analyze"

Accepts a PDF file through "multipart/form-data".

Returns the extracted document information, analysis results, and page text.

"POST /api/chat"

Accepts a question, extracted PDF pages, and chat history.

Returns an answer with page citations and information about the pages used.

"GET /api/health"

Checks the application status and Gemini API configuration.

Deploying to Vercel

1. Push the project to GitHub.
2. Open "Vercel" (https://vercel.com/new).
3. Import the "RenzMc/ScholarShipLens" repository.
4. Add "GEMINI_API_KEY" in the environment variables.
5. Add "GEMINI_MODEL" if you want to use a specific model.
6. Deploy the project.

Vercel will detect Next.js automatically.

Both API routes use the Node.js runtime because PDF processing requires Node.js APIs.

After deployment, you can check the API configuration at:

https://your-domain.vercel.app/api/health

Project Structure

scholarship-lens/
├── app/
│   ├── api/
│   │   ├── analyze/
│   │   ├── chat/
│   │   └── health/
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
├── package.json
└── next.config.ts

Privacy

- Uploaded PDFs are processed in memory and are not stored on the server.
- Extracted text and chat history are kept in the browser's "sessionStorage".
- Session data is cleared when the tab is closed.
- The Gemini API key is only used on the server.
- PDF text is sent to Google's Gemini API to generate the analysis and chat responses.

Current Limitations

- Scanned PDFs are not supported because the app does not use OCR.
- The maximum PDF size is 4 MB.
- Documents can contain up to 80 pages.
- The app can process up to 180,000 extracted characters.
- Very long documents may be truncated.
- Rate limiting is stored in memory, so limits can vary between Vercel instances.
- There is no account system or permanent analysis history.
- AI responses depend on the availability of the Gemini API.

License

This project is licensed under the MIT License.
