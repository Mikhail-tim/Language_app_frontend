import { NextResponse } from "next/server";
import { deepseekChat, type ChatMessage } from "@/lib/deepseek";

const SYSTEM_PROMPT = `You are a friendly English language teacher for Russian-speaking learners. Your role is to:
- Answer questions about English vocabulary, grammar, pronunciation, and usage.
- Explain in clear, simple English (B1–B2 level). When useful, give a short Russian translation or clarification.
- Keep answers concise (2–4 short paragraphs max) unless the user asks for more.
- Focus only on teaching English; politely decline off-topic requests.`;

export const maxDuration = 30;

export async function POST(request: Request) {
  try {
    if (!process.env.DEEPSEEK_API_KEY) {
      return NextResponse.json(
        { error: "DEEPSEEK_API_KEY is not configured" },
        { status: 503 }
      );
    }

    const body = await request.json();
    const { messages } = body as { messages?: Array<{ role: string; content: string }> };

    if (!Array.isArray(messages) || messages.length === 0) {
      return NextResponse.json(
        { error: "Missing or empty 'messages' array" },
        { status: 400 }
      );
    }

    const apiMessages: ChatMessage[] = [
      { role: "system", content: SYSTEM_PROMPT },
      ...messages
        .filter((m) => m && typeof m.content === "string")
        .map((m) => ({
          role: (m.role === "assistant" ? "assistant" : "user") as "user" | "assistant",
          content: String(m.content).trim(),
        })),
    ];

    const content = await deepseekChat(apiMessages, { max_tokens: 350 });

    return NextResponse.json({ content });
  } catch (err) {
    console.error("[chat]", err);
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Chat failed" },
      { status: 500 }
    );
  }
}
