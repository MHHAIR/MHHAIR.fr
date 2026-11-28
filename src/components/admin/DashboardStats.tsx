import Link from "next/link";
import type { Payload } from "payload";
import "./dashboard.css";

type Props = { payload: Payload; user?: { name?: string | null } | null };

const DAY = 86_400_000;
const WEEKS = 12;

const euros = (amount: number) =>
  `${amount.toLocaleString("fr-FR", { minimumFractionDigits: 0, maximumFractionDigits: 2 })} €`;

const plural = (count: number, one: string, many: string) => `${count} ${count > 1 ? many : one}`;

// The dashboard is rendered on the server (UTC on most hosts); the owner reads French time.
const dateTime = new Intl.DateTimeFormat("fr-FR", {
  day: "numeric",
  month: "short",
  hour: "2-digit",
  minute: "2-digit",
  timeZone: "Europe/Paris",
});
const shortDay = new Intl.DateTimeFormat("fr-FR", { day: "numeric", month: "short", timeZone: "Europe/Paris" });
const today = new Intl.DateTimeFormat("fr-FR", {
  weekday: "long",
  day: "numeric",
  month: "long",
  timeZone: "Europe/Paris",
});

const when = (value: string | null | undefined) => (value ? dateTime.format(new Date(value)) : "");

/** Same query string as the one the list screen writes when a filter is picked by hand. */
const filtered = (path: string, field: string, value: string) =>
  `${path}?where[or][0][and][0][${field}][equals]=${value}`;

