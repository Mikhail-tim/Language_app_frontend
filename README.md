This is a [Next.js](https://nextjs.org) project bootstrapped with [`create-next-app`](https://nextjs.org/docs/app/api-reference/cli/create-next-app).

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

### DeepSeek API (optional)

For **AI-generated example sentences** (when a word has none) and **Chat with AI**, add your DeepSeek API key:

1. Copy `.env.local.example` to `.env.local`.
2. Set `DEEPSEEK_API_KEY` to your key (from [DeepSeek Platform](https://platform.deepseek.com)).
3. Restart the dev server.

Without the key, the app uses cached/static sentences and the chat shows an error when you send a message.

You can start editing the page by modifying `app/page.tsx`. The page auto-updates as you edit the file.

This project uses [`next/font`](https://nextjs.org/docs/app/building-your-application/optimizing/fonts) to automatically optimize and load [Geist](https://vercel.com/font), a new font family for Vercel.

## Learn More

To learn more about Next.js, take a look at the following resources:

- [Next.js Documentation](https://nextjs.org/docs) - learn about Next.js features and API.
- [Learn Next.js](https://nextjs.org/learn) - an interactive Next.js tutorial.

You can check out [the Next.js GitHub repository](https://github.com/vercel/next.js) - your feedback and contributions are welcome!

## Mobile (Capacitor)

The app is configured for Android and iOS via Capacitor. Build the web app and sync to native projects:

```bash
npm run mobile          # build + cap sync
npm run mobile:android  # then open Android Studio
npm run mobile:ios      # then open Xcode (macOS only)
```

Requires Android Studio (Android) and Xcode (iOS, macOS only). The web app is statically exported to `out/` and served from the native WebView.

## Deploy on Vercel

The easiest way to deploy your Next.js app is to use the [Vercel Platform](https://vercel.com/new?utm_medium=default-template&filter=next.js&utm_source=create-next-app&utm_campaign=create-next-app-readme) from the creators of Next.js.

Check out our [Next.js deployment documentation](https://nextjs.org/docs/app/building-your-application/deploying) for more details.
