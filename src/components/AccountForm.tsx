"use client";

import { useActionState } from "react";
import { updateName, type AccountState } from "@/app/(frontend)/compte/actions";

const initial: AccountState = { status: "idle" };

export function AccountForm({ name, email }: { name: string; email: string }) {
  const [state, action, pending] = useActionState(updateName, initial);

  return (
    <form action={action} className="space-y-5">
      <div>
        <label htmlFor="account-name" className="field-label">Nom complet</label>
        {/* Same limits as the server action, so the browser explains the problem before any round trip. */}
        <input id="account-name" name="name" type="text" autoComplete="name" required minLength={2} maxLength={80}
          defaultValue={name} className="field"
          aria-invalid={state.status === "error"} aria-describedby={state.message ? "account-feedback" : undefined} />
      </div>
      <div>
        <label htmlFor="account-email" className="field-label">Email</label>
        <input id="account-email" type="email" value={email} readOnly className="field opacity-70" aria-describedby="account-email-help" />
        <p id="account-email-help" className="mt-1.5 text-sm text-muted">
          L'email est celui de votre connexion. Pour le changer, écrivez-nous depuis la page Contact.
        </p>
      </div>
      <div className="flex flex-wrap items-center gap-4">
        <button type="submit" className="btn btn-primary" disabled={pending} aria-busy={pending}>
          {pending ? "Enregistrement…" : "Enregistrer mon nom"}
        </button>
        {state.message && (
          <p id="account-feedback" role={state.status === "error" ? "alert" : "status"}
            className={state.status === "error" ? "field-error !mt-0" : "text-sm text-muted"}>
            {state.message}
          </p>
        )}
      </div>
    </form>
  );
}
