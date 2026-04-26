import { fireEvent, render, screen } from "@testing-library/react";

import { InputBar } from "@/components/chat/InputBar";

const sendMessage = jest.fn();
const stopGeneration = jest.fn();
const setComposerText = jest.fn();
const uploadResume = jest.fn();
const deleteResume = jest.fn();
const setResumeForCurrentChat = jest.fn();

jest.mock("@/store/chatStore", () => ({
  useChatStore: (selector: (state: Record<string, unknown>) => unknown) =>
    selector({
      composerText: "Map my transition",
      setComposerText,
      sendMessage,
      isGenerating: false,
      stopGeneration
    })
}));

jest.mock("@/hooks/useResume", () => ({
  useResume: () => ({
    uploadedResume: null,
    uploadResume,
    deleteResume,
    resumeForCurrentChat: null,
    setResumeForCurrentChat
  })
}));

describe("InputBar", () => {
  it("submits the current message", () => {
    render(<InputBar />);
    fireEvent.click(screen.getByRole("button", { name: /send message/i }));
    expect(sendMessage).toHaveBeenCalledWith("Map my transition");
  });
});
