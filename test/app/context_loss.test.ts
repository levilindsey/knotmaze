import { describe, it, expect } from "vitest";
import {
  ContextLossModel,
  GfLossGuard,
  GF_EARLY_MS,
  GF_LOSS_LIMIT,
  type GfLossStore,
  MESSAGE_DELAY_MS,
  LOSS_POLL_MS,
  LOSS_COVER_ID,
  createLossCover,
  installContextLoss,
  type LossCover,
  lossDuringLoadOf,
  shouldReloadAfterRestore,
  GPU_LOST_EVENT,
  GPU_RESTORED_EVENT,
} from "../../src/app/context_loss";

describe("context loss (K456): the model", () => {
  it("shows the message only after MESSAGE_DELAY_MS of visible lost time", () => {
    const m = new ContextLossModel();
    expect(m.lose(1000, false)).toBe(true);
    expect(m.tick(1000 + MESSAGE_DELAY_MS - 1, false)).toBe(false);
    expect(m.showMessage).toBe(false);
    expect(m.tick(1000 + MESSAGE_DELAY_MS, false)).toBe(true);
    expect(m.showMessage).toBe(true);
    // Due once.
    expect(m.tick(1000 + MESSAGE_DELAY_MS + 500, false)).toBe(false);
  });

  it("does not count hidden time", () => {
    const m = new ContextLossModel();
    m.lose(0, true);
    // Hidden for 10 s: nothing counts.
    expect(m.tick(10000, false)).toBe(false);
    expect(m.visibleMs).toBe(0);
    // Visible from 10 s: 2.9 s counts, then hidden again.
    expect(m.tick(12900, true)).toBe(false);
    expect(m.visibleMs).toBe(2900);
    expect(m.tick(20000, false)).toBe(false);
    expect(m.visibleMs).toBe(2900);
    expect(m.tick(20100, false)).toBe(true);
  });

  it("ignores a second loss and a restore without a loss", () => {
    const m = new ContextLossModel();
    expect(m.restore()).toBe(false);
    expect(m.lose(0, false)).toBe(true);
    expect(m.lose(100, false)).toBe(false);
    expect(m.losses).toBe(1);
    expect(m.restore()).toBe(true);
    expect(m.restore()).toBe(false);
    expect(m.restores).toBe(1);
  });

  it("resets on a restore, so the next loss waits again", () => {
    const m = new ContextLossModel();
    m.lose(0, false);
    m.tick(MESSAGE_DELAY_MS, false);
    expect(m.showMessage).toBe(true);
    m.restore();
    expect(m.showMessage).toBe(false);
    expect(m.visibleMs).toBe(0);
    m.lose(10000, false);
    expect(m.tick(10000 + MESSAGE_DELAY_MS - 1, false)).toBe(false);
    expect(m.tick(10000 + MESSAGE_DELAY_MS, false)).toBe(true);
    expect(m.losses).toBe(2);
  });

  it("does not tick while not lost", () => {
    const m = new ContextLossModel();
    expect(m.tick(1e6, false)).toBe(false);
    expect(m.visibleMs).toBe(0);
  });
});

function harness(opts: { hidden?: boolean; throwOnLost?: boolean } = {}) {
  const canvas = new EventTarget();
  const log: string[] = [];
  let now = 0;
  let hidden = opts.hidden ?? false;
  const timers = new Map<number, () => void>();
  let nextId = 1;
  const cover: LossCover = {
    show: () => log.push("show"),
    message: () => log.push("message"),
    hide: () => log.push("hide"),
  };
  const handle = installContextLoss({
    canvas,
    cover,
    isHidden: () => hidden,
    now: () => now,
    onLost: () => {
      log.push("onLost");
      if (opts.throwOnLost) throw new Error("boom");
    },
    onRestored: () => log.push("onRestored"),
    onGpuLost: () => log.push("onGpuLost"),
    onGpuRestored: () => log.push("onGpuRestored"),
    setInterval: (fn) => {
      const id = nextId++;
      timers.set(id, fn);
      return id;
    },
    clearInterval: (id) => {
      timers.delete(id as number);
    },
  });
  const advance = (ms: number): void => {
    for (let t = 0; t < ms; t += LOSS_POLL_MS) {
      now += LOSS_POLL_MS;
      for (const fn of [...timers.values()]) fn();
    }
  };
  const lose = (): Event => {
    const e = new Event("webglcontextlost", { cancelable: true });
    canvas.dispatchEvent(e);
    return e;
  };
  const restore = (): void => {
    canvas.dispatchEvent(new Event("webglcontextrestored"));
  };
  const gpuLose = (): void => {
    canvas.dispatchEvent(new Event(GPU_LOST_EVENT));
  };
  const gpuRestore = (): void => {
    canvas.dispatchEvent(new Event(GPU_RESTORED_EVENT));
  };
  return {
    canvas,
    log,
    handle,
    timers,
    advance,
    lose,
    restore,
    gpuLose,
    gpuRestore,
    setHidden: (h: boolean) => {
      hidden = h;
    },
  };
}

