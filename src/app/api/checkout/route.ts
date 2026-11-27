import { NextResponse } from "next/server";
import { z } from "zod";
import { baseUrl } from "@/lib/auth0";
import { getCurrentUser, ownedCourseIds, payloadClient, relationId } from "@/lib/data";
import { getStripe, stripeConfigured } from "@/lib/stripe";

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

  // Prices always come from the database, never from the browser.
  const owned = await ownedCourseIds(user.id);
  const bundle = found.docs.find((course) => course.isBundle);
  const bundled = new Set((bundle?.includes ?? []).map(relationId));
  const courses = found.docs.filter((course) => {
    if (course.isBundle) return true;
    return !owned.has(course.id) && !bundled.has(course.id);
  });

  if (bundle && bundled.size > 0 && [...bundled].every((id) => owned.has(id))) {
    return NextResponse.json({ error: "Vous avez déjà accès à toutes les formations de ce pack." }, { status: 400 });
  }
  if (!courses.length) {
    return NextResponse.json({ error: "Vous avez déjà accès à ces formations." }, { status: 400 });
  }

  const total = courses.reduce((sum, course) => sum + course.price, 0);

  try {
    const order = await payload.create({
      collection: "orders",
      data: { user: user.id, items: courses.map((course) => course.id), total, status: "pending" },
      overrideAccess: true,
    });

    const base = baseUrl();
    const session = await getStripe().checkout.sessions.create({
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
    return NextResponse.json(
      { error: "Le paiement n'a pas pu démarrer. Réessayez dans un instant." },
      { status: 500 },
    );
  }
}
