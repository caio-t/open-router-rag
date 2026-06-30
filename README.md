# CampaignOS Agent

An AI-powered campaign management agent built with **OpenRouter**, **RAG (Retrieval-Augmented Generation)**, and **tool use**. It features a chat interface where users can create, manage, and launch marketing campaigns through natural language.

![Node.js](https://img.shields.io/badge/Node.js-18+-339933?logo=node.js&logoColor=white)
![Express](https://img.shields.io/badge/Express-5.x-000000?logo=express&logoColor=white)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL-16-4169E1?logo=postgresql&logoColor=white)
![pgvector](https://img.shields.io/badge/pgvector-vector%20search-4169E1)
![OpenRouter](https://img.shields.io/badge/OpenRouter-API-6366f1)

## Overview

CampaignOS Agent is a full-stack example of an LLM-powered agent that:

- **Understands natural language** — users interact via a chat UI instead of forms
- **Calls tools autonomously** — the LLM decides when to create, update, list, delete, or launch campaigns through the REST API
- **Uses RAG for context** — product documentation is embedded and stored in pgvector; relevant docs are retrieved per query to ground the agent's responses
- **Maintains conversation history** — multi-turn conversations with session-based memory
- **Runs on any model** — swap a single constant to use GPT-4o, Claude, Llama, or any model available on OpenRouter

## Architecture

```
┌──────────────┐     POST /chat     ┌───────────────────────────────────┐
│   Chat UI    │ ──────────────────▸ │           Express Server          │
│  (index.html)│ ◂────────────────── │            (index.js)             │
└──────────────┘     JSON reply     └──────────┬────────────────────────┘
                                               │
                                    ┌──────────▼──────────┐
                                    │    Agent Loop        │
                                    │    (agent.js)        │
                                    │                      │
                                    │  1. RAG retrieval    │
                                    │  2. LLM call         │
                                    │  3. Tool execution   │
                                    │  4. Loop until done  │
                                    └───┬─────────────┬────┘
                                        │             │
                            ┌───────────▼──┐   ┌──────▼──────────┐
                            │  pgvector    │   │  Campaign API   │
                            │  (docs.js)   │   │  (campaigns.js) │
                            │              │   │                  │
                            │  Semantic    │   │  CRUD + Launch   │
                            │  search      │   │  /api/campaigns  │
                            └───────┬──────┘   └────────┬─────────┘
                                    │                    │
                                    └────────┬───────────┘
                                             │
                                    ┌────────▼────────┐
                                    │   PostgreSQL    │
                                    │   + pgvector    │
                                    │   (Docker)      │
                                    └─────────────────┘
```

## Tech Stack

| Layer | Technology |
|---|---|
| LLM Gateway | [OpenRouter](https://openrouter.ai) (OpenAI-compatible API) |
| Default Model | `openai/gpt-4o-mini` (configurable) |
| Embeddings | [all-MiniLM-L6-v2](https://huggingface.co/sentence-transformers/all-MiniLM-L6-v2) via transformers.js (local, no API key) |
| Vector Store | PostgreSQL 16 + pgvector (cosine similarity with IVFFlat index) |
| Backend | Express 5 (Node.js, ES Modules) |
| Frontend | Single-file HTML/CSS/JS chat UI |
| Database | PostgreSQL via Docker |

## Features

- **Chat-based campaign management** — create, list, update, delete, and launch campaigns via natural conversation
- **RAG knowledge base** — markdown docs in `docs/` are embedded and used to answer product questions (campaign types, limits, best practices, etc.)
- **Tool use / function calling** — the agent autonomously invokes API endpoints based on user intent
- **Multi-language support** — responds in the user's language (e.g., Portuguese)
- **Session management** — separate conversation histories per session with reset capability
- **Auto-retry** — the UI retries with a countdown when the knowledge base is temporarily unavailable
- **Suggested prompts** — quick-start buttons in the chat UI

## Getting Started

### Prerequisites

- **Node.js** 18+
- **Docker** (for PostgreSQL + pgvector)
- **OpenRouter API key** — get one free at [openrouter.ai](https://openrouter.ai)

### 1. Clone and install

```bash
git clone https://github.com/<your-username>/open-router-rag.git
cd open-router-rag
npm install
```

### 2. Start the database

```bash
docker compose up -d
```

This starts PostgreSQL 16 with the pgvector extension on port **5434**.

### 3. Configure environment

Create a `.env` file in the project root:

```env
OPENROUTER_API_KEY=sk-or-your-key-here
APP_URL=http://localhost:3000
```

### 4. Seed the knowledge base

```bash
node seed.js
```

This reads the markdown files from `docs/`, generates embeddings locally using all-MiniLM-L6-v2, and stores them in pgvector. It also creates two sample campaigns.

### 5. Start the server

```bash
npm start
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

For development with auto-reload:

```bash
npm run dev
```

## API Endpoints

### Chat

| Method | Endpoint | Description |
|---|---|---|
| `POST` | `/chat` | Send a message to the agent |
| `DELETE` | `/chat/:sessionId` | Reset a conversation session |

### Campaigns REST API

| Method | Endpoint | Description |
|---|---|---|
| `GET` | `/api/campaigns` | List all campaigns |
| `GET` | `/api/campaigns/:id` | Get a campaign by ID |
| `POST` | `/api/campaigns` | Create a campaign |
| `PATCH` | `/api/campaigns/:id` | Update a campaign |
| `DELETE` | `/api/campaigns/:id` | Delete a campaign (DRAFT/CANCELLED only) |
| `POST` | `/api/campaigns/:id/launch` | Launch a DRAFT campaign |

### Campaign Fields

| Field | Type | Description |
|---|---|---|
| `name` | string | Campaign name (unique, required) |
| `type` | string | `EMAIL`, `SMS`, `PUSH`, or `WHATSAPP` |
| `status` | string | `DRAFT`, `SCHEDULED`, `RUNNING`, `COMPLETED`, or `CANCELLED` |
| `contacts` | number | Number of contacts |
| `scheduledAt` | string | ISO date for scheduling |

## Switching Models

Edit the `MODEL` constant in `agent.js`:

```js
const MODEL = "openai/gpt-4o-mini";                        // fast, cheap
const MODEL = "openai/o3";                                  // most capable OpenAI
const MODEL = "anthropic/claude-sonnet-4-5";                // Claude via OpenRouter
const MODEL = "meta-llama/llama-3.3-70b-instruct:free";    // free Llama
```

Browse all available models at [openrouter.ai/models](https://openrouter.ai/models).

## Project Structure

```
open-router-rag/
├── index.js              # Express server, chat endpoint, session management
├── agent.js              # Agent loop — LLM calls, tool execution, RAG integration
├── tools.js              # Tool definitions (OpenAI function calling format)
├── db.js                 # PostgreSQL connection, schema initialization (pgvector)
├── embeddings.js         # Local embeddings with transformers.js (all-MiniLM-L6-v2)
├── seed.js               # Seeds knowledge docs + sample campaigns into the database
├── routes/
│   └── campaigns.js      # Campaign CRUD + launch REST API
├── knowledge/
│   └── docs.js           # RAG retrieval — pgvector cosine similarity search
├── docs/                 # Markdown knowledge base (embedded by seed.js)
│   ├── campaign-types.md
│   ├── campaign-status.md
│   ├── campaign-limits.md
│   ├── campaign-best-practices.md
│   ├── campaigns-channels.md
│   └── errors-common.md
├── public/
│   └── index.html        # Chat UI (single-file HTML/CSS/JS)
├── docker-compose.yml    # PostgreSQL 16 + pgvector
├── package.json
└── .env                  # API keys (not committed)
```

## How It Works

1. **User sends a message** through the chat UI
2. **RAG retrieval** — the message is embedded locally and the top-2 most similar documents are fetched from pgvector
3. **System prompt is built** with the static instructions + retrieved docs as context
4. **LLM is called** via OpenRouter with the conversation history and available tools
5. **If the LLM requests tool calls**, each tool is executed against the local Campaign API, and results are fed back to the LLM
6. **The agent loops** (up to 8 turns) until the LLM produces a final text response
7. **The response** is returned to the chat UI along with which knowledge docs were used

## License

ISC
