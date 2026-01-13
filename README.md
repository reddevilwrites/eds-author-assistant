# EDS Author Assistant

An Agentic AEM Edge Delivery Services (EDS) authoring assistant that turns UI screenshots or text descriptions into production-ready EDS Authoring Tables (HTML). It uses a Builder agent to generate HTML and a Critic agent to validate it against strict block rules.

## Features
- Screenshot or text prompt to EDS authoring table HTML
- RAG-based "Golden Example" retrieval
- Strict validation with block rules (no divs inside cells, row/column constraints)
- Production-ready API with CORS controls, rate limiting, timeouts, and request tracing

## Architecture (high level)
- Builder: selects a block and generates EDS table HTML using block schemas.
- Critic: validates structure and compliance with block schema rules.
- RAG: uses a local knowledge base of image + HTML pairs.

## Project layout
```
eds-author-assistant/
├── config/blocks.json          # Block definitions and variants
├── knowledge-base/             # Reference screenshots + HTML
│   ├── images/
│   └── code/
├── indexer.js                  # Builds vector-store.json from knowledge-base
├── vector-store.json           # RAG index (generated)
├── server.js                   # API server
├── .env.example                # Environment variable template
└── package.json
```

## Requirements
- Node.js 18+ (or 20+ recommended)
- A Groq/OpenAI compatible API key (set in `GROQ_API_KEY`)

## Setup
1. Install dependencies:
   ```
   npm install
   ```
2. Create an env file:
   - Copy `.env.example` to `.env.local` or `.env.prod`
3. Build the knowledge base (optional but recommended):
   ```
   node indexer.js
   ```

## Running (dotenv-cli)
Install dotenv-cli:
```
npm install --save-dev dotenv-cli
```

Run with a specific env file:
```
npx dotenv -e .env.local node server.js
npx dotenv -e .env.prod node server.js
```

## API
Base URL: `http://localhost:4000`

### POST /generate
Body:
```json
{
  "prompt": "Generate a carousel with image and title",
  "image": "data:image/png;base64,...." 
}
```

Notes:
- Omit `image` if you are only sending text.
- If `ALLOW_REMOTE_IMAGE_URLS=true`, `image` can be an HTTPS URL.

Response (success):
```json
{ "html": "<table>...</table>" }
```

Response (error):
```json
{ "error": "Generation Rejected. Reason: ..." }
```

### GET /health
Returns:
```json
{ "status": "ok" }
```

### GET /ready
Returns status based on config and data availability:
```json
{
  "status": "ready",
  "knowledgeBaseLoaded": true,
  "blocksLoaded": 5
}
```

## Environment variables
See `.env.example` for all options. Key values:
- `GROQ_API_KEY` (required)
- `APP_API_KEY` (required in production if auth is enabled)
- `CORS_ORIGINS` (comma-separated list, supports `*.aem.page`)
- `REQUIRE_AUTH` (true/false; defaults to true in production)
- `RATE_LIMIT_MAX`, `RATE_LIMIT_WINDOW_MS`
- `OPENAI_TIMEOUT_MS`
- `ALLOW_REMOTE_IMAGE_URLS`, `IMAGE_URL_ALLOWLIST`

## Auth
In production, set `APP_API_KEY` and send:
- `X-API-Key: <your key>` or
- `Authorization: Bearer <your key>`

## CORS
Set `CORS_ORIGINS` to the allowed origins, for example:
```
CORS_ORIGINS=http://localhost:4000,https://main--aemcds--reddevilwrites.aem.page
```

## Telemetry
Logs are JSON with a correlation ID:
```
{"level":"info","msg":"request_start","ts":"...","reqId":"...","type":"visual"}
```
Clients can provide `X-Request-Id`; otherwise the server generates one.

## Troubleshooting
- CORS error: ensure the browser origin is in `CORS_ORIGINS`.
- "Image must be a string": omit the `image` field when no image is provided.
- "Block does not exist": add the block to `config/blocks.json` or adjust the prompt.

## Security notes
- Do not commit real API keys into `.env.example`.
- Do not expose `APP_API_KEY` in browser code. Use a server-side proxy (e.g., Adobe I/O Runtime).
