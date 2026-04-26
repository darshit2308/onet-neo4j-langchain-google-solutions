"use client";

import * as React from "react";

import { cn } from "@/lib/utils";

export const Input = React.forwardRef<HTMLInputElement, React.InputHTMLAttributes<HTMLInputElement>>(
  ({ className, ...props }, ref) => (
    <input
      ref={ref}
      className={cn(
        "h-11 w-full rounded-2xl border border-border/100 bg-surface/70 px-4 text-sm text-foreground outline-none transition placeholder:text-muted focus:border-accent/80 focus:ring-2 focus:ring-accent/25",
        className
      )}
      {...props}
    />
  )
);

Input.displayName = "Input";
