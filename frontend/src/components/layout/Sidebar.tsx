"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Menu, Plus, Settings2, SquarePen } from "lucide-react";

import {
  Avatar,
  AvatarFallback,
  AvatarImage,
  Button,
  ErrorBoundary
} from "@/components/ui";
import { useAuth } from "@/hooks/useAuth";
import { useChatHistory } from "@/hooks/useChatHistory";
import { getInitials } from "@/lib/utils";
import { useChatStore } from "@/store/chatStore";
import { SidebarItem } from "@/components/layout/SidebarItem";
import type { ConversationSummary } from "@/types/chat";

interface SidebarProps {
  mobileOpen: boolean;
  onToggleMobile: () => void;
  onCloseMobile: () => void;
}

function SidebarContent({
  onNavigate,
  onToggle
}: {
  onNavigate?: () => void;
  onToggle?: () => void;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const { user } = useAuth();
  const { groupedConversations } = useChatHistory();

  const setActiveConversation = useChatStore((state) => state.setActiveConversation);
  const setComposerText = useChatStore((state) => state.setComposerText);
  const deleteConversation = useChatStore((state) => state.deleteConversation);
  const renameConversation = useChatStore((state) => state.renameConversation);

  const openConversation = (conversation: ConversationSummary) => {
    setActiveConversation(conversation.id);
    router.push(`/chat/${conversation.id}`);
    onNavigate?.();
  };

  const handleNewChat = () => {
    setActiveConversation(null);
    setComposerText("");
    router.push("/chat");
    onNavigate?.();
  };

  return (
    <div className="sidebar-glass flex h-full flex-col px-3.5 py-4">
      {/* ── Header ── */}
      <div className="mb-6 flex items-center justify-between px-1">
        <div className="flex items-center gap-3">
          <div className="flex h-9 w-9 items-center justify-center rounded-2xl bg-accent/15 border border-accent/20 shadow-[0_0_15px_-3px_rgba(139,92,246,0.2)]">
            <img src="/logo.svg" alt="CareerForge AI" className="h-5 w-5" />
          </div>
          <div>
            <p className="font-display text-[15px] font-bold leading-none tracking-tight text-foreground">CareerForge</p>
            <p className="mt-1 text-[9px] font-bold uppercase tracking-[0.15em] text-muted/60">Transition Engine</p>
          </div>
        </div>

        <button
          type="button"
          className="flex h-8 w-8 items-center justify-center rounded-lg text-muted/60 hover:bg-accent/10 hover:text-accent transition-all"
          aria-label="Create new chat"
          onClick={handleNewChat}
        >
          <SquarePen className="h-[18px] w-[18px]" />
        </button>
      </div>

      {/* ── New Chat Button ── */}
      <Button
        className="btn-primary-glow mb-8 w-full gap-2 rounded-2xl h-11 text-sm font-semibold tracking-wide"
        onClick={handleNewChat}
      >
        <Plus className="h-4 w-4 stroke-[3px]" />
        New Chat
      </Button>

      {/* ── Scrollable Chat History ── */}
      <div className="flex-1 overflow-y-auto px-1 space-y-7 sidebar-scroll pr-2">
        {Object.entries(groupedConversations).map(([label, conversations]) => (
          <div key={label}>
            <p className="mb-3 px-2 text-[10px] font-bold uppercase tracking-[0.25em] text-muted/40">
              {label}
            </p>
            <div className="space-y-1.5">
              {conversations.map((conversation) => (
                <SidebarItem
                  key={conversation.id}
                  conversation={conversation}
                  active={pathname === `/chat/${conversation.id}`}
                  onClick={() => openConversation(conversation)}
                  onRename={() => {
                    const title = window.prompt("Rename conversation", conversation.title);
                    if (!title?.trim()) return;
                    void renameConversation(conversation.id, title.trim());
                  }}
                  onDelete={() => {
                    if (!window.confirm("Delete this conversation?")) return;
                    void deleteConversation(conversation.id);
                    if (pathname === `/chat/${conversation.id}`) {
                      router.push("/chat");
                    }
                  }}
                  onShare={() => {
                    const url = `${window.location.origin}/chat/${conversation.id}`;
                    void navigator.clipboard.writeText(url);
                  }}
                />
              ))}
            </div>
          </div>
        ))}
      </div>

      {/* ── Bottom User Card ── */}
      <div className="mt-4 rounded-2xl bg-surface/40 border border-border/40 p-2.5 backdrop-blur-md">
        <div className="flex items-center gap-3">
          <div className="relative">
            <Avatar className="h-9 w-9 border-2 border-accent/20">
              <AvatarImage src={user?.avatar_url || undefined} alt={user?.name || "User avatar"} />
              <AvatarFallback className="bg-accent/10 text-accent font-bold">{getInitials(user?.name || "CF")}</AvatarFallback>
            </Avatar>
            <div className="absolute -right-0.5 -bottom-0.5 h-3 w-3 rounded-full border-2 border-sidebar-bg bg-emerald-500 shadow-sm" />
          </div>
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-semibold text-foreground/90">{user?.name || "Guest User"}</p>
            <p className="truncate text-[10px] font-medium text-muted/60">{user?.email || "Free Tier Account"}</p>
          </div>
          <Link
            href="/settings"
            className="flex h-8 w-8 items-center justify-center rounded-lg text-muted/40 hover:bg-white/5 hover:text-foreground transition-all"
          >
            <Settings2 className="h-4 w-4" />
          </Link>
        </div>
      </div>
    </div>
  );
}

export function Sidebar({ mobileOpen, onToggleMobile, onCloseMobile }: SidebarProps) {
  return (
    <ErrorBoundary label="Sidebar">
      {/* Desktop: rendered inside layout's width container */}
      <div className="hidden h-full md:block">
        <SidebarContent onToggle={onToggleMobile} />
      </div>

      {/* Mobile: overlay drawer */}
      <div
        className={`fixed inset-0 z-40 transition-opacity duration-300 md:hidden ${
          mobileOpen ? "pointer-events-auto" : "pointer-events-none"
        }`}
      >
        <div
          className={`absolute inset-0 bg-black/60 backdrop-blur-sm transition-opacity duration-300 ${
            mobileOpen ? "opacity-100" : "opacity-0"
          }`}
          onClick={onCloseMobile}
        />
        <div
          className={`absolute inset-y-0 left-0 w-[280px] transform shadow-2xl transition-transform duration-300 ease-[cubic-bezier(.4,0,.2,1)] ${
            mobileOpen ? "translate-x-0" : "-translate-x-full"
          }`}
        >
          <SidebarContent onNavigate={mobileOpen ? onCloseMobile : onToggleMobile} />
        </div>
      </div>
    </ErrorBoundary>
  );
}