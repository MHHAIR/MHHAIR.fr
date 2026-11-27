"use client";

import { useActionState } from "react";
import { sendMessage, type ContactState } from "@/app/(frontend)/contact/actions";

const initial: ContactState = { status: "idle" };

// Picking a subject is one tap instead of a sentence to type. The first one is selected by default.
const SUBJECTS = ["Une formation", "Un paiement", "Mon accès aux cours", "Autre demande"];

export function ContactForm({ defaultName, defaultEmail }: { defaultName: string; defaultEmail: string }) {
  const [state, action, pending] = useActionState(sendMessage, initial);

  if (state.status === "sent") {
    return (
      <div role="status" className="card p-8 md:p-10">
        <p className="eyebrow">Message envoyé</p>
        <h2 className="mt-3 text-3xl">Merci, c'est bien reçu.</h2>
        <p className="mt-3 text-lg text-muted">Nous vous répondons par email, en général sous deux jours ouvrés.</p>
      </div>
    );
  }

  const value = (name: string, fallback = "") => state.values?.[name] ?? fallback;
  const error = (name: "name" | "email" | "subject" | "message") => state.errors?.[name];
  const subject = SUBJECTS.includes(value("subject")) ? value("subject") : SUBJECTS[0];

  return (
    <form action={action} noValidate className="card space-y-7 p-6 md:p-10">
      {state.message && (
        <p role="alert" className="rounded-[var(--radius)] border border-line bg-canvas p-4">
          {state.message}
        </p>
      )}

      <fieldset>
        <legend className="field-label">Votre message concerne</legend>
        <div className="mt-1 flex flex-wrap gap-2">
          {SUBJECTS.map((option) => (
            <label key={option} className="cursor-pointer">
              <input type="radio" name="subject" value={option} defaultChecked={option === subject} className="peer sr-only" />
              <span className="inline-flex min-h-11 items-center rounded-full border border-line bg-canvas px-4 text-sm font-medium transition-colors peer-checked:border-ink peer-checked:bg-ink peer-checked:text-canvas peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-accent">
                {option}
              </span>
            </label>
          ))}
        </div>
        {error("subject") && <p className="field-error">{error("subject")}</p>}
      </fieldset>

      <div className="grid gap-5 sm:grid-cols-2">
        <div>
          <label htmlFor="contact-name" className="field-label">Nom</label>
          <input id="contact-name" name="name" type="text" autoComplete="name" required className="field min-h-14"
            defaultValue={value("name", defaultName)} aria-invalid={Boolean(error("name"))}
            aria-describedby={error("name") ? "contact-name-error" : undefined} />
          {error("name") && <p id="contact-name-error" className="field-error">{error("name")}</p>}
        </div>
        <div>
          <label htmlFor="contact-email" className="field-label">Email</label>
          <input id="contact-email" name="email" type="email" autoComplete="email" required className="field min-h-14"
            defaultValue={value("email", defaultEmail)} aria-invalid={Boolean(error("email"))}
            aria-describedby={error("email") ? "contact-email-error" : undefined} />
          {error("email") && <p id="contact-email-error" className="field-error">{error("email")}</p>}
        </div>
      </div>

      <div>
        <label htmlFor="contact-phone" className="field-label">
          Téléphone <span className="font-normal text-muted">(facultatif, si vous préférez être rappelée)</span>
        </label>
        <input id="contact-phone" name="phone" type="tel" autoComplete="tel" className="field min-h-14 sm:max-w-sm" defaultValue={value("phone")} />
      </div>

      <div>
        <label htmlFor="contact-message" className="field-label">Message</label>
        <textarea id="contact-message" name="message" rows={7} required className="field"
          defaultValue={value("message")} aria-invalid={Boolean(error("message"))}
          aria-describedby={error("message") ? "contact-message-error" : undefined} />
        {error("message") && <p id="contact-message-error" className="field-error">{error("message")}</p>}
      </div>

      {/* Honeypot: hidden from people and assistive technology. */}
      <div className="hidden" aria-hidden="true">
        <label htmlFor="contact-website">Site web</label>
        <input id="contact-website" name="website" type="text" tabIndex={-1} autoComplete="off" />
      </div>

      <div className="flex flex-col gap-4 border-t border-line pt-6 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-sm text-muted">Vos coordonnées servent uniquement à vous répondre.</p>
        <button type="submit" className="btn btn-primary shrink-0 px-8" aria-busy={pending} disabled={pending}>
          {pending ? "Envoi en cours…" : "Envoyer mon message"}
        </button>
      </div>
    </form>
  );
}
