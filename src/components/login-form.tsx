"use client";

import { useActionState } from "react";
import type { LoginState } from "@/app/login-actions";

type Props = {
  action: (state: LoginState, form: FormData) => Promise<LoginState>;
  neste: string;
  label: string;
  submit: string;
};

export function LoginForm({ action, neste, label, submit }: Props) {
  const [state, formAction, pending] = useActionState(action, {});
  return (
    <form action={formAction} className="flex flex-col gap-4">
      <input type="hidden" name="neste" value={neste} />
      <label>
        <span className="label">{label}</span>
        <input
          name="pin"
          type="password"
          inputMode="numeric"
          autoComplete="off"
          autoFocus
          required
          className="input text-center text-2xl tracking-[0.4em]"
        />
      </label>
      {state.error && <p className="text-sm font-medium text-korall">{state.error}</p>}
      <button className="btn-dark" disabled={pending}>
        {pending ? "Sjekker …" : submit}
      </button>
    </form>
  );
}
