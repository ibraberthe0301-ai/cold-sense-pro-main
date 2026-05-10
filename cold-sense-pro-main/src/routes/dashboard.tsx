import { createFileRoute, Link } from "@tanstack/react-router";
import { Header } from "@/components/site/Header";
import { Footer } from "@/components/site/Footer";
import { TrialBanner } from "@/components/site/TrialBanner";
import { useAuth } from "@/hooks/useAuth";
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
  Snowflake,
  Building2,
  TrendingUp,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";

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

// ---- Mock data ---------------------------------------------------------
const now = Date.now();
const tempData = Array.from({ length: 48 }, (_, i) => {
  const h = i / 2;
  // base ~3°C with slight noise + drift in last 6h
  const drift = i > 36 ? (i - 36) * 0.35 : 0;
  const noise = Math.sin(i / 3) * 0.4 + Math.random() * 0.3;
  const temp = 3 + noise + drift;
  return {
    time: new Date(now - (48 - i) * 30 * 60 * 1000).toLocaleTimeString("fr-FR", {
      hour: "2-digit",
      minute: "2-digit",
    }),
    temp: parseFloat(temp.toFixed(2)),
    predicted: i > 40 ? parseFloat((temp + (i - 40) * 0.6).toFixed(2)) : null,
  };
});

const sensors = [
  {
    id: "FR-01",
    name: "Frigo cuisine A",
    site: "Restaurant Bastille",
    temp: 4.2,
    status: "ok",
    risk: 12,
  },
  {
    id: "FR-02",
    name: "Congélateur principal",
    site: "Restaurant Bastille",
    temp: -18.4,
    status: "ok",
    risk: 8,
  },
  {
    id: "FR-03",
    name: "Vitrine produits frais",
    site: "Boutique Centre",
    temp: 6.8,
    status: "warning",
    risk: 64,
  },
  {
    id: "FR-04",
    name: "Chambre froide pharma",
    site: "Pharmacie Nord",
    temp: 5.1,
    status: "danger",
    risk: 87,
  },
  {
    id: "FR-05",
    name: "Camion réfrigéré 12",
    site: "Logistique",
    temp: 2.9,
    status: "ok",
    risk: 18,
  },
  {
    id: "FR-06",
    name: "Frigo backup",
    site: "Restaurant Bastille",
    temp: 3.6,
    status: "ok",
    risk: 22,
  },
];

const alerts = [
  {
    id: 1,
    severity: "critical",
    title: "Risque élevé de panne dans 2h",
    sensor: "Chambre froide pharma · FR-04",
    time: "Il y a 4 min",
    desc: "Dérive constante détectée par l'IA. Action recommandée : vérifier compresseur.",
  },
  {
    id: 2,
    severity: "warning",
    title: "Température hors plage",
    sensor: "Vitrine produits frais · FR-03",
    time: "Il y a 22 min",
    desc: "6.8°C (max 6°C). Vérifier joints et fermeture porte.",
  },
  {
    id: 3,
    severity: "info",
    title: "Rapport HACCP généré",
    sensor: "Tous capteurs",
    time: "Il y a 1h",
    desc: "Rapport quotidien disponible au téléchargement.",
  },
];

// ---- Components --------------------------------------------------------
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

function StatusBadge({ status }: { status: string }) {
  const map: Record<string, { label: string; cls: string }> = {
    ok: { label: "Normal", cls: "bg-success/15 text-success border-success/30" },
    warning: { label: "Surveillance", cls: "bg-warning/15 text-warning border-warning/30" },
    danger: { label: "Critique", cls: "bg-destructive/15 text-destructive border-destructive/30" },
  };
  const s = map[status] ?? map.ok;
  return (
    <Badge variant="outline" className={`${s.cls} font-medium`}>
      {s.label}
    </Badge>
  );
}

function SeverityIcon({ s }: { s: string }) {
  if (s === "critical") return <AlertTriangle className="h-4 w-4 text-destructive" />;
  if (s === "warning") return <AlertTriangle className="h-4 w-4 text-warning" />;
  return <Activity className="h-4 w-4 text-primary" />;
}

function Dashboard() {
  const { isAdmin } = useAuth();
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
                <span>Restaurant Bastille · Boutique Centre · Pharmacie Nord</span>
              </div>
              <h1 className="text-3xl font-bold tracking-tight">Vue d'ensemble</h1>
              {!isAdmin && (
                <p className="text-muted-foreground text-sm mt-1">
                  Données simulées — démo publique. Connectez Lovable Cloud pour l'auth & vos vrais
                  capteurs.
                </p>
              )}
            </div>
            <div className="flex gap-2">
              <Button variant="outline" size="sm">
                <ArrowUpRight className="h-4 w-4 mr-1" />
                Exporter HACCP
              </Button>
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
              value="6 / 6"
              hint="Tous en ligne"
              tone="primary"
            />
            <KpiCard
              icon={ShieldCheck}
              label="Conformité 24h"
              value="98.2%"
              hint="+1.4% vs hier"
              tone="success"
            />
            <KpiCard
              icon={AlertTriangle}
              label="Alertes ouvertes"
              value="2"
              hint="1 critique · 1 warning"
              tone="destructive"
            />
            <KpiCard
              icon={TrendingUp}
              label="Risque IA moyen"
              value="35 / 100"
              hint="↑ légère hausse"
              tone="warning"
            />
          </div>

          {/* Chart + Alerts */}
          <div className="grid gap-6 lg:grid-cols-3 mb-8">
            <div className="lg:col-span-2 rounded-xl border border-border/40 bg-card/60 p-6">
              <div className="flex items-center justify-between mb-4">
                <div>
                  <h2 className="text-base font-semibold">Frigo cuisine A · 24 dernières heures</h2>
                  <p className="text-xs text-muted-foreground">
                    Plage cible : 0°C – 6°C · Prédiction IA en pointillés
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <Thermometer className="h-4 w-4 text-primary" />
                  <span className="text-sm font-mono">4.2°C</span>
                </div>
              </div>
              <div className="h-72">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={tempData} margin={{ top: 10, right: 8, left: -16, bottom: 0 }}>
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
                    <Area
                      type="monotone"
                      dataKey="predicted"
                      stroke="oklch(0.65 0.24 25)"
                      strokeWidth={2}
                      strokeDasharray="5 4"
                      fill="transparent"
                      name="Prédiction IA"
                    />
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
                {alerts.map((a) => (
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
          <div className="grid gap-6 lg:grid-cols-3 mb-8">
            <div className="lg:col-span-1 rounded-xl border border-border/40 bg-card/60 p-6">
              <h2 className="text-base font-semibold mb-1">Score de risque IA</h2>
              <p className="text-xs text-muted-foreground mb-4">
                Évolution sur 24h (tous capteurs)
              </p>
              <div className="h-44">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart
                    data={tempData.map((d, i) => ({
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
                <span className="text-xs text-muted-foreground">{sensors.length} capteurs</span>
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
                    {sensors.map((s) => (
                      <tr
                        key={s.id}
                        className="border-t border-border/40 hover:bg-secondary/30 transition-smooth"
                      >
                        <td className="px-2 py-3">
                          <div className="font-medium">{s.name}</div>
                          <div className="text-xs text-muted-foreground">{s.id}</div>
                        </td>
                        <td className="px-2 py-3 text-muted-foreground">{s.site}</td>
                        <td className="px-2 py-3 text-right font-mono">{s.temp}°C</td>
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
