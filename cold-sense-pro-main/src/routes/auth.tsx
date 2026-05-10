import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState, type FormEvent } from "react";
import { z } from "zod";
import { Snowflake, Lock, Mail, Building2, User as UserIcon, ShieldCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useAuth } from "@/hooks/useAuth";
import { toast } from "sonner";

export const Route = createFileRoute("/auth")({
  head: () => ({
    meta: [
      { title: "Connexion — ColdGuard" },
      { name: "description", content: "Connectez-vous à ColdGuard. Essai gratuit 7 jours." },
      { property: "og:title", content: "Connexion — ColdGuard" },
      {
        property: "og:description",
        content: "Accédez à votre dashboard de surveillance de la chaîne du froid.",
      },
    ],
  }),
  component: AuthPage,
});

const signInSchema = z.object({
  email: z.string().trim().email("Email invalide").max(255),
  password: z.string().min(6, "6 caractères minimum").max(72),
});

const signUpSchema = signInSchema.extend({
  full_name: z.string().trim().min(2, "Nom requis").max(100),
  company: z.string().trim().max(100).optional().or(z.literal("")),
});

function AuthPage() {
  const { user, signIn, signUp, loading } = useAuth();
  const navigate = useNavigate();
  const [mode, setMode] = useState<"signin" | "signup">("signin");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!loading && user) navigate({ to: "/dashboard" });
  }, [user, loading, navigate]);

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    setSubmitting(true);
    try {
      if (mode === "signin") {
        const parsed = signInSchema.safeParse({
          email: fd.get("email"),
          password: fd.get("password"),
        });
        if (!parsed.success) {
          toast.error(parsed.error.issues[0].message);
          return;
        }
        const { error } = await signIn(parsed.data.email, parsed.data.password);
        if (error) {
          toast.error(
            error.message === "Invalid login credentials"
              ? "Email ou mot de passe incorrect"
              : error.message,
          );
        } else {
          toast.success("Bienvenue !");
          navigate({ to: "/dashboard" });
        }
      } else {
        const parsed = signUpSchema.safeParse({
          email: fd.get("email"),
          password: fd.get("password"),
          full_name: fd.get("full_name"),
          company: fd.get("company"),
        });
        if (!parsed.success) {
          toast.error(parsed.error.issues[0].message);
          return;
        }
        const { error } = await signUp(
          parsed.data.full_name,
          parsed.data.email,
          parsed.data.password,
        );
        if (error) {
          toast.error(
            error.message.includes("registered")
              ? "Cet email est déjà utilisé"
              : error.message,
          );
        } else {
          toast.success("Compte créé ! Essai gratuit de 7 jours activé.");
          navigate({ to: "/dashboard" });
        }
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center px-4 py-12 bg-background relative overflow-hidden">
      <div className="absolute inset-0 -z-10 bg-gradient-radial opacity-40" />
      <div className="w-full max-w-md">
        <Link to="/" className="flex items-center justify-center gap-2 mb-8 group">
          <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-gradient-primary shadow-glow">
            <Snowflake className="h-5 w-5 text-primary-foreground" strokeWidth={2.5} />
          </div>
          <span className="text-xl font-bold tracking-tight">
            Cold<span className="text-gradient-primary">Guard</span>
          </span>
        </Link>

        <div className="rounded-2xl border border-border/40 bg-card/80 backdrop-blur p-8 shadow-elegant">
          <div className="flex gap-1 p-1 bg-secondary rounded-lg mb-6">
            <button
              type="button"
              onClick={() => setMode("signin")}
              className={`flex-1 py-2 text-sm font-medium rounded-md transition-smooth ${
                mode === "signin" ? "bg-card shadow-sm" : "text-muted-foreground"
              }`}
            >
              Connexion
            </button>
            <button
              type="button"
              onClick={() => setMode("signup")}
              className={`flex-1 py-2 text-sm font-medium rounded-md transition-smooth ${
                mode === "signup" ? "bg-card shadow-sm" : "text-muted-foreground"
              }`}
            >
              Créer un compte
            </button>
          </div>

          {mode === "signup" && (
            <div className="mb-5 rounded-lg border border-primary/30 bg-primary/5 p-3 text-xs flex gap-2">
              <ShieldCheck className="h-4 w-4 text-primary flex-shrink-0 mt-0.5" />
              <span className="text-muted-foreground">
                <strong className="text-foreground">7 jours gratuits</strong> • Aucune carte
                requise • Échanges chiffrés HTTPS/TLS
              </span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            {mode === "signup" && (
              <>
                <div className="space-y-1.5">
                  <Label htmlFor="full_name">Nom complet</Label>
                  <div className="relative">
                    <UserIcon className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                    <Input
                      id="full_name"
                      name="full_name"
                      placeholder="Jean Dupont"
                      className="pl-9"
                      required
                      maxLength={100}
                    />
                  </div>
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="company">Entreprise (optionnel)</Label>
                  <div className="relative">
                    <Building2 className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                    <Input
                      id="company"
                      name="company"
                      placeholder="Restaurant Le Frais"
                      className="pl-9"
                      maxLength={100}
                    />
                  </div>
                </div>
              </>
            )}

            <div className="space-y-1.5">
              <Label htmlFor="email">Email</Label>
              <div className="relative">
                <Mail className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                  id="email"
                  name="email"
                  type="email"
                  placeholder="vous@exemple.com"
                  className="pl-9"
                  required
                  maxLength={255}
                  autoComplete="email"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="password">Mot de passe</Label>
              <div className="relative">
                <Lock className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                  id="password"
                  name="password"
                  type="password"
                  placeholder="••••••••"
                  className="pl-9"
                  required
                  minLength={6}
                  maxLength={72}
                  autoComplete={mode === "signin" ? "current-password" : "new-password"}
                />
              </div>
            </div>

            <Button
              type="submit"
              disabled={submitting}
              className="w-full bg-gradient-primary text-primary-foreground hover:opacity-90 shadow-glow"
            >
              {submitting
                ? "Patientez…"
                : mode === "signin"
                  ? "Se connecter"
                  : "Créer mon compte"}
            </Button>
          </form>

          <p className="text-xs text-muted-foreground text-center mt-6">
            En continuant, vous acceptez nos conditions d'utilisation. Vos données sont
            chiffrées en transit (TLS) et au repos.
          </p>
        </div>
      </div>
    </div>
  );
}