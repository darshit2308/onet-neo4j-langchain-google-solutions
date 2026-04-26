"use client";

import { useEffect } from "react";

import { useChatStore } from "@/store/chatStore";

export function useChat(conversationId?: string) {
  const loadConversation = useChatStore((state) => state.loadConversation);
  const setActiveConversation = useChatStore((state) => state.setActiveConversation);

  useEffect(() => {
    if (!conversationId) return;
    void loadConversation(conversationId);
    setActiveConversation(conversationId);
  }, [conversationId, loadConversation, setActiveConversation]);

  return useChatStore();
}
