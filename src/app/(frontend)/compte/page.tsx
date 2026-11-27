import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { AccountForm } from "@/components/AccountForm";
import { loginUrl, LOGOUT_PATH } from "@/lib/auth0";
import { SpaceShell } from "@/components/eleve/SpaceShell";
import { SubmitButton } from "@/components/eleve/SubmitButton";
import { formatPrice, getCurrentUser, getEnrollments, payloadClient } from "@/lib/data";
import { checkRefund, REFUND_MAX_PERCENT, refundSubject } from "@/lib/refund";
import { requestRefund } from "./actions";

export const metadata: Metadata = { title: "Mon compte", robots: { index: false } };

const STATUS: Record<string, string> = { paid: "Payée", refunded: "Remboursée" };

export default async function AccountPage() {
  const user = await getCurrentUser();
  if (!user) redirect(loginUrl("/compte"));

  const payload = await payloadClient();
  const orders = await payload.find({
    collection: "orders",
    where: { user: { equals: user.id }, status: { in: ["paid", "refunded"] } },
    sort: "-createdAt",
    limit: 50,
    depth: 1,
    overrideAccess: true,
  });

  // The refund guarantee, checked for each paid order, and the requests already sent.
  const [enrollments, requests] = await Promise.all([
    getEnrollments(user.id),
    payload.find({
      collection: "messages",
      where: { email: { equals: user.email }, subject: { like: "Demande de remboursement" } },
      limit: 100,
      depth: 0,
      overrideAccess: true,
    }),
  ]);
  const requested = new Set(requests.docs.map((message) => message.subject));
  const day = (date: Date) => date.toLocaleDateString("fr-FR", { dateStyle: "long", timeZone: "Europe/Paris" });

  return (
    <SpaceShell user={user}>
     <div className="max-w-4xl">
      <p className="eyebrow">Mon compte</p>
      <h1 className="mt-3 text-4xl sm:text-5xl md:text-6xl">Mes informations</h1>

      <div className="card mt-10 p-6 md:p-10">
        <AccountForm name={user.name ?? ""} email={user.email} />
      </div>

      <h2 className="mt-14 text-3xl md:text-4xl">Mes achats</h2>
      {orders.docs.length === 0 ? (
        <div className="card mt-6 p-8">
          <p className="text-muted">Aucun achat pour le moment.</p>
          <Link href="/formations" className="btn btn-primary mt-5">
            Voir les formations
          </Link>
        </div>
      ) : (
        // A list rather than a table: four columns do not fit a phone without sideways scrolling.
        <ul className="card mt-6">
          {orders.docs.map((order) => (
            <li
              key={order.id}
              className="flex items-start justify-between gap-4 border-b border-line p-5 last:border-b-0"
            >
              <div className="min-w-0">
                <p className="font-medium [overflow-wrap:anywhere]">
                  {order.items.map((item) => (typeof item === "object" ? item.title : "Formation")).join(", ")}
                </p>
                <p className="mt-1 text-sm text-muted">
                  {new Date(order.paidAt ?? order.createdAt).toLocaleDateString("fr-FR", {
                    dateStyle: "long",
                    // Fixed zone: the server runs in UTC and would show the previous day for a late-evening purchase.
                    timeZone: "Europe/Paris",
                  })}
                  {" · "}
                  {STATUS[order.status] ?? order.status}
                </p>
                {(() => {
                  const check = checkRefund(order, enrollments);
                  if (order.status !== "paid") return null;
                  if (requested.has(refundSubject(order.id))) {
                    return (
                      <p className="mt-3 text-sm text-muted">
                        Demande de remboursement envoyée. Nous vous répondons par email.
                      </p>
                    );
                  }
                  if (check.reason === "progress") {
                    return (
                      <p className="mt-3 text-sm text-muted">
                        Garantie « satisfait ou remboursé » non applicable : vous avez suivi {check.percent} % des
                        leçons (limite : {REFUND_MAX_PERCENT} %).
                      </p>
                    );
                  }
                  if (!check.eligible) return null;
                  return (
                    <form action={requestRefund} className="mt-3">
                      <input type="hidden" name="orderId" value={order.id} />
                      <p className="text-sm text-muted">
                        Satisfaite ou remboursée jusqu'au {day(check.deadline)}, tant que vous avez suivi moins de{" "}
                        {REFUND_MAX_PERCENT} % des leçons.
                      </p>
                      <SubmitButton className="btn btn-ghost btn-sm mt-2" pendingLabel="Envoi de la demande…">
                        Demander le remboursement
                      </SubmitButton>
                    </form>
                  );
                })()}
              </div>
              <p className="shrink-0 whitespace-nowrap font-medium">
                <span className="sr-only">Montant : </span>
                {formatPrice(order.total)}
              </p>
            </li>
          ))}
        </ul>
      )}
      {orders.docs.some((order) => order.status === "paid") && (
        <Link href="/espace-eleve" className="btn btn-dark mt-6">
          Ouvrir mes formations
        </Link>
      )}

      {/* On large screens the sidebar already carries this link. */}
      <div className="mt-14 border-t border-line pt-8 lg:hidden">
        <a href={LOGOUT_PATH} className="btn btn-ghost">
          Se déconnecter
        </a>
      </div>
     </div>
    </SpaceShell>
  );
}
