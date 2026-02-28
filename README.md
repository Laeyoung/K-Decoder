# Love Decoder

AI-powered KakaoTalk conversation analyzer for cross-cultural relationships between Koreans and foreigners.

## Features

- **KakaoTalk Chat Parsing** — Paste or upload exported KakaoTalk `.txt` files
- **AI Relationship Analysis** — Powered by Google Gemini, provides insights on relationship status, emotions, cultural differences, communication patterns, and advice
- **Bilingual (ko/en)** — Full Korean and English support with seamless locale switching
- **Group Chat Detection** — Warns when 3+ participants are detected and focuses analysis on the top 2 speakers

## Tech Stack

- **Framework**: Next.js 16 (App Router, Turbopack)
- **Language**: TypeScript
- **Styling**: Tailwind CSS 4 + shadcn/ui
- **AI**: Google Gemini (`@google/genai`)
- **i18n**: next-intl
- **Testing**: Vitest

## Getting Started

### Prerequisites

- Node.js 20+
- pnpm

### Installation

```bash
pnpm install
```

### Environment Variables

Copy the example file and add your Gemini API key:

```bash
cp .env.example .env
```

```env
GEMINI_API_KEY=your_gemini_api_key_here
```

Get your API key from [Google AI Studio](https://aistudio.google.com/apikey).

### Development

```bash
pnpm dev
```

Open [http://localhost:3000](http://localhost:3000).

### Testing

```bash
pnpm test          # Run tests once
pnpm test:watch    # Watch mode
```

### Production Build

```bash
pnpm build
pnpm start
```

## Deployment

This project is optimized for [Vercel](https://vercel.com):

1. Push to your Git repository
2. Import the project on Vercel
3. Set the `GEMINI_API_KEY` environment variable
4. Deploy

## Project Structure

```
src/
  app/
    [locale]/         # Locale-based routing (ko, en)
    api/analyze/      # Analysis API endpoint
  components/         # React components
  lib/                # Core logic
    kakao-parser.ts   # KakaoTalk chat parser
    chat-statistics.ts # Chat statistics extraction
    prompt-builder.ts # Gemini prompt construction
    validators.ts     # Input validation
  i18n/               # next-intl configuration
  types/              # TypeScript type definitions
messages/
  ko.json             # Korean translations
  en.json             # English translations
```

## License

Private


