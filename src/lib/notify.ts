/**
 * Emails sent through Resend: alerts to the owner (new message, new sale) and the
 * purchase confirmation to the student.
 *
 * Everything here is best effort. A failed email is logged and never breaks the action that
 * triggered it: a contact message must still be saved, a paid order must still open the course.
 */
import type { Payload } from "payload";
import { baseUrl } from "./auth0";

export const emailReady = Boolean(process.env.RESEND_API_KEY);

/** "MHHair <bonjour@mhhair.fr>" or a bare address, typed in the hosting dashboard. */
export function emailSender() {
  const raw = (process.env.EMAIL_FROM || "").trim();
  const match = raw.match(/^(.*)<([^>]+)>$/);
  if (match) return { name: (match[1] ?? "").trim().replace(/^"|"$/g, "") || "MHHair", address: (match[2] ?? "").trim() };
  // Resend's shared sender works without a verified domain, but only delivers to the account owner.
  return { name: "MHHair", address: raw || "onboarding@resend.dev" };
}

const escape = (value: unknown) =>
  String(value ?? "").replace(/[&<>"]/g, (char) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[char] ?? char);

const euro = (amount: number) => `${amount.toLocaleString("fr-FR")} €`;

function layout(title: string, body: string, action?: { label: string; href: string }) {
  return `<div style="font-family:Arial,Helvetica,sans-serif;max-width:560px;margin:0 auto;padding:24px;color:#1d1410">
    <p style="font-family:Georgia,serif;font-size:20px;font-weight:bold;margin:0 0 20px">MHHair</p>
    <h1 style="font-family:Georgia,serif;font-size:22px;margin:0 0 14px">${escape(title)}</h1>
    ${body}
    ${action ? `<p style="margin:26px 0"><a href="${escape(action.href)}" style="background:#a8551f;color:#ffffff;text-decoration:none;padding:12px 22px;border-radius:999px;font-weight:bold;display:inline-block">${escape(action.label)}</a></p>` : ""}
    <p style="font-size:12px;color:#6b5a4d;border-top:1px solid #e3d6c5;padding-top:14px;margin-top:28px">MHHair, l'académie en ligne de la coiffure afro-caribéenne.</p>
  </div>`;
}

/** Who receives the alerts: ALERT_EMAILS when set, the contact address of the site otherwise. */
async function alertRecipients(payload: Payload) {
  const fromEnv = (process.env.ALERT_EMAILS || "")
    .split(/[\s,;]+/)
    .map((item) => item.trim().toLowerCase())
    .filter((item) => item.includes("@"));
  if (fromEnv.length) return fromEnv;
  const site = await payload.findGlobal({ slug: "site-config" });
  return site.contact?.email ? [site.contact.email] : [];
}

async function send(payload: Payload, what: string, message: { to: string | string[]; subject: string; html: string; replyTo?: string }) {
  if (!emailReady) return;
  const to = Array.isArray(message.to) ? message.to : [message.to];
  if (!to.length) {
    payload.logger.warn(`Email "${what}" not sent: no recipient configured.`);
    return;
  }
  try {
    await payload.sendEmail({ ...message, to });
  } catch (error) {
    payload.logger.error({ err: error }, `Email "${what}" could not be sent.`);
  }
}

type MessageDoc = { id: number | string; name: string; email: string; phone?: string | null; subject: string; message: string };

export async function notifyNewMessage(payload: Payload, doc: MessageDoc) {
  if (!emailReady) return;
  const body = `
    <p style="margin:0 0 6px"><strong>${escape(doc.name)}</strong> vous a écrit depuis la page Contact.</p>
    <p style="margin:0 0 16px;color:#6b5a4d">${escape(doc.email)}${doc.phone ? ` · ${escape(doc.phone)}` : ""}</p>
    <p style="margin:0 0 6px;font-weight:bold">${escape(doc.subject)}</p>
    <p style="margin:0;white-space:pre-wrap;background:#f8f1e7;padding:14px;border-radius:10px">${escape(doc.message)}</p>
    <p style="margin:16px 0 0;font-size:14px;color:#6b5a4d">Répondez directement à cet email : votre réponse part à ${escape(doc.email)}.</p>`;
  await send(payload, "new message", {
    to: await alertRecipients(payload),
    replyTo: doc.email,
    subject: `Nouveau message : ${doc.subject}`,
    html: layout("Nouveau message reçu", body, { label: "Ouvrir dans l'administration", href: `${baseUrl()}/admin/collections/messages/${doc.id}` }),
  });
}

/** Sent once, when an order becomes paid: an alert to the owner and a confirmation to the student. */
export async function notifyOrderPaid(payload: Payload, orderId: number | string) {
  if (!emailReady) return;
  const order = await payload.findByID({ collection: "orders", id: orderId, depth: 1, overrideAccess: true });
  const student = typeof order.user === "object" ? order.user : null;
  const titles = (order.items ?? []).map((item) => (typeof item === "object" ? item.title : "")).filter(Boolean);
  const list = `<ul style="margin:0 0 16px;padding-left:20px">${titles.map((title) => `<li>${escape(title)}</li>`).join("")}</ul>`;

  await send(payload, "new sale", {
    to: await alertRecipients(payload),
    subject: `Nouvelle vente : ${euro(order.total)}`,
    html: layout(
      `Nouvelle vente de ${euro(order.total)}`,
      `<p style="margin:0 0 12px">${escape(student?.name || student?.email || "Une élève")} vient d'acheter :</p>${list}
       <p style="margin:0;color:#6b5a4d">L'accès à la formation a été ouvert automatiquement.</p>`,
      { label: "Voir la commande", href: `${baseUrl()}/admin/collections/orders/${order.id}` },
    ),
  });

  if (student?.email) {
    await send(payload, "purchase confirmation", {
      to: student.email,
      subject: "Votre formation MHHair est ouverte",
      html: layout(
        "Merci pour votre achat",
        `<p style="margin:0 0 12px">Votre paiement de ${euro(order.total)} est confirmé. Vous avez maintenant accès à :</p>${list}
         <p style="margin:0">Connectez-vous avec cette adresse email pour retrouver vos leçons, sur ordinateur comme sur téléphone.</p>`,
        { label: "Commencer ma formation", href: `${baseUrl()}/espace-eleve` },
      ),
    });
  }
}
