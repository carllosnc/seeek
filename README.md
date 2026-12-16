# seeek

Smart job search link generator, ATS resume checker, and editable A4 resume builder.

**Live:** [seeek.carllos-nc.workers.dev](https://seeek.carllos-nc.workers.dev)

## Features

- **Job Search**: Generate ready-to-open search links across major Brazilian job portals with keyword, work mode, location, and freshness filters.
- **ATS Resume Checker**: Upload a PDF or DOCX resume to score keyword match and formatting against a job description.
- **Editable A4 Resume Builder**: Edit sections inline, import from PDF/DOCX, and export a clean ATS-friendly PDF.

## Development

```bash
npm install
npm run dev
```

## Build & Test

```bash
npm run build
npm test
```

## Deployment

Pushes to `main` automatically build and deploy to Cloudflare Workers via GitHub Actions (`.github/workflows/deploy.yml`).