/** Owner's home in the admin: what needs her, how sales are going, and the state of each course. */
export async function DashboardStats({ payload, user }: Props) {
  const admin = payload.config.routes.admin;
  const list = (slug: string) => `${admin}/collections/${slug}`;
  const firstName = (user?.name || "").split(" ")[0];
  const now = Date.now();

  const header = (
    <header className="mh-dash__header">
      <div>
        <p className="mh-dash__date">{today.format(now)}</p>
        <h2 className="mh-dash__title">{firstName ? `Bonjour ${firstName}` : "Bonjour"}</h2>
      </div>
      <ul className="mh-dash__actions">
        <li>
          <Link href={`${list("courses")}/create`} className="mh-dash__action mh-dash__action--primary">
            Ajouter une formation
          </Link>
        </li>
        <li>
          <Link href={`${list("enrollments")}/create`} className="mh-dash__action">
            Offrir une formation
          </Link>
        </li>
        <li>
          <Link href={`${admin}/globals/home`} className="mh-dash__action">
            Modifier l&apos;accueil
          </Link>
        </li>
        <li>
          <a href="/" target="_blank" rel="noreferrer" className="mh-dash__action">
            Voir le site (nouvel onglet)
          </a>
        </li>
      </ul>
    </header>
  );

  let data;
  try {
    const since = new Date(now - 30 * DAY).toISOString();
    const [paid, lastSales, students, newStudents, enrollments, newMessages, refundRequests, courses] =
      await Promise.all([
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
        payload.count({
          collection: "users",
          where: { role: { equals: "eleve" }, createdAt: { greater_than: since } },
        }),
        payload.find({ collection: "enrollments", select: { course: true }, pagination: false, depth: 0 }),
        payload.find({
          collection: "messages",
          where: { status: { equals: "nouveau" } },
          sort: "-createdAt",
          limit: 5,
          depth: 0,
        }),
        payload.count({
          collection: "messages",
          where: { status: { equals: "nouveau" }, subject: { like: "Demande de remboursement" } },
        }),
        payload.find({
          collection: "courses",
          select: { title: true, published: true, isBundle: true, modules: true },
          sort: "order",
          pagination: false,
          depth: 0,
        }),
      ]);
    data = { paid: paid.docs, lastSales, students, newStudents, enrollments, newMessages, refundRequests, courses };
  } catch (error) {
    // A slow or saturated database must not take the whole admin home page down with it.
    payload.logger.error({ err: error }, "dashboard stats");
  }

  if (!data) {
    return (
      <section className="mh-dash" aria-label="Vue d'ensemble">
        {header}
        <p className="mh-dash__empty">
          Les chiffres ne peuvent pas être affichés pour le moment. Rechargez la page dans une minute ; vos raccourcis
          restent disponibles.
        </p>
      </section>
    );
  }

  const { paid, lastSales, students, newStudents, enrollments, newMessages, refundRequests, courses } = data;
  const paidList = filtered(list("orders"), "status", "paid");
  const messagesList = filtered(list("messages"), "status", "nouveau");

  // Sales: the last 30 days against the 30 before, and one bar per week for the last 12 weeks.
  const age = (order: { paidAt?: string | null }) => (order.paidAt ? now - new Date(order.paidAt).getTime() : Infinity);
  const sum = (docs: { total?: number | null }[]) => docs.reduce((total, order) => total + (order.total || 0), 0);
  const recent = paid.filter((order) => age(order) < 30 * DAY);
  const previous = paid.filter((order) => age(order) >= 30 * DAY && age(order) < 60 * DAY);
  const change = sum(previous) > 0 ? Math.round(((sum(recent) - sum(previous)) / sum(previous)) * 100) : null;

  const weeks = Array.from({ length: WEEKS }, (_, index) => {
    const ago = WEEKS - 1 - index;
    return { start: new Date(now - (ago + 1) * 7 * DAY), amount: 0, orders: 0, current: ago === 0 };
  });
  for (const order of paid) {
    const ago = Math.floor(age(order) / (7 * DAY));
    const week = weeks[WEEKS - 1 - ago];
    if (!week) continue;
    week.amount += order.total || 0;
    week.orders += 1;
  }
  const peak = Math.max(...weeks.map((week) => week.amount));

  // Courses: who follows them and what is still missing before they can be sold as complete.
  const studentsByCourse = new Map<number, number>();
  for (const enrollment of enrollments.docs) {
    const id = typeof enrollment.course === "object" ? enrollment.course.id : enrollment.course;
    studentsByCourse.set(id, (studentsByCourse.get(id) || 0) + 1);
  }
  const rows = courses.docs.map((course) => {
    const lessons = (course.modules ?? []).flatMap((module) => module.lessons ?? []);
    return {
      id: course.id,
      title: course.title,
      published: course.published === true,
      bundle: course.isBundle === true,
      students: studentsByCourse.get(course.id) || 0,
      lessons: lessons.length,
      noVideo: lessons.filter((lesson) => !lesson.videoUrl).length,
    };
  });
  const drafts = rows.filter((row) => !row.published);
  const onSale = rows.length - drafts.length;

  // What needs the owner, most urgent first. Each line leads to the screen where it is handled.
  const otherMessages = newMessages.totalDocs - refundRequests.totalDocs;
  const todo = [
    refundRequests.totalDocs > 0 && {
      key: "refunds",
      urgent: true,
      text: plural(refundRequests.totalDocs, "demande de remboursement", "demandes de remboursement"),
      hint: "Répondez à l'élève, puis remboursez dans Stripe : l'accès se retire tout seul.",
      href: messagesList,
    },
    otherMessages > 0 && {
      key: "messages",
      urgent: true,
      text: plural(otherMessages, "message à lire", "messages à lire"),
      hint: "Envoyés depuis la page Contact.",
      href: messagesList,
    },
    ...rows
      .filter((row) => row.published && !row.bundle && (row.lessons === 0 || row.noVideo > 0))
      .map((row) => ({
        key: `video-${row.id}`,
        urgent: false,
        text:
          row.lessons === 0
            ? `« ${row.title} » est en vente sans aucune leçon`
            : `« ${row.title} » : ${plural(row.noVideo, "leçon sans vidéo", "leçons sans vidéo")}`,
        hint: "Les élèves qui l'achètent verront un lecteur vide. Ajoutez les liens dans « Leçons et vidéos ».",
        href: `${list("courses")}/${row.id}`,
      })),
    drafts.length > 0 && {
      key: "drafts",
      urgent: false,
      text: plural(drafts.length, "formation en brouillon", "formations en brouillon"),
      hint: "Invisible sur le site tant que « En vente » n'est pas coché.",
      href: filtered(list("courses"), "published", "false"),
    },
  ].filter((item) => item !== false);

  const stats = [
    {
      label: "Ventes sur 30 jours",
      value: euros(sum(recent)),
      hint:
        change === null
          ? plural(recent.length, "commande payée", "commandes payées")
          : `${change > 0 ? "+" : ""}${change} % par rapport aux 30 jours précédents`,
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
      hint: newStudents.totalDocs
        ? `${plural(newStudents.totalDocs, "nouveau compte", "nouveaux comptes")} en 30 jours`
        : plural(enrollments.docs.length, "accès ouvert", "accès ouverts"),
      href: list("users"),
    },
    {
      label: "Formations en vente",
      value: String(onSale),
      hint: drafts.length ? plural(drafts.length, "brouillon", "brouillons") : "Aucun brouillon",
      href: list("courses"),
    },
  ];

  return (
    <section className="mh-dash" aria-label="Vue d'ensemble">
      {header}

      <div className="mh-dash__panel mh-dash__todo">
        <h3 className="mh-dash__h3">À faire</h3>
        {todo.length === 0 ? (
          <p className="mh-dash__empty">Rien à traiter : tout est à jour.</p>
        ) : (
          <ul className="mh-dash__list">
            {todo.map((item) => (
              <li key={item.key}>
                <Link href={item.href} className="mh-dash__row mh-dash__row--todo">
                  <span className={item.urgent ? "mh-dash__dot mh-dash__dot--urgent" : "mh-dash__dot"} aria-hidden="true" />
                  <span>
                    <span className="mh-dash__row-main">{item.text}</span>
                    <span className="mh-dash__row-sub">{item.hint}</span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </div>

      <div className="mh-dash__stats">
        {stats.map((stat) => (
          <Link key={stat.label} href={stat.href} className="mh-dash__stat">
            <div className="mh-dash__stat-label">{stat.label}</div>
            <div className="mh-dash__stat-value">{stat.value}</div>
            <div className="mh-dash__stat-hint">{stat.hint}</div>
          </Link>
        ))}
      </div>

      <div className="mh-dash__panels">
        <div className="mh-dash__panel">
          <h3 className="mh-dash__h3">Ventes par semaine</h3>
          {peak === 0 ? (
            <p className="mh-dash__empty">
              Aucune vente sur les 12 dernières semaines. Les barres apparaîtront ici dès le premier paiement.
            </p>
          ) : (
            <>
              <p className="mh-dash__row-sub">
                12 dernières semaines · meilleure semaine : {euros(peak)}. Survolez une barre pour le détail.
              </p>
              <ol className="mh-dash__chart">
                {weeks.map((week, index) => (
                  <li key={index} className="mh-dash__week" tabIndex={0}>
                    <span className="mh-dash__tip">
                      Semaine du {shortDay.format(week.start)}
                      <br />
                      <strong>{euros(week.amount)}</strong> · {plural(week.orders, "commande", "commandes")}
                    </span>
                    <span className="mh-dash__plot" aria-hidden="true">
                      <span
                        className={week.current ? "mh-dash__bar mh-dash__bar--current" : "mh-dash__bar"}
                        style={{ height: week.amount ? `max(4px, ${(week.amount / peak) * 100}%)` : "2px" }}
                      />
                    </span>
                    {/* One date out of three: twelve of them would not fit a phone. */}
                    <span className="mh-dash__tick" aria-hidden="true">
                      {index % 3 === 0 || week.current ? shortDay.format(week.start) : ""}
                    </span>
                  </li>
                ))}
              </ol>
            </>
          )}
        </div>

        <div className="mh-dash__panel">
          <h3 className="mh-dash__h3">Formations</h3>
          {rows.length === 0 ? (
            <p className="mh-dash__empty">Aucune formation pour le moment. Commencez par « Ajouter une formation ».</p>
          ) : (
            <ul className="mh-dash__list">
              {rows.map((row) => (
                <li key={row.id}>
                  <Link href={`${list("courses")}/${row.id}`} className="mh-dash__row">
                    <span className="mh-dash__row-main">
                      <span>{row.title}</span>
                      <span className={row.published ? "mh-dash__pill mh-dash__pill--on" : "mh-dash__pill"}>
                        {row.published ? "En vente" : "Brouillon"}
                      </span>
                    </span>
                    <span className="mh-dash__row-sub">
                      {row.bundle
                        ? "Pack : ouvre les formations qu'il contient"
                        : [
                            plural(row.students, "élève", "élèves"),
                            plural(row.lessons, "leçon", "leçons"),
                            row.noVideo > 0 && `${row.noVideo} sans vidéo`,
                          ]
                            .filter(Boolean)
                            .join(" · ")}
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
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
            <Link href={messagesList} className="mh-dash__more">
              Voir les {newMessages.totalDocs} messages à traiter
            </Link>
          )}
        </div>
      </div>
    </section>
  );
}
