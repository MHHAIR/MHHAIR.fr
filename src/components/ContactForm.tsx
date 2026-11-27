"use client";

import { useActionState } from "react";
import { sendMessage, type ContactState } from "@/app/(frontend)/contact/actions";

const initial: ContactState = { status: "idle" };

export function ContactForm({ defaultName, defaultEmail }: { defaultName: string; defaultEmail: string }) {
  const [state, action, pending] = useActionState(sendMessage, initial);

  if (state.status === "sent") {
    return (
      <div role="status" className="card p-8">
        <h2 className="text-2xl">Message envoyé</h2>
        <p className="mt-2 text-muted">Merci. Nous vous répondons par email, en général sous deux jours ouvrés.</p>
      </div>
    );
  }

  const value = (name: string, fallback = "") => state.values?.[name] ?? fallback;
  const error = (name: "name" | "email" | "subject" | "message") => state.errors?.[name];

  return (
    <form action={action} noValidate className="space-y-5">
      {state.message && (
        <p role="alert" className="rounded-[var(--radius)] border border-line bg-surface p-4">
          {state.message}
        </p>
      )}

      <div className="grid gap-5 sm:grid-cols-2">
        <div>
          <label htmlFor="contact-name" className="field-label">Nom</label>
          <input id="contact-name" name="name" type="text" autoComplete="name" required className="field"
            defaultValue={value("name", defaultName)} aria-invalid={Boolean(error("name"))}
            aria-describedby={error("name") ? "contact-name-error" : undefined} />
          {error("name") && <p id="contact-name-error" className="field-error">{error("name")}</p>}
        </div>
        <div>
          <label htmlFor="contact-email" className="field-label">Email</label>
          <input id="contact-email" name="email" type="email" autoComplete="email" required className="field"
            defaultValue={value("email", defaultEmail)} aria-invalid={Boolean(error("email"))}
            aria-describedby={error("email") ? "contact-email-error" : undefined} />
          {error("email") && <p id="contact-email-error" className="field-error">{error("email")}</p>}
        </div>
      </div>

      <div className="grid gap-5 sm:grid-cols-2">
        <div>
          <label htmlFor="contact-phone" className="field-label">
            Téléphone <span className="font-normal text-muted">(facultatif)</span>
          </label>
          <input id="contact-phone" name="phone" type="tel" autoComplete="tel" className="field" defaultValue={value("phone")} />
        </div>
        <div>
          <label htmlFor="contact-subject" className="field-label">Sujet</label>
          <input id="contact-subject" name="subject" type="text" required className="field"
            defaultValue={value("subject")} aria-invalid={Boolean(error("subject"))}
            aria-describedby={error("subject") ? "contact-subject-error" : undefined} />
          {error("subject") && <p id="contact-subject-error" className="field-error">{error("subject")}</p>}
        </div>
      </div>

      <div>
        <label htmlFor="contact-message" className="field-label">Message</label>
        <textarea id="contact-message" name="message" rows={6} required className="field"
          defaultValue={value("message")} aria-invalid={Boolean(error("message"))}
          aria-describedby={error("message") ? "contact-message-error" : undefined} />
        {error("message") && <p id="contact-message-error" className="field-error">{error("message")}</p>}
      </div>

      {/* Honeypot: hidden from people and assistive technology. */}
      <div className="hidden" aria-hidden="true">
        <label htmlFor="contact-website">Site web</label>
        <input id="contact-website" name="website" type="text" tabIndex={-1} autoComplete="off" />
      </div>

      <button type="submit" className="btn btn-primary" aria-busy={pending} disabled={pending}>
        {pending ? "Envoi en cours…" : "Envoyer mon message"}
      </button>
    </form>
  );
}
