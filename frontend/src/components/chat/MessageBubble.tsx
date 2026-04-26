"use client";

import { useMemo } from "react";
import { Copy, RotateCcw } from "lucide-react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";

import { Avatar, AvatarFallback, AvatarImage, Button } from "@/components/ui";
import { RoadmapCard } from "@/components/chat/RoadmapCard";
import { formatMessageTime, getInitials, parseRoadmapContent } from "@/lib/utils";
import { useChatStore } from "@/store/chatStore";
import type { Message } from "@/types/chat";

interface MessageBubbleProps {
  message: Message;
}

export function MessageBubble({ message }: MessageBubbleProps) {
  const user = useChatStore((state) => state.user);
  const sendMessage = useChatStore((state) => state.sendMessage);
  const roadmap = useMemo(() => parseRoadmapContent(message.content), [message.content]);
  const copyValue = roadmap?.raw_markdown || message.content;

  if (message.role === "user") {
    return (
      <div className="group animate-in flex justify-end gap-3 px-4 sm:px-0">
        <div className="max-w-[85%] sm:max-w-[70%]">
          <div className="message-user rounded-[24px] px-5 py-3.5 text-sm leading-7 text-foreground">
            {message.content}
          </div>
          <div className="mt-1.5 flex items-center justify-end gap-3 px-2 text-[11px] font-medium text-muted/60 opacity-0 transition-opacity group-hover:opacity-100">
            <span>{formatMessageTime(message.created_at)}</span>
            <button 
              className="hover:text-accent transition-colors"
              onClick={() => void navigator.clipboard.writeText(copyValue)}
            >
              <Copy className="h-3 w-3" />
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="group animate-in flex gap-4 px-4 sm:px-0" style={{ animationDelay: "150ms" }}>
      <div className="mt-1.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-accent/10 border border-accent/20">
        <img src="/logo.svg" alt="CareerForge AI" className="h-4.5 w-4.5" />
      </div>
      <div className="min-w-0 flex-1">
        {message.content_type === "roadmap" && roadmap ? (
          <div className="mt-1">
            <RoadmapCard
              conversationId={message.conversation_id}
              messageId={message.id}
              roadmap={roadmap}
            />
          </div>
        ) : (
          <div className="message-ai chat-markdown pt-1.5 text-foreground">
            <ReactMarkdown remarkPlugins={[remarkGfm]}>{message.content}</ReactMarkdown>
          </div>
        )}
        <div className="mt-4 flex items-center gap-4 text-[11px] font-medium text-muted/60 opacity-0 transition-opacity group-hover:opacity-100">
          <div className="flex items-center gap-1.5">
            <span>{formatMessageTime(message.created_at)}</span>
          </div>
          <div className="flex items-center gap-2.5">
            <button 
              className="hover:text-accent flex items-center gap-1 transition-colors"
              onClick={() => void navigator.clipboard.writeText(copyValue)}
            >
              <Copy className="h-3 w-3" />
              <span>Copy</span>
            </button>
            <button 
              className="hover:text-accent flex items-center gap-1 transition-colors"
              onClick={() => void sendMessage(roadmap?.raw_markdown || message.content)}
            >
              <RotateCcw className="h-3 w-3" />
              <span>Regenerate</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
