import { Brain, BellRing, BarChart3, Cloud, Cpu, FileCheck2 } from "lucide-react";

const features = [
  {
    icon: Brain,
    title: "IA prédictive",
    desc: "Notre modèle détecte une dérive de température 2 à 6 heures avant la panne. Vous agissez avant la perte.",
  },
  {
    icon: BellRing,
    title: "Alertes intelligentes",
    desc: "Pas juste « température haute ». ColdGuard envoie SMS/email avec niveau de risque, cause probable et action recommandée.",
  },
  {
    icon: BarChart3,
    title: "Dashboard pro",
    desc: "Vue temps réel de tous vos sites, courbes historiques, comparaisons et exports PDF pour vos audits.",
  },
  {
    icon: Cloud,
    title: "Cloud SaaS",
    desc: "Accessible partout, multi-utilisateurs, multi-sites. Aucune installation serveur, mises à jour automatiques.",
  },
  {
    icon: Cpu,
    title: "Compatible IoT",
    desc: "Boîtiers ESP32 + capteurs DHT22 / DS18B20 via MQTT. Ou connectez vos sondes existantes via API.",
  },
  {
    icon: FileCheck2,
    title: "Conformité HACCP",
    desc: "Rapports automatiques, traçabilité complète, journaux infalsifiables. Prêt pour vos contrôles sanitaires.",
  },
];

export function Features() {
  return (
    <section className="py-24">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="text-center max-w-2xl mx-auto mb-16">
          <h2 className="text-3xl sm:text-4xl font-bold tracking-tight">
            Tout ce qu'il faut pour{" "}
            <span className="text-gradient-primary">protéger votre stock</span>
          </h2>
          <p className="mt-4 text-muted-foreground">
            De la sonde au tableau de bord, en passant par l'IA et les alertes — une plateforme
            unique.
          </p>
        </div>

        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {features.map((f) => (
            <div
              key={f.title}
              className="group relative rounded-2xl border border-border/40 bg-card/50 p-6 transition-smooth hover:border-primary/40 hover:shadow-elegant hover:-translate-y-1"
            >
              <div className="flex h-11 w-11 items-center justify-center rounded-lg bg-gradient-primary shadow-glow mb-4">
                <f.icon className="h-5 w-5 text-primary-foreground" />
              </div>
              <h3 className="text-lg font-semibold mb-2">{f.title}</h3>
              <p className="text-sm text-muted-foreground leading-relaxed">{f.desc}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
