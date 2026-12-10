import { Suspense } from "react";
import { LeaderboardChart, LeaderboardTable } from "@/components/leaderboard";
import { Loading } from "@/components/ui";
import { getLeaderboard } from "@/lib/data";

async function Board() {
  const board = await getLeaderboard();
  return (
    <>
      <LeaderboardTable board={board} />
      {board.timeline.length > 0 && (
      <section className="mt-10 rounded-[var(--radius-card)] bg-gull/60 p-5 sm:p-8">
        <h2 className="mb-4 text-2xl font-semibold">Poeng over tid</h2>
        <div className="rounded-2xl bg-lys-krem p-3">
          <LeaderboardChart board={board} />
        </div>
      </section>
      )}
    </>
  );
}

export const metadata = { title: "Ledertavle | Game Theory Jam" };

export default function LeaderboardPage() {
  return (
    <>
      <div className="py-8 sm:py-12">
        <h1 className="text-4xl font-semibold sm:text-5xl">Ledertavle</h1>
      </div>
      <Suspense fallback={<Loading />}>
        <Board />
      </Suspense>
    </>
  );
}
