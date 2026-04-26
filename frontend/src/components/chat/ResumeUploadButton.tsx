"use client";

import { useRef } from "react";
import { Paperclip } from "lucide-react";

import { Button } from "@/components/ui";

interface ResumeUploadButtonProps {
  onSelect: (file: File) => void;
}

export function ResumeUploadButton({ onSelect }: ResumeUploadButtonProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);

  return (
    <>
      <input
        ref={fileInputRef}
        type="file"
        accept="application/pdf,.pdf"
        className="hidden"
        onChange={(event) => {
          const file = event.target.files?.[0];
          if (!file) return;
          onSelect(file);
          event.currentTarget.value = "";
        }}
      />
      <Button
        type="button"
        variant="ghost"
        size="icon"
        aria-label="Attach resume"
        onClick={() => fileInputRef.current?.click()}
      >
        <Paperclip className="h-5 w-5" />
      </Button>
    </>
  );
}
