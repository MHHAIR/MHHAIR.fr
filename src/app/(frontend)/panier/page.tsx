import type { Metadata } from "next";
import { CartView } from "@/components/CartView";
import { getCourses, getCurrentUser, ownedCourseIds } from "@/lib/data";

export const metadata: Metadata = { title: "Mon panier", robots: { index: false } };

export default async function CartPage({ searchParams }: { searchParams: Promise<{ annule?: string }> }) {
  const [{ annule }, courses, user] = await Promise.all([searchParams, getCourses(), getCurrentUser()]);
  const owned = user ? await ownedCourseIds(user.id) : new Set<number>();

  return (
    <section className="shell max-w-4xl py-14 md:py-20">
      <h1 className="text-5xl md:text-6xl">Mon panier</h1>
      <CartView
        cancelled={annule === "1"}
        loggedIn={Boolean(user)}
        courses={courses.map((course) => ({
          id: course.id,
          slug: course.slug,
          title: course.title,
          short: course.short,
          price: course.price,
          isBundle: Boolean(course.isBundle),
          includes: (course.includes ?? []).map((item) => (typeof item === "object" ? item.id : item)),
          owned: owned.has(course.id),
        }))}
      />
    </section>
  );
}
