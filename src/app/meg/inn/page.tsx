import { Suspense } from "react";
import { PlayerLoginForm } from "@/components/player-login-form";
import { Wordmark } from "@/components/site-chrome";
import { getPlayer, players } from "@/config/players";
import { safeNext } from "@/lib/auth-token";

export const metadata = { title: "Spiller | Game Theory Jam" };

type SP = Promise<Record<string, string | string[] | undefined>>;

async function Form({ searchParams }: { searchParams: SP }) {
  const { spiller, neste } = await searchParams;
  const id = typeof spiller === "string" && getPlayer(spiller) ? spiller : null;
  return (
    <PlayerLoginForm
      players={players.map((p) => ({ id: p.id, name: p.name }))}
      selected={id}
      neste={safeNext(neste, "/meg")}
    />
  );
}

export default function PlayerLoginPage({ searchParams }: { searchParams: SP }) {
  return (
    <main className="flex flex-1 items-center justify-center px-4 py-16">
      <div className="card w-full max-w-sm p-8 text-center">
        <Wordmark className="text-burgunder" />
        <div className="mb-6" />
        <Suspense fallback={null}>
          <Form searchParams={searchParams} />
        </Suspense>
      </div>
    </main>
  );
}
