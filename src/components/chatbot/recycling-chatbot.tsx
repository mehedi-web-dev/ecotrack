"use client";

import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type FormEvent,
  type KeyboardEvent,
} from "react";
import Link from "next/link";
import { ChatbotMessageContent } from "@/components/chatbot/chatbot-message-content";
import { apiFetch } from "@/lib/auth";
import { useSession } from "@/lib/auth-client";
import { readApiError } from "@/lib/collections";

interface ChatMessage {
  id: string;
  role: "user" | "model";
  text: string;
}

const SUGGESTED_PROMPTS = [
  "How should I separate household waste?",
  "What materials can be recycled?",
  "How can I start composting?",
  "How should I dispose of electronic waste?",
] as const;

const WELCOME_MESSAGE: ChatMessage = {
  id: "welcome",
  role: "model",
  text: "Hi! I'm the EcoTrack Recycling Assistant. Ask me anything about sorting household waste, recyclable materials, composting, or safe e-waste disposal.",
};

const MAX_HISTORY_ITEMS = 20;
const MAX_UI_MESSAGES = 50;
const MAX_MESSAGE_LENGTH = 1000;
const MAX_HISTORY_TEXT_LENGTH = 2000;

export function RecyclingChatbot() {
  const { data: session, isPending } = useSession();
  const isAuthenticated = Boolean(session?.user);

  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([WELCOME_MESSAGE]);
  const [input, setInput] = useState("");
  const [isSending, setIsSending] = useState(false);
  const [errorState, setErrorState] = useState<{
    message: string;
    failedText?: string;
  } | null>(null);

  const messagesEndRef = useRef<HTMLDivElement>(null);
  const nextIdRef = useRef(0);
  const abortControllerRef = useRef<AbortController | null>(null);

  const handleNavigate = useCallback(() => {
    setIsOpen(false);
  }, []);

  useEffect(() => {
    return () => {
      abortControllerRef.current?.abort();
    };
  }, []);

  useEffect(() => {
    if (isOpen) {
      messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
    }
  }, [messages, isSending, isOpen]);

  async function sendMessage(rawText: string, appendUserMessage = true) {
    const trimmed = rawText.trim();
    if (!trimmed || isSending) return;

    if (trimmed.length > MAX_MESSAGE_LENGTH) {
      setErrorState({
        message: `Message must be ${MAX_MESSAGE_LENGTH} characters or fewer.`,
      });
      return;
    }

    setErrorState(null);
    setIsSending(true);

    // Exclude the synthetic welcome message (and the pending user message on retry) from backend history
    const sourceMessages =
      !appendUserMessage &&
      messages.length > 0 &&
      messages[messages.length - 1].role === "user" &&
      messages[messages.length - 1].text === trimmed
        ? messages.slice(0, -1)
        : messages;

    const historyPayload = sourceMessages
      .filter((msg) => msg.id !== "welcome" && msg.text.trim().length > 0)
      .slice(-MAX_HISTORY_ITEMS)
      .map((msg) => ({
        role: msg.role,
        text: msg.text.trim().slice(0, MAX_HISTORY_TEXT_LENGTH),
      }));

    if (appendUserMessage) {
      nextIdRef.current += 1;
      const userMsg: ChatMessage = {
        id: `user-${nextIdRef.current}`,
        role: "user",
        text: trimmed,
      };
      setMessages((prev) => [...prev.slice(-(MAX_UI_MESSAGES - 1)), userMsg]);
      setInput("");
    }

    abortControllerRef.current?.abort();
    const controller = new AbortController();
    abortControllerRef.current = controller;

    try {
      const response = await apiFetch("/api/chatbot", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        signal: controller.signal,
        body: JSON.stringify({
          message: trimmed,
          history: historyPayload,
        }),
      });

      if (!response.ok) {
        let friendlyError = await readApiError(
          response,
          "Unable to get a response from the AI assistant."
        );

        if (response.status === 503) {
          friendlyError =
            "The AI recycling assistant is not configured on the server right now.";
        } else if (response.status === 429) {
          friendlyError =
            "Rate limit reached. Please wait a moment and try again.";
        } else if (response.status === 401 || response.status === 403) {
          friendlyError =
            "Please sign in with an EcoTrack account to use the AI assistant.";
        }

        setErrorState({
          message: friendlyError,
          failedText: trimmed,
        });
        return;
      }

      const data = (await response.json()) as { reply?: string };
      if (!data.reply || typeof data.reply !== "string") {
        setErrorState({
          message: "The AI assistant returned an empty response.",
          failedText: trimmed,
        });
        return;
      }

      nextIdRef.current += 1;
      const assistantMsg: ChatMessage = {
        id: `model-${nextIdRef.current}`,
        role: "model",
        text: data.reply,
      };
      setMessages((prev) => [
        ...prev.slice(-(MAX_UI_MESSAGES - 1)),
        assistantMsg,
      ]);
    } catch (err) {
      if (err instanceof DOMException && err.name === "AbortError") {
        return;
      }
      setErrorState({
        message: "Network error while contacting the AI assistant.",
        failedText: trimmed,
      });
    } finally {
      if (abortControllerRef.current === controller) {
        abortControllerRef.current = null;
      }
      setIsSending(false);
    }
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!isAuthenticated || isSending) return;
    void sendMessage(input, true);
  }

  function handleKeyDown(event: KeyboardEvent<HTMLTextAreaElement>) {
    if (event.key === "Enter" && !event.shiftKey) {
      event.preventDefault();
      if (isAuthenticated && !isSending && input.trim()) {
        void sendMessage(input, true);
      }
    }
  }

  function handleRetry() {
    if (!errorState?.failedText || isSending) return;
    void sendMessage(errorState.failedText, false);
  }

  return (
    <div className="fixed bottom-5 right-5 z-50 flex flex-col items-end font-sans">
      {isOpen ? (
        <section
          aria-label="EcoTrack Recycling Assistant"
          className="mb-3 flex h-[520px] max-h-[80vh] w-[calc(100vw-2.5rem)] max-w-sm flex-col overflow-hidden rounded-3xl border border-emerald-200 bg-white shadow-2xl sm:w-96"
        >
          {/* Header */}
          <div className="flex items-center justify-between bg-emerald-600 px-5 py-4 text-white">
            <div className="flex items-center gap-2.5">
              <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-white/15">
                <svg
                  className="h-4 w-4"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <path d="M11 20A7 7 0 0 1 9.8 6.1C15.5 5 17 4.48 19 2c1 2 2 4.18 2 8 0 5.5-4.78 10-10 10Z" />
                  <path d="M2 21c0-3 1.85-5.36 5.08-6C9.5 14.52 12 13 13 12" />
                </svg>
              </span>
              <div>
                <h2 className="text-sm font-bold leading-tight">
                  EcoTrack AI Assistant
                </h2>
                <p className="text-[11px] text-emerald-100">
                  Recycling &amp; waste sorting guide
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setIsOpen(false)}
              aria-label="Close recycling assistant"
              className="inline-flex h-8 w-8 items-center justify-center rounded-full text-emerald-50 transition-colors hover:bg-white/15"
            >
              ✕
            </button>
          </div>

          {/* Messages */}
          <div className="flex-1 space-y-3 overflow-y-auto bg-emerald-50/20 p-4">
            {messages.map((msg) => (
              <div
                key={msg.id}
                className={`flex ${
                  msg.role === "user" ? "justify-end" : "justify-start"
                }`}
              >
                <div
                  className={`max-w-[85%] rounded-2xl px-3.5 py-2.5 text-sm leading-relaxed ${
                    msg.role === "user"
                      ? "whitespace-pre-wrap rounded-br-sm bg-emerald-600 text-white"
                      : "rounded-bl-sm border border-emerald-100 bg-white text-zinc-800 shadow-2xs"
                  }`}
                >
                  {msg.role === "model" ? (
                    <ChatbotMessageContent
                      text={msg.text}
                      onNavigate={handleNavigate}
                    />
                  ) : (
                    msg.text
                  )}
                </div>
              </div>
            ))}

            {/* Suggested Prompts (shown before user sends first message) */}
            {messages.length === 1 && isAuthenticated ? (
              <div className="space-y-2 pt-1">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-zinc-500">
                  Suggested Questions
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {SUGGESTED_PROMPTS.map((prompt) => (
                    <button
                      key={prompt}
                      type="button"
                      disabled={isSending}
                      onClick={() => void sendMessage(prompt, true)}
                      className="rounded-full border border-emerald-200 bg-white px-3 py-1.5 text-left text-xs font-medium text-emerald-800 transition-colors hover:bg-emerald-50 disabled:opacity-50"
                    >
                      {prompt}
                    </button>
                  ))}
                </div>
              </div>
            ) : null}

            {/* Typing Indicator */}
            {isSending ? (
              <div className="flex justify-start">
                <div className="inline-flex items-center gap-1.5 rounded-2xl rounded-bl-sm border border-emerald-100 bg-white px-4 py-3 text-xs text-zinc-500 shadow-2xs">
                  <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-emerald-500" />
                  <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-emerald-500 [animation-delay:150ms]" />
                  <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-emerald-500 [animation-delay:300ms]" />
                </div>
              </div>
            ) : null}

            {/* Error & Retry */}
            {errorState ? (
              <div
                role="alert"
                className="rounded-2xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs text-red-700"
              >
                <p>{errorState.message}</p>
                {errorState.failedText ? (
                  <button
                    type="button"
                    onClick={handleRetry}
                    disabled={isSending}
                    className="mt-1.5 font-semibold text-red-800 underline hover:no-underline"
                  >
                    Retry message
                  </button>
                ) : null}
              </div>
            ) : null}

            <div ref={messagesEndRef} />
          </div>

          {/* Input / Auth Gate */}
          <div className="border-t border-emerald-100 bg-white p-3">
            {!isPending && !isAuthenticated ? (
              <div className="flex items-center justify-between gap-3 rounded-2xl bg-emerald-50/70 px-3.5 py-2.5 text-xs">
                <span className="text-zinc-700">
                  Sign in to ask the AI recycling assistant.
                </span>
                <Link
                  href="/login"
                  className="shrink-0 rounded-full bg-emerald-600 px-3.5 py-1.5 font-semibold text-white hover:bg-emerald-700"
                >
                  Login
                </Link>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="flex items-end gap-2">
                <label htmlFor="chatbot-input" className="sr-only">
                  Ask a recycling question
                </label>
                <textarea
                  id="chatbot-input"
                  rows={1}
                  maxLength={MAX_MESSAGE_LENGTH}
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  onKeyDown={handleKeyDown}
                  disabled={isSending || isPending}
                  placeholder="Ask about recycling... (Enter to send)"
                  className="max-h-24 min-h-[40px] flex-1 resize-none rounded-2xl border border-zinc-200 px-3.5 py-2.5 text-sm text-zinc-900 outline-none focus:border-emerald-600 disabled:bg-zinc-50"
                />
                <button
                  type="submit"
                  disabled={isSending || isPending || !input.trim()}
                  aria-label="Send message"
                  className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-emerald-600 text-white transition-colors hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  <svg
                    className="h-4 w-4"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    aria-hidden="true"
                  >
                    <path d="M22 2L11 13" />
                    <path d="M22 2l-7 20-4-9-9-4 20-7z" />
                  </svg>
                </button>
              </form>
            )}
          </div>
        </section>
      ) : null}

      {/* Floating Launcher Button */}
      <button
        type="button"
        onClick={() => setIsOpen((prev) => !prev)}
        aria-expanded={isOpen}
        aria-label={isOpen ? "Close AI Recycling Assistant" : "Open AI Recycling Assistant"}
        className="inline-flex h-13 items-center gap-2 rounded-full bg-emerald-600 px-5 text-sm font-semibold text-white shadow-lg transition-all hover:bg-emerald-700 hover:shadow-xl"
      >
        <svg
          className="h-5 w-5 shrink-0"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <path d="M12 8V4H8" />
          <rect width="16" height="12" x="4" y="8" rx="2" />
          <path d="M2 14h2" />
          <path d="M20 14h2" />
          <path d="M15 13v2" />
          <path d="M9 13v2" />
        </svg>
        <span className="hidden sm:inline">
          {isOpen ? "Close Assistant" : "Recycling AI"}
        </span>
      </button>
    </div>
  );
}
