import { Snowflake } from "lucide-react";
import { Link } from "@tanstack/react-router";

export function Footer() {
  return (
    <footer className="border-t border-border/40 mt-24">
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid gap-8 md:grid-cols-4">
          <div className="md:col-span-2">
            <Link to="/" className="flex items-center gap-2">
              <div className="flex h-8 w-8 items-center justify-center rounded-md bg-gradient-primary">
                <Snowflake className="h-4 w-4 text-primary-foreground" strokeWidth={2.5} />
              </div>
              <span className="font-bold">ColdGuard</span>
            </Link>
            <p className="mt-3 text-sm text-muted-foreground max-w-sm">
              Surveillance intelligente de la chaîne du froid. Prédiction d'incidents par IA pour
              restaurants, pharmacies et logistique alimentaire.
            </p>
          </div>
          <div>
            <h4 className="text-sm font-semibold mb-3">Produit</h4>
            <ul className="space-y-2 text-sm text-muted-foreground">
              <li>
                <Link to="/features" className="hover:text-foreground transition-smooth">
                  Fonctionnalités
                </Link>
              </li>
              <li>
                <Link to="/pricing" className="hover:text-foreground transition-smooth">
                  Tarifs
                </Link>
              </li>
              <li>
                <Link to="/dashboard" className="hover:text-foreground transition-smooth">
                  Dashboard démo
                </Link>
              </li>
            </ul>
          </div>
          <div>
            <h4 className="text-sm font-semibold mb-3">Légal</h4>
            <ul className="space-y-2 text-sm text-muted-foreground">
              <li>Confidentialité</li>
              <li>Conditions</li>
              <li>HACCP / ISO 22000</li>
            </ul>
          </div>
        </div>
        <div className="mt-10 pt-6 border-t border-border/40 flex flex-col sm:flex-row justify-between items-center gap-2 text-xs text-muted-foreground">
          <p>© {new Date().getFullYear()} ColdGuard. Tous droits réservés.</p>
          <p>Fait avec ❄️ pour la sécurité alimentaire</p>
        </div>
      </div>
    </footer>
  );
}
