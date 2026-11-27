import Link from "next/link";
import type { Payload } from "payload";
import "./dashboard.css";

type Props = { payload: Payload };

const euros = (amount: number) =>
  `${amount.toLocaleString("fr-FR", { minimumFractionDigits: 0, maximumFractionDigits: 2 })} €`;

const plural = (count: number, one: string, many: string) => `${count} ${count > 1 ? many : one}`;

// The dashboard is rendered on the server (UTC on Vercel); the owner reads French time.
const dateTime = new Intl.DateTimeFormat("fr-FR", {
  day: "numeric",
  month: "short",
  hour: "2-digit",
  minute: "2-digit",
  timeZone: "Europe/Paris",
});

const when = (value: string | null | undefined) => (value ? dateTime.format(new Date(value)) : "");

/** Same query string as the one the list screen writes when a filter is picked by hand. */
const filtered = (path: string, field: string, value: string) =>
  `${path}?where[or][0][and][0][${field}][equals]=${value}`;

/** Owner's overview at the top of the admin: shortcuts, sales, students, and what needs attention. */
export async function DashboardStats({ payload }: Props) {
  const admin = payload.config.routes.admin;
  const list = (slug: string) => `${admin}/collections/${slug}`;

  const actions = (newMessages: number) => (
    <ul className="mh-dash__actions">
      <li>
        <Link href={`${list("courses")}/create`} className="mh-dash__action mh-dash__action--primary">
          Ajouter une formation
        </Link>
      </li>
      <li>
        <Link href={`${list("enrollments")}/create`} className="mh-dash__action">
          Offrir une formation à une élève
        </Link>
      </li>
      <li>
        <Link href={filtered(list("messages"), "status", "nouveau")} className="mh-dash__action">
          Lire les nouveaux messages
          {newMessages > 0 && (
            <span className="mh-dash__badge">
              {newMessages}
              <span className="mh-dash__sr"> à traiter</span>
            </span>
          )}
        </Link>
      </li>
      <li>
        <Link href={`${admin}/globals/home`} className="mh-dash__action">
          Modifier la page d&apos;accueil
        </Link>
      </li>
      <li>
        <a href="/" target="_blank" rel="noreferrer" className="mh-dash__action">
          Voir le site (nouvel onglet)
        </a>
      </li>
    </ul>
  );

  let data;
  try {
    const since = Date.now() - 30 * 24 * 60 * 60 * 1000;
    const [paid, lastSales, students, enrollments, newMessages, drafts] = await Promise.all([
      // Only the two columns needed for the totals: this list grows with every sale.
      payload.find({
        collection: "orders",
        where: { status: { equals: "paid" } },
        select: { total: true, paidAt: true },
        pagination: false,
        depth: 0,
      }),
      payload.find({
        collection: "orders",
        where: { status: { equals: "paid" } },
        sort: "-paidAt",
        limit: 5,
        depth: 1,
      }),
      payload.count({ collection: "users", where: { role: { equals: "eleve" } } }),
      payload.count({ collection: "enrollments" }),
      payload.find({
        collection: "messages",
        where: { status: { equals: "nouveau" } },
        sort: "-createdAt",
        limit: 5,
        depth: 0,
      }),
      payload.count({ collection: "courses", where: { published: { not_equals: true } } }),
    ]);
    const recent = paid.docs.filter((order) => order.paidAt && new Date(order.paidAt).getTime() >= since);
    const sum = (docs: { total?: number | null }[]) => docs.reduce((total, order) => total + (order.total || 0), 0);
    data = { paid: paid.docs, recent, sum, lastSales, students, enrollments, newMessages, drafts };
  } catch (error) {
    // A slow or saturated database must not take the whole admin home page down with it.
    payload.logger.error({ err: error }, "dashboard stats");
  }

  if (!data) {
    return (
      <section className="mh-dash" aria-label="Vue d'ensemble">
        <h2 className="mh-dash__title">Bonjour</h2>
        <p className="mh-dash__lead">
          Les chiffres ne peuvent pas être affichés pour le moment. Rechargez la page dans une minute ; vos raccourcis
          restent disponibles.
        </p>
        {actions(0)}
      </section>
    );
  }

  const { paid, recent, sum, lastSales, students, enrollments, newMessages, drafts } = data;
  const paidList = filtered(list("orders"), "status", "paid");

  const stats = [
    {
      label: "Ventes sur 30 jours",
      value: euros(sum(recent)),
      hint: plural(recent.length, "commande payée", "commandes payées"),
      href: paidList,
    },
    {
      label: "Ventes depuis le début",
      value: euros(sum(paid)),
      hint: plural(paid.length, "commande payée", "commandes payées"),
      href: paidList,
    },
    {
      label: "Élèves",
      value: String(students.totalDocs),
      hint: plural(enrollments.totalDocs, "accès ouvert", "accès ouverts"),
      href: list("users"),
    },
    {
      label: "Messages à traiter",
      value: String(newMessages.totalDocs),
      hint: newMessages.totalDocs ? "En attente de votre réponse" : "Tout est à jour",
      href: filtered(list("messages"), "status", "nouveau"),
      alert: newMessages.totalDocs > 0,
    },
  ];

  return (
    <section className="mh-dash" aria-label="Vue d'ensemble">
      <h2 className="mh-dash__title">Bonjour</h2>
      <p className="mh-dash__lead">Voici où en est votre académie, et les actions les plus courantes.</p>

      {actions(newMessages.totalDocs)}

      <h3 className="mh-dash__h3">En chiffres</h3>
      <div className="mh-dash__stats">
        {stats.map((stat) => (
          <Link
            key={stat.label}
            href={stat.href}
            className={stat.alert ? "mh-dash__stat mh-dash__stat--alert" : "mh-dash__stat"}
          >
            <div className="mh-dash__stat-label">{stat.label}</div>
            <div className="mh-dash__stat-value">{stat.value}</div>
            <div className="mh-dash__stat-hint">{stat.hint}</div>
          </Link>
        ))}
      </div>

      {drafts.totalDocs > 0 && (
        <p className="mh-dash__note">
          {drafts.totalDocs > 1
            ? `${drafts.totalDocs} formations ne sont pas encore en vente.`
            : "1 formation n'est pas encore en vente."}{" "}
          <Link href={filtered(list("courses"), "published", "false")}>Les relire et les mettre en vente</Link>
        </p>
      )}

      <div className="mh-dash__panels">
        <div className="mh-dash__panel">
          <h3 className="mh-dash__h3">Messages à traiter</h3>
          {newMessages.docs.length === 0 ? (
            <p className="mh-dash__empty">Aucun nouveau message. Les demandes de la page Contact arrivent ici.</p>
          ) : (
            <ul className="mh-dash__list">
              {newMessages.docs.map((message) => (
                <li key={message.id}>
                  <Link href={`${list("messages")}/${message.id}`} className="mh-dash__row">
                    <span className="mh-dash__row-main">
                      <span>{message.subject}</span>
                    </span>
                    <span className="mh-dash__row-sub">
                      {message.name} · {when(message.createdAt)}
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
          {newMessages.totalDocs > newMessages.docs.length && (
            <Link href={filtered(list("messages"), "status", "nouveau")} className="mh-dash__more">
              Voir les {newMessages.totalDocs} messages à traiter
            </Link>
          )}
        </div>

        <div className="mh-dash__panel">
          <h3 className="mh-dash__h3">Dernières ventes</h3>
          {lastSales.docs.length === 0 ? (
            <p className="mh-dash__empty">
              Pas encore de vente. Dès qu&apos;une élève paie, sa commande apparaît ici et sa formation s&apos;ouvre
              toute seule.
            </p>
          ) : (
            <ul className="mh-dash__list">
              {lastSales.docs.map((order) => {
                const buyer = typeof order.user === "object" && order.user ? order.user : null;
                const titles = (order.items ?? [])
                  .map((item) => (typeof item === "object" && item ? item.title : null))
                  .filter(Boolean)
                  .join(", ");
                return (
                  <li key={order.id}>
                    <Link href={`${list("orders")}/${order.id}`} className="mh-dash__row">
                      <span className="mh-dash__row-main">
                        <span>{buyer?.name || buyer?.email || "Élève"}</span>
                        <span>{euros(order.total || 0)}</span>
                      </span>
                      <span className="mh-dash__row-sub">
                        {[titles, when(order.paidAt || order.createdAt)].filter(Boolean).join(" · ")}
                      </span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          )}
          {lastSales.totalDocs > lastSales.docs.length && (
            <Link href={paidList} className="mh-dash__more">
              Voir toutes les commandes payées
            </Link>
          )}
        </div>
      </div>
    </section>
  );
}
