"use client";

import { useEffect, useRef } from "react";
import { ArrowUp, X } from "lucide-react";

import { ResumeUploadButton } from "@/components/chat/ResumeUploadButton";
import { Badge, Button, Card, Textarea } from "@/components/ui";
import { useResume } from "@/hooks/useResume";
import { useChatStore } from "@/store/chatStore";

export function InputBar() {
  const composerText = useChatStore((state) => state.composerText);
  const setComposerText = useChatStore((state) => state.setComposerText);
  const sendMessage = useChatStore((state) => state.sendMessage);
  const isGenerating = useChatStore((state) => state.isGenerating);
  const stopGeneration = useChatStore((state) => state.stopGeneration);
  const textAreaRef = useRef<HTMLTextAreaElement>(null);
  const { uploadedResume, uploadResume, deleteResume, resumeForCurrentChat, setResumeForCurrentChat } =
    useResume();

  useEffect(() => {
    const textarea = textAreaRef.current;
    if (!textarea) return;
    textarea.style.height = "auto";
    textarea.style.height = `${Math.min(textarea.scrollHeight, 240)}px`;
  }, [composerText]);

  return (
    <div className="bg-gradient-to-t from-app via-app/80 to-transparent px-4 pb-6 pt-10 md:px-8 shrink-0">
      <div className="mx-auto max-w-3xl">
        <div className="input-pill flex items-end gap-2 rounded-[26px] p-2 pr-3">
          <div className="flex h-11 items-center px-1">
            <ResumeUploadButton onSelect={(file) => void uploadResume(file)} />
          </div>
          <div className="flex-1 py-2">
            <Textarea
              ref={textAreaRef}
              aria-label="Ask CareerForge AI"
              placeholder="Type your career question..."
              className="min-h-[44px] w-full resize-none bg-transparent px-1 text-[15px] leading-relaxed text-foreground placeholder:text-muted/50 focus:outline-none"
              value={composerText}
              rows={1}
              onChange={(event) => setComposerText(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === "Enter" && !event.shiftKey) {
                  event.preventDefault();
                  if (composerText.trim()) void sendMessage(composerText);
                }
              }}
            />
          </div>
          <div className="flex h-11 items-center">
            <Button
              type="button"
              size="icon"
              aria-label="Send message"
              className="btn-primary-glow h-9 w-9 shrink-0 rounded-full"
              disabled={!composerText.trim() || isGenerating}
              onClick={() => void sendMessage(composerText)}
            >
              <ArrowUp className="h-5 w-5 stroke-[2.5px]" />
            </Button>
          </div>
        </div>

        {(uploadedResume?.file_name || resumeForCurrentChat) && (
          <div className="mt-3 flex justify-center px-4">
            {uploadedResume?.file_name ? (
              <Badge className="gap-2 border-accent/20 bg-accent/5 px-3 py-1 text-[11px] font-medium text-foreground backdrop-blur-md">
                <span className="opacity-80">Resume:</span>
                <span className="truncate max-w-[200px]">{uploadedResume.file_name}</span>
                <button
                  type="button"
                  className="ml-1 hover:text-danger transition-colors"
                  onClick={() => {
                    setResumeForCurrentChat(null);
                    void deleteResume();
                  }}
                >
                  <X className="h-3 w-3" />
                </button>
              </Badge>
            ) : null}
          </div>
        )}

        {isGenerating && (
          <div className="mt-4 flex justify-center">
            <Button 
              variant="outline" 
              className="rounded-full border-border/60 bg-surface/50 px-6 py-2 text-xs font-medium backdrop-blur-md hover:bg-danger/10 hover:text-danger hover:border-danger/30 transition-all"
              onClick={stopGeneration}
            >
              <span className="mr-2 h-2 w-2 animate-pulse rounded-full bg-danger" />
              Stop generating
            </Button>
          </div>
        )}
        <p className="mt-4 text-center text-[10px] font-medium tracking-wide uppercase opacity-30">
          CareerForge AI • Powered by LangGraph
        </p>
      </div>
    </div>
  );
}
