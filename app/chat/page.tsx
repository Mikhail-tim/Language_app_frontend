"use client";

import { useCallback, useState } from "react";
import Link from "next/link";
import ReactMarkdown from "react-markdown";

interface Message {
  id: string;
  role: "user" | "assistant";
  text: string;
}

export default function ChatPage() {
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);

  const send = useCallback(
    async (e: React.FormEvent) => {
      e.preventDefault();
      const text = input.trim();
      if (!text || loading) return;

      const userMsg: Message = { id: `u_${Date.now()}`, role: "user", text };
      setMessages((prev) => [...prev, userMsg]);
      setInput("");
      setLoading(true);

      const chatMessages = [...messages, userMsg].map((m) => ({
        role: m.role,
        content: m.text,
      }));

      try {
        const res = await fetch("/api/chat", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ messages: chatMessages }),
        });
        const data = (await res.json()) as { content?: string; error?: string };
        if (!res.ok) {
          throw new Error(data.error || `Error ${res.status}`);
        }
        const reply: Message = {
          id: `a_${Date.now()}`,
          role: "assistant",
          text: data.content?.trim() || "No response.",
        };
        setMessages((prev) => [...prev, reply]);
      } catch (err) {
        const reply: Message = {
          id: `a_${Date.now()}`,
          role: "assistant",
          text: err instanceof Error ? err.message : "Something went wrong. Check that DEEPSEEK_API_KEY is set.",
        };
        setMessages((prev) => [...prev, reply]);
      } finally {
        setLoading(false);
      }
    },
    [input, loading, messages]
  );

  return (
    <main className="flex min-h-full flex-col bg-background p-6">
      <div className="mx-auto flex w-full max-w-2xl flex-1 flex-col">
        <h1 className="text-xl font-semibold text-zinc-900 dark:text-zinc-100">
          Chat with AI
        </h1>
        <p className="mt-1 text-sm text-zinc-500 dark:text-zinc-400">
          Ask questions about words, grammar, or pronunciation. Replies are formatted for easy reading.
        </p>

        <div className="mt-6 flex-1 space-y-4 overflow-y-auto">
          {messages.length === 0 && (
            <p className="text-sm text-zinc-500 dark:text-zinc-400">
              Send a message to get started. The AI will reply as your English teacher.
            </p>
          )}
          {messages.map((m) => (
            <div
              key={m.id}
              className={`rounded-xl px-4 py-3 ${
                m.role === "user"
                  ? "ml-8 bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-900"
                  : "mr-8 bg-zinc-100 text-zinc-900 dark:bg-zinc-800 dark:text-zinc-100"
              }`}
            >
              {m.role === "assistant" ? (
                <div className="text-[15px] leading-relaxed">
                  <ReactMarkdown
                    components={{
                      p: ({ children }) => <p className="mb-2 last:mb-0">{children}</p>,
                      ul: ({ children }) => <ul className="my-2 list-disc pl-4 space-y-0.5">{children}</ul>,
                      ol: ({ children }) => <ol className="my-2 list-decimal pl-4 space-y-0.5">{children}</ol>,
                      li: ({ children }) => <li className="leading-snug">{children}</li>,
                      strong: ({ children }) => <strong className="font-semibold">{children}</strong>,
                      em: ({ children }) => <em className="italic">{children}</em>,
                      h3: ({ children }) => <h3 className="mt-3 mb-1 font-semibold text-inherit">{children}</h3>,
                      h4: ({ children }) => <h4 className="mt-2 mb-1 font-semibold text-inherit">{children}</h4>,
                    }}
                  >
                    {m.text}
                  </ReactMarkdown>
                </div>
              ) : (
                <span className="whitespace-pre-wrap">{m.text}</span>
              )}
            </div>
          ))}
        </div>

        <form onSubmit={send} className="mt-4 flex gap-2">
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Ask about a word…"
            className="flex-1 rounded-xl border border-zinc-300 px-4 py-2 dark:border-zinc-600 dark:bg-zinc-800 dark:text-zinc-100"
          />
          <button
            type="submit"
            disabled={loading || !input.trim()}
            className="rounded-xl bg-zinc-900 px-4 py-2 text-white disabled:opacity-50 dark:bg-zinc-100 dark:text-zinc-900"
          >
            Send
          </button>
        </form>

        <p className="mt-6 text-sm text-zinc-500 dark:text-zinc-400">
          <Link href="/" className="underline">
            Back to word practice
          </Link>
        </p>
      </div>
    </main>
  );
}
