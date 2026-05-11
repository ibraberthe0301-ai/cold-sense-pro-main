import { createFileRoute } from "@tanstack/react-router";
import { Header } from "@/components/site/Header";
import { Footer } from "@/components/site/Footer";
import { Features } from "@/components/site/Features";
import { CTA } from "@/components/site/CTA";

// Route pour la page de présentation des fonctionnalités
export const Route = createFileRoute("/features")({
  head: () => ({
    meta: [
      { title: "Fonctionnalités — ColdGuard" },
      {
        name: "description",
        content:
          "IA prédictive, alertes intelligentes, dashboard pro, conformité HACCP — tout ce qu'offre ColdGuard.",
      },
      { property: "og:title", content: "Fonctionnalités ColdGuard" },
      {
        property: "og:description",
        content: "Découvrez la suite complète de surveillance de la chaîne du froid.",
      },
    ],
  }),
  component: FeaturesPage,
});

/**
 * Page listant les capacités techniques de ColdGuard.
 * Réutilise les composants Header, Footer, Features et CTA.
 */
function FeaturesPage() {
  return (
    <div className="min-h-screen flex flex-col">
      <Header />
      <main>
        <section className="pt-20 pb-8 text-center">
          <div className="mx-auto max-w-3xl px-4">
            <h1 className="text-4xl sm:text-5xl font-bold tracking-tight">
              Une plateforme <span className="text-gradient-primary">complète</span>
            </h1>
            <p className="mt-4 text-muted-foreground text-lg">
              Du capteur à la conformité, ColdGuard couvre toute votre chaîne du froid.
            </p>
          </div>
        </section>
        <Features />
        <CTA />
      </main>
      <Footer />
    </div>
  );
}
