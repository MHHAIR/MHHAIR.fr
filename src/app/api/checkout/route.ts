import { NextResponse } from "next/server";
import { z } from "zod";
import { baseUrl } from "@/lib/auth0";
import { getCurrentUser, ownedCourseIds, payloadClient, relationId } from "@/lib/data";
import { fulfillCheckout, getStripe, stripeConfigured } from "@/lib/stripe";

const bodySchema = z.object({ items: z.array(z.string().min(1).max(120)).min(1).max(10) });

export async function POST(request: Request) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Connectez-vous pour finaliser votre commande." }, { status: 401 });

  const parsed = bodySchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Votre panier est vide." }, { status: 400 });

  if (!stripeConfigured()) {
    return NextResponse.json(
      { error: "Le paiement n'est pas encore activé. Écrivez-nous depuis la page Contact." },
      { status: 503 },
    );
  }

  const payload = await payloadClient();
  const slugs = [...new Set(parsed.data.items)];
  const found = await payload.find({
    collection: "courses",
    where: { slug: { in: slugs }, published: { equals: true } },
    limit: slugs.length,
    depth: 0,
    overrideAccess: true,
  });
  if (found.docs.length !== slugs.length) {
    return NextResponse.json(
      { error: "Une formation de votre panier n'est plus disponible. Retirez-la puis réessayez." },
      { status: 400 },
    );
  }

  // A payment page opened earlier (another tab, another device) is closed before a new one starts:
  // two open pages for the same course could both be paid. One that was just paid is recorded
  // first, so the check below sees the course as owned.
  const stripe = getStripe();
  const unfinished = await payload.find({
    collection: "orders",
    where: { user: { equals: user.id }, status: { equals: "pending" }, stripeSessionId: { exists: true } },
    limit: 20,
    depth: 0,
    overrideAccess: true,
  });
  for (const previous of unfinished.docs) {
    if (!previous.stripeSessionId) continue;
    try {
      const session = await stripe.checkout.sessions.retrieve(previous.stripeSessionId);
      if (session.status === "complete") {
        await fulfillCheckout(payload, session);
        continue;
      }
      if (session.status === "open") await stripe.checkout.sessions.expire(session.id);
      await payload.delete({ collection: "orders", id: previous.id, overrideAccess: true });
    } catch (error) {
      // Not a reason to refuse the sale: an order left by a former Stripe account can never be read.
      payload.logger.error({ err: error, orderId: previous.id }, "checkout: closing an earlier payment page");
    }
  }

  // Prices always come from the database, never from the browser.
  const owned = await ownedCourseIds(user.id);
  // Every pack of the cart counts, not only the first one, so a course is never charged twice.
  const bundled = new Set<number>();
  for (const bundle of found.docs.filter((course) => course.isBundle)) {
    const included = (bundle.includes ?? []).map(relationId).filter((id) => id > 0);
    if (included.length === 0) {
      // An empty pack would take the money and open nothing.
      return NextResponse.json(
        { error: "Ce pack n'est pas disponible pour le moment. Retirez-le du panier puis réessayez." },
        { status: 400 },
      );
    }
    if (included.every((id) => owned.has(id))) {
      return NextResponse.json({ error: "Vous avez déjà accès à toutes les formations de ce pack." }, { status: 400 });
    }
    for (const id of included) bundled.add(id);
  }
  const courses = found.docs.filter((course) => {
    if (course.isBundle) return true;
    return !owned.has(course.id) && !bundled.has(course.id);
  });

  if (!courses.length) {
    return NextResponse.json({ error: "Vous avez déjà accès à ces formations." }, { status: 400 });
  }

  const total = courses.reduce((sum, course) => sum + course.price, 0);

  let orderId: number | null = null;
  try {
    const order = await payload.create({
      collection: "orders",
      data: { user: user.id, items: courses.map((course) => course.id), total, status: "pending" },
      overrideAccess: true,
    });
    orderId = order.id;

    const base = baseUrl();
    // The Stripe account has Managed Payments on by default (Stripe as merchant of record, with an
    // extra fee and a tax code required on every product). The academy sells in its own name, without
    // VAT (art. 293 B du CGI), so each session opts out. Remove this line to use Managed Payments.
    const standardCheckout = { managed_payments: { enabled: false } } as object;

    const session = await stripe.checkout.sessions.create({
      ...standardCheckout,
      mode: "payment",
      locale: "fr",
      customer_email: user.email,
      client_reference_id: String(order.id),
      line_items: courses.map((course) => ({
        quantity: 1,
        price_data: {
          currency: "eur",
          unit_amount: Math.round(course.price * 100),
          product_data: { name: course.title },
        },
      })),
      metadata: { orderId: String(order.id) },
      // Shows a "code promo" field on the payment page. It only accepts codes created in Stripe
      // (Produits > Bons de réduction); without any code there, the field refuses everything.
      allow_promotion_codes: true,
      // The payment page wears the colours of the site (Femme preset in src/lib/theme.ts).
      // Stripe downloads the logo itself, so it is only sent when the site is reachable from outside.
      branding_settings: {
        display_name: "MHHair",
        background_color: "#f8f1e7",
        button_color: "#a8551f",
        border_style: "pill",
        font_family: "montserrat",
        ...(base.startsWith("https://") ? { icon: { type: "url" as const, url: `${base}/images/logo-noir.png` } } : {}),
      },
      success_url: `${base}/paiement/succes?session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${base}/panier?annule=1`,
    });

    await payload.update({
      collection: "orders",
      id: order.id,
      data: { stripeSessionId: session.id },
      overrideAccess: true,
    });

    return NextResponse.json({ url: session.url });
  } catch (error) {
    payload.logger.error({ err: error }, "checkout");
    // Without a Stripe session nobody can ever pay this order: do not leave it "pending" forever.
    // (If only the last update failed the session exists, but the buyer never received its link.)
    if (orderId !== null) {
      await payload.delete({ collection: "orders", id: orderId, overrideAccess: true }).catch(() => undefined);
    }
    return NextResponse.json(
      { error: "Le paiement n'a pas pu démarrer. Réessayez dans un instant." },
      { status: 500 },
    );
  }
}
