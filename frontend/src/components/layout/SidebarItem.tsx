"use client";

import { Edit3, MoreHorizontal, Share2, Trash2 } from "lucide-react";

import { cn } from "@/lib/utils";
import type { ConversationSummary } from "@/types/chat";

interface SidebarItemProps {
  conversation: ConversationSummary;
  active: boolean;
  onClick: () => void;
  onRename: () => void;
  onDelete: () => void;
  onShare: () => void;
}

export function SidebarItem({
  conversation,
  active,
  onClick,
  onRename,
  onDelete,
  onShare
}: SidebarItemProps) {
  return (
    <div
      className={cn(
        "group relative flex items-center gap-2 rounded-[14px] px-3 py-2.5 text-[13px] font-medium transition-all duration-200 hover:bg-accent/5",
        active ? "nav-item-active" : "text-muted hover:text-foreground"
      )}
    >
      <button
        type="button"
        onClick={onClick}
        className="min-w-0 flex-1 text-left"
      >
        <p className="truncate">{conversation.title}</p>
      </button>
      
      <div className={cn(
        "flex items-center gap-1 opacity-0 transition-opacity duration-200 group-hover:opacity-100",
        active ? "text-accent/60" : "text-muted/40"
      )}>
        <button 
          aria-label="Rename" 
          onClick={onRename}
          className="p-1 hover:text-foreground transition-colors"
        >
          <Edit3 className="h-3.5 w-3.5" />
        </button>
        <button 
          aria-label="Delete" 
          onClick={onDelete}
          className="p-1 hover:text-danger transition-colors"
        >
          <Trash2 className="h-3.5 w-3.5" />
        </button>
      </div>

      {active && (
        <div className="absolute left-[-6px] top-[20%] bottom-[20%] w-[3px] rounded-full bg-accent" />
      )}
    </div>
  );
}
