"use client";

import { useEffect, useRef, useState } from "react";
import {
  ArrowUp,
  RotateCcw,
  Sparkles,
  ThumbsDown,
  ThumbsUp,
  X,
} from "lucide-react";

import {
  Sheet,
  SheetClose,
  SheetContent,
  SheetTitle,
} from "@/components/ui/sheet";
import {
  ASSISTANT_GREETING,
  ASSISTANT_NAME,
  ASSISTANT_SUGGESTIONS,
} from "@/lib/ai/assistant-copy";
import { cn } from "@/lib/utils";

type Rating = "up" | "down";

interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  /** Coarena reply id, used to rate the answer. */
  requestId?: string;
  feedback?: Rating;
  feedbackPending?: boolean;
}

interface AssistantSheetProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

function createId() {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) {
    return crypto.randomUUID();
  }
  return Math.random().toString(36).slice(2);
}

function TypingIndicator() {
  return (
    <div
      className="flex w-fit items-center gap-1.5 rounded-2xl rounded-bl-md bg-secondary px-4 py-3"
      role="status"
      aria-label={`${ASSISTANT_NAME} is typing`}
    >
      {[0, 1, 2].map((dot) => (
        <span
          key={dot}
          className="size-1.5 rounded-full bg-stone motion-safe:animate-pulse"
          style={{ animationDelay: `${dot * 160}ms` }}
        />
      ))}
    </div>
  );
}

