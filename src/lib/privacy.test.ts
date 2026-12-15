import { describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";
import { proxy } from "../proxy";
import { ADMIN_COOKIE, PLAYER_COOKIE, SITE_COOKIE, adminPin, makePlayerToken, makeToken, playerNext } from "./auth-token";
import { hostGameView, safeAuditDetails } from "./privacy";

const game = { kind: "mellomspill", status: "aapen", scoreRule: "snitt34", medium: "app", mode: "mobil" };
const reports = [{ playerId: "adrian", reportedBy: "adrian", reportId: "report", score: 537 }];
const results = [{ playerId: "adrian", placement: 1, rawValue: "537" }];

describe("private answers", () => {
  it.each([game, { ...game, status: "planlagt" }, { ...game, kind: "kveld", scoreRule: null }])("only identifies submissions before close", g => {
    const view = hostGameView(g, reports, results);
    expect(view.scores[0]).toMatchObject({ playerId: "adrian", score: null });
    expect(view.results).toEqual([]);
    expect(JSON.stringify(view)).not.toContain("537");
  });
  it("allows host preview after close but never returns named food choices", () => {
    expect(hostGameView({ ...game, status: "ferdig" }, reports, results).results).toEqual(results);
    expect(JSON.stringify(hostGameView({ ...game, status: "ferdig", scoreRule: "pizza" }, reports, results))).not.toContain("537");
  });
  it("preserves manual table placements while the host is entering them", () => {
    const table = { ...game, kind: "kveld", scoreRule: null, mode: "manuell", medium: "papir" };
    expect(hostGameView(table, reports, results).results).toEqual(results);
  });
  it.each(["score.report", "results.save"])("removes old and new answer payloads from %s logs", action => {
    expect(safeAuditDetails(action, { gameId: 7, reportedBy: "adrian", rows: reports, results })).toEqual({ gameId: 7, reportedBy: "adrian" });
  });
});

async function route(path: string, cookie = "") {
  const res = await proxy(new NextRequest(new URL(path, "http://localhost"), { headers: { cookie } }));
  const location = res.headers.get("location");
  return location ? new URL(location) : null;
}

describe("answer-only access", () => {
  it("keeps the production host default unless overridden; cookies still need a secret", async () => {
    try {
      vi.stubEnv("NODE_ENV", "production");
      vi.stubEnv("ADMIN_PIN", undefined);
      vi.stubEnv("COOKIE_SECRET", "test-signing-key");
      expect(adminPin()).toBe("42069");
      const token = await makeToken("admin");
      expect(token).toBeTruthy();
      vi.stubEnv("ADMIN_PIN", "host-override");
      expect(adminPin()).toBe("host-override");
      expect(await makeToken("admin")).not.toBe(token);
      vi.stubEnv("COOKIE_SECRET", undefined);
      await expect(makeToken("admin")).rejects.toThrow("COOKIE_SECRET");
    } finally {
      vi.unstubAllEnvs();
    }
  });
  it.each(["/", "/program", "/ledertavle", "/regler", "/spillere/adrian", "/moter/1", "/skjerm", "/admin/logg", "/admin/spillere"])("requires host access for %s", async path => {
    const player = `${PLAYER_COOKIE}=${await makePlayerToken("adrian", "123")}`;
    const oldSite = `${SITE_COOKIE}=${await makeToken("site")}`;
    expect((await route(path, `${player}; ${oldSite}`))?.pathname).toBe("/meg");
    expect((await route(path, oldSite))?.pathname).toBe("/admin/inn");
    expect(await route(path, `${ADMIN_COOKIE}=${await makeToken("admin")}`)).toBeNull();
  });
  it("retains only the meeting prompt as a player login destination", async () => {
    const next = (await route("/meg?mote=2"))?.searchParams.get("neste");
    expect(playerNext(next)).toBe("/meg?mote=2");
    expect(playerNext("/admin")).toBe("/meg");
    expect(await route("/meg/inn")).toBeNull();
    expect(await route("/admin/inn")).toBeNull();
  });
});