describe("context loss (K456): the installer", () => {
  it("covers, hands off and keeps the event restorable on a loss", () => {
    const h = harness();
    const e = h.lose();
    expect(e.defaultPrevented).toBe(true);
    expect(h.log).toEqual(["show", "onLost"]);
    expect(h.handle.lost).toBe(true);
    expect(h.timers.size).toBe(1);
  });

  it("shows the message once, after the delay", () => {
    const h = harness();
    h.lose();
    h.advance(MESSAGE_DELAY_MS - LOSS_POLL_MS);
    expect(h.log).toEqual(["show", "onLost"]);
    h.advance(LOSS_POLL_MS * 8);
    expect(h.log).toEqual(["show", "onLost", "message"]);
    expect(h.handle.report().message).toBe(true);
  });

  it("waits for visible time when the loss happens in a hidden tab", () => {
    const h = harness({ hidden: true });
    h.lose();
    h.advance(MESSAGE_DELAY_MS * 3);
    expect(h.log).toEqual(["show", "onLost"]);
    h.setHidden(false);
    h.advance(MESSAGE_DELAY_MS + LOSS_POLL_MS);
    expect(h.log).toEqual(["show", "onLost", "message"]);
  });

  it("uncovers, resumes and stops polling on a restore", () => {
    const h = harness();
    h.lose();
    h.advance(1000);
    h.restore();
    expect(h.log).toEqual(["show", "onLost", "hide", "onRestored"]);
    expect(h.timers.size).toBe(0);
    expect(h.handle.report()).toEqual({
      lost: false,
      losses: 1,
      restores: 1,
      message: false,
      visibleMs: 0,
      gpu: { lost: false, losses: 0, restores: 0 },
    });
  });

  it("ignores a restore with no loss and a second loss event", () => {
    const h = harness();
    h.restore();
    expect(h.log).toEqual([]);
    h.lose();
    h.lose();
    expect(h.log).toEqual(["show", "onLost"]);
    expect(h.timers.size).toBe(1);
  });

  it("still polls for the message when the handler throws", () => {
    const h = harness({ throwOnLost: true });
    const warn = console.warn;
    const warned: unknown[] = [];
    console.warn = (...a: unknown[]) => warned.push(a);
    try {
      h.lose();
    } finally {
      console.warn = warn;
    }
    expect(warned.length).toBe(1);
    h.advance(MESSAGE_DELAY_MS + LOSS_POLL_MS);
    expect(h.log).toEqual(["show", "onLost", "message"]);
  });

  it("removes its listeners on dispose", () => {
    const h = harness();
    h.handle.dispose();
    h.lose();
    h.restore();
    h.gpuLose();
    h.gpuRestore();
    expect(h.log).toEqual([]);
  });
});

describe("K1805 s8: a lost WebGPU device", () => {
  it("covers, hands off, shows the message after the delay and uncovers when gf draws again", () => {
    const h = harness();
    h.gpuLose();
    expect(h.log).toEqual(["show", "onGpuLost"]);
    expect(h.handle.lost).toBe(false); // WebGL is whole
    expect(h.handle.report().gpu).toEqual({ lost: true, losses: 1, restores: 0 });
    h.advance(MESSAGE_DELAY_MS + LOSS_POLL_MS);
    expect(h.log).toEqual(["show", "onGpuLost", "message"]);
    h.gpuRestore();
    expect(h.log).toEqual(["show", "onGpuLost", "message", "hide", "onGpuRestored"]);
    expect(h.timers.size).toBe(0);
    expect(h.handle.report().gpu).toEqual({ lost: false, losses: 1, restores: 1 });
  });

  it("keeps the cover until both the WebGL context and the device are back", () => {
    const h = harness();
    h.gpuLose();
    h.lose();
    expect(h.log).toEqual(["show", "onGpuLost", "show", "onLost"]);
    expect(h.timers.size).toBe(1);
    h.restore();
    expect(h.log).toEqual(["show", "onGpuLost", "show", "onLost", "onRestored"]);
    expect(h.timers.size).toBe(1);
    h.gpuRestore();
    expect(h.log.slice(-2)).toEqual(["hide", "onGpuRestored"]);
    expect(h.timers.size).toBe(0);
  });

  it("ignores a restore with no loss and a second loss event", () => {
    const h = harness();
    h.gpuRestore();
    expect(h.log).toEqual([]);
    h.gpuLose();
    h.gpuLose();
    expect(h.log).toEqual(["show", "onGpuLost"]);
    expect(h.timers.size).toBe(1);
  });
});

// A just-enough Document for the cover: elements with children, text,
// style, attributes and click listeners.
interface FakeEl {
  tag: string;
  id: string;
  textContent: string;
  style: { cssText: string; background: string };
  children: FakeEl[];
  parent: FakeEl | null;
  listeners: Record<string, () => void>;
  setAttribute(k: string, v: string): void;
  append(...c: FakeEl[]): void;
  appendChild(c: FakeEl): void;
  addEventListener(t: string, f: () => void): void;
  remove(): void;
}
function fakeDoc(): { body: FakeEl; doc: Document } {
  const mk = (tag: string): FakeEl => {
    const el: FakeEl = {
      tag,
      id: "",
      textContent: "",
      style: { cssText: "", background: "" },
      children: [],
      parent: null,
      listeners: {},
      setAttribute() {},
      append(...c) {
        for (const x of c) el.appendChild(x);
      },
      appendChild(c) {
        el.children.push(c);
        c.parent = el;
      },
      addEventListener(t, f) {
        el.listeners[t] = f;
      },
      remove() {
        if (el.parent) el.parent.children = el.parent.children.filter((x) => x !== el);
        el.parent = null;
      },
    };
    return el;
  };
  const body = mk("body");
  return { body, doc: { body, createElement: mk } as unknown as Document };
}

