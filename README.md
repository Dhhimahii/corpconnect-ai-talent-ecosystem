# CorpConnect: AI Talent Ecosystem

An AI-driven talent acquisition platform that uses **Google Gemini** and **semantic analysis** to bridge the gap between job seekers and recruiters with objective, evidence-based proficiency verification.

## Features

- **AI Resume Analysis** — Semantic matching of resumes against job descriptions using Gemini, returning match scores, gap analysis, and evidence-based reasoning.
- **Recruiter Dashboard** — Post jobs, view ranked applicants, manage application statuses, and generate AI-drafted outreach emails.
- **Applicant Portal** — Browse jobs, upload resumes (PDF), get instant AI feedback with skill gap analysis.
- **AI Analytics** — Visual insights into hiring pipeline powered by Gemini.
- **Email Drafting** — AI-generated, tone-aware candidate outreach emails.

## Tech Stack

| Layer | Technology |
|-------|-----------|
| Frontend | React 19, TailwindCSS 4, Lucide Icons, Framer Motion, Recharts |
| Backend | Express.js, TypeScript (tsx) |
| Database | PostgreSQL (Supabase) |
| AI | Google Gemini API (`@google/genai`) |
| Build | Vite |

## Prerequisites

- **Node.js** (v18+)
- **PostgreSQL** database (e.g. [Supabase](https://supabase.com) free tier)
- **Google Gemini API key** — get one at [Google AI Studio](https://aistudio.google.com/apikey)

## Setup

1. **Clone the repository:**
   ```bash
   git clone https://github.com/Dhhimahii/corpconnect-ai-talent-ecosystem.git
   cd corpconnect-ai-talent-ecosystem
   ```

2. **Install dependencies:**
   ```bash
   npm install
   ```

3. **Configure environment variables:**
   ```bash
   cp .env.example .env
   ```
   Then edit `.env` and fill in your keys:
   ```
   GEMINI_API_KEY=your_gemini_api_key_here
   DATABASE_URL=postgresql://user:password@host:port/database
   ```

4. **Run the app:**
   ```bash
   npm run dev
   ```
   The app will be available at `http://localhost:3000`.

## Project Structure

```
├── server.ts            # Express backend (API routes + Vite dev server)
├── src/
│   ├── App.tsx          # Main React application
│   ├── components/      # Reusable UI components (AIAnalytics)
│   ├── services/        # AI service layer (Gemini integration)
│   └── lib/             # Utilities (PDF text extraction)
├── .env.example         # Environment variable template
├── vite.config.ts       # Vite configuration
├── tsconfig.json        # TypeScript configuration
└── package.json         # Dependencies and scripts
```

## Documentation

- [**SRS.md**](SRS.md) — Software Requirements Specification
- [**SYNOPSIS.md**](SYNOPSIS.md) — Project Synopsis
- [**DIAGRAMS.md**](DIAGRAMS.md) — System Architecture & Flow Diagrams

## Authors

Dhruv Patel

## License

This project is for academic purposes.
