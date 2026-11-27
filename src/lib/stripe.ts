import "server-only";
import Stripe from "stripe";

let client: Stripe | null = null;

export function stripeConfigured() {
  const key = process.env.STRIPE_SECRET_KEY || "";
  return key.startsWith("sk_") || key.startsWith("rk_");
}

export function getStripe() {
  if (!stripeConfigured()) throw new Error("STRIPE_SECRET_KEY manquante");
  if (!client) client = new Stripe(process.env.STRIPE_SECRET_KEY as string);
  return client;
}

export { fulfillCheckout, type FulfillResult } from "./fulfill";
