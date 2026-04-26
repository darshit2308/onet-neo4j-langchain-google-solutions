"use client";

import { Menu } from "lucide-react";

import { Button, Progress } from "@/components/ui";
import { useChatStore } from "@/store/chatStore";

export function TopBar({
  onToggleSidebar,
  showMenuAlways = false
}: {
  onToggleSidebar: () => void;
  showMenuAlways?: boolean;
}) {
  const conversations = useChatStore((state) => state.conversations);
  const activeConversationId = useChatStore((state) => state.activeConversationId);
  const agentProgress = useChatStore((state) => state.agentProgress);
  const isGenerating = useChatStore((state) => state.isGenerating);

  const title =
    conversations.find((conversation) => conversation.id === activeConversationId)?.title ||
    "CareerForge AI";
  const completed = agentProgress.filter((entry) => entry.status === "done").length;
  const progress = Math.round((completed / agentProgress.length) * 100);

  return (
    <div
      className={`sticky top-0 z-20 border-b border-border/40 bg-app/40 backdrop-blur-2xl supports-[backdrop-filter]:bg-app/20 ${
        showMenuAlways ? "" : "md:hidden"
      }`}
    >
      <div className="flex items-center justify-between px-4 py-3">
        <Button size="icon" variant="ghost" onClick={onToggleSidebar} aria-label="Open sidebar">
          <Menu className="h-5 w-5" />
        </Button>
        <div className="min-w-0 flex-1 px-3">
          <p className="truncate text-center text-sm font-medium text-foreground">{title}</p>
        </div>
        <div className="w-10" />
      </div>
      {isGenerating && (
        <div className="px-4 pb-3">
          <div className="mb-2 flex items-center justify-between text-xs text-muted">
            <span>Running 15 agents...</span>
            <span>{progress}%</span>
          </div>
          <Progress value={progress} />
        </div>
      )}
    </div>
  );
}
