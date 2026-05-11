import { createFileRoute } from "@tanstack/react-router";
import { Header } from "@/components/site/Header";
import { Footer } from "@/components/site/Footer";
import { Hero } from "@/components/site/Hero";
import { Features } from "@/components/site/Features";
import { Pricing } from "@/components/site/Pricing";
import { CTA } from "@/components/site/CTA";

// Route racine de l'application (Landing Page)
export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "ColdGuard — Surveillance intelligente de la chaîne du froid" },
      {
        name: "description",
        content:
          "IA prédictive, alertes temps réel et conformité HACCP pour vos frigos, congélateurs et transports. Évitez les pertes alimentaires.",
      },
      { property: "og:title", content: "ColdGuard — Chaîne du froid sous contrôle" },
      {
        property: "og:description",
        content:
          "Surveillez vos frigos en temps réel. IA qui prédit les pannes avant qu'elles arrivent.",
      },
    ],
  }),
  component: Index,
});

/**
 * Page d'accueil publique.
 * Présente l'offre marketing, les fonctionnalités, les tarifs et l'appel à l'action.
 */
function Index() {
  return (
    <div className="min-h-screen flex flex-col">
      <Header />
      <main>
        <Hero />
        <Features />
        <Pricing />
        <CTA />
      </main>
      <Footer />
    </div>
  );
}
