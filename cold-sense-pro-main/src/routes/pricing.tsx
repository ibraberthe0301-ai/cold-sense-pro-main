import { createFileRoute } from "@tanstack/react-router";
import { Header } from "@/components/site/Header";
import { Footer } from "@/components/site/Footer";
import { Pricing } from "@/components/site/Pricing";
import { CTA } from "@/components/site/CTA";

export const Route = createFileRoute("/pricing")({
  head: () => ({
    meta: [
      { title: "Tarifs — ColdGuard" },
      {
        name: "description",
        content: "Plans Starter, Pro et Enterprise. Essai gratuit 14 jours, sans carte.",
      },
      { property: "og:title", content: "Tarifs ColdGuard" },
      {
        property: "og:description",
        content: "À partir de 29€/mois. Rentabilisé en une seule panne évitée.",
      },
    ],
  }),
  component: PricingPage,
});

function PricingPage() {
  return (
    <div className="min-h-screen flex flex-col">
      <Header />
      <main>
        <section className="pt-20 pb-8 text-center">
          <div className="mx-auto max-w-3xl px-4">
            <h1 className="text-4xl sm:text-5xl font-bold tracking-tight">
              Des tarifs <span className="text-gradient-primary">transparents</span>
            </h1>
            <p className="mt-4 text-muted-foreground text-lg">
              Choisissez le plan adapté à la taille de votre activité.
            </p>
          </div>
        </section>
        <Pricing />
        <CTA />
      </main>
      <Footer />
    </div>
  );
}
