import type { AgentNodeStatus } from "@/types/agent";

export interface ResourceLink {
  title?: string;
  url: string;
  source?: string;
  snippet?: string;
}

export interface VideoLink {
  title?: string;
  url: string;
  channel?: string;
  thumbnail?: string;
}

export interface CourseLink {
  title?: string;
  url: string;
  source?: string;
  snippet?: string;
}

export interface PortfolioProject {
  title: string;
  difficulty?: string;
  stack?: string[];
  why_it_helps?: string;
  deliverables?: string[];
  description?: string;
}

export interface SkillGap {
  skill: string;
  current_level?: number;
  target_level?: number;
  gap?: number;
}

export interface ActionPlanItem {
  id: string;
  label: string;
  checked: boolean;
}

export interface RoadmapActionPlan {
  "30_days": ActionPlanItem[];
  "60_days": ActionPlanItem[];
  "90_days": ActionPlanItem[];
}

export interface RoadmapPayload {
  raw_markdown: string;
  executive_summary: string;
  skill_gap_analysis: {
    current_role?: string | null;
    target_role?: string | null;
    gaps: SkillGap[];
    resume_skills: string[];
  };
  market_intelligence: {
    role?: string | null;
    summary?: string | null;
    links: ResourceLink[];
  };
  community_links: {
    tips: string[];
    links: ResourceLink[];
  };
  videos: VideoLink[];
  courses: CourseLink[];
  portfolio_projects: PortfolioProject[];
  action_plan: RoadmapActionPlan;
  meta: {
    current_role?: string | null;
    target_role?: string | null;
    intent?: string | null;
    cached?: boolean;
  };
}

export interface ConversationSummary {
  id: string;
  user_id: string;
  title: string;
  created_at: string;
  updated_at: string;
  message_count: number;
  last_message_preview: string;
  metadata: {
    current_role: string | null;
    target_role: string | null;
    resume_used: boolean;
  };
}

export interface Message {
  id: string;
  conversation_id: string;
  user_id: string;
  role: "user" | "assistant";
  content: string;
  content_type: "text" | "roadmap";
  agent_trace: AgentNodeStatus[];
  created_at: string;
  tokens_used?: number | null;
}

export interface StartChatPayload {
  conversation_id: string | null;
  message: string;
  current_role: string | null;
  target_role: string | null;
  resume_key: string | null;
}
