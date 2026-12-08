export const DOUBLE_CLICK_WINDOW_MS = 220;

export interface ClickDisambiguatorOptions<T> {
  windowMs?: number;
  onSingleClick: (payload: T) => void;
  onDoubleClick: (payload: T) => void;
  getKey: (payload: T) => string;
}

/**
 * Deterministic single-click vs double-click disambiguator.
 * Guarantees double-clicking a product fires ONLY `onDoubleClick` once
 * and never triggers `onSingleClick` or duplicate cart additions.
 */
export class ClickDisambiguator<T> {
  private timer: ReturnType<typeof setTimeout> | null = null;
  private pendingKey: string | null = null;
  private readonly windowMs: number;
  private readonly onSingleClick: (payload: T) => void;
  private readonly onDoubleClick: (payload: T) => void;
  private readonly getKey: (payload: T) => string;

  constructor(opts: ClickDisambiguatorOptions<T>) {
    this.windowMs = opts.windowMs ?? DOUBLE_CLICK_WINDOW_MS;
    this.onSingleClick = opts.onSingleClick;
    this.onDoubleClick = opts.onDoubleClick;
    this.getKey = opts.getKey;
  }

  public registerClick(payload: T): "scheduled_single" | "fired_double" {
    const key = this.getKey(payload);
    if (this.timer !== null && this.pendingKey === key) {
      clearTimeout(this.timer);
      this.timer = null;
      this.pendingKey = null;
      this.onDoubleClick(payload);
      return "fired_double";
    }

    if (this.timer !== null) {
      clearTimeout(this.timer);
      this.timer = null;
    }

    this.pendingKey = key;
    this.timer = setTimeout(() => {
      this.timer = null;
      this.pendingKey = null;
      this.onSingleClick(payload);
    }, this.windowMs);

    return "scheduled_single";
  }

  public cancel(): void {
    if (this.timer !== null) {
      clearTimeout(this.timer);
      this.timer = null;
      this.pendingKey = null;
    }
  }
}
