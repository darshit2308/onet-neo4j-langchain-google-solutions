"use client";

import { create } from "zustand";

import { api, API_BASE_URL } from "@/lib/api";
import { clearAuthSession, getAccessToken } from "@/lib/auth";
import { AGENT_NODE_ORDER, type AgentNodeStatus, type ChatStreamEvent } from "@/types/agent";
import type {
  ConversationSummary,
  Message,
  RoadmapActionPlan,
  RoadmapPayload
} from "@/types/chat";
import type { ResumeMetadata, User } from "@/types/user";

interface ChatStoreState {
  user: User | null;
  accessToken: string | null;
  conversations: ConversationSummary[];
  activeConversationId: string | null;
  messages: Record<string, Message[]>;
  composerText: string;
  isGenerating: boolean;
  streamingText: string;
  agentProgress: AgentNodeStatus[];
  abortController: AbortController | null;
  uploadedResume: ResumeMetadata | null;
  resumeForCurrentChat: string | null;
  setSession: (user: User, accessToken: string) => void;
  setUser: (user: User | null) => void;
  setActiveConversation: (conversationId: string | null) => void;
  setComposerText: (text: string) => void;
  setUploadedResume: (resume: ResumeMetadata | null) => void;
  setResumeForCurrentChat: (resumeKey: string | null) => void;
  sendMessage: (text: string) => Promise<void>;
  stopGeneration: () => void;
  loadHistory: () => Promise<void>;
  loadConversation: (id: string) => Promise<void>;
  deleteConversation: (id: string) => Promise<void>;
  renameConversation: (id: string, title: string) => Promise<void>;
  uploadResume: (file: File) => Promise<void>;
  deleteResume: () => Promise<void>;
  updateRoadmapProgress: (
    conversationId: string,
    messageId: string,
    actionPlan: RoadmapActionPlan
  ) => Promise<void>;
  logout: () => void;
}

const buildAgentProgress = (): AgentNodeStatus[] =>
  AGENT_NODE_ORDER.map((node, index) => ({
    node,
    index: index + 1,
    status: "pending"
  }));

const parseRoadmapMessage = (message: Message): Message => {
  if (message.content_type !== "roadmap") return message;
  try {
    JSON.parse(message.content);
    return message;
  } catch {
    return {
      ...message,
      content_type: "text"
    };
  }
};

const upsertConversation = (
  conversations: ConversationSummary[],
  nextConversation: ConversationSummary
) => {
  const remaining = conversations.filter((conversation) => conversation.id !== nextConversation.id);
  return [nextConversation, ...remaining];
};

async function consumeSseStream(
  url: string,
  token: string,
  signal: AbortSignal,
  onEvent: (event: ChatStreamEvent | "[DONE]") => void
) {
  const response = await fetch(url, {
    method: "GET",
    headers: {
      Accept: "text/event-stream",
      Authorization: `Bearer ${token}`,
      "Cache-Control": "no-cache"
    },
    signal
  });

  if (!response.ok || !response.body) {
    throw new Error(`SSE request failed with status ${response.status}`);
  }

  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let buffer = "";

  while (true) {
    const { done, value } = await reader.read();
    if (done) {
      if (buffer) {
        const chunks = buffer.split(/\r?\n\r?\n/);
        for (const chunk of chunks) {
          const line = chunk.split(/\r?\n/).find((entry) => entry.startsWith("data:"));
          if (!line) continue;
          const raw = line.replace(/^data:\s*/, "");
          if (raw === "[DONE]") {
            onEvent("[DONE]");
            return;
          }
          try {
            onEvent(JSON.parse(raw) as ChatStreamEvent);
          } catch {}
        }
      }
      break;
    }

    buffer += decoder.decode(value, { stream: true });
    const chunks = buffer.split(/\r?\n\r?\n/);
    buffer = chunks.pop() || "";

    for (const chunk of chunks) {
      const line = chunk
        .split(/\r?\n/)
        .find((entry) => entry.startsWith("data:"));
      if (!line) continue;
      const raw = line.replace(/^data:\s*/, "");
      if (raw === "[DONE]") {
        onEvent("[DONE]");
        return;
      }
      onEvent(JSON.parse(raw) as ChatStreamEvent);
    }
  }
}

async function pollMessageStatus(messageId: string, maxAttempts = 6) {
  for (let attempt = 0; attempt < maxAttempts; attempt += 1) {
    const response = await api.get<{
      message_id: string;
      status: string;
      message?: Message | null;
    }>(`/chat/message/${messageId}/status`);
    if (response.data.message) {
      return response.data.message;
    }
    await new Promise((resolve) => window.setTimeout(resolve, 2000));
  }
  return null;
}

