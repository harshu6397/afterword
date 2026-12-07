<p align="center"><img src="docs/logo.svg" alt="Afterword" width="320"></p>

# Afterword

**Turn any YouTube video into study notes, a blog post or an article.** Paste a link, pick a format, and Afterword downloads the audio, transcribes it with OpenAI's speech-to-text model and writes structured content with GPT, grounded in what the video actually says.

![A notes page generated from IBM Technology's "How Large Language Models Work"](docs/screenshot.jpg)

![Python](https://img.shields.io/badge/Python-3.11-3776AB?logo=python&logoColor=white)
![FastAPI](https://img.shields.io/badge/FastAPI-009688?logo=fastapi&logoColor=white)
![React](https://img.shields.io/badge/React_19-20232A?logo=react&logoColor=61DAFB)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL-4169E1?logo=postgresql&logoColor=white)
![Redis](https://img.shields.io/badge/Redis-DC382D?logo=redis&logoColor=white)
![OpenAI](https://img.shields.io/badge/OpenAI-412991?logo=openai&logoColor=white)
![Stripe](https://img.shields.io/badge/Stripe-635BFF?logo=stripe&logoColor=white)
![Docker](https://img.shields.io/badge/Docker-2496ED?logo=docker&logoColor=white)

## Features

- **Four content types:** study notes, blog post, article and translation.
- **Customisable output:** language, tone, length, audience level and format (standard, Q&A, tutorial), plus free-text instructions.
- **Folders and versions:** every video gets a folder; regenerating creates a new version, and older versions can be viewed and restored.
- **Edit or "Update with AI":** change the result by hand in a Markdown editor, or describe the change and let the model rewrite it.
- **Export** to PDF or Word (.docx).
- **Share links** with a public read-only page.
- **AI chat** sessions about your content.
- **Accounts:** email sign-up with verification, JWT access and refresh tokens, password reset.
- **Subscriptions** through Stripe Checkout and the billing portal, with per-plan rate limits stored in Redis.
- **Optional extras:** S3 file storage and Firebase push notifications. Both switch off cleanly when not configured.

## How it works

```text
YouTube URL
  │  validate link, read duration (yt-dlp, no download)
  ▼
Audio download ── mono 48 kbit/s MP3, in a temp folder per request
  │  split into parts if over OpenAI's 25 MB upload limit
  ▼
OpenAI speech-to-text (gpt-4o-mini-transcribe)
  ▼
Prompt builder ── content-type template + options + grounding rules
  │  + the video's real title and channel
  ▼
GPT ──► saved as a new version in the video's folder ──► React UI
```

Design choices worth noting:

- **Hosted transcription instead of local Whisper.** Local Whisper pulls in PyTorch, which on Linux means several GB of CUDA libraries, and is slow on a CPU server. The API keeps the backend image small and costs about $0.003 per audio minute.
- **One temporary folder per request**, deleted afterwards, so users working at the same time never touch each other's files.
- **Clear errors.** Non-YouTube links, private videos, live streams and videos over the length limit get a 422 with a message the UI can show.

## Tech stack

| Layer | Tools |
|---|---|
| Backend | FastAPI, SQLAlchemy 2, Alembic, PostgreSQL 15, Redis 7, slowapi |
| AI | OpenAI speech-to-text and chat models, yt-dlp, ffmpeg |
| Frontend | React 19, TypeScript, Vite, Tailwind CSS, TanStack Query, React Hook Form + Zod, Recharts |
| Payments | Stripe Checkout, billing portal and webhooks |
| Ops | Docker Compose (dev), Gunicorn + Uvicorn workers (prod `Dockerfile.prod`), nginx for the frontend |

## Run it locally

You need Docker and an OpenAI API key.

```bash
git clone https://github.com/harshu6397/afterword.git
cd afterword
cp .env.example .env          # then set OPENAI_API_KEY and JWT_SECRET_KEY
docker compose up -d --build
docker compose exec backend alembic upgrade head
```

- App: http://localhost:3000
- API docs: http://localhost:8000/backend/docs

Sign-up sends a verification email. Without SMTP set up locally, mark your test user as verified:

```bash
docker compose exec postgres psql -U postgres -d yt_notes \
  -c "UPDATE users SET is_verified = true WHERE email = 'you@example.com';"
```

If ports 5432, 6379, 8000 or 3000 are already taken, remap them in a `docker-compose.override.yml` (it is gitignored).

The app and this repository were called YT-Notes / `yt-notes` before (GitHub redirects the old URL). Internal names such as the Docker services and the `yt_notes` database are unchanged.

## Configuration

All settings come from environment variables; `.env.example` lists every one. The main ones:

| Variable | Purpose | Default |
|---|---|---|
| `OPENAI_API_KEY` | Transcription and content generation | required |
| `JWT_SECRET_KEY` | Signs access tokens | required |
| `DB_*` | PostgreSQL connection | see `.env.example` |
| `TRANSCRIBE_MODEL` | OpenAI speech-to-text model | `gpt-4o-mini-transcribe` |
| `MAX_VIDEO_MINUTES` | Longest video accepted | `90` |
| `REDIS_HOST` / `REDIS_PORT` | Rate-limit storage (falls back to memory) | `localhost` / `6379` |
| `STRIPE_*` | Subscriptions | optional |
| `AWS_*`, `S3_*` | File storage | optional |
| `EMAIL_*`, `SENDER_*` | Verification and reset emails | required for sign-up emails |

## Plans and limits

| Plan | Generations | Edits | Exports |
|---|---|---|---|
| Free | 5 / hour | 10 / hour | 3 / hour |
| Essential | 20 / hour | 50 / hour | 15 / hour |
| Advanced | 50 / hour | 100 / hour | 50 / hour |
| Premium | unlimited | unlimited | unlimited |

## Project layout

```text
api/
  routers/v1/endpoints/   HTTP routes (content, folders, auth, share, stripe, ai_chat, ...)
  controllers/            request flow: create record → transcribe → generate → save
  services/               transcription, OpenAI, exports, Stripe, S3, email, rate limits
  utils/prompt_builder.py prompt assembly and grounding rules
constants/promtps.py      templates for each content type
database/                 SQLAlchemy models and connection
alembic/                  migrations
frontend/                 React + Vite app (served by nginx in Docker)
```

## Known limits

- YouTube often blocks downloads from cloud-provider IP ranges. A production deployment may need a residential proxy or cookies for yt-dlp.
- `yt-dlp` is deliberately left unpinned (`>=`): YouTube changes often and old versions stop working.
- There is no automated test suite yet.

## License

[MIT](LICENSE)
