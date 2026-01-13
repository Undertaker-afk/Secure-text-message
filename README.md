# Infinite Monkey - Secure Message Sharing

A web application that generates infinite text based on the infinite monkey theorem, allowing users to search for exact phrases, find their coordinates, and share messages securely through plain sight.

## Features

- **🎲 Random Seed Generation**: Generate reproducible infinite text from random seeds
- **🔍 Text Search**: Search for any text and find its exact coordinates in the infinite stream
- **📚 Library of Babel-style Browsing**: Navigate through the infinite text
- **🔗 Multiple Share Options**:
  - Hashed key for secure sharing (obscures the actual location)
  - Direct link that preserves seed and position in URL
  - Plain text seed and coordinates for direct sharing
- **📍 Context Display**: Shows 80 characters before and after any match
- **🔄 Reroll Button**: Generate new random seeds instantly

## How It Works

The app uses a seeded pseudo-random number generator (Linear Congruential Generator) to create deterministic but seemingly random text. Because the generator is seeded with a specific number, the same seed will always produce the exact same sequence of text.

This allows you to:
1. Search for a specific phrase (like "secret message")
2. Find its exact position in the infinite text stream
3. Share the seed and coordinates with someone
4. They can regenerate the same text and find your message

The security comes from the fact that without the seed and position, it's computationally infeasible to find a specific message in the infinite stream - "hiding in plain sight."

## Getting Started

First, run the development server:

```bash
npm run dev
# or
yarn dev
# or
pnpm dev
# or
bun dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.

## Build for Production

```bash
npm run build
npm start
```

## Technical Details

- **Framework**: Next.js 16 with React 19
- **Styling**: Tailwind CSS
- **PRNG**: Linear Congruential Generator (LCG) with seed input
- **Character Set**: All printable ASCII characters plus newline
- **Search Algorithm**: Chunked string search with configurable results limit
- **Hash Function**: Simple hash for creating obscured share keys

This project uses [`next/font`](https://nextjs.org/docs/app/building-your-application/optimizing/fonts) to automatically optimize and load [Geist](https://vercel.com/font), a new font family for Vercel.

## Deploy on Vercel

The easiest way to deploy your Next.js app is to use the [Vercel Platform](https://vercel.com/new?utm_medium=default-template&filter=next.js&utm_source=create-next-app&utm_campaign=create-next-app-readme) from the creators of Next.js.

Check out our [Next.js deployment documentation](https://nextjs.org/docs/app/building-your-application/deploying) for more details.