export function AssistantSheet({ open, onOpenChange }: AssistantSheetProps) {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState("");
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const listRef = useRef<HTMLDivElement | null>(null);
  const inputRef = useRef<HTMLTextAreaElement | null>(null);

  useEffect(() => {
    if (!open) return;
    const timer = setTimeout(() => inputRef.current?.focus(), 180);
    return () => clearTimeout(timer);
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const node = listRef.current;
    if (!node) return;
    node.scrollTo({ top: node.scrollHeight, behavior: "smooth" });
  }, [messages, pending, open]);

  async function requestReply(history: ChatMessage[]) {
    setPending(true);
    setError(null);

    try {
      const response = await fetch("/api/assistant", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          messages: history.map(({ role, content }) => ({ role, content })),
        }),
      });

      const data = (await response.json().catch(() => null)) as {
        reply?: unknown;
        id?: unknown;
        error?: unknown;
      } | null;

      if (!response.ok || typeof data?.reply !== "string") {
        throw new Error(
          typeof data?.error === "string"
            ? data.error
            : "The assistant could not answer right now. Please try again.",
        );
      }

      setMessages((current) => [
        ...current,
        {
          id: createId(),
          role: "assistant",
          content: data.reply as string,
          requestId: typeof data.id === "string" ? data.id : undefined,
        },
      ]);
    } catch (caught) {
      setError(
        caught instanceof Error
          ? caught.message
          : "Something went wrong. Please try again.",
      );
    } finally {
      setPending(false);
    }
  }

  function send(text: string) {
    const content = text.trim();
    if (!content || pending) return;

    const next: ChatMessage[] = [
      ...messages,
      { id: createId(), role: "user", content },
    ];

    setMessages(next);
    setInput("");
    void requestReply(next);
  }

  function retry() {
    if (pending || messages.length === 0) return;
    void requestReply(messages);
  }

  function reset() {
    setMessages([]);
    setInput("");
    setError(null);
    inputRef.current?.focus();
  }

  async function rate(messageId: string, rating: Rating) {
    const message = messages.find((item) => item.id === messageId);
    if (
      !message?.requestId ||
      message.feedback ||
      message.feedbackPending ||
      pending
    ) {
      return;
    }

    setMessages((current) =>
      current.map((item) =>
        item.id === messageId ? { ...item, feedbackPending: true } : item,
      ),
    );

    try {
      const response = await fetch("/api/assistant/feedback", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          requestId: message.requestId,
          rating,
        }),
      });

      if (!response.ok) throw new Error("feedback failed");

      setMessages((current) =>
        current.map((item) =>
          item.id === messageId
            ? { ...item, feedback: rating, feedbackPending: false }
            : item,
        ),
      );
    } catch {
      setMessages((current) =>
        current.map((item) =>
          item.id === messageId
            ? { ...item, feedbackPending: false }
            : item,
        ),
      );
      setError("Could not send feedback. Please try again.");
    }
  }

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent
        side="right"
        showCloseButton={false}
        className="w-full max-w-full gap-0 bg-white p-0 sm:max-w-[27rem]"
      >
        <div className="flex items-center justify-between border-b border-line px-5 py-4">
          <div className="flex items-center gap-3">
            <span className="flex size-8 items-center justify-center rounded-full bg-ink text-white">
              <Sparkles className="size-3.5" strokeWidth={1.7} />
            </span>
            <div>
              <SheetTitle className="text-[0.8125rem] font-medium tracking-[0.12em] uppercase">
                {ASSISTANT_NAME}
              </SheetTitle>
              <p className="mt-0.5 text-[0.6875rem] leading-none text-muted-foreground">
                Answers from the studio
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1">
            {messages.length > 0 ? (
              <button
                type="button"
                onClick={reset}
                className="focus-ring flex size-11 items-center justify-center rounded-full text-ink transition-colors hover:bg-secondary"
                aria-label="Start a new conversation"
              >
                <RotateCcw className="size-4" strokeWidth={1.6} />
              </button>
            ) : null}

            <SheetClose
              render={
                <button
                  type="button"
                  className="focus-ring -mr-1 flex size-11 items-center justify-center rounded-full text-ink transition-colors hover:bg-secondary"
                />
              }
            >
              <X className="size-4" strokeWidth={1.6} />
              <span className="sr-only">Close assistant</span>
            </SheetClose>
          </div>
        </div>

        <div
          ref={listRef}
          className="flex-1 overflow-y-auto overscroll-contain px-5 py-5"
        >
          {messages.length === 0 ? (
            <div>
              <span className="flex size-10 items-center justify-center rounded-full bg-secondary">
                <Sparkles className="size-4 text-ink" strokeWidth={1.6} />
              </span>
              <p className="mt-4 text-[1.0625rem] font-medium tracking-[-0.02em] text-ink">
                How can we help?
              </p>
              <p className="mt-1.5 max-w-[34ch] text-sm leading-relaxed text-muted-foreground">
                {ASSISTANT_GREETING}
              </p>

              <div className="mt-5 flex flex-wrap gap-2">
                {ASSISTANT_SUGGESTIONS.map((suggestion) => (
                  <button
                    key={suggestion}
                    type="button"
                    onClick={() => send(suggestion)}
                    className="focus-ring inline-flex min-h-11 items-center rounded-full border border-line px-3 text-left text-xs text-ink transition-colors hover:bg-secondary"
                  >
                    {suggestion}
                  </button>
                ))}
              </div>
            </div>
          ) : (
            <ul className="space-y-4" aria-live="polite" aria-relevant="additions">
              {messages.map((message) => (
                <li
                  key={message.id}
                  className={cn(
                    "flex flex-col",
                    message.role === "user" ? "items-end" : "items-start",
                  )}
                >
                  <div
                    className={cn(
                      "max-w-[88%] px-4 py-2.5 text-[0.875rem] leading-relaxed whitespace-pre-wrap",
                      message.role === "user"
                        ? "rounded-2xl rounded-br-md bg-ink text-white"
                        : "rounded-2xl rounded-bl-md bg-secondary text-ink",
                    )}
                  >
                    {message.content}
                  </div>

                  {message.role === "assistant" && message.requestId ? (
                    <div className="mt-1 flex items-center gap-0.5">
                      <button
                        type="button"
                        onClick={() => rate(message.id, "up")}
                        disabled={Boolean(
                          message.feedback || message.feedbackPending,
                        )}
                        aria-label="Rate this reply helpful"
                        aria-pressed={message.feedback === "up"}
                        className={cn(
                          "focus-ring flex size-9 items-center justify-center rounded-full transition-colors hover:bg-secondary disabled:pointer-events-none",
                          message.feedback === "up"
                            ? "text-ink"
                            : "text-stone",
                        )}
                      >
                        <ThumbsUp className="size-3.5" strokeWidth={1.6} />
                      </button>
                      <button
                        type="button"
                        onClick={() => rate(message.id, "down")}
                        disabled={Boolean(
                          message.feedback || message.feedbackPending,
                        )}
                        aria-label="Rate this reply unhelpful"
                        aria-pressed={message.feedback === "down"}
                        className={cn(
                          "focus-ring flex size-9 items-center justify-center rounded-full transition-colors hover:bg-secondary disabled:pointer-events-none",
                          message.feedback === "down"
                            ? "text-ink"
                            : "text-stone",
                        )}
                      >
                        <ThumbsDown className="size-3.5" strokeWidth={1.6} />
                      </button>
                      {message.feedback ? (
                        <span className="ml-1 text-[0.6875rem] text-muted-foreground">
                          Thanks
                        </span>
                      ) : null}
                    </div>
                  ) : null}
                </li>
              ))}

              {pending ? (
                <li>
                  <TypingIndicator />
                </li>
              ) : null}
            </ul>
          )}
        </div>

        {error ? (
          <div
            role="alert"
            className="mx-5 mb-3 flex items-start justify-between gap-3 rounded-xl border border-line bg-paper px-3 py-2.5 text-xs leading-relaxed text-ink"
          >
            <span>{error}</span>
            {messages.length > 0 ? (
              <button
                type="button"
                onClick={retry}
                disabled={pending}
                className="shrink-0 font-medium underline underline-offset-2 disabled:opacity-50"
              >
                Try again
              </button>
            ) : null}
          </div>
        ) : null}

        <form
          onSubmit={(event) => {
            event.preventDefault();
            send(input);
          }}
          className="border-t border-line bg-white px-4 pt-3 pb-4"
        >
          <div className="flex items-end gap-2 rounded-2xl border border-line bg-paper px-3 transition-colors focus-within:border-ink/30">
            <textarea
              ref={inputRef}
              value={input}
              onChange={(event) => setInput(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === "Enter" && !event.shiftKey) {
                  event.preventDefault();
                  send(input);
                }
              }}
              rows={1}
              maxLength={1_000}
              placeholder="Ask about a case, device or order…"
              aria-label={`Message ${ASSISTANT_NAME}`}
              className="max-h-32 min-h-11 flex-1 resize-none bg-transparent py-3 text-[0.9375rem] leading-relaxed text-ink outline-none placeholder:text-muted-foreground"
            />
            <button
              type="submit"
              disabled={!input.trim() || pending}
              className="focus-ring mb-2 flex size-9 shrink-0 items-center justify-center rounded-full bg-primary text-primary-foreground transition-colors hover:bg-primary/90 disabled:pointer-events-none disabled:opacity-30"
            >
              <ArrowUp className="size-4" strokeWidth={1.8} />
              <span className="sr-only">Send message</span>
            </button>
          </div>
          <p className="mt-2 text-center text-[0.625rem] leading-relaxed text-muted-foreground">
            Answers come from our current catalog and policies. For anything else, email the studio.
          </p>
        </form>
      </SheetContent>
    </Sheet>
  );
}