export const useChatStore = create<ChatStoreState>((set, get) => ({
  user: null,
  accessToken: null,
  conversations: [],
  activeConversationId: null,
  messages: {},
  composerText: "",
  isGenerating: false,
  streamingText: "",
  agentProgress: buildAgentProgress(),
  abortController: null,
  uploadedResume: null,
  resumeForCurrentChat: null,
  setSession: (user, accessToken) =>
    set({
      user,
      accessToken,
      uploadedResume: user.resume,
      resumeForCurrentChat: user.resume.file_key
    }),
  setUser: (user) =>
    set((state) => ({
      user,
      uploadedResume: user?.resume || state.uploadedResume
    })),
  setActiveConversation: (conversationId) => set({ activeConversationId: conversationId }),
  setComposerText: (text) => set({ composerText: text }),
  setUploadedResume: (resume) => set({ uploadedResume: resume }),
  setResumeForCurrentChat: (resumeKey) => set({ resumeForCurrentChat: resumeKey }),
  sendMessage: async (text) => {
    const content = text.trim();
    if (!content || get().isGenerating) return;

    const state = get();
    const user = state.user;
    const accessToken = state.accessToken;
    if (!user || !accessToken) return;

    const optimisticConversationId =
      state.activeConversationId || `draft-${Date.now().toString(36)}`;
    const optimisticMessage: Message = {
      id: `local-${Date.now().toString(36)}`,
      conversation_id: optimisticConversationId,
      user_id: user.id,
      role: "user",
      content,
      content_type: "text",
      agent_trace: [],
      created_at: new Date().toISOString()
    };

    const controller = new AbortController();
    set((current) => ({
      activeConversationId: optimisticConversationId,
      composerText: "",
      isGenerating: true,
      streamingText: "",
      agentProgress: buildAgentProgress(),
      abortController: controller,
      messages: {
        ...current.messages,
        [optimisticConversationId]: [
          ...(current.messages[optimisticConversationId] || []),
          optimisticMessage
        ]
      }
    }));

    try {
      const response = await api.post<{
        conversation_id: string;
        message_id: string;
      }>("/chat/start", {
        conversation_id:
          state.activeConversationId && !state.activeConversationId.startsWith("draft-")
            ? state.activeConversationId
            : null,
        message: content,
        current_role: user.preferences.default_current_role,
        target_role: user.preferences.default_target_role,
        resume_key: state.resumeForCurrentChat
      });

      const { conversation_id, message_id } = response.data;
      if (optimisticConversationId !== conversation_id) {
        set((current) => {
          const nextMessages = { ...current.messages };
          nextMessages[conversation_id] = nextMessages[optimisticConversationId] || [];
          delete nextMessages[optimisticConversationId];
          return {
            activeConversationId: conversation_id,
            messages: nextMessages
          };
        });
      }

      const updateAgentStatus = (node: string, status: AgentNodeStatus["status"]) => {
        set((current) => ({
          agentProgress: current.agentProgress.map((entry) =>
            entry.node === node ? { ...entry, status } : entry
          )
        }));
      };

      const finalizeAssistantMessage = async (roadmap: RoadmapPayload) => {
        const assistantMessage: Message = {
          id: message_id,
          conversation_id,
          user_id: user.id,
          role: "assistant",
          content:
            roadmap.meta.intent === "error"
              ? roadmap.raw_markdown
              : JSON.stringify(roadmap),
          content_type: roadmap.meta.intent === "error" ? "text" : "roadmap",
          agent_trace: get().agentProgress,
          created_at: new Date().toISOString(),
          tokens_used: roadmap.raw_markdown.length
        };

        set((current) => ({
          streamingText: "",
          messages: {
            ...current.messages,
            [conversation_id]: [
              ...(current.messages[conversation_id] || []).filter(
                (message) => message.id !== assistantMessage.id
              ),
              assistantMessage
            ]
          },
          conversations: upsertConversation(current.conversations, {
            id: conversation_id,
            user_id: user.id,
            title:
              current.conversations.find((conversation) => conversation.id === conversation_id)
                ?.title || content.slice(0, 48),
            created_at: new Date().toISOString(),
            updated_at: new Date().toISOString(),
            message_count: (current.messages[conversation_id]?.length || 1) + 1,
            last_message_preview:
              roadmap.executive_summary || roadmap.raw_markdown.slice(0, 120),
            metadata: {
              current_role: roadmap.meta.current_role || user.preferences.default_current_role,
              target_role: roadmap.meta.target_role || user.preferences.default_target_role,
              resume_used: Boolean(state.resumeForCurrentChat)
            }
          })
        }));

        void get().loadHistory();
      };

      try {
        await consumeSseStream(
          `${API_BASE_URL}/chat/stream/${message_id}`,
          getAccessToken() || accessToken,
          controller.signal,
          (event) => {
            if (event === "[DONE]") {
              set({
                isGenerating: false,
                abortController: null,
                agentProgress: buildAgentProgress()
              });
              return;
            }

            if (event.event === "agent_start") {
              updateAgentStatus(event.node, "running");
              return;
            }

            if (event.event === "agent_done") {
              updateAgentStatus(event.node, "done");
              return;
            }

            if (event.event === "token") {
              set((current) => ({
                streamingText: current.streamingText + event.text
              }));
              return;
            }

            if (event.event === "complete") {
              void finalizeAssistantMessage(event.roadmap as RoadmapPayload);
            }
          }
        );
      } catch {
        const polledMessage = await pollMessageStatus(message_id);
        if (polledMessage) {
          const normalized = parseRoadmapMessage(polledMessage);
          set((current) => ({
            messages: {
              ...current.messages,
              [conversation_id]: [
                ...(current.messages[conversation_id] || []),
                normalized
              ]
            },
            streamingText: "",
            isGenerating: false,
            abortController: null,
            agentProgress: buildAgentProgress()
          }));
        } else {
          set({
            isGenerating: false,
            streamingText: "",
            abortController: null,
            agentProgress: buildAgentProgress()
          });
        }
      }
    } catch (error) {
      set({
        isGenerating: false,
        streamingText: "",
        abortController: null,
        agentProgress: buildAgentProgress()
      });
      throw error;
    }
  },
  stopGeneration: () => {
    const controller = get().abortController;
    controller?.abort();
    set({
      isGenerating: false,
      abortController: null,
      agentProgress: buildAgentProgress()
    });
  },
  loadHistory: async () => {
    const response = await api.get<{ conversations: ConversationSummary[] }>("/history");
    set({ conversations: response.data.conversations });
  },
  loadConversation: async (id) => {
    const response = await api.get<{ conversation: ConversationSummary; messages: Message[] }>(
      `/history/${id}`
    );
    set((current) => ({
      activeConversationId: id,
      conversations: upsertConversation(current.conversations, response.data.conversation),
      messages: {
        ...current.messages,
        [id]: response.data.messages.map(parseRoadmapMessage)
      }
    }));
  },
  deleteConversation: async (id) => {
    await api.delete(`/history/${id}`);
    set((current) => {
      const nextMessages = { ...current.messages };
      delete nextMessages[id];
      return {
        conversations: current.conversations.filter((conversation) => conversation.id !== id),
        messages: nextMessages,
        activeConversationId:
          current.activeConversationId === id ? null : current.activeConversationId
      };
    });
  },
  renameConversation: async (id, title) => {
    await api.patch(`/history/${id}/title`, { title });
    set((current) => ({
      conversations: current.conversations.map((conversation) =>
        conversation.id === id ? { ...conversation, title } : conversation
      )
    }));
  },
  uploadResume: async (file) => {
    const formData = new FormData();
    formData.append("file", file);
    const response = await api.post<{
      file_key: string;
      file_name: string;
      extracted_text_preview: string;
    }>("/resume/upload", formData, {
      headers: { "Content-Type": "multipart/form-data" }
    });
    const uploadedResume: ResumeMetadata = {
      file_key: response.data.file_key,
      file_name: response.data.file_name,
      uploaded_at: new Date().toISOString()
    };
    set({
      uploadedResume,
      resumeForCurrentChat: response.data.file_key
    });
  },
  deleteResume: async () => {
    await api.delete("/resume");
    set({
      uploadedResume: null,
      resumeForCurrentChat: null
    });
  },
  updateRoadmapProgress: async (conversationId, messageId, actionPlan) => {
    await api.patch(`/history/${conversationId}/messages/${messageId}/roadmap`, {
      action_plan: actionPlan
    });
    set((current) => ({
      messages: {
        ...current.messages,
        [conversationId]: (current.messages[conversationId] || []).map((message) => {
          if (message.id !== messageId || message.content_type !== "roadmap") return message;
          try {
            const content = JSON.parse(message.content) as RoadmapPayload;
            content.action_plan = actionPlan;
            return { ...message, content: JSON.stringify(content) };
          } catch {
            return message;
          }
        })
      }
    }));
  },
  logout: () => {
    clearAuthSession();
    set({
      user: null,
      accessToken: null,
      conversations: [],
      activeConversationId: null,
      messages: {},
      composerText: "",
      isGenerating: false,
      streamingText: "",
      agentProgress: buildAgentProgress(),
      abortController: null,
      uploadedResume: null,
      resumeForCurrentChat: null
    });
  }
}));
