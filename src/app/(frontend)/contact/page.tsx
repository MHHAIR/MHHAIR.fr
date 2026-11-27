import type { Metadata } from "next";
import { ContactForm } from "@/components/ContactForm";
import Image from "next/image";
import { getCurrentUser, getSiteConfig } from "@/lib/data";
import { pageMeta } from "@/lib/seo";

const PHOTO = "/images/galerie/femme-trio-profils.jpg";

export const metadata: Metadata = pageMeta({
  title: "Contact",
  description: "Une question sur une formation, un paiement ou votre espace élève ? Écrivez-nous.",
  path: "/contact",
  image: PHOTO,
});

export default async function ContactPage() {
  const [site, user] = await Promise.all([getSiteConfig(), getCurrentUser()]);
  const contact = site.contact ?? {};
  const whatsapp = contact.whatsapp?.replace(/[^\d]/g, "");

  const details = [
    contact.email ? { label: "Email", value: contact.email, href: `mailto:${contact.email}` } : null,
    contact.phone ? { label: "Téléphone", value: contact.phone, href: `tel:${contact.phone.replace(/[^\d+]/g, "")}` } : null,
    whatsapp ? { label: "WhatsApp", value: "Écrire sur WhatsApp", href: `https://wa.me/${whatsapp}` } : null,
    contact.hours ? { label: "Réponse", value: contact.hours, href: null } : null,
    contact.address ? { label: "Adresse", value: contact.address, href: null } : null,
  ].filter((item): item is { label: string; value: string; href: string | null } => item !== null);

  return (
    // Same split as the home header: a photo over half the screen, edge to edge, with the
    // title and contact details on it; the form takes the other half.
    // The photo column is narrower than half: a portrait in a wide column gets cropped hard.
    <section className="grid lg:min-h-[calc(100dvh-4.5rem)] lg:grid-cols-[2fr_3fr]">
      <div className="on-inverse relative isolate flex min-h-[30rem] items-end overflow-hidden bg-inverse text-inverse-ink">
        {/* The top third of this photo is empty backdrop. The frame is taller than the column and
            hangs from its bottom, so that part is cut off and the three faces sit above the text. */}
        <div className="absolute inset-x-0 bottom-0 -z-20 h-[120%]">
          <Image
            src={PHOTO}
            alt=""
            fill
            priority
            sizes="(min-width: 1024px) 50vw, 125vw"
            className="unveil object-cover"
          />
        </div>
        {/* Darkens only the lower part, where the text sits; the faces at the top stay clear. */}
        <div aria-hidden="true" className="absolute inset-0 -z-10 bg-linear-to-t from-inverse from-25% via-inverse/60 via-45% to-transparent to-65%" />
        <div className="w-full px-5 py-10 md:px-8 md:py-14 lg:px-14 xl:px-20">
          <p className="eyebrow rise">Contact</p>
          <h1 className="rise mt-3 text-5xl md:text-6xl 2xl:text-7xl">Parlons de votre projet</h1>
          <p className="rise mt-5 max-w-xl text-lg opacity-85">
            Une question sur une formation, un paiement ou votre accès ? Écrivez-nous, une vraie personne vous répond.
          </p>
          {details.length > 0 && (
            <dl className="mt-8 max-w-xl border-t border-line-inverse">
              {details.map((item) => (
                <div key={item.label} className="flex justify-between gap-6 border-b border-line-inverse py-4">
                  <dt className="opacity-70">{item.label}</dt>
                  <dd className="text-right font-medium">
                    {item.href ? (
                      <a href={item.href} className="link-underline break-all">
                        {item.value}
                      </a>
                    ) : (
                      item.value
                    )}
                  </dd>
                </div>
              ))}
            </dl>
          )}
        </div>
      </div>

      {/* The form fills its half and stays centred, so a wide screen leaves no empty side. */}
      <div className="flex items-center justify-center px-5 py-12 md:px-8 md:py-16 lg:px-14 xl:px-20">
        <div className="w-full max-w-3xl">
          <h2 className="text-3xl md:text-4xl 2xl:text-5xl">Écrivez-nous</h2>
          <p className="mb-8 mt-3 text-lg text-muted">Réponse par email, en général sous deux jours ouvrés.</p>
          <ContactForm defaultName={user?.name ?? ""} defaultEmail={user?.email ?? ""} />
        </div>
      </div>
    </section>
  );
}
