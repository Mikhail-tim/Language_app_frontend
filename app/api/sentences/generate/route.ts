import { NextResponse } from "next/server";
import { deepseekChat } from "@/lib/deepseek";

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
    const { lemma, translationRu } = body as { lemma?: string; translationRu?: string };

    if (!lemma || typeof lemma !== "string") {
      return NextResponse.json(
        { error: "Missing or invalid 'lemma'" },
        { status: 400 }
      );
    }

    const prompt = `You are generating example sentences for an English learning app. The user sees the word in Russian and must say it in English.

Generate exactly 3 simple English sentences that:
- Use the English word "${lemma}" (Russian: ${translationRu ?? "not provided"}).
- Are suitable for A2 level (simple grammar, common vocabulary).
- Are short (under 15 words each).

Return ONLY a valid JSON array of 3 objects, each with exactly two keys: "english" (the sentence) and "russian" (translation into Russian). No other text.
Example format:
[{"english": "I eat an apple every morning.", "russian": "Я ем яблоко каждое утро."}, ...]`;

    const content = await deepseekChat(
      [{ role: "user", content: prompt }],
      { max_tokens: 400 }
    );

    const jsonMatch = content.match(/\[[\s\S]*\]/);
    const jsonStr = jsonMatch ? jsonMatch[0] : content;
    const parsed = JSON.parse(jsonStr) as Array<{ english?: string; russian?: string }>;

    if (!Array.isArray(parsed) || parsed.length === 0) {
      return NextResponse.json(
        { error: "Invalid response format", raw: content },
        { status: 502 }
      );
    }

    const sentences = parsed.slice(0, 3).map((item) => ({
      english: String(item?.english ?? "").trim() || "No example.",
      russian: String(item?.russian ?? "").trim() || "—",
    }));

    return NextResponse.json({ sentences });
  } catch (err) {
    console.error("[sentences/generate]", err);
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Generation failed" },
      { status: 500 }
    );
  }
}
