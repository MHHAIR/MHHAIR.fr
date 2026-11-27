import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { AccountForm } from "@/components/AccountForm";
import { loginUrl, LOGOUT_PATH } from "@/lib/auth0";
import { formatPrice, getCurrentUser, payloadClient } from "@/lib/data";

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

  return (
    <section className="shell max-w-4xl py-14 md:py-20">
      <p className="eyebrow">Mon compte</p>
      <h1 className="mt-3 text-5xl md:text-6xl">Mes informations</h1>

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
        <div className="card mt-6 overflow-x-auto">
          <table className="w-full min-w-[32rem] text-left text-sm">
            <thead>
              <tr className="border-b border-line text-muted">
                <th scope="col" className="px-5 py-3.5 font-medium">Date</th>
                <th scope="col" className="px-5 py-3.5 font-medium">Formations</th>
                <th scope="col" className="px-5 py-3.5 font-medium">Statut</th>
                <th scope="col" className="px-5 py-3.5 text-right font-medium">Montant</th>
              </tr>
            </thead>
            <tbody>
              {orders.docs.map((order) => (
                <tr key={order.id} className="border-b border-line last:border-b-0">
                  <td className="whitespace-nowrap px-5 py-4">
                    {new Date(order.paidAt ?? order.createdAt).toLocaleDateString("fr-FR", { dateStyle: "long" })}
                  </td>
                  <td className="px-5 py-4">
                    {order.items.map((item) => (typeof item === "object" ? item.title : "Formation")).join(", ")}
                  </td>
                  <td className="px-5 py-4">{STATUS[order.status] ?? order.status}</td>
                  <td className="px-5 py-4 text-right font-medium">{formatPrice(order.total)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <div className="mt-14 border-t border-line pt-8">
        <a href={LOGOUT_PATH} className="btn btn-ghost">
          Se déconnecter
        </a>
      </div>
    </section>
  );
}
