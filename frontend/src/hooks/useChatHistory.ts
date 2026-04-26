"use client";

import { useEffect, useMemo } from "react";

import { groupConversations } from "@/lib/utils";
import { useChatStore } from "@/store/chatStore";

export function useChatHistory() {
  const conversations = useChatStore((state) => state.conversations);
  const loadHistory = useChatStore((state) => state.loadHistory);

  useEffect(() => {
    void loadHistory();
  }, [loadHistory]);

  return useMemo(
    () => ({
      conversations,
      groupedConversations: groupConversations(conversations)
    }),
    [conversations]
  );
}
