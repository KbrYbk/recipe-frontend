import { describe, expect, it } from "vitest";
import { isFestiveSeason, makeSnowflakes } from "../src/lib/festive";

describe("isFestiveSeason", () => {
  it("включено с 10 декабря по 15 января по Москве", () => {
    expect(isFestiveSeason(new Date("2026-12-09T20:59:00Z"))).toBe(false); // 9 дек 23:59 МСК
    expect(isFestiveSeason(new Date("2026-12-09T21:00:00Z"))).toBe(true); // 10 дек 00:00 МСК
    expect(isFestiveSeason(new Date("2026-12-31T12:00:00Z"))).toBe(true);
    expect(isFestiveSeason(new Date("2027-01-01T00:00:00Z"))).toBe(true);
    expect(isFestiveSeason(new Date("2027-01-15T20:59:00Z"))).toBe(true); // 15 янв 23:59 МСК
    expect(isFestiveSeason(new Date("2027-01-15T21:00:00Z"))).toBe(false); // 16 янв 00:00 МСК
    expect(isFestiveSeason(new Date("2027-06-01T12:00:00Z"))).toBe(false);
    expect(isFestiveSeason(new Date("2026-11-30T12:00:00Z"))).toBe(false);
  });
});

describe("makeSnowflakes", () => {
  it("детерминирован и в разумных пределах", () => {
    const a = makeSnowflakes(24);
    expect(a).toEqual(makeSnowflakes(24));
    expect(a).toHaveLength(24);
    for (const f of a) {
      expect(f.left).toBeGreaterThanOrEqual(0);
      expect(f.left).toBeLessThanOrEqual(100);
      expect(f.size).toBeGreaterThanOrEqual(2);
      expect(f.size).toBeLessThanOrEqual(6);
      expect(f.delay).toBeLessThanOrEqual(0);
      expect(-f.delay).toBeLessThanOrEqual(f.duration);
    }
  });
});

describe("festiveEnabled", () => {
  it("ручной переключатель важнее дат", async () => {
    const { festiveEnabled } = await import("../src/lib/festive");
    const summer = new Date("2027-06-01T12:00:00Z");
    const winter = new Date("2026-12-20T12:00:00Z");
    expect(festiveEnabled(null, summer)).toBe(false);
    expect(festiveEnabled(null, winter)).toBe(true);
    expect(festiveEnabled("on", summer)).toBe(true);
    expect(festiveEnabled("off", winter)).toBe(false);
  });
});

describe("параметр ?ny-yes", () => {
  it("включает вне дат, но не перебивает FESTIVE=off", async () => {
    const { festiveEnabled } = await import("../src/lib/festive");
    const summer = new Date("2027-06-01T12:00:00Z");
    expect(festiveEnabled(null, summer, new URLSearchParams("ny-yes"))).toBe(true);
    expect(festiveEnabled(null, summer, new URLSearchParams("ny-no"))).toBe(false);
    expect(festiveEnabled("off", summer, new URLSearchParams("ny-yes"))).toBe(false);
  });
});
