import React from "react";
import { describe, expect, it, vi, beforeEach } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { Provider } from "react-redux";

const push = vi.fn();
vi.mock("@/shared/lib/api", () => ({
  apiGet: vi.fn(async () => []),
  apiPost: vi.fn(async () => ({})),
  apiPatch: vi.fn(async () => ({})),
  apiDelete: vi.fn(async () => ({ deleted: true })),
  apiUpload: vi.fn(async () => ({})),
  apiErrorMessage: (_error: unknown, fallback = "Something went wrong.") => fallback,
  apiStatus: () => undefined,
}));
vi.mock("next/navigation", () => ({
  useRouter: () => ({ push, replace: vi.fn(), refresh: vi.fn(), back: vi.fn() }),
  usePathname: () => "/collections/c_slow",
  useSearchParams: () => new URLSearchParams(),
}));

import { makeStore } from "@/store";
import { CollectionSettingsDialog } from "@/features/collections/components/collection-settings";

describe("client-side navigation after deleting a collection", () => {
  beforeEach(() => {
    push.mockClear();
  });

  it("uses the Next router instead of reloading the document", async () => {
    const user = userEvent.setup();
    const store = makeStore();
    const before = store.getState().collections.byId["c_slow"];
    expect(before).toBeTruthy();

    render(
      <Provider store={store}>
        <CollectionSettingsDialog collection={before} open onClose={() => {}} />
      </Provider>
    );

    await user.click(await screen.findByRole("button", { name: /delete collection/i }));
    await user.click(await screen.findByRole("button", { name: /delete forever/i }));

    await waitFor(() => expect(push).toHaveBeenCalledWith("/collections"));
    expect(store.getState().collections.byId["c_slow"]).toBeUndefined();
    // The current document is still the same one (no full reload).
    expect(window.location.pathname).not.toBe("/login");
  });
});
