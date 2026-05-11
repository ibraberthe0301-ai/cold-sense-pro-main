import { useAuth } from "@/hooks/useAuth";
import { AlertCircle, Sparkles } from "lucide-react";
import { Link } from "@tanstack/react-router";

/**
 * Composant affichant une bannière d'information sur la période d'essai.
 * Apparaît en haut de la page pour les utilisateurs non-administrateurs.
 */
export function TrialBanner() {
  // Récupération des informations sur la période d'essai
  const { user, trialDaysLeft, trialExpired } = useAuth();
  
  // Si l'utilisateur n'est pas connecté ou n'a pas d'essai, on n'affiche rien
  if (!user || trialDaysLeft === null) return null;

  // Cas 1 : L'essai est terminé
  if (trialExpired) {
    return (
      <div className="w-full bg-destructive/15 border-b border-destructive/30 text-destructive-foreground">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-2.5 flex items-center justify-between gap-3 text-sm">
          <div className="flex items-center gap-2">
            <AlertCircle className="h-4 w-4 text-destructive" />
            <span className="text-foreground">
              Votre essai gratuit est terminé. Passez sur un forfait pour continuer à recevoir les
              alertes.
            </span>
          </div>
          <Link
            to="/pricing"
            className="text-xs font-semibold px-3 py-1 rounded-md bg-destructive text-destructive-foreground hover:opacity-90"
          >
            Voir les tarifs
          </Link>
        </div>
      </div>
    );
  }

  // Cas 2 : L'essai est toujours actif (affichage des jours restants)
  return (
    <div className="w-full bg-primary/10 border-b border-primary/20">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-2.5 flex items-center justify-between gap-3 text-sm">
        <div className="flex items-center gap-2">
          <Sparkles className="h-4 w-4 text-primary" />
          <span className="text-foreground">
            Essai gratuit — il vous reste{" "}
            <strong className="text-primary">
              {trialDaysLeft} jour{trialDaysLeft > 1 ? "s" : ""}
            </strong>
            .
          </span>
        </div>
        <Link
          to="/pricing"
          className="text-xs font-semibold px-3 py-1 rounded-md bg-gradient-primary text-primary-foreground shadow-glow hover:opacity-90"
        >
          Choisir un forfait
        </Link>
      </div>
    </div>
  );
}
