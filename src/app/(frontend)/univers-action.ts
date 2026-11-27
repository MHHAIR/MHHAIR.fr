"use server";

import { cookies } from "next/headers";
import { parseUnivers, UNIVERS_COOKIE } from "@/lib/univers";

/** Remembers the visitor's choice for a year. Setting the cookie re-renders the current page. */
export async function setUnivers(formData: FormData) {
  const store = await cookies();
  store.set(UNIVERS_COOKIE, parseUnivers(formData.get("univers")), {
    path: "/",
    maxAge: 60 * 60 * 24 * 365,
    sameSite: "lax",
  });
}
