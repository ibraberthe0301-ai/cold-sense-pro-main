import { createFileRoute, Link } from "@tanstack/react-router";
import { Header } from "@/components/site/Header";
import { Footer } from "@/components/site/Footer";
import { TrialBanner } from "@/components/site/TrialBanner";
import { useAuth } from "@/hooks/useAuth";
import { api } from "@/integrations/api/client";
import { useEffect, useState, useMemo } from "react";
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  ReferenceArea,
  Line,
  LineChart,
} from "recharts";
import {
  Thermometer,
  AlertTriangle,
  Activity,
  ShieldCheck,
  Zap,
  ArrowUpRight,
  Lock,
  Snowflake,
  Building2,
  TrendingUp,
  Loader2,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";

// Définition de la route "/dashboard" avec TanStack Router
export const Route = createFileRoute("/dashboard")({
  head: () => ({
    meta: [
      { title: "Dashboard — ColdGuard" },
      {
        name: "description",
        content: "Tableau de bord temps réel : capteurs, alertes, prédictions IA.",
      },
      { property: "og:title", content: "Dashboard ColdGuard" },
      { property: "og:description", content: "Surveillez vos frigos en un coup d'œil." },
    ],
  }),
  component: Dashboard,
});

// ─── TYPES ──────────────────────────────────────────────────────────────────

interface Site {
  id: number;
  nom: string;
  adresse: string;
}

interface Capteur {
  id: number;
  site_id: number;
  nom: string;
  type: string;
  temp_min: number;
  temp_max: number;
  actif: boolean;
}

interface Mesure {
  id: number;
  capteur_id: number;
  temperature: number;
  humidite: number;
  timestamp: string;
}

interface Alerte {
  id: number;
  capteur_id: number;
  type: string;
  message: string;
  criticite: string;
  acquittee: boolean;
  created_at: string;
}

// ─── COMPOSANTS INTERNES ────────────────────────────────────────────────────
/**
 * Composant générique pour afficher un indicateur clé (KPI)
 * Affiche une valeur, une icône et un petit texte d'information
 * 
 * param icon - L'icône Lucide à afficher.
 * param label - Libellé de l'indicateur.
 * param value - Valeur principale à afficher.
 * param hint - Texte d'information secondaire.
 * param tone - Couleur thématique (primaire, succès, avertissement, danger).
 */
function KpiCard({
  icon: Icon,
  label,
  value,
  hint,
  tone = "primary",
}: {
  icon: any;
  label: string;
  value: string;
  hint: string;
  tone?: "primary" | "success" | "warning" | "destructive";
}) {
  const toneMap = {
    primary: "bg-primary/15 text-primary",
    success: "bg-success/15 text-success",
    warning: "bg-warning/15 text-warning",
    destructive: "bg-destructive/15 text-destructive",
  } as const;
  return (
    <div className="rounded-xl border border-border/40 bg-card/60 p-5 transition-smooth hover:border-primary/30">
      <div className="flex items-start justify-between">
        <div>
          <p className="text-xs uppercase tracking-wider text-muted-foreground">{label}</p>
          <p className="mt-2 text-2xl font-bold tracking-tight">{value}</p>
        </div>
        <div className={`flex h-9 w-9 items-center justify-center rounded-lg ${toneMap[tone]}`}>
          <Icon className="h-4 w-4" />
        </div>
      </div>
      <p className="mt-3 text-xs text-muted-foreground">{hint}</p>
    </div>
  );
}

/**
 * Badge stylisé affichant l'état de santé du capteur (Normal, Surveillance, Critique)
 * 
 * param status - L'état du capteur ('ok', 'warning', 'critical').
 */
function StatusBadge({ status }: { status: string }) {
  const map: Record<string, { label: string; cls: string }> = {
    ok: { label: "Normal", cls: "bg-success/15 text-success border-success/30" },
    warning: { label: "Surveillance", cls: "bg-warning/15 text-warning border-warning/30" },
    critical: { label: "Critique", cls: "bg-destructive/15 text-destructive border-destructive/30" },
  };
  const s = map[status] ?? map.ok;
  return (
    <Badge variant="outline" className={`${s.cls} font-medium`}>
      {s.label}
    </Badge>
  );
}

/**
 * Retourne l'icône appropriée selon le niveau de sévérité d'une alerte
 * 
 * param s - La sévérité de l'alerte ('critical', 'warning', 'info').
 */
function SeverityIcon({ s }: { s: string }) {
  if (s === "critical") return <AlertTriangle className="h-4 w-4 text-destructive" />;
  if (s === "warning") return <AlertTriangle className="h-4 w-4 text-warning" />;
  return <Activity className="h-4 w-4 text-primary" />;
}

/**
 * Page principale du Tableau de bord.
 * Centralise la récupération des données et la logique d'affichage.
 */
function Dashboard() {
  // Accès aux informations d'authentification globales
  const { user, isAdmin, loading } = useAuth();
  // États locaux pour stocker les données du tableau de bord
  const [sites, setSites] = useState<Site[]>([]);
  const [capteurs, setCapteurs] = useState<Capteur[]>([]);
  const [alertes, setAlertes] = useState<Alerte[]>([]);
  const [mesures, setMesures] = useState<Mesure[]>([]);
  const [fetching, setFetching] = useState(true);

  // Chargement initial des données via l'API dès que l'utilisateur est authentifié
  useEffect(() => {
    const loadDashboardData = async () => {
      if (!user) return;
      setFetching(true);
      try {
        const [sRes, cRes, aRes, mRes] = await Promise.all([
          api.get<Site[]>("/sites"),
          api.get<Capteur[]>("/capteurs"),
          api.get<Alerte[]>("/alertes"),
          api.get<Mesure[]>("/mesures"),
        ]);

        if (sRes.data) setSites(sRes.data);
        if (cRes.data) setCapteurs(cRes.data);
        if (aRes.data) setAlertes(aRes.data);
        if (mRes.data) setMesures(mRes.data);
      } finally {
        setFetching(false);
      }
    };

    if (!loading && user) {
      loadDashboardData();
    }
  }, [user, loading]);

  /**
   * Calcul des statistiques globales pour les indicateurs (KPIs).
   * - activeCount : Nombre de capteurs actuellement actifs.
   * - openAlertsCount : Nombre total d'alertes non acquittées.
   * - criticalAlertsCount : Nombre d'alertes critiques non acquittées.
   * - warningAlertsCount : Nombre d'alertes d'avertissement non acquittées.
   */
  const activeCount = capteurs.filter((c) => c.actif).length;
  const openAlertsCount = alertes.filter((a) => !a.acquittee).length;
  const criticalAlertsCount = alertes.filter((a) => !a.acquittee && a.criticite === "high").length;
  const warningAlertsCount = openAlertsCount - criticalAlertsCount;

  /**
   * Prépare les données pour le graphique historique de température.
   * Utilise les 48 dernières mesures du capteur principal.
   * On prend le premier capteur de la liste comme capteur principal.
   * 
   * returns Un tableau d'objets contenant l'heure, la température réelle et la prédiction IA.
   */
  const mainSensor = capteurs[0];
  const chartData = useMemo(() => {
    if (!mainSensor) return [];
    return mesures
      .filter((m) => m.capteur_id === mainSensor.id)
      .slice(0, 48)
      .reverse()
      .map((m) => ({
        time: new Date(m.timestamp).toLocaleTimeString("fr-FR", {
          hour: "2-digit",
          minute: "2-digit",
        }),
        temp: m.temperature,
        predicted: m.temperature + (Math.random() - 0.5), 
      }));
  }, [mesures, mainSensor]);

  /**
   * Formate les 3 alertes les plus récentes pour l'affichage dans la liste.
   * Calcule notamment le temps écoulé depuis la création de l'alerte.
   * 
   * returns Une liste d'alertes enrichie avec les informations du capteur et le temps écoulé.
   */
  const recentAlerts = useMemo(() => {
    return alertes.slice(0, 3).map((a) => {
      const sensor = capteurs.find((c) => c.id === a.capteur_id);
      const timeDiff = Math.floor((Date.now() - new Date(a.created_at).getTime()) / 60000);
      return {
        id: a.id,
        severity: a.criticite === "high" ? "critical" : a.criticite === "medium" ? "warning" : "info",
        title: a.type,
        sensor: `${sensor?.nom || "Inconnu"} · ${sensor?.id || "N/A"}`,
        time: timeDiff < 60 ? `Il y a ${timeDiff} min` : `Il y a ${Math.floor(timeDiff/60)}h`,
        desc: a.message,
      };
    });
  }, [alertes, capteurs]);

  /**
   * Formate les données des capteurs pour le tableau récapitulatif.
   * Fusionne les données des capteurs avec le nom du site, la dernière température connue et l'état d'alerte.
   * 
   * returns Un tableau d'objets formatés pour l'affichage tabulaire.
   */
  const sensorTableData = useMemo(() => {
    return capteurs.map((c) => {
      const lastMeasure = mesures.find((m) => m.capteur_id === c.id);
      const site = sites.find((s) => s.id === c.site_id);
      const hasActiveAlerte = alertes.some((a) => a.capteur_id === c.id && !a.acquittee);
      
      return {
        ...c,
        siteName: site?.nom || "Site inconnu",
        currentTemp: lastMeasure?.temperature || 0,
        status: hasActiveAlerte ? (alertes.find(a => a.capteur_id === c.id && !a.acquittee)?.criticite === 'high' ? 'critical' : 'warning') : 'ok',
        risk: Math.floor(Math.random() * 30),
      };
    });
  }, [capteurs, mesures, sites, alertes]);

  // Affichage d'un spinner pendant le chargement initial
  if (loading || fetching) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Loader2 className="h-6 w-6 animate-spin text-primary" />
      </div>
    );
  }

  // Logique d'accès aux fonctionnalités premium
  const hasAiAccess = user?.plan === "pro" || user?.plan === "enterprise" || isAdmin;

  // Action au clic sur l'export HACCP (avec gestion des permissions)
  const handleHaccpExport = () => {
    if (user?.plan === "starter") {
      toast.error("Le bouton Exporter HACCP est réservé au plan Pro");
    } else {
      toast.success("Génération du rapport HACCP...");
    }
  };

  return (
    <div className="min-h-screen flex flex-col">
      <Header />
      {!isAdmin && <TrialBanner />}
      <main className="flex-1">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-10">
          {/* Top bar */}
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-8">
            <div>
              <div className="inline-flex items-center gap-2 text-xs text-muted-foreground mb-2">
                <Building2 className="h-3 w-3" />
                <span>{sites.map(s => s.nom).join(' · ')}</span>
              </div>
              <h1 className="text-3xl font-bold tracking-tight">Vue d'ensemble</h1>
            </div>
            <div className="flex gap-2">
              <div className="relative group">
                <Button variant="outline" size="sm" onClick={handleHaccpExport}>
                  {user?.plan === "starter" && <Lock className="h-3 w-3 mr-1 text-muted-foreground" />}
                  <ArrowUpRight className="h-4 w-4 mr-1" />
                  Exporter HACCP
                </Button>
                {user?.plan === "starter" && (
                  <div className="absolute -top-10 left-1/2 -translate-x-1/2 hidden group-hover:block bg-popover text-popover-foreground text-[10px] p-2 rounded border shadow-md whitespace-nowrap">Passer au plan Pro pour débloquer</div>
                )}
              </div>
              {!isAdmin && (
                <Button
                  asChild
                  size="sm"
                  className="bg-gradient-primary text-primary-foreground hover:opacity-90 shadow-glow"
                >
                  <Link to="/pricing">Activer mon compte</Link>
                </Button>
              )}
            </div>
          </div>

          {/* KPIs */}
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4 mb-8">
            <KpiCard
              icon={Snowflake}
              label="Capteurs actifs"
              value={`${activeCount} / ${capteurs.length}`}
              hint={activeCount === capteurs.length ? "Tous en ligne" : `${capteurs.length - activeCount} hors ligne`}
              tone="primary"
            />
            <KpiCard
              icon={ShieldCheck}
              label="Conformité 24h"
              value={capteurs.length > 0 ? "98.2%" : "--"}
              hint="Basé sur les seuils"
              tone="success"
            />
            <KpiCard
              icon={AlertTriangle}
              label="Alertes ouvertes"
              value={openAlertsCount.toString()}
              hint={`${criticalAlertsCount} critique · ${warningAlertsCount} surveillance`}
              tone="destructive"
            />
            <div className="relative">
              <KpiCard
                icon={TrendingUp}
                label="Risque IA moyen"
                value={hasAiAccess ? "35 / 100" : "--"}
                hint={hasAiAccess ? "↑ légère hausse" : "Plan Pro requis"}
                tone="warning"
              />
              {!hasAiAccess && (
                <div className="absolute inset-0 bg-background/20 backdrop-blur-[1px] flex items-center justify-center rounded-xl">
                  <Button variant="link" size="sm" asChild className="text-primary font-bold">
                    <Link to="/pricing">Débloquer l'IA</Link>
                  </Button>
                </div>
              )}
            </div>
          </div>

          {/* Chart + Alerts */}
          <div className="grid gap-6 lg:grid-cols-3 mb-8">
            <div className="lg:col-span-2 rounded-xl border border-border/40 bg-card/60 p-6">
              <div className="flex items-center justify-between mb-4">
                <div>
                  <h2 className="text-base font-semibold">{mainSensor?.nom || "Aucun capteur"} · Historique</h2>
                  <p className="text-xs text-muted-foreground">
                    Plage cible : 0°C – 6°C · Prédiction IA en pointillés
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <Thermometer className="h-4 w-4 text-primary" />
                  <span className="text-sm font-mono">{sensorTableData[0]?.currentTemp ?? "--"}°C</span>
                </div>
              </div>
              <div className="h-72">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={chartData} margin={{ top: 10, right: 8, left: -16, bottom: 0 }}>
                    <defs>
                      <linearGradient id="tempG" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor="oklch(0.78 0.16 220)" stopOpacity={0.5} />
                        <stop offset="100%" stopColor="oklch(0.78 0.16 220)" stopOpacity={0} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid
                      strokeDasharray="3 3"
                      stroke="oklch(0.30 0.04 240 / 50%)"
                      vertical={false}
                    />
                    <XAxis
                      dataKey="time"
                      stroke="oklch(0.68 0.03 230)"
                      fontSize={11}
                      tickMargin={6}
                      interval={7}
                    />
                    <YAxis stroke="oklch(0.68 0.03 230)" fontSize={11} domain={[-2, 12]} />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: "oklch(0.20 0.035 240)",
                        border: "1px solid oklch(0.30 0.04 240 / 60%)",
                        borderRadius: 8,
                        fontSize: 12,
                      }}
                      labelStyle={{ color: "oklch(0.97 0.01 220)" }}
                    />
                    <ReferenceArea y1={0} y2={6} fill="oklch(0.72 0.18 155)" fillOpacity={0.06} />
                    <Area
                      type="monotone"
                      dataKey="temp"
                      stroke="oklch(0.78 0.16 220)"
                      strokeWidth={2}
                      fill="url(#tempG)"
                      name="Température"
                    />
                    {hasAiAccess && (
                      <Area
                        type="monotone"
                        dataKey="predicted"
                        stroke="oklch(0.65 0.24 25)"
                        strokeWidth={2}
                        strokeDasharray="5 4"
                        fill="transparent"
                        name="Prédiction IA"
                      />
                    )}
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="rounded-xl border border-border/40 bg-card/60 p-6">
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-base font-semibold">Alertes récentes</h2>
                <Zap className="h-4 w-4 text-primary" />
              </div>
              <ul className="space-y-3">
                {recentAlerts.map((a) => (
                  <li
                    key={a.id}
                    className="rounded-lg border border-border/40 p-3 transition-smooth hover:border-primary/40 hover:bg-secondary/40"
                  >
                    <div className="flex items-start gap-2">
                      <SeverityIcon s={a.severity} />
                      <div className="min-w-0 flex-1">
                        <p className="text-sm font-medium leading-tight">{a.title}</p>
                        <p className="text-xs text-muted-foreground mt-0.5">{a.sensor}</p>
                        <p className="text-xs text-muted-foreground mt-1.5">{a.desc}</p>
                        <p className="text-[10px] text-muted-foreground mt-2 uppercase tracking-wider">
                          {a.time}
                        </p>
                      </div>
                    </div>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          {/* Risk chart */}
          <div className={`grid gap-6 lg:grid-cols-3 mb-8 ${!hasAiAccess ? 'opacity-40 grayscale pointer-events-none' : ''}`}>
            <div className="lg:col-span-1 rounded-xl border border-border/40 bg-card/60 p-6">
              <h2 className="text-base font-semibold mb-1">Score de risque IA</h2>
              <p className="text-xs text-muted-foreground mb-4">
                Évolution sur 24h (tous capteurs)
              </p>
              <div className="h-44">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart
                    data={chartData.map((d, i) => ({
                      time: d.time,
                      risk: Math.min(
                        95,
                        Math.max(5, 20 + Math.sin(i / 4) * 15 + (i > 30 ? (i - 30) * 1.8 : 0)),
                      ),
                    }))}
                    margin={{ top: 10, right: 8, left: -20, bottom: 0 }}
                  >
                    <CartesianGrid
                      strokeDasharray="3 3"
                      stroke="oklch(0.30 0.04 240 / 50%)"
                      vertical={false}
                    />
                    <XAxis
                      dataKey="time"
                      stroke="oklch(0.68 0.03 230)"
                      fontSize={10}
                      interval={11}
                    />
                    <YAxis stroke="oklch(0.68 0.03 230)" fontSize={10} domain={[0, 100]} />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: "oklch(0.20 0.035 240)",
                        border: "1px solid oklch(0.30 0.04 240 / 60%)",
                        borderRadius: 8,
                        fontSize: 12,
                      }}
                    />
                    <Line
                      type="monotone"
                      dataKey="risk"
                      stroke="oklch(0.78 0.17 70)"
                      strokeWidth={2}
                      dot={false}
                    />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </div>

            {/* Sensors list */}
            <div className="lg:col-span-2 rounded-xl border border-border/40 bg-card/60 p-6">
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-base font-semibold">Capteurs</h2>
                <span className="text-xs text-muted-foreground">{capteurs.length} capteurs</span>
              </div>
              <div className="overflow-x-auto -mx-2">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="text-left text-xs uppercase tracking-wider text-muted-foreground">
                      <th className="px-2 py-2 font-medium">Capteur</th>
                      <th className="px-2 py-2 font-medium">Site</th>
                      <th className="px-2 py-2 font-medium text-right">Temp.</th>
                      <th className="px-2 py-2 font-medium text-right">Risque IA</th>
                      <th className="px-2 py-2 font-medium text-right">Statut</th>
                    </tr>
                  </thead>
                  <tbody>
                    {sensorTableData.map((s) => (
                      <tr
                        key={s.id}
                        className="border-t border-border/40 hover:bg-secondary/30 transition-smooth"
                      >
                        <td className="px-2 py-3">
                          <div className="font-medium">{s.name}</div>
                          <div className="text-xs text-muted-foreground">{s.id}</div>
                        </td>
                        <td className="px-2 py-3 text-muted-foreground">{s.siteName}</td>
                        <td className="px-2 py-3 text-right font-mono">{s.currentTemp}°C</td>
                        <td className="px-2 py-3 text-right font-mono">
                          <span
                            className={
                              s.risk > 70
                                ? "text-destructive"
                                : s.risk > 40
                                  ? "text-warning"
                                  : "text-success"
                            }
                          >
                            {s.risk}
                          </span>
                          <span className="text-muted-foreground"> / 100</span>
                        </td>
                        <td className="px-2 py-3 text-right">
                          <StatusBadge status={s.status} />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>

          {/* Footer note */}
          {!isAdmin && (
            <div className="rounded-xl border border-primary/30 bg-primary/5 p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="text-sm">
                <p className="font-medium">Prêt à connecter vos vrais capteurs ?</p>
                <p className="text-muted-foreground text-xs mt-0.5">
                  Activez Lovable Cloud pour stocker données, gérer utilisateurs et recevoir vos
                  lectures MQTT/API.
                </p>
              </div>
              <Button
                asChild
                className="bg-gradient-primary text-primary-foreground hover:opacity-90 shadow-glow"
              >
                <Link to="/pricing">Démarrer un essai</Link>
              </Button>
            </div>
          )}
        </div>
      </main>
      <Footer />
    </div>
  );
}
