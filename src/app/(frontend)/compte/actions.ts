"use server";

import { revalidatePath } from "next/cache";
import { getCurrentUser, payloadClient } from "@/lib/data";

export type AccountState = { status: "idle" | "saved" | "error"; message?: string };

export async function updateName(_previous: AccountState, formData: FormData): Promise<AccountState> {
  const user = await getCurrentUser();
  if (!user) return { status: "error", message: "Votre session a expiré. Reconnectez-vous puis réessayez." };

  const name = String(formData.get("name") ?? "").trim();
  if (name.length < 2 || name.length > 80) {
    return { status: "error", message: "Indiquez votre nom (2 à 80 caractères)." };
  }

  try {
    const payload = await payloadClient();
    await payload.update({ collection: "users", id: user.id, data: { name }, overrideAccess: true });
    revalidatePath("/", "layout");
    return { status: "saved", message: "Nom enregistré." };
  } catch {
    return { status: "error", message: "L'enregistrement a échoué. Réessayez dans un instant." };
  }
}
