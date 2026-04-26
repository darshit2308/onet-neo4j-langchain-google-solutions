"use client";

import { useMemo, useState } from "react";
import { CheckCircle2, Circle, LoaderCircle, PanelRightClose, PanelRightOpen } from "lucide-react";

import { Button, Card, Progress } from "@/components/ui";
import { useChatStore } from "@/store/chatStore";
import { cn } from "@/lib/utils";

export function AgentProgressBar() {
  const [collapsed, setCollapsed] = useState(false);
  const agentProgress = useChatStore((state) => state.agentProgress);
  const isGenerating = useChatStore((state) => state.isGenerating);

  const completedCount = useMemo(
    () => agentProgress.filter((entry) => entry.status === "done").length,
    [agentProgress]
  );

  if (!isGenerating) return null;

  return (
    <div className="hidden h-screen w-[320px] shrink-0 border-l border-border/40 bg-app/50 backdrop-blur-3xl xl:block">
      <div className="flex h-full flex-col p-5">
        <div className="mb-8 flex items-center justify-between">
          <div>
            <h2 className="text-[15px] font-bold tracking-tight text-foreground">Agent Pipeline</h2>
            <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-muted/50">15-Step Orchestration</p>
          </div>
          <Button 
            variant="ghost" 
            size="icon" 
            className="h-8 w-8 rounded-lg text-muted/40 hover:bg-accent/10 hover:text-accent"
            onClick={() => setCollapsed((value) => !value)}
          >
            {collapsed ? <PanelRightOpen className="h-5 w-5" /> : <PanelRightClose className="h-5 w-5" />}
          </Button>
        </div>

        <div className="mb-10 px-1">
          <div className="mb-2.5 flex items-center justify-between text-[11px] font-bold tracking-wide">
            <span className="text-foreground/70 uppercase">{completedCount}/15 Complete</span>
            <span className="text-accent">{Math.round((completedCount / 15) * 100)}%</span>
          </div>
          <div className="h-1.5 w-full overflow-hidden rounded-full bg-accent/10">
            <div 
              className="h-full bg-accent transition-all duration-700 ease-out shadow-[0_0_10px_rgba(139,92,246,0.4)]"
              style={{ width: `${(completedCount / 15) * 100}%` }}
            />
          </div>
        </div>

        {!collapsed && (
          <div className="flex-1 space-y-3 overflow-y-auto sidebar-scroll pr-3">
            {agentProgress.map((node) => {
              const isActive = node.status === "running";
              const isDone = node.status === "done";
              
              return (
                <div
                  key={node.node}
                  className={cn(
                    "relative flex items-center gap-4 rounded-2xl border px-4 py-3 transition-all duration-300",
                    isActive 
                      ? "border-accent/40 bg-accent/5 animate-pulse-glow" 
                      : isDone 
                        ? "border-border/30 bg-white/[0.02] opacity-80"
                        : "border-border/20 bg-transparent opacity-40"
                  )}
                >
                  <div className="relative flex h-5 w-5 shrink-0 items-center justify-center">
                    {isDone ? (
                      <CheckCircle2 className="h-5 w-5 text-emerald-500" />
                    ) : isActive ? (
                      <>
                        <div className="absolute inset-0 animate-ping rounded-full bg-accent/40" />
                        <LoaderCircle className="relative h-4 w-4 animate-spin text-accent" />
                      </>
                    ) : (
                      <Circle className="h-4 w-4 text-muted/40" />
                    )}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className={cn(
                      "truncate text-[13px] font-semibold tracking-tight",
                      isActive ? "text-foreground" : isDone ? "text-foreground/70" : "text-muted"
                    )}>
                      {node.node.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase())}
                    </p>
                    <p className={cn(
                      "text-[10px] font-medium uppercase tracking-wider",
                      isActive ? "text-accent" : "text-muted/60"
                    )}>
                      {node.status}
                    </p>
                  </div>
                  {isActive && (
                    <div className="h-1.5 w-1.5 rounded-full bg-accent animate-pulse" />
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
