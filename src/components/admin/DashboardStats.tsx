import Link from "next/link";
import type { Payload } from "payload";

type Props = { payload: Payload };

const box: React.CSSProperties = {
  border: "1px solid var(--theme-elevation-150)",
  borderRadius: 8,
  padding: "18px 20px",
  background: "var(--theme-elevation-50)",
  textDecoration: "none",
  color: "inherit",
  display: "block",
};

/** Owner's overview at the top of the admin: sales, students, and what needs attention. */
export async function DashboardStats({ payload }: Props) {
  const since = new Date();
  since.setDate(since.getDate() - 30);

  const [paid, recent, students, enrollments, unread, drafts] = await Promise.all([
    payload.find({ collection: "orders", where: { status: { equals: "paid" } }, limit: 0, pagination: false, depth: 0 }),
    payload.find({
      collection: "orders",
      where: { status: { equals: "paid" }, paidAt: { greater_than: since.toISOString() } },
      limit: 0,
      pagination: false,
      depth: 0,
    }),
    payload.count({ collection: "users", where: { role: { equals: "eleve" } } }),
    payload.count({ collection: "enrollments" }),
    payload.count({ collection: "messages", where: { status: { equals: "nouveau" } } }),
    payload.count({ collection: "courses", where: { published: { not_equals: true } } }),
  ]);

  const sum = (docs: { total: number }[]) => docs.reduce((total, order) => total + (order.total || 0), 0);
  const euros = (amount: number) => `${amount.toLocaleString("fr-FR")} €`;

  const stats = [
    { label: "Ventes sur 30 jours", value: euros(sum(recent.docs)), hint: `${recent.docs.length} commande(s)`, href: "/admin/collections/orders" },
    { label: "Ventes au total", value: euros(sum(paid.docs)), hint: `${paid.docs.length} commande(s) payée(s)`, href: "/admin/collections/orders" },
    { label: "Élèves inscrites", value: String(students.totalDocs), hint: `${enrollments.totalDocs} accès ouverts`, href: "/admin/collections/users" },
    {
      label: "Messages à traiter",
      value: String(unread.totalDocs),
      hint: unread.totalDocs ? "Nouveaux messages de contact" : "Tout est à jour",
      href: "/admin/collections/messages",
    },
  ];

  return (
    <section style={{ marginBottom: 32 }} aria-label="Vue d'ensemble">
      <h2 style={{ marginBottom: 16 }}>Vue d'ensemble</h2>
      <div style={{ display: "grid", gap: 12, gridTemplateColumns: "repeat(auto-fit, minmax(210px, 1fr))" }}>
        {stats.map((stat) => (
          <Link key={stat.label} href={stat.href} style={box}>
            <div style={{ fontSize: 13, opacity: 0.7 }}>{stat.label}</div>
            <div style={{ fontSize: 28, fontWeight: 600, margin: "6px 0 2px" }}>{stat.value}</div>
            <div style={{ fontSize: 13, opacity: 0.7 }}>{stat.hint}</div>
          </Link>
        ))}
      </div>
      {drafts.totalDocs > 0 && (
        <p style={{ marginTop: 14, fontSize: 14 }}>
          {drafts.totalDocs} formation(s) ne sont pas encore en vente.{" "}
          <Link href="/admin/collections/courses">Les relire et les publier</Link>
        </p>
      )}
    </section>
  );
}
