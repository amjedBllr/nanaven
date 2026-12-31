import React, { useState } from "react";
import { describe, expect, it, vi } from "vitest";
import { act, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { Provider } from "react-redux";
import { makeStore } from "@/store";
import { Dialog, ConfirmDialog } from "@/shared/ui";
import { FeedbackButton } from "@/features/feedback/components/feedback-button";

/** Type text slowly, one character at a time, with pauses longer than the dialog focus timer. */
async function typeSlowly(user: ReturnType<typeof userEvent.setup>, element: HTMLElement, text: string) {
  await user.click(element);
  for (const ch of text) {
    await user.keyboard(ch);
    await act(async () => {
      await new Promise((r) => setTimeout(r, 35));
    });
  }
}

function renderFeedback() {
  const store = makeStore();
  return { store, ...render(
    <Provider store={store}>
      <FeedbackButton />
    </Provider>
  ) };
}

describe("Feedback form slow typing", () => {
  it("keeps every character and keeps focus in the subject and description fields", async () => {
    const user = userEvent.setup();
    renderFeedback();
    await user.click(screen.getByRole("button", { name: /contact the editor/i }));
    const subject = (await screen.findByLabelText(/subject/i)) as HTMLInputElement;
    const description = (await screen.findByLabelText(/description/i)) as HTMLTextAreaElement;

    const subjectText = "A gentle idea"; // 13 slow characters
    await typeSlowly(user, subject, subjectText);
    expect(subject.value).toBe(subjectText);
    expect(document.activeElement).toBe(subject);

    const descriptionText = "Please keep this note safe."; // 27 slow characters
    await typeSlowly(user, description, descriptionText);
    expect(description.value).toBe(descriptionText);
    expect(document.activeElement).toBe(description);
  });

  it("does not jump focus to the close button after the first character", async () => {
    const user = userEvent.setup();
    renderFeedback();
    await user.click(screen.getByRole("button", { name: /contact the editor/i }));
    const subject = (await screen.findByLabelText(/subject/i)) as HTMLInputElement;
    await user.click(subject);
    await user.keyboard("H");
    await act(async () => {
      await new Promise((r) => setTimeout(r, 80));
    });
    expect(subject.value).toBe("H");
    expect(document.activeElement).toBe(subject);
    expect(document.activeElement).not.toBe(screen.getByRole("button", { name: /close dialog/i }));
  });
});

describe("Dialog focus behaviour (shared)", () => {
  it("does not steal focus when the parent re-renders with a new onClose", async () => {
    const user = userEvent.setup();
    function Wrapper() {
      const [value, setValue] = useState("");
      const [tick, setTick] = useState(0);
      return (
        <Dialog open onClose={() => setTick(tick + 1)} title="Typing dialog">
          <input
            aria-label="Field"
            value={value}
            onChange={(e) => {
              setValue(e.target.value);
              setTick((t) => t + 1);
            }}
          />
        </Dialog>
      );
    }
    render(<Wrapper />);
    const input = screen.getByLabelText("Field") as HTMLInputElement;
    await typeSlowly(user, input, "slow words");
    expect(input.value).toBe("slow words");
    expect(document.activeElement).toBe(input);
  });

  it("uses the latest close handler for Escape", async () => {
    const user = userEvent.setup();
    const first = vi.fn();
    const second = vi.fn();
    const { rerender } = render(
      <Dialog open={false} onClose={first} title="Escape test">
        <input aria-label="Inside" />
      </Dialog>
    );
    rerender(
      <Dialog open onClose={first} title="Escape test">
        <input aria-label="Inside" />
      </Dialog>
    );
    rerender(
      <Dialog open onClose={second} title="Escape test">
        <input aria-label="Inside" />
      </Dialog>
    );
    await user.keyboard("{Escape}");
    expect(second).toHaveBeenCalledTimes(1);
    expect(first).not.toHaveBeenCalled();
  });

  it("traps Tab and Shift+Tab and restores focus when closed", async () => {
    const user = userEvent.setup();
    const trigger = document.createElement("button");
    trigger.textContent = "Open";
    document.body.appendChild(trigger);
    trigger.focus();

    function Wrapper() {
      const [open, setOpen] = useState(true);
      return (
        <>
          <button onClick={() => setOpen(true)}>Open</button>
          <Dialog open={open} onClose={() => setOpen(false)} title="Trap test">
            <input aria-label="First field" />
          </Dialog>
        </>
      );
    }
    render(<Wrapper />);
    await waitFor(() => expect(screen.getByRole("dialog")).toBeInTheDocument());
    // Wait for the initial focus timer.
    await act(async () => {
      await new Promise((r) => setTimeout(r, 60));
    });

    const closeBtn = screen.getByRole("button", { name: /close dialog/i });
    const input = screen.getByLabelText("First field");

    // Shift+Tab from the first focusable wraps to the last.
    closeBtn.focus();
    await user.tab({ shift: true });
    expect(document.activeElement).toBe(input);
    // Tab from the last wraps to the first.
    await user.tab();
    expect(document.activeElement).toBe(closeBtn);

    // Escape closes and returns focus to the trigger button.
    await user.keyboard("{Escape}");
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(document.activeElement).toBe(trigger);
    trigger.remove();
  });

  it("ConfirmDialog closes on Escape and on the Cancel button", async () => {
    const user = userEvent.setup();
    const onClose = vi.fn();
    const onConfirm = vi.fn();
    const { rerender } = render(
      <ConfirmDialog open onClose={onClose} onConfirm={onConfirm} title="Delete?" message="Sure?" />
    );
    await user.keyboard("{Escape}");
    expect(onClose).toHaveBeenCalledTimes(1);
    rerender(
      <ConfirmDialog open onClose={() => onClose("new")} onConfirm={onConfirm} title="Delete?" message="Sure?" />
    );
    await user.click(screen.getByRole("button", { name: "Cancel" }));
    expect(onClose).toHaveBeenLastCalledWith("new");
    expect(onConfirm).not.toHaveBeenCalled();
  });
});
