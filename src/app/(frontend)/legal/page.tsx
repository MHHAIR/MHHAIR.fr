import type { Metadata } from "next";
import type { ReactNode } from "react";
import { getSiteConfig } from "@/lib/data";
import { REFUND_DAYS } from "@/lib/refund";
import { pageMeta } from "@/lib/seo";

export const metadata: Metadata = pageMeta({
  title: "Informations légales",
  description: "Mentions légales, conditions générales de vente et politique de confidentialité.",
  path: "/legal",
});

/** A value still missing in the admin is shown as a visible gap, never silently dropped. */
function Value({ value, label }: { value?: string | null; label: string }) {
  if (value) return <>{value}</>;
  return <mark className="rounded bg-accent-soft px-1 text-ink">[{label} à compléter]</mark>;
}

function Part({ id, title, children }: { id: string; title: string; children: ReactNode }) {
  return (
    <section id={id} className="border-t border-line py-12">
      <h2 className="text-3xl md:text-4xl">{title}</h2>
      <div className="mt-6 space-y-4 text-muted [&_h3]:mt-8 [&_h3]:font-sans [&_h3]:text-lg [&_h3]:font-semibold [&_h3]:tracking-normal [&_h3]:text-ink [&_li]:ml-5 [&_li]:list-disc">
        {children}
      </div>
    </section>
  );
}

