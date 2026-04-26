"use client";

import * as AvatarPrimitive from "@radix-ui/react-avatar";

import { cn } from "@/lib/utils";

export function Avatar({
  className,
  ...props
}: React.ComponentPropsWithoutRef<typeof AvatarPrimitive.Root>) {
  return (
    <AvatarPrimitive.Root
      className={cn(
        "relative flex h-10 w-10 shrink-0 overflow-hidden rounded-full border border-white/10 bg-surface/90",
        className
      )}
      {...props}
    />
  );
}

export function AvatarImage(
  props: React.ComponentPropsWithoutRef<typeof AvatarPrimitive.Image>
) {
  return <AvatarPrimitive.Image className="h-full w-full object-cover" {...props} />;
}

export function AvatarFallback(
  props: React.ComponentPropsWithoutRef<typeof AvatarPrimitive.Fallback>
) {
  return (
    <AvatarPrimitive.Fallback
      className="flex h-full w-full items-center justify-center bg-accent/20 text-sm font-semibold text-foreground"
      {...props}
    />
  );
}
