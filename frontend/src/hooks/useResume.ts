"use client";

import { useChatStore } from "@/store/chatStore";

export function useResume() {
  const uploadedResume = useChatStore((state) => state.uploadedResume);
  const uploadResume = useChatStore((state) => state.uploadResume);
  const deleteResume = useChatStore((state) => state.deleteResume);
  const resumeForCurrentChat = useChatStore((state) => state.resumeForCurrentChat);
  const setResumeForCurrentChat = useChatStore((state) => state.setResumeForCurrentChat);

  return {
    uploadedResume,
    uploadResume,
    deleteResume,
    resumeForCurrentChat,
    setResumeForCurrentChat
  };
}
