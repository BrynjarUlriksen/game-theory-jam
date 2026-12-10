import { Suspense } from "react";
import { enterSite } from "@/app/login-actions";
import { LoginForm } from "@/components/login-form";
import { Wordmark } from "@/components/site-chrome";
import { safeNext } from "@/lib/auth-token";

export const metadata = { title: "Inn | Game Theory Jam" };

async function Form({ searchParams }: { searchParams: PageProps<"/inn">["searchParams"] }) {
  const { neste } = await searchParams;
  return (
    <LoginForm action={enterSite} neste={safeNext(neste)} label="PIN" submit="Slipp meg inn" />
  );
}

export default function GatePage({ searchParams }: PageProps<"/inn">) {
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
