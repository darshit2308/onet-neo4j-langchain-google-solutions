import { render, screen } from "@testing-library/react";

import { AgentProgressBar } from "@/components/chat/AgentProgressBar";

jest.mock("@/store/chatStore", () => ({
  useChatStore: (selector: (state: Record<string, unknown>) => unknown) =>
    selector({
      isGenerating: true,
      agentProgress: [
        { node: "parser", status: "done", index: 1 },
        { node: "consultor", status: "running", index: 14 }
      ]
    })
}));

describe("AgentProgressBar", () => {
  it("renders node statuses when generating", () => {
    render(<AgentProgressBar />);
    expect(screen.getByText("Live Agent Activity")).toBeInTheDocument();
    expect(screen.getByText("parser")).toBeInTheDocument();
    expect(screen.getByText("consultor")).toBeInTheDocument();
  });
});
