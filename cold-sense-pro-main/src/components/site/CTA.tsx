import { Button } from "@/components/ui/button";
import { Link } from "@tanstack/react-router";
import { ArrowRight } from "lucide-react";

export function CTA() {
  return (
    <section className="py-20">
      <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8">
        <div className="relative overflow-hidden rounded-3xl border border-primary/30 bg-gradient-cool p-10 sm:p-16 text-center shadow-elegant">
          <div className="absolute inset-0 -z-10 bg-gradient-radial opacity-50" />
          <h2 className="text-3xl sm:text-4xl font-bold tracking-tight">
            Protégez votre chaîne du froid{" "}
            <span className="text-gradient-primary">dès aujourd'hui</span>
          </h2>
          <p className="mt-4 text-muted-foreground max-w-xl mx-auto">
            Essai gratuit 14 jours. Aucune carte requise. Configuration en moins de 10 minutes.
          </p>
          <Button
            asChild
            size="lg"
            className="mt-8 bg-gradient-primary text-primary-foreground hover:opacity-90 shadow-glow group"
          >
            <Link to="/dashboard">
              Lancer la démo
              <ArrowRight className="ml-2 h-4 w-4 transition-transform group-hover:translate-x-1" />
            </Link>
          </Button>
        </div>
      </div>
    </section>
  );
}
