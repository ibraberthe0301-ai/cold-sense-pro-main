import { Button } from "@/components/ui/button";
import { Link, useNavigate } from "@tanstack/react-router";
import { Check } from "lucide-react";
import { api } from "@/integrations/api/client";
import { useAuth } from "@/hooks/useAuth";
import { toast } from "sonner";
import { useState } from "react";

const plans = [
  {
    name: "Starter",
    price: "29",
    desc: "Petit restaurant, pharmacie de quartier",
    features: [
      "Jusqu'à 5 capteurs",
      "1 site",
      "Alertes email",
      "Historique 30 jours",
      "Support email",
    ],
    cta: "Essayer 14 jours",
    highlight: false,
  },
  {
    name: "Pro",
    price: "99",
    desc: "Chaînes, supermarchés, multi-sites",
    features: [
      "Jusqu'à 30 capteurs",
      "5 sites",
      "Alertes SMS + email",
      "IA prédictive complète",
      "Rapports HACCP automatiques",
      "Historique 1 an",
    ],
    cta: "Choisir Pro",
    highlight: true,
  },
  {
    name: "Enterprise",
    price: "299",
    desc: "Logistique, grandes enseignes",
    features: [
      "Capteurs illimités",
      "Sites illimités",
      "API + webhooks",
      "Onboarding dédié",
      "SLA 99.9%",
      "Conformité personnalisée",
    ],
    cta: "Nous contacter",
    highlight: false,
  },
];

export function Pricing() {
  const { user, refreshProfile } = useAuth();
  const navigate = useNavigate();
  const [isUpgrading, setIsUpgrading] = useState<string | null>(null);

  const handleUpgrade = async (planName: string) => {
    const token = localStorage.getItem("auth_token");
    if (!user || !token) {
      navigate({ to: "/auth" });
      return;
    }

    const confirm = window.confirm(`Voulez-vous passer au plan ${planName} ? (Simulation de démo)`);
    if (!confirm) return;

    setIsUpgrading(planName);
    try {
      const res = await api.post("/subscription/upgrade", { plan: planName.toLowerCase() });
      if (res.data) {
        toast.success(`Félicitations ! Votre compte est maintenant en plan ${planName}.`);
        if (refreshProfile) await refreshProfile(); 
        navigate({ to: "/dashboard" });
      } else if (res.error) {
        toast.error(`Erreur : ${res.error.message || "Échec de l'opération"}`);
      }
    } catch (err) {
      console.error("Upgrade error:", err);
      toast.error("Échec de la mise à jour. Vérifiez votre connexion.");
    } finally {
      setIsUpgrading(null);
    }
  };

  return (
    <section className="py-24 border-t border-border/40">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="text-center max-w-2xl mx-auto mb-16">
          <h2 className="text-3xl sm:text-4xl font-bold tracking-tight">
            Un tarif <span className="text-gradient-primary">qui se rentabilise</span> en une panne
            évitée
          </h2>
          <p className="mt-4 text-muted-foreground">
            Une seule perte de stock coûte plus cher qu'une année d'abonnement.
          </p>
        </div>

        <div className="grid gap-6 lg:grid-cols-3">
          {plans.map((p) => (
            <div
              key={p.name}
              className={`relative rounded-2xl border p-8 transition-smooth ${
                p.highlight
                  ? "border-primary/60 bg-card shadow-elegant scale-[1.02]"
                  : "border-border/40 bg-card/50 hover:border-primary/30"
              }`}
            >
              {p.highlight && (
                <div className="absolute -top-3 left-1/2 -translate-x-1/2 rounded-full bg-gradient-primary px-3 py-1 text-xs font-semibold text-primary-foreground shadow-glow">
                  Le plus populaire
                </div>
              )}
              <h3 className="text-xl font-bold">{p.name}</h3>
              <p className="text-sm text-muted-foreground mt-1">{p.desc}</p>
              <div className="mt-6 flex items-baseline gap-1">
                <span className="text-4xl font-bold">{p.price}€</span>
                <span className="text-sm text-muted-foreground">/mois</span>
              </div>
              <Button
                disabled={isUpgrading !== null}
                onClick={() => handleUpgrade(p.name)}
                className={`w-full mt-6 ${
                  p.highlight
                    ? "bg-gradient-primary text-primary-foreground hover:opacity-90 shadow-glow"
                    : ""
                }`}
                variant={p.highlight ? "default" : "outline"}
              >
                {isUpgrading === p.name ? "Mise à jour..." : p.cta}
              </Button>
              <ul className="mt-8 space-y-3">
                {p.features.map((f) => (
                  <li key={f} className="flex items-start gap-2 text-sm">
                    <Check className="h-4 w-4 text-primary mt-0.5 flex-shrink-0" />
                    <span>{f}</span>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
