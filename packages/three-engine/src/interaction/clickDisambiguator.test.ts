import { describe, expect, it, vi } from "vitest";
import { ClickDisambiguator } from "./clickDisambiguator";

describe("ClickDisambiguator", () => {
  it("fires single click only after debounce window when no second click arrives", () => {
    vi.useFakeTimers();
    const onSingle = vi.fn();
    const onDouble = vi.fn();
    const d = new ClickDisambiguator<string>({
      windowMs: 220,
      getKey: (s) => s,
      onSingleClick: onSingle,
      onDoubleClick: onDouble,
    });

    d.registerClick("SKU-1");
    expect(onSingle).not.toHaveBeenCalled();
    vi.advanceTimersByTime(220);
    expect(onSingle).toHaveBeenCalledTimes(1);
    expect(onSingle).toHaveBeenCalledWith("SKU-1");
    expect(onDouble).not.toHaveBeenCalled();
    vi.useRealTimers();
  });

  it("cancels single click and fires double click exactly once on rapid double click", () => {
    vi.useFakeTimers();
    const onSingle = vi.fn();
    const onDouble = vi.fn();
    const d = new ClickDisambiguator<string>({
      windowMs: 220,
      getKey: (s) => s,
      onSingleClick: onSingle,
      onDoubleClick: onDouble,
    });

    d.registerClick("SKU-1");
    vi.advanceTimersByTime(110);
    const outcome = d.registerClick("SKU-1");
    expect(outcome).toBe("fired_double");
    vi.advanceTimersByTime(400);

    expect(onDouble).toHaveBeenCalledTimes(1);
    expect(onDouble).toHaveBeenCalledWith("SKU-1");
    expect(onSingle).not.toHaveBeenCalled();
    vi.useRealTimers();
  });
});
