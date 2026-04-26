"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";

import { ChatWindow } from "@/components/chat/ChatWindow";
import { InputBar } from "@/components/chat/InputBar";
import { useChatStore } from "@/store/chatStore";

export default function NewChatPage() {
  const router = useRouter();
  const activeConversationId = useChatStore((state) => state.activeConversationId);
  const setActiveConversation = useChatStore((state) => state.setActiveConversation);

  useEffect(() => {
    if (activeConversationId && !activeConversationId.startsWith("draft-")) {
      router.replace(`/chat/${activeConversationId}`);
    }
  }, [activeConversationId, router]);

  useEffect(() => {
    setActiveConversation(null);
  }, [setActiveConversation]);

  return (
    <div className="flex h-full min-h-0 flex-1 flex-col">
      <ChatWindow />
      <InputBar />
    </div>
  );
}
