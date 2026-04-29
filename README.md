# Curalink

Curalink is a **research companion** web app: it retrieves **scientific publications** (OpenAlex and PubMed), **clinical trials** (ClinicalTrials.gov), then **synthesizes** an answer with a Hugging Face Inference API model. Conversations are stored in **MongoDB**.

It is **not medical advice**—always verify citations at the original sources.

## Stack

| Layer | Technology |
|--------|------------|
| Frontend | React 19, Vite 8, Tailwind CSS 4 |
| Backend | Node.js, Express 5 (ES modules) |
| Database | MongoDB (via Mongoose) |
| LLM | Hugging Face Inference (`@huggingface/inference`) |
| Retrieval | OpenAlex, PubMed (Entrez), ClinicalTrials.gov APIs |

## Repository layout

```
curalink/
├── frontend/     # Vite + React UI
├── backend/      # Express API, retrieval pipeline, LLM integration
```

## Prerequisites

- **Node.js** (current LTS is fine)
- **MongoDB** running locally, or a hosted URI (e.g. MongoDB Atlas)
- A **Hugging Face** account and [access token](https://huggingface.co/settings/tokens) (read access is enough for many models)

## Configuration

Copy the backend example env file and edit it:

```bash
cp backend/.env.example backend/.env
```

| Variable | Purpose |
|----------|---------|
| `PORT` | API port (default `3000`) |
| `MONGODB_URI` | MongoDB connection string |
| `HF_TOKEN` | Hugging Face token (or `HUGGINGFACE_API_KEY`) |
| `HUGGINGFACE_MODEL` | Model id for chat (must be callable via Inference; accept any license on the Hub if required) |

## Local development

**1. MongoDB** — ensure `MONGODB_URI` in `backend/.env` points at a reachable database.

**2. Backend** (from repo root):

```bash
cd backend
npm install
npm run dev
```

API listens on `http://localhost:3000` (or `PORT`). Check `GET /api/health` for `{ "ok": true, "service": "curalink-api" }`.

**3. Frontend** (separate terminal):

```bash
cd frontend
npm install
npm run dev
```

Vite proxies `/api` to `http://localhost:3000` (see `frontend/vite.config.js`), so the UI can call `/api/chat` during development.

## Production build (single origin)

If `frontend/dist` exists after `npm run build`, the backend also serves the static UI and SPA fallback so **same-origin** `/api` requests work.

Build the client, then start the API:

```bash
cd frontend && npm install && npm run build
cd ../backend && npm install && npm start
```

Open the server URL; `GET /api/health` should still respond on the same host.

## Deployment notes

- **MongoDB** must be reachable from your host (for cloud: set `MONGODB_URI` in the provider’s environment; allow inbound IPs on Atlas if applicable).
- **Render** and similar platforms often set `PORT` automatically—use their value.
- If the **frontend** is on a **different domain** than the API, configure rewrites or a public API base URL; this repo’s default UI uses relative `/api` paths, which assume one origin or a dev proxy.

## API (overview)

- `POST /api/chat` — chat with optional `conversationId`, `message`, and profile fields (`patientName`, `disease`, `additionalQuery`, `location`).
- `GET /api/health` — liveness check.

## License

See package metadata in `backend/package.json` / `frontend/package.json` if you add a project-wide license.
