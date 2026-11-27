"use server";

import { z } from "zod";
import { payloadClient } from "@/lib/data";

const schema = z.object({
  name: z.string().trim().min(2, "Indiquez votre nom.").max(80),
  email: z.email("Cette adresse email ne semble pas complète."),
  phone: z.string().trim().max(30).optional(),
  subject: z.string().trim().min(3, "Indiquez le sujet de votre message.").max(120),
  message: z.string().trim().min(10, "Écrivez votre message (au moins quelques mots).").max(4000),
});

/** Messages accepted per hour: from one email address, and from everybody together. */
const MAX_PER_SENDER = 3;
const MAX_PER_HOUR = 30;

export type ContactState = {
  status: "idle" | "sent" | "error";
  message?: string;
  errors?: Partial<Record<"name" | "email" | "subject" | "message", string>>;
  values?: Record<string, string>;
};

export async function sendMessage(_previous: ContactState, formData: FormData): Promise<ContactState> {
  const values = {
    name: String(formData.get("name") ?? ""),
    email: String(formData.get("email") ?? ""),
    phone: String(formData.get("phone") ?? ""),
    subject: String(formData.get("subject") ?? ""),
    message: String(formData.get("message") ?? ""),
  };

  // Hidden field that humans leave empty: a filled value means a bot, answered as if it worked.
  if (String(formData.get("website") ?? "")) return { status: "sent" };

  const parsed = schema.safeParse(values);
  if (!parsed.success) {
    const errors: ContactState["errors"] = {};
    for (const issue of parsed.error.issues) {
      const field = issue.path[0];
      if ((field === "name" || field === "email" || field === "subject" || field === "message") && !errors[field]) {
        errors[field] = issue.message;
      }
    }
    return { status: "error", errors, values };
  }

  try {
    const payload = await payloadClient();
    // shortcut: the limits are counted in the database, not per visitor. A robot can fill the hourly
    // total and close the form for an hour, but it can no longer flood the mailbox or the email quota.
    const lastHour = { createdAt: { greater_than: new Date(Date.now() - 3_600_000).toISOString() } };
    const [fromSender, fromAll] = await Promise.all([
      payload.count({ collection: "messages", where: { ...lastHour, email: { equals: parsed.data.email } }, overrideAccess: true }),
      payload.count({ collection: "messages", where: lastHour, overrideAccess: true }),
    ]);
    if (fromSender.totalDocs >= MAX_PER_SENDER || fromAll.totalDocs >= MAX_PER_HOUR) {
      return {
        status: "error",
        message: "Nous avons reçu beaucoup de messages. Réessayez dans une heure : le vôtre est gardé dans le formulaire.",
        values,
      };
    }
    await payload.create({ collection: "messages", data: { ...parsed.data, status: "nouveau" }, overrideAccess: true });
    return { status: "sent" };
  } catch {
    return {
      status: "error",
      message: "Votre message n'a pas pu être envoyé. Réessayez dans un instant, il n'est pas perdu.",
      values,
    };
  }
}
