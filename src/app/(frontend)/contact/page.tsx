import type { Metadata } from "next";
import { ContactForm } from "@/components/ContactForm";
import { getCurrentUser, getSiteConfig } from "@/lib/data";

export const metadata: Metadata = {
  title: "Contact",
  description: "Une question sur une formation, un paiement ou votre espace élève ? Écrivez-nous.",
};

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
    <section className="shell grid gap-12 py-14 md:py-20 lg:grid-cols-[0.8fr_1.2fr]">
      <div>
        <p className="eyebrow rise">Contact</p>
        <h1 className="rise mt-3 text-5xl md:text-6xl">Parlons de votre projet</h1>
        <p className="rise mt-5 text-lg text-muted">
          Une question sur une formation, un paiement ou votre accès ? Écrivez-nous, une vraie personne vous répond.
        </p>
        {details.length > 0 && (
          <dl className="mt-10 border-t border-line">
            {details.map((item) => (
              <div key={item.label} className="flex justify-between gap-6 border-b border-line py-4">
                <dt className="text-muted">{item.label}</dt>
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

      <div className="card p-6 md:p-10">
        <ContactForm defaultName={user?.name ?? ""} defaultEmail={user?.email ?? ""} />
      </div>
    </section>
  );
}
