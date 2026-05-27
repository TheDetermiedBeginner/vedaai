# VedaAI — AI Assessment Creator

AI-powered assessment and question paper generator built with Next.js, Express, BullMQ, and Claude.

## Architecture

```
┌──────────────────┐     HTTP/WS      ┌────────────────────────────────┐
│   Next.js Front  │ ◄──────────────► │   Express API (Port 4000)      │
│   (Vercel)       │                  │   Socket.io server             │
└──────────────────┘                  └───────────┬────────────────────┘
                                                  │
                                    ┌─────────────▼──────────────┐
                                    │  BullMQ Queue (Redis)      │
                                    └─────────────┬──────────────┘
                                                  │
                                    ┌─────────────▼──────────────┐
                                    │  Assessment Worker         │
                                    │  → Claude API              │
                                    │  → Validate with Zod       │
                                    │  → Save to MongoDB         │
                                    │  → Publish to Redis pubsub │
                                    └────────────────────────────┘
```

## Tech Stack

| Layer | Technology |
|---|---|
| Frontend | Next.js 14, TypeScript, Tailwind CSS |
| State | Zustand |
| WebSocket | Socket.io |
| Backend | Node.js, Express, TypeScript |
| Queue | BullMQ |
| Cache/Queue | Redis (Upstash in production) |
| Database | MongoDB (Atlas in production) |
| AI | Claude claude-opus-4-6 (Anthropic) |
| Frontend Deploy | Vercel |
| Backend Deploy | Railway |

## Local Setup

### Prerequisites
- Node.js 18+
- Redis (local) or Upstash Redis URL
- MongoDB (local) or Atlas connection string
- Anthropic API key

### 1. Install dependencies

```bash
npm run install:all
```

### 2. Configure backend

```bash
cp backend/.env.example backend/.env
# Fill in MONGODB_URI, REDIS_URL, ANTHROPIC_API_KEY
```

### 3. Configure frontend

```bash
cp frontend/.env.local.example frontend/.env.local
# NEXT_PUBLIC_API_URL=http://localhost:4000
# NEXT_PUBLIC_WS_URL=http://localhost:4000
```

### 4. Start all services

Terminal 1 — API server:
```bash
npm run dev:backend
```

Terminal 2 — BullMQ worker:
```bash
npm run dev:worker
```

Terminal 3 — Frontend:
```bash
npm run dev:frontend
```

Open http://localhost:3000

## Deployment

### Backend → Railway

1. Create a new Railway project
2. Connect this repo, set root to `/backend`
3. Add environment variables (see `.env.example`)
4. Railway auto-detects `railway.toml` and deploys

> **Worker**: Add a second Railway service pointing to the same repo with start command:
> `npm run build && npm run start:worker`

### Frontend → Vercel

1. Connect repo to Vercel, set root to `/frontend`
2. Add environment variables:
   - `NEXT_PUBLIC_API_URL` — your Railway backend URL
   - `NEXT_PUBLIC_WS_URL` — same Railway URL

### Managed services (free tiers)
- **MongoDB**: [MongoDB Atlas](https://www.mongodb.com/atlas) — M0 free cluster
- **Redis**: [Upstash](https://upstash.com) — free tier, set `REDIS_URL` to the provided URL

## AI Approach

Claude claude-opus-4-6 is prompted with structured input and required to return strict JSON conforming to a Zod schema. Raw LLM output is never rendered — the response is validated before being saved to MongoDB and served to the frontend.

Prompt strategy:
- Specifies exact JSON structure
- Enforces difficulty distribution
- Handles MCQ options, section grouping, marks allocation
- System prompt instructs Claude to output pure JSON only
