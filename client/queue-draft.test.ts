import { describe, expect, it, vi } from "vitest";
import { composerDraftHandlers } from "./queue-pill";
import { draftQueuedReply, queueOf, setQueued } from "./reply-queue";

vi.mock("react-native", () => ({ Platform: { OS: "ios" } }));
vi.mock("@getpaseo/plugin/client/react-native", () => ({}));

describe("draftQueuedReply", () => {
  it("inserts the combined feedback before focusing and clears only after focus", async () => {
    setQueued("chat", "choice", " Option A ");
    setQueued("chat", "comment", "Keep the title");
    const events: string[] = [];
    await draftQueuedReply("chat", {
      async onDraft(text) {
        await Promise.resolve();
        events.push(text);
      },
      async onFocusInput() {
        await Promise.resolve();
        events.push("focus");
        expect(queueOf("chat")).toHaveLength(2);
      },
    });
    expect(events).toEqual(["Option A\n\nKeep the title", "focus"]);
    expect(queueOf("chat")).toHaveLength(0);
  });

  it.each(["draft", "focus"])("keeps feedback when %s fails", async (step) => {
    setQueued(step, "comment", "Keep this");
    const fail = async () => { throw new Error(step); };
    await expect(draftQueuedReply(step, {
      onDraft: step === "draft" ? fail : () => {},
      onFocusInput: step === "focus" ? fail : undefined,
    })).rejects.toThrow(step);
    expect(queueOf(step)).toEqual([{ id: "comment", text: "Keep this" }]);
  });
});

it("appends the QueuePopover reply to the existing Paseo prompt and focuses it", async () => {
  const composer = { prompt: "Started typing", setPrompt: vi.fn(), focus: vi.fn(async () => {}) };
  setQueued("paseo", "edit", "Change step 2");
  await draftQueuedReply("paseo", composerDraftHandlers(composer));
  expect(composer.setPrompt).toHaveBeenCalledWith("Started typing\n\nChange step 2");
  expect(composer.focus).toHaveBeenCalledOnce();
});
