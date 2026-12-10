import { Suspense } from "react";
import { LeaderboardChart, LeaderboardTable } from "@/components/leaderboard";
import { Wordmark } from "@/components/site-chrome";
import { getLeaderboard } from "@/lib/data";

export const metadata = { title: "Storskjerm | Game Theory Jam" };

async function Board() {
  const board = await getLeaderboard();
  return (
    <div className="grid gap-8 xl:grid-cols-[3fr_2fr]">
      <LeaderboardTable board={board} large />
      <div className="card self-start p-6">
        <LeaderboardChart board={board} large />
      </div>
    </div>
  );
}

// Projector view: large type, no navigation.
export default function SkjermPage() {
  return (
    <main className="min-h-screen bg-krem px-8 py-8">
      <div className="mb-8 flex items-baseline justify-between">
        <h1 className="text-6xl font-semibold">Ledertavle</h1>
        <Wordmark className="text-3xl text-burgunder" />
      </div>
      <Suspense fallback={<p className="text-3xl text-burgunder-50">Laster …</p>}>
        <Board />
      </Suspense>
    </main>
  );
}