export default async function LegalPage() {
  const site = await getSiteConfig();
  const name = site.brand?.name || "MHHair";
  const legal = site.legal ?? {};
  const email = site.contact?.email;
  const vat = legal.vat || "TVA non applicable, art. 293 B du CGI";

  return (
    <div className="shell max-w-3xl py-14 md:py-20">
      <h1 className="text-5xl md:text-6xl">Informations légales</h1>
      <nav aria-label="Sections" className="mt-8 flex flex-wrap gap-3">
        <a href="#mentions" className="btn btn-ghost btn-sm">Mentions légales</a>
        <a href="#cgv" className="btn btn-ghost btn-sm">Conditions de vente</a>
        <a href="#confidentialite" className="btn btn-ghost btn-sm">Confidentialité</a>
      </nav>

      <div className="mt-10">
        <Part id="mentions" title="Mentions légales">
          <h3>Éditeur du site</h3>
          <p>
            Le site {name} est édité par <Value value={legal.company} label="raison sociale" />,{" "}
            <Value value={legal.form} label="forme juridique" /> au capital de{" "}
            <Value value={legal.capital} label="capital" />, immatriculée sous le numéro SIRET{" "}
            <Value value={legal.siret} label="SIRET" />, <Value value={legal.rcs} label="RCS" />, dont le siège
            social est situé : <Value value={legal.address} label="adresse du siège" />.
          </p>
          <p>
            Direction de la publication : <Value value={legal.publisher} label="nom" />
            <br />
            Contact : <Value value={email} label="email" />
            <br />
            {vat}
          </p>
          <h3>Hébergement</h3>
          <p>
            Le site est hébergé par : <Value value={legal.host} label="hébergeur" />.
          </p>
          <h3>Propriété intellectuelle</h3>
          <p>
            L'ensemble des contenus (vidéos, textes, visuels, logo) est la propriété exclusive de {name}. Toute
            reproduction, représentation ou diffusion, totale ou partielle, sans autorisation écrite est interdite
            (art. L122-4 du Code de la propriété intellectuelle).
          </p>
        </Part>

        <Part id="cgv" title="Conditions générales de vente">
          <h3>1. Objet</h3>
          <p>
            Les présentes conditions régissent la vente de formations en ligne (contenus numériques vidéo et
            documents) par {name} à des clients consommateurs ou professionnels.
          </p>
          <h3>2. Prix</h3>
          <p>
            Les prix sont indiqués en euros. {vat}. {name} peut modifier ses prix à tout moment ; le prix applicable
            est celui affiché au moment de la commande.
          </p>
          <h3>3. Commande et paiement</h3>
          <p>
            La commande se fait depuis un compte personnel. Le paiement s'effectue par carte bancaire via la
            plateforme sécurisée Stripe. La commande est ferme après validation du paiement et acceptation des
            présentes conditions.
          </p>
          <h3>4. Accès au contenu</h3>
          <p>
            Dès la confirmation du paiement, les formations achetées sont ouvertes dans l'espace élève du compte
            utilisé pour la commande. L'accès est personnel, non cessible, et valable pour toute la durée
            d'exploitation du service.
          </p>
          <h3>5. Droit de rétractation</h3>
          <p>
            Conformément à l'article L221-28 13° du Code de la consommation, le droit de rétractation de 14 jours
            ne s'applique pas aux contenus numériques fournis immédiatement, lorsque le client a donné son accord
            exprès et renoncé expressément à ce droit au moment de la commande.
          </p>
          <h3>6. Garantie commerciale</h3>
          <p>
            Indépendamment de toute obligation légale, {name} offre une garantie « satisfait ou remboursé » :
            remboursement intégral de la commande si les deux conditions suivantes sont réunies.
          </p>
          <ul>
            <li>La demande est faite dans les {REFUND_DAYS} jours suivant la date du paiement.</li>
            <li>
              Le deuxième chapitre n'a été commencé dans aucune des formations de la commande. Un chapitre est commencé dès qu'une de ses leçons a été ouverte. Les chapitres s'ouvrent l'un après l'autre : le deuxième n'est accessible qu'une fois toutes les leçons du premier terminées.
            </li>
          </ul>
          <p>
            La demande se fait depuis la page « Mon compte », sur la ligne de la commande concernée, ou par message
            depuis la page Contact. Une commande est remboursée en entier : il n'y a pas de remboursement partiel
            d'un pack. Le remboursement est effectué sur le moyen de paiement utilisé pour l'achat ; selon la
            banque, il apparaît sur le compte sous 5 à 10 jours ouvrés. L'accès aux formations de la commande est
            retiré au moment du remboursement.
          </p>
          <h3>7. Licence d'utilisation</h3>
          <p>
            L'achat confère un droit d'usage personnel et non exclusif. Le partage de compte, le téléchargement non
            autorisé, la revente ou la rediffusion des contenus sont interdits et engagent la responsabilité du
            client.
          </p>
          <h3>8. Formation non diplômante</h3>
          <p>
            Les formations {name} sont des contenus de perfectionnement privés, ouverts à toute personne souhaitant
            apprendre la coiffure afro-caribéenne, sans prérequis. Elles ne constituent ni un diplôme d'État ni une
            certification professionnelle enregistrée (RNCP ou RS) et ne sont pas éligibles au CPF.
          </p>
          <h3>9. Responsabilité</h3>
          <p>
            Les formations ne remplacent pas les obligations réglementaires applicables à l'activité de coiffure,
            notamment le BP Coiffure pour l'ouverture d'un salon (art. 3 de la loi 96-603). Le client reste seul
            responsable de la mise en pratique et du respect de la réglementation.
          </p>
          <h3>10. Médiation et droit applicable</h3>
          <p>
            En cas de litige, le client consommateur peut recourir gratuitement à un médiateur de la consommation :{" "}
            <Value value={legal.mediator} label="médiateur de la consommation" />. Les présentes conditions sont
            soumises au droit français.
          </p>
        </Part>

        <Part id="confidentialite" title="Politique de confidentialité">
          <h3>Responsable de traitement</h3>
          <p>
            <Value value={legal.company || name} label="raison sociale" />, joignable à l'adresse{" "}
            <Value value={email} label="email" />.
          </p>
          <h3>Données collectées</h3>
          <ul>
            <li>Compte : nom et adresse email, nécessaires pour ouvrir vos formations et suivre vos commandes.</li>
            <li>Connexion : gérée par Auth0, qui conserve votre identifiant et votre mot de passe chiffré.</li>
            <li>Paiement : traité directement par Stripe. {name} n'a jamais accès aux numéros de carte.</li>
            <li>Progression : les leçons que vous marquez comme terminées, pour reprendre où vous vous êtes arrêtée.</li>
            <li>Messages : ce que vous écrivez depuis la page Contact, pour pouvoir vous répondre.</li>
          </ul>
          <h3>Bases légales et durées</h3>
          <p>
            Exécution du contrat (accès aux formations), obligation légale (facturation : 10 ans), intérêt légitime
            (prévention de la fraude). Les données de compte sont conservées 3 ans après le dernier contact.
          </p>
          <h3>Vos droits</h3>
          <p>
            Vous disposez des droits d'accès, de rectification, d'effacement, de limitation, de portabilité et
            d'opposition. Vous pouvez les exercer par message depuis la page Contact. Une réclamation est possible
            auprès de la CNIL (cnil.fr).
          </p>
          <h3>Cookies</h3>
          <p>
            Le site dépose uniquement un cookie de connexion, indispensable pour accéder à votre espace, et garde
            votre panier dans le stockage local de votre navigateur. Aucun cookie publicitaire ni outil de suivi
            tiers n'est utilisé.
          </p>
        </Part>
      </div>
    </div>
  );
}
