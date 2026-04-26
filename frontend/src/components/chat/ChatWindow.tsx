"use client";

import { useEffect, useMemo, useRef } from "react";
import { Compass, Sparkles } from "lucide-react";

import { ErrorBoundary } from "@/components/ui";
import { MessageBubble } from "@/components/chat/MessageBubble";
import { StreamingDots } from "@/components/chat/StreamingDots";
import { useChatStore } from "@/store/chatStore";

const SUGGESTIONS = [
  "Map my career transition to UX Design",
  "Salary insights for my target role",
  "Best courses for Data Science",
  "Portfolio project ideas for product analytics"
];

export function ChatWindow() {
  const activeConversationId = useChatStore((state) => state.activeConversationId);
  const messages = useChatStore((state) =>
    activeConversationId ? state.messages[activeConversationId] || [] : []
  );
  const streamingText = useChatStore((state) => state.streamingText);
  const isGenerating = useChatStore((state) => state.isGenerating);
  const setComposerText = useChatStore((state) => state.setComposerText);
  const sendMessage = useChatStore((state) => state.sendMessage);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    containerRef.current?.scrollTo({
      top: containerRef.current.scrollHeight,
      behavior: "smooth"
    });
  }, [messages, streamingText]);

  const lastUserMessage = useMemo(
    () => [...messages].reverse().find((message) => message.role === "user"),
    [messages]
  );

  return (
    <ErrorBoundary label="ChatWindow">
      <div ref={containerRef} className="flex-1 overflow-y-auto px-4 pb-8 pt-6 md:px-8">
        <div className="mx-auto flex max-w-3xl flex-col gap-8">
          {!messages.length && !isGenerating ? (
            <div className="flex min-h-[60vh] flex-col items-center justify-center text-center animate-in">
              <div className="mb-8 flex h-20 w-20 items-center justify-center rounded-3xl bg-accent/10 border border-accent/20 shadow-[0_0_30px_-5px_rgba(139,92,246,0.3)]">
                <Compass className="h-10 w-10 text-accent" />
              </div>
              <h1 className="font-display text-4xl font-bold tracking-tight text-foreground">
                CareerForge <span className="text-transparent bg-clip-text bg-gradient-to-r from-accent to-pink-500">AI</span>
              </h1>
              <p className="mt-4 max-w-xl text-[15px] leading-relaxed text-muted/80">
                Intelligent career transition guidance powered by a live 15-agent graph.
              </p>
              <div className="mt-12 grid w-full max-w-2xl gap-4 sm:grid-cols-2">
                {SUGGESTIONS.map((suggestion, i) => (
                  <button
                    key={suggestion}
                    type="button"
                    onClick={() => setComposerText(suggestion)}
                    className="group glass-panel rounded-[24px] p-5 text-left transition-all duration-300 hover:border-accent/40 hover:shadow-[0_8px_30px_-5px_rgba(139,92,246,0.15)] hover:-translate-y-1"
                    style={{ animationDelay: `${i * 100}ms` }}
                  >
                    <div className="mb-4 flex h-8 w-8 items-center justify-center rounded-full bg-accent/10 text-accent transition-transform duration-300 group-hover:scale-110 group-hover:bg-accent/20">
                      <Sparkles className="h-4 w-4" />
                    </div>
                    <p className="text-[13px] font-medium leading-relaxed text-foreground/90">{suggestion}</p>
                  </button>
                ))}
              </div>
            </div>
          ) : (
            <>
              {messages.map((message) => (
                <MessageBubble key={message.id} message={message} />
              ))}
              {isGenerating && (
                <div className="flex gap-4">
                  <div className="mt-1 flex h-8 w-8 items-center justify-center rounded-xl bg-accent/15">
                    <img src="/logo.svg" alt="CareerForge AI" className="h-5 w-5" />
                  </div>
                  <div className="min-w-0 flex-1 text-sm leading-7 text-foreground">
                    {streamingText ? (
                      <>
                        {streamingText}
                        <span className="ml-1 inline-block animate-cursor-blink">█</span>
                      </>
                    ) : (
                      <StreamingDots />
                    )}
                  </div>
                </div>
              )}
              {!isGenerating && lastUserMessage && (
                <div className="flex justify-start">
                  <button
                    type="button"
                    onClick={() => void sendMessage(lastUserMessage.content)}
                    className="rounded-full border border-border/100 bg-white/5 px-4 py-2 text-sm text-muted transition hover:border-accent/50 hover:text-foreground"
                  >
                    Regenerate response
                  </button>
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </ErrorBoundary>
  );
}
