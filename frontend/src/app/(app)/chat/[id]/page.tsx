"use client";

import { ChatWindow } from "@/components/chat/ChatWindow";
import { InputBar } from "@/components/chat/InputBar";
import { useChat } from "@/hooks/useChat";

export default function ConversationPage({
  params
}: {
  params: { id: string };
}) {
  useChat(params.id);

  return (
    <div className="flex h-full min-h-0 flex-1 flex-col">
      <ChatWindow />
      <InputBar />
    </div>
  );
}