describe("context loss (K456): the cover", () => {
  it("says what a reload keeps, read when the message shows, and claims nothing otherwise", () => {
    const { body, doc } = fakeDoc();
    let note = "";
    let reloads = 0;
    const cover = createLossCover(doc, () => "#123456", () => reloads++, () => note);
    cover.show();
    expect(body.children.length).toBe(1);
    expect(body.children[0].id).toBe(LOSS_COVER_ID);
    expect(body.children[0].style.background).toBe("#123456");
    expect(body.children[0].children.length).toBe(0); // no message yet
    note = "Your progress is saved.";
    cover.message();
    const [head, text, button] = body.children[0].children[0].children;
    expect(head.textContent).toBe("Graphics paused");
    expect(text.textContent).toBe(
      "The browser lost the graphics context. Your progress is saved."
    );
    button.listeners.click();
    expect(reloads).toBe(1);
    cover.hide();
    expect(body.children.length).toBe(0);
    // Free play's note, then none (knot mode, a finished daily).
    note = "Reloading starts this maze over.";
    cover.show();
    cover.message();
    expect(body.children[0].children[0].children[1].textContent).toBe(
      "The browser lost the graphics context. Reloading starts this maze over."
    );
    cover.hide();
    note = "";
    cover.show();
    cover.message();
    expect(body.children[0].children[0].children[1].textContent).toBe(
      "The browser lost the graphics context."
    );
  });
});

describe("K1550: a load-time loss reloads once, a settled one never", () => {
  it("calls a loss in the first GF_EARLY_MS of the page load-time", () => {
    expect(lossDuringLoadOf(0)).toBe(true);
    expect(lossDuringLoadOf(GF_EARLY_MS - 1)).toBe(true);
    expect(lossDuringLoadOf(GF_EARLY_MS)).toBe(false);
    expect(lossDuringLoadOf(60000)).toBe(false);
  });
  it("reloads a load-time loss once per tab session", () => {
    expect(shouldReloadAfterRestore(true, 0)).toBe(true);
    expect(shouldReloadAfterRestore(true, 1)).toBe(false);
    expect(shouldReloadAfterRestore(true, 2)).toBe(false);
  });
  it("never reloads a settled page's loss", () => {
    expect(shouldReloadAfterRestore(false, 0)).toBe(false);
  });
});

describe("K1468: gf's context-loss guard", () => {
  const mem = (init: string | null = null): GfLossStore & { v: string | null } => {
    const s = { v: init, read: () => s.v, write: (v: string) => { s.v = v; } };
    return s;
  };
  it("the second loss while gf compiles turns gf off, and says so once", () => {
    const g = new GfLossGuard(mem());
    expect(GF_LOSS_LIMIT).toBe(2);
    expect(g.lost(true, null)).toBe(false);
    expect(g.off).toBe(false);
    expect(g.lost(true, null)).toBe(true);
    expect(g.off).toBe(true);
    expect(g.lost(true, null)).toBe(false); // already off: no second turn-off
  });
  it("counts a loss before the first composite or within GF_EARLY_MS of it, not a later one", () => {
    const g = new GfLossGuard();
    expect(g.lost(false, GF_EARLY_MS + 1)).toBe(false);
    expect(g.losses).toBe(0);
    expect(g.lost(false, null)).toBe(false);
    expect(g.losses).toBe(1);
    expect(g.lost(false, GF_EARLY_MS - 1)).toBe(true);
  });
  it("a late loss while programs still compile counts", () => {
    const g = new GfLossGuard();
    g.lost(true, GF_EARLY_MS * 10);
    expect(g.losses).toBe(1);
  });
  it("keeps the count in the tab's session store, so a reload stays off", () => {
    const s = mem();
    new GfLossGuard(s).lost(true, null);
    expect(s.v).toBe("1");
    const again = new GfLossGuard(s);
    expect(again.losses).toBe(1);
    expect(again.lost(false, 0)).toBe(true);
    expect(new GfLossGuard(s).off).toBe(true);
  });
  it("survives a store that throws or holds junk", () => {
    const bad: GfLossStore = { read: () => { throw new Error("denied"); }, write: () => { throw new Error("denied"); } };
    const g = new GfLossGuard(bad);
    expect(g.losses).toBe(0);
    expect(g.lost(true, null)).toBe(false);
    expect(g.lost(true, null)).toBe(true);
    expect(new GfLossGuard(mem("abc")).losses).toBe(0);
    expect(new GfLossGuard(mem("-3")).losses).toBe(0);
  });
});