"use client";

import * as React from "react";

import { cn } from "@/lib/utils";

export const Textarea = React.forwardRef<
  HTMLTextAreaElement,
  React.TextareaHTMLAttributes<HTMLTextAreaElement>
>(({ className, ...props }, ref) => (
  <textarea
    ref={ref}
    className={cn(
      "min-h-[44px] w-full resize-none rounded-2xl border border-transparent bg-transparent px-0 py-0 text-sm text-foreground outline-none placeholder:text-muted focus-visible:outline-none",
      className
    )}
    {...props}
  />
));

Textarea.displayName = "Textarea";
