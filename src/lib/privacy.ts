// Hide all unsettled values, including old results when a game is reopened.
// A closed food tally is not permission to show named food preferences.
type Visibility = { status: string; kind: string; mode: string; medium: string | null; scoreRule: string | null };
type Submission = { playerId: string; score: number; reportedBy: string; reportId: string };

export function hostGameView<R extends { rawValue: string | null }>(game: Visibility, scores: Submission[], results: R[]) {
  const privateGame = game.kind === "mellomspill" || game.mode === "mobil" || game.medium === "app" || game.scoreRule !== null;
  const showResults = !privateGame || game.status === "ferdig";
  const showValues = showResults && game.scoreRule !== "pizza" && game.scoreRule !== "matvalg";
  return {
    scores: scores.map(({ playerId, reportedBy, reportId, score }) => ({ playerId, reportedBy, reportId, score: showValues ? score : null })),
    results: showResults ? results.map(r => ({ ...r, rawValue: showValues ? r.rawValue : null })) : [],
  };
}

// The same allowlist protects new writes and pre-existing log records on read.
export function safeAuditDetails(action: string, details: unknown) {
  if (action !== "score.report" && action !== "results.save") return details;
  const data = (details && typeof details === "object" ? details : {}) as Record<string, unknown>;
  return {
    ...(typeof data.gameId === "number" && { gameId: data.gameId }),
    ...(typeof data.reportedBy === "string" && { reportedBy: data.reportedBy }),
  };
}
