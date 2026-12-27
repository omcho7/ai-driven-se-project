// @vitest-environment jsdom
import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { MemoryRouter } from "react-router-dom";

const api = vi.hoisted(() => ({
  createTrainingBlock: vi.fn(),
  deleteTrainingBlock: vi.fn(),
  getTrainingBlock: vi.fn(),
  listTrainingBlocks: vi.fn(),
  updateTrainingBlock: vi.fn(),
}));

vi.mock("../services/api", () => api);

import TrainingBlocksPage from "./TrainingBlocksPage";
import { useTrainingBlocksStore } from "../trainingBlocksStore";

afterEach(cleanup);

beforeEach(() => {
  vi.clearAllMocks();
  useTrainingBlocksStore.setState({
    blocks: [],
    loading: false,
    error: null,
  });
  api.listTrainingBlocks.mockResolvedValue([]);
});

function renderPage() {
  return render(
    <MemoryRouter initialEntries={["/app/training-blocks"]}>
      <TrainingBlocksPage />
    </MemoryRouter>,
  );
}

describe("training block management", () => {
  it("creates, views, edits, and deletes a block", async () => {
    const created = {
      id: 7,
      name: "Base strength",
      start_date: "2026-01-05",
      end_date: null,
    };
    const updated = { ...created, name: "Hypertrophy" };
    api.createTrainingBlock.mockResolvedValue(created);
    api.getTrainingBlock.mockResolvedValue(created);
    api.updateTrainingBlock.mockResolvedValue(updated);
    api.deleteTrainingBlock.mockResolvedValue(null);

    renderPage();
    await screen.findByText("No training blocks yet. Create one to get started.");
    fireEvent.change(screen.getByLabelText("Name"), {
      target: { value: created.name },
    });
    fireEvent.change(screen.getByLabelText("Start date"), {
      target: { value: created.start_date },
    });
    fireEvent.click(screen.getByRole("button", { name: "Create training block" }));

    expect(
      await screen.findByRole("heading", { name: created.name, level: 2 }),
    ).toBeTruthy();
    expect(api.createTrainingBlock).toHaveBeenCalledWith({
      name: created.name,
      start_date: created.start_date,
      end_date: null,
    });

    fireEvent.click(screen.getByRole("button", { name: "View" }));
    await waitFor(() => expect(api.getTrainingBlock).toHaveBeenCalledWith(7));
    expect(screen.getByText("Start date: 2026-01-05")).toBeTruthy();

    fireEvent.click(screen.getByRole("button", { name: "Edit Base strength" }));
    fireEvent.change(screen.getByLabelText("Name"), {
      target: { value: updated.name },
    });
    fireEvent.click(screen.getByRole("button", { name: "Save changes" }));
    expect(
      await screen.findByRole("heading", { name: updated.name, level: 2 }),
    ).toBeTruthy();
    expect(api.updateTrainingBlock).toHaveBeenCalledWith(7, {
      name: updated.name,
      start_date: created.start_date,
      end_date: null,
    });

    fireEvent.click(screen.getByRole("button", { name: "Delete Hypertrophy" }));
    await screen.findByText("No training blocks yet. Create one to get started.");
    expect(api.deleteTrainingBlock).toHaveBeenCalledWith(7);
  });

  it("displays loading while fetching", async () => {
    let resolveList;
    api.listTrainingBlocks
      .mockReturnValueOnce(
        new Promise((resolve) => {
          resolveList = resolve;
        }),
      );

    renderPage();
    await waitFor(() =>
      expect(api.listTrainingBlocks).toHaveBeenCalledTimes(1),
    );
    expect(screen.getByRole("status").textContent).toBe(
      "Loading training blocks...",
    );
    resolveList([]);
    await screen.findByText("No training blocks yet. Create one to get started.");
  });

  it("displays request errors and allows retry", async () => {
    api.listTrainingBlocks
      .mockRejectedValueOnce(new Error("Unable to load blocks."))
      .mockResolvedValueOnce([]);
    renderPage();

    expect(await screen.findByRole("alert")).toBeTruthy();
    expect(screen.getByRole("alert").textContent).toBe("Unable to load blocks.");

    fireEvent.click(screen.getByRole("button", { name: "Retry" }));
    await screen.findByText("No training blocks yet. Create one to get started.");
  });
});
