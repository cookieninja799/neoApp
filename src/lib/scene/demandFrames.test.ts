import { describe, expect, it, vi } from "vitest";
import { subscribeDemandFrames, type FrameSource } from "@/lib/scene/demandFrames";

function source(): FrameSource & { emit(): void; listenerCount(): number } {
  const listeners = new Set<() => void>();
  return {
    subscribe(listener) {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
    emit() {
      for (const listener of [...listeners]) listener();
    },
    listenerCount() {
      return listeners.size;
    },
  };
}

describe("subscribeDemandFrames", () => {
  it("asks for a frame when any source changes", () => {
    const a = source();
    const b = source();
    const invalidate = vi.fn();
    subscribeDemandFrames([a, b], invalidate);
    invalidate.mockClear();

    a.emit();
    b.emit();

    expect(invalidate).toHaveBeenCalledTimes(2);
  });

  it("asks for one frame at once, so the Scene is drawn as it stands when demand starts", () => {
    const invalidate = vi.fn();
    subscribeDemandFrames([source()], invalidate);
    expect(invalidate).toHaveBeenCalledTimes(1);
  });

  it("stops listening to every source when unsubscribed", () => {
    const a = source();
    const b = source();
    const invalidate = vi.fn();
    const unsubscribe = subscribeDemandFrames([a, b], invalidate);
    invalidate.mockClear();

    unsubscribe();
    a.emit();
    b.emit();

    expect(invalidate).not.toHaveBeenCalled();
    expect(a.listenerCount()).toBe(0);
    expect(b.listenerCount()).toBe(0);
  });
});
