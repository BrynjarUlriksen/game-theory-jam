import { Suspense } from "react";
import { enterAdmin } from "@/app/login-actions";
import { LoginForm } from "@/components/login-form";
import { Wordmark } from "@/components/site-chrome";
import { safeNext } from "@/lib/auth-token";

export const metadata = { title: "Admin | Game Theory Jam" };

async function Form({ searchParams }: { searchParams: PageProps<"/admin/inn">["searchParams"] }) {
  const { neste } = await searchParams;
  return (
    <LoginForm
      action={enterAdmin}
      neste={safeNext(neste, "/admin")}
      label="PIN"
      submit="Logg inn"
    />
  );
}

export default function AdminLoginPage({ searchParams }: PageProps<"/admin/inn">) {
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
