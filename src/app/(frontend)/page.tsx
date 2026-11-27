import Link from "next/link";
import { HomeBlocks } from "@/components/HomeBlocks";
import { getCourses, getCurrentUser, getHome, ownedCourseIds } from "@/lib/data";

export default async function HomePage() {
  const [home, courses, user] = await Promise.all([getHome(), getCourses(), getCurrentUser()]);
  const owned = user ? await ownedCourseIds(user.id) : new Set<number>();
  const layout = home.layout ?? [];

  if (!layout.length) {
    return (
      <section className="shell py-24 text-center">
        <h1 className="text-4xl md:text-5xl">Le site est prêt à être rempli</h1>
        <p className="mx-auto mt-4 max-w-xl text-lg text-muted">
          La page d'accueil n'a pas encore de sections. Ajoutez-les depuis l'administration, ou lancez la commande
          « npm run seed » pour charger le contenu de départ.
        </p>
        <Link href="/admin/globals/home" className="btn btn-primary mt-8">
          Composer la page d'accueil
        </Link>
      </section>
    );
  }

  return <HomeBlocks layout={layout} context={{ courses, owned }} />;
}
