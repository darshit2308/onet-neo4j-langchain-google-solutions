import { fireEvent, render, screen } from "@testing-library/react";

import { RoadmapCard } from "@/components/chat/RoadmapCard";

const updateRoadmapProgress = jest.fn();

jest.mock("@/store/chatStore", () => ({
  useChatStore: (selector: (state: Record<string, unknown>) => unknown) =>
    selector({
      updateRoadmapProgress
    })
}));

const roadmap = {
  raw_markdown: "Summary",
  executive_summary: "Move deliberately into data science.",
  skill_gap_analysis: { gaps: [], resume_skills: ["Python"] },
  market_intelligence: { links: [], summary: "High demand." },
  community_links: { tips: [], links: [] },
  videos: [],
  courses: [],
  portfolio_projects: [],
  action_plan: {
    "30_days": [{ id: "a", label: "Start course", checked: false }],
    "60_days": [],
    "90_days": []
  },
  meta: { intent: "transition", cached: false }
};

describe("RoadmapCard", () => {
  it("renders executive summary and updates checklist items", () => {
    render(
      <RoadmapCard conversationId="conv-1" messageId="msg-1" roadmap={roadmap as never} />
    );

    expect(screen.getByText("Move deliberately into data science.")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("checkbox"));
    expect(updateRoadmapProgress).toHaveBeenCalled();
  });
});
