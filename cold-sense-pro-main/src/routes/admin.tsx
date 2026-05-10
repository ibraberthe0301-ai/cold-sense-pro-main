import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { Header } from "@/components/site/Header";
import { Footer } from "@/components/site/Footer";
import { useAuth, type AppRole } from "@/hooks/useAuth";
import { api } from "@/integrations/api/client";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from "@/components/ui/tabs";
import {
  Shield,
  Users,
  Loader2,
  Building,
  Thermometer,
  Activity,
  AlertTriangle,
  Settings,
} from "lucide-react";
import { toast } from "sonner";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

export const Route = createFileRoute("/admin")({
  head: () => ({
    meta: [
      { title: "Administration — ColdGuard" },
      { name: "description", content: "Console d'administration." },
    ],
  }),
  component: AdminPage,
});

interface UserType {
  id: number;
  nom: string;
  email: string;
  created_at: string;
  updated_at: string;
  roles: AppRole[];
}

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

interface UserRole {
  id: number;
  user_id: number;
  role: AppRole;
  created_at: string;
}

function AdminPage() {
  const { user, isAdmin, loading } = useAuth();
  const navigate = useNavigate();
  const [users, setUsers] = useState<UserType[]>([]);
  const [sites, setSites] = useState<Site[]>([]);
  const [capteurs, setCapteurs] = useState<Capteur[]>([]);
  const [mesures, setMesures] = useState<Mesure[]>([]);
  const [alertes, setAlertes] = useState<Alerte[]>([]);
  const [userRoles, setUserRoles] = useState<UserRole[]>([]);
  const [fetching, setFetching] = useState(true);

  useEffect(() => {
    if (loading) return;
    if (!user) {
      navigate({ to: "/auth" });
      return;
    }
    if (!isAdmin) {
      navigate({ to: "/dashboard" });
      return;
    }
  }, [user, isAdmin, loading, navigate]);

  const loadData = async () => {
    setFetching(true);
    try {
      const [u, s, c, m, a, r] = await Promise.all([
        api.get<UserType[]>("/utilisateurs"),
        api.get<Site[]>("/sites"),
        api.get<Capteur[]>("/capteurs"),
        api.get<Mesure[]>("/mesures"),
        api.get<Alerte[]>("/alertes"),
        api.get<UserRole[]>("/user_roles"),
      ]);
      if (u.data) setUsers(u.data);
      if (s.data) setSites(s.data);
      if (c.data) setCapteurs(c.data);
      if (m.data) setMesures(m.data);
      if (a.data) setAlertes(a.data);
      if (r.data) setUserRoles(r.data);
    } finally {
      setFetching(false);
    }
  };

  useEffect(() => {
    if (isAdmin) loadData();
  }, [isAdmin]);

  if (loading || fetching) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Loader2 className="h-6 w-6 animate-spin text-primary" />
      </div>
    );
  }

  if (!isAdmin) return null;

  return (
    <div className="min-h-screen flex flex-col bg-background">
      <Header />
      <main className="flex-1 mx-auto max-w-7xl w-full px-4 sm:px-6 lg:px-8 py-10">
        <div className="flex items-center gap-3 mb-8">
          <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-gradient-primary shadow-glow">
            <Shield className="h-5 w-5 text-primary-foreground" />
          </div>
          <div>
            <h1 className="text-2xl font-bold tracking-tight">
              Console Administrateur
            </h1>
            <p className="text-sm text-muted-foreground">
              Gestion complète des données ColdGuard
            </p>
          </div>
        </div>

        <Tabs defaultValue="users" className="w-full">
          <TabsList className="grid w-full grid-cols-6">
            <TabsTrigger value="users">
              <Users className="h-4 w-4 mr-1" />
              Utilisateurs
            </TabsTrigger>
            <TabsTrigger value="sites">
              <Building className="h-4 w-4 mr-1" />
              Sites
            </TabsTrigger>
            <TabsTrigger value="capteurs">
              <Thermometer className="h-4 w-4 mr-1" />
              Capteurs
            </TabsTrigger>
            <TabsTrigger value="mesures">
              <Activity className="h-4 w-4 mr-1" />
              Mesures
            </TabsTrigger>
            <TabsTrigger value="alertes">
              <AlertTriangle className="h-4 w-4 mr-1" />
              Alertes
            </TabsTrigger>
            <TabsTrigger value="roles">
              <Settings className="h-4 w-4 mr-1" />
              Rôles
            </TabsTrigger>
          </TabsList>

          <TabsContent value="users">
            <UsersTab users={users} onRefresh={loadData} />
          </TabsContent>
          <TabsContent value="sites">
            <SitesTab sites={sites} onRefresh={loadData} />
          </TabsContent>
          <TabsContent value="capteurs">
            <CapteursTab
              capteurs={capteurs}
              sites={sites}
              onRefresh={loadData}
            />
          </TabsContent>
          <TabsContent value="mesures">
            <MesuresTab
              mesures={mesures}
              capteurs={capteurs}
              onRefresh={loadData}
            />
          </TabsContent>
          <TabsContent value="alertes">
            <AlertesTab
              alertes={alertes}
              capteurs={capteurs}
              onRefresh={loadData}
            />
          </TabsContent>
          <TabsContent value="roles">
            <RolesTab
              userRoles={userRoles}
              users={users}
              onRefresh={loadData}
            />
          </TabsContent>
        </Tabs>
      </main>
      <Footer />
    </div>
  );
}

function UsersTab({
  users,
  onRefresh,
}: {
  users: UserType[];
  onRefresh: () => void;
}) {
  const [editing, setEditing] = useState<UserType | null>(null);
  const [form, setForm] = useState({ nom: "", email: "", password: "" });

  const handleCreate = async () => {
    const res = await api.post("/utilisateurs", form);
    if (res.data) {
      toast.success("Utilisateur créé");
      onRefresh();
      setForm({ nom: "", email: "", password: "" });
    } else {
      toast.error("Erreur lors de la création");
    }
  };

  const handleUpdate = async () => {
    if (!editing) return;
    const res = await api.put(`/utilisateurs/${editing.id}`, form);
    if (res.data) {
      toast.success("Utilisateur mis à jour");
      onRefresh();
      setEditing(null);
      setForm({ nom: "", email: "", password: "" });
    } else {
      toast.error("Erreur lors de la mise à jour");
    }
  };

  const handleDelete = async (id: number) => {
    const res = await api.delete(`/utilisateurs/${id}`);
    if (!res.error) {
      toast.success("Utilisateur supprimé");
      onRefresh();
    } else {
      toast.error("Erreur lors de la suppression");
    }
  };

  return (
    <div className="space-y-6 mt-4">
      <div className="flex justify-between items-center">
        <h2 className="text-xl font-semibold">Utilisateurs ({users.length})</h2>
        <Dialog>
          <DialogTrigger asChild>
            <Button>Ajouter un utilisateur</Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Ajouter un utilisateur</DialogTitle>
            </DialogHeader>
            <div className="space-y-4">
              <div>
                <Label>Nom</Label>
                <Input
                  value={form.nom}
                  onChange={(e) => setForm({ ...form, nom: e.target.value })}
                />
              </div>
              <div>
                <Label>Email</Label>
                <Input
                  type="email"
                  value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                />
              </div>
              <div>
                <Label>Mot de passe</Label>
                <Input
                  type="password"
                  value={form.password}
                  onChange={(e) =>
                    setForm({ ...form, password: e.target.value })
                  }
                />
              </div>
              <Button onClick={handleCreate}>Créer</Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>

      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>ID</TableHead>
            <TableHead>Nom</TableHead>
            <TableHead>Email</TableHead>
            <TableHead>Rôles</TableHead>
            <TableHead>Actions</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {users.map((u) => (
            <TableRow key={u.id}>
              <TableCell>{u.id}</TableCell>
              <TableCell>{u.nom}</TableCell>
              <TableCell>{u.email}</TableCell>
              <TableCell>
                <div className="flex gap-1">
                  {u.roles?.map((r) => (
                    <Badge key={r} variant="outline">
                      {r}
                    </Badge>
                  ))}
                </div>
              </TableCell>
              <TableCell>
                <div className="flex gap-2">
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => {
                      setEditing(u);
                      setForm({ nom: u.nom, email: u.email, password: "" });
                    }}
                  >
                    Modifier
                  </Button>
                  <Button
                    size="sm"
                    variant="destructive"
                    onClick={() => handleDelete(u.id)}
                  >
                    Supprimer
                  </Button>
                </div>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>

      {editing && (
        <Dialog open={!!editing} onOpenChange={() => setEditing(null)}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Modifier l'utilisateur</DialogTitle>
            </DialogHeader>
            <div className="space-y-4">
              <div>
                <Label>Nom</Label>
                <Input
                  value={form.nom}
                  onChange={(e) => setForm({ ...form, nom: e.target.value })}
                />
              </div>
              <div>
                <Label>Email</Label>
                <Input
                  type="email"
                  value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                />
              </div>
              <div>
                <Label>Nouveau mot de passe (optionnel)</Label>
                <Input
                  type="password"
                  value={form.password}
                  onChange={(e) =>
                    setForm({ ...form, password: e.target.value })
                  }
                />
              </div>
              <Button onClick={handleUpdate}>Mettre à jour</Button>
            </div>
          </DialogContent>
        </Dialog>
      )}
    </div>
  );
}

function SitesTab({
  sites,
  onRefresh,
}: {
  sites: Site[];
  onRefresh: () => void;
}) {
  const [editing, setEditing] = useState<Site | null>(null);
  const [form, setForm] = useState({ nom: "", adresse: "" });

  const handleCreate = async () => {
    const res = await api.post("/sites", form);
    if (res.data) {
      toast.success("Site créé");
      onRefresh();
      setForm({ nom: "", adresse: "" });
    } else {
      toast.error("Erreur lors de la création");
    }
  };

  const handleUpdate = async () => {
    if (!editing) return;
    const res = await api.put(`/sites/${editing.id}`, form);
    if (res.data) {
      toast.success("Site mis à jour");
      onRefresh();
      setEditing(null);
      setForm({ nom: "", adresse: "" });
    } else {
      toast.error("Erreur lors de la mise à jour");
    }
  };

  const handleDelete = async (id: number) => {
    const res = await api.delete(`/sites/${id}`);
    if (!res.error) {
      toast.success("Site supprimé");
      onRefresh();
    } else {
      toast.error("Erreur lors de la suppression");
    }
  };

  return (
    <div className="space-y-6 mt-4">
      <div className="flex justify-between items-center">
        <h2 className="text-xl font-semibold">Sites ({sites.length})</h2>
        <Dialog>
          <DialogTrigger asChild>
            <Button>Ajouter un site</Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Ajouter un site</DialogTitle>
            </DialogHeader>
            <div className="space-y-4">
              <div>
                <Label>Nom</Label>
                <Input
                  value={form.nom}
                  onChange={(e) => setForm({ ...form, nom: e.target.value })}
                />
              </div>
              <div>
                <Label>Adresse</Label>
                <Input
                  value={form.adresse}
                  onChange={(e) =>
                    setForm({ ...form, adresse: e.target.value })
                  }
                />
              </div>
              <Button onClick={handleCreate}>Créer</Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>

      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>ID</TableHead>
            <TableHead>Nom</TableHead>
            <TableHead>Adresse</TableHead>
            <TableHead>Actions</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {sites.map((s) => (
            <TableRow key={s.id}>
              <TableCell>{s.id}</TableCell>
              <TableCell>{s.nom}</TableCell>
              <TableCell>{s.adresse}</TableCell>
              <TableCell>
                <div className="flex gap-2">
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => {
                      setEditing(s);
                      setForm({ nom: s.nom, adresse: s.adresse });
                    }}
                  >
                    Modifier
                  </Button>
                  <Button
                    size="sm"
                    variant="destructive"
                    onClick={() => handleDelete(s.id)}
                  >
                    Supprimer
                  </Button>
                </div>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>

      {editing && (
        <Dialog open={!!editing} onOpenChange={() => setEditing(null)}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Modifier le site</DialogTitle>
            </DialogHeader>
            <div className="space-y-4">
              <div>
                <Label>Nom</Label>
                <Input
                  value={form.nom}
                  onChange={(e) => setForm({ ...form, nom: e.target.value })}
                />
              </div>
              <div>
                <Label>Adresse</Label>
                <Input
                  value={form.adresse}
                  onChange={(e) =>
                    setForm({ ...form, adresse: e.target.value })
                  }
                />
              </div>
              <Button onClick={handleUpdate}>Mettre à jour</Button>
            </div>
          </DialogContent>
        </Dialog>
      )}
    </div>
  );
}

function CapteursTab({
  capteurs,
  sites,
  onRefresh,
}: {
  capteurs: Capteur[];
  sites: Site[];
  onRefresh: () => void;
}) {
  const [editing, setEditing] = useState<Capteur | null>(null);
  const [form, setForm] = useState({
    nom: "",
    site_id: "",
    type: "frigo",
    temp_min: "2",
    temp_max: "8",
  });

  const handleCreate = async () => {
    const res = await api.post("/capteurs", {
      ...form,
      site_id: parseInt(form.site_id),
      temp_min: parseFloat(form.temp_min),
      temp_max: parseFloat(form.temp_max),
    });
    if (res.data) {
      toast.success("Capteur créé");
      onRefresh();
      setForm({ nom: "", site_id: "", type: "frigo", temp_min: "2", temp_max: "8" });
    } else {
      toast.error("Erreur lors de la création");
    }
  };

  const handleUpdate = async () => {
    if (!editing) return;
    const res = await api.put(`/capteurs/${editing.id}`, {
      ...form,
      site_id: parseInt(form.site_id),
      temp_min: parseFloat(form.temp_min),
      temp_max: parseFloat(form.temp_max),
    });
    if (res.data) {
      toast.success("Capteur mis à jour");
      onRefresh();
      setEditing(null);
    } else {
      toast.error("Erreur lors de la mise à jour");
    }
  };

  const handleDelete = async (id: number) => {
    const res = await api.delete(`/capteurs/${id}`);
    if (!res.error) {
      toast.success("Capteur supprimé");
      onRefresh();
    } else {
      toast.error("Erreur lors de la suppression");
    }
  };

  const FormFields = () => (
    <div className="space-y-4">
      <div>
        <Label>Nom</Label>
        <Input
          value={form.nom}
          onChange={(e) => setForm({ ...form, nom: e.target.value })}
        />
      </div>
      <div>
        <Label>Site</Label>
        <Select
          value={form.site_id}
          onValueChange={(v) => setForm({ ...form, site_id: v })}
        >
          <SelectTrigger>
            <SelectValue placeholder="Choisir un site" />
          </SelectTrigger>
          <SelectContent>
            {sites.map((s) => (
              <SelectItem key={s.id} value={s.id.toString()}>
                {s.nom}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
      <div>
        <Label>Type</Label>
        <Input
          value={form.type}
          onChange={(e) => setForm({ ...form, type: e.target.value })}
        />
      </div>
      <div>
        <Label>Temp. min (°C)</Label>
        <Input
          type="number"
          value={form.temp_min}
          onChange={(e) => setForm({ ...form, temp_min: e.target.value })}
        />
      </div>
      <div>
        <Label>Temp. max (°C)</Label>
        <Input
          type="number"
          value={form.temp_max}
          onChange={(e) => setForm({ ...form, temp_max: e.target.value })}
        />
      </div>
    </div>
  );

  return (
    <div className="space-y-6 mt-4">
      <div className="flex justify-between items-center">
        <h2 className="text-xl font-semibold">Capteurs ({capteurs.length})</h2>
        <Dialog>
          <DialogTrigger asChild>
            <Button>Ajouter un capteur</Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Nouveau capteur</DialogTitle>
            </DialogHeader>
            <FormFields />
            <Button className="mt-4" onClick={handleCreate}>
              Créer
            </Button>
          </DialogContent>
        </Dialog>
      </div>

      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Nom</TableHead>
            <TableHead>Site</TableHead>
            <TableHead>Type</TableHead>
            <TableHead>Min</TableHead>
            <TableHead>Max</TableHead>
            <TableHead>Actif</TableHead>
            <TableHead>Actions</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {capteurs.map((c) => (
            <TableRow key={c.id}>
              <TableCell>{c.nom}</TableCell>
              <TableCell>
                {sites.find((s) => s.id === c.site_id)?.nom || c.site_id}
              </TableCell>
              <TableCell>{c.type}</TableCell>
              <TableCell>{c.temp_min}°C</TableCell>
              <TableCell>{c.temp_max}°C</TableCell>
              <TableCell>
                <Badge variant={c.actif ? "default" : "outline"}>
                  {c.actif ? "Oui" : "Non"}
                </Badge>
              </TableCell>
              <TableCell>
                <div className="flex gap-2">
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => {
                      setEditing(c);
                      setForm({
                        nom: c.nom,
                        site_id: c.site_id.toString(),
                        type: c.type,
                        temp_min: c.temp_min.toString(),
                        temp_max: c.temp_max.toString(),
                      });
                    }}
                  >
                    Modifier
                  </Button>
                  <Button
                    size="sm"
                    variant="destructive"
                    onClick={() => handleDelete(c.id)}
                  >
                    Supprimer
                  </Button>
                </div>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>

      {editing && (
        <Dialog open={!!editing} onOpenChange={() => setEditing(null)}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Modifier le capteur</DialogTitle>
            </DialogHeader>
            <FormFields />
            <Button className="mt-4" onClick={handleUpdate}>
              Mettre à jour
            </Button>
          </DialogContent>
        </Dialog>
      )}
    </div>
  );
}

function MesuresTab({
  mesures,
  capteurs,
  onRefresh,
}: {
  mesures: Mesure[];
  capteurs: Capteur[];
  onRefresh: () => void;
}) {
  const [form, setForm] = useState({
    capteur_id: "",
    temperature: "",
    humidite: "",
  });

  const handleCreate = async () => {
    const res = await api.post("/mesures", {
      capteur_id: parseInt(form.capteur_id),
      temperature: parseFloat(form.temperature),
      humidite: parseFloat(form.humidite),
    });
    if (res.data) {
      toast.success("Mesure ajoutée");
      onRefresh();
      setForm({ capteur_id: "", temperature: "", humidite: "" });
    } else {
      toast.error("Erreur lors de l'ajout");
    }
  };

  const handleDelete = async (id: number) => {
    const res = await api.delete(`/mesures/${id}`);
    if (!res.error) {
      toast.success("Mesure supprimée");
      onRefresh();
    } else {
      toast.error("Erreur lors de la suppression");
    }
  };

  return (
    <div className="space-y-6 mt-4">
      <div className="flex justify-between items-center">
        <h2 className="text-xl font-semibold">Mesures ({mesures.length})</h2>
        <Dialog>
          <DialogTrigger asChild>
            <Button>Ajouter une mesure</Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Nouvelle mesure</DialogTitle>
            </DialogHeader>
            <div className="space-y-4">
              <div>
                <Label>Capteur</Label>
                <Select
                  onValueChange={(v) => setForm({ ...form, capteur_id: v })}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Choisir un capteur" />
                  </SelectTrigger>
                  <SelectContent>
                    {capteurs.map((c) => (
                      <SelectItem key={c.id} value={c.id.toString()}>
                        {c.nom}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label>Température (°C)</Label>
                <Input
                  type="number"
                  value={form.temperature}
                  onChange={(e) =>
                    setForm({ ...form, temperature: e.target.value })
                  }
                />
              </div>
              <div>
                <Label>Humidité (%)</Label>
                <Input
                  type="number"
                  value={form.humidite}
                  onChange={(e) =>
                    setForm({ ...form, humidite: e.target.value })
                  }
                />
              </div>
              <Button onClick={handleCreate}>Ajouter</Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>

      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Date</TableHead>
            <TableHead>Capteur</TableHead>
            <TableHead>Temp.</TableHead>
            <TableHead>Hum.</TableHead>
            <TableHead>Actions</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {mesures.slice(0, 50).map((m) => (
            <TableRow key={m.id}>
              <TableCell>
                {new Date(m.timestamp).toLocaleString("fr-FR")}
              </TableCell>
              <TableCell>
                {capteurs.find((c) => c.id === m.capteur_id)?.nom ||
                  m.capteur_id}
              </TableCell>
              <TableCell>{m.temperature}°C</TableCell>
              <TableCell>{m.humidite}%</TableCell>
              <TableCell>
                <Button
                  size="sm"
                  variant="destructive"
                  onClick={() => handleDelete(m.id)}
                >
                  Supprimer
                </Button>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}

function AlertesTab({
  alertes,
  capteurs,
  onRefresh,
}: {
  alertes: Alerte[];
  capteurs: Capteur[];
  onRefresh: () => void;
}) {
  const [form, setForm] = useState({
    capteur_id: "",
    type: "",
    message: "",
    criticite: "low",
  });

  const handleCreate = async () => {
    const res = await api.post("/alertes", {
      ...form,
      capteur_id: parseInt(form.capteur_id),
      acquittee: false,
    });
    if (res.data) {
      toast.success("Alerte créée");
      onRefresh();
      setForm({ capteur_id: "", type: "", message: "", criticite: "low" });
    } else {
      toast.error("Erreur lors de la création");
    }
  };

  const handleDelete = async (id: number) => {
    const res = await api.delete(`/alertes/${id}`);
    if (!res.error) {
      toast.success("Alerte supprimée");
      onRefresh();
    } else {
      toast.error("Erreur lors de la suppression");
    }
  };

  const handleAcquitter = async (id: number, acquittee: boolean) => {
    const res = await api.put(`/alertes/${id}`, { acquittee: !acquittee });
    if (res.data) {
      toast.success(acquittee ? "Alerte réactivée" : "Alerte acquittée");
      onRefresh();
    }
  };

  return (
    <div className="space-y-6 mt-4">
      <div className="flex justify-between items-center">
        <h2 className="text-xl font-semibold">Alertes ({alertes.length})</h2>
        <Dialog>
          <DialogTrigger asChild>
            <Button>Ajouter une alerte</Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Nouvelle alerte</DialogTitle>
            </DialogHeader>
            <div className="space-y-4">
              <div>
                <Label>Capteur</Label>
                <Select
                  onValueChange={(v) => setForm({ ...form, capteur_id: v })}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Choisir un capteur" />
                  </SelectTrigger>
                  <SelectContent>
                    {capteurs.map((c) => (
                      <SelectItem key={c.id} value={c.id.toString()}>
                        {c.nom}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label>Type</Label>
                <Input
                  value={form.type}
                  onChange={(e) => setForm({ ...form, type: e.target.value })}
                />
              </div>
              <div>
                <Label>Message</Label>
                <Input
                  value={form.message}
                  onChange={(e) =>
                    setForm({ ...form, message: e.target.value })
                  }
                />
              </div>
              <div>
                <Label>Criticité</Label>
                <Select
                  value={form.criticite}
                  onValueChange={(v) => setForm({ ...form, criticite: v })}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="low">Faible</SelectItem>
                    <SelectItem value="medium">Moyenne</SelectItem>
                    <SelectItem value="high">Haute</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <Button onClick={handleCreate}>Créer</Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>

      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Capteur</TableHead>
            <TableHead>Message</TableHead>
            <TableHead>Criticité</TableHead>
            <TableHead>Statut</TableHead>
            <TableHead>Actions</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {alertes.map((a) => (
            <TableRow key={a.id}>
              <TableCell>
                {capteurs.find((c) => c.id === a.capteur_id)?.nom ||
                  a.capteur_id}
              </TableCell>
              <TableCell>{a.message}</TableCell>
              <TableCell>
                <Badge
                  variant={a.criticite === "high" ? "destructive" : "outline"}
                >
                  {a.criticite}
                </Badge>
              </TableCell>
              <TableCell>
                <Badge variant={a.acquittee ? "outline" : "destructive"}>
                  {a.acquittee ? "OK" : "ACTIVE"}
                </Badge>
              </TableCell>
              <TableCell>
                <div className="flex gap-2">
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => handleAcquitter(a.id, a.acquittee)}
                  >
                    {a.acquittee ? "Réactiver" : "Acquitter"}
                  </Button>
                  <Button
                    size="sm"
                    variant="destructive"
                    onClick={() => handleDelete(a.id)}
                  >
                    Supprimer
                  </Button>
                </div>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}

function RolesTab({
  userRoles,
  users,
  onRefresh,
}: {
  userRoles: UserRole[];
  users: UserType[];
  onRefresh: () => void;
}) {
  const { user: me } = useAuth();

  const toggle = async (userId: number, role: AppRole, has: boolean) => {
    if (has) {
      await api.delete(`/user_roles?user_id=${userId}&role=${role}`);
    } else {
      await api.post("/user_roles", { user_id: userId, role });
    }
    toast.success("Rôle mis à jour");
    onRefresh();
  };

  return (
    <div className="space-y-6 mt-4">
      <h2 className="text-xl font-semibold">Attribution des Rôles</h2>
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Utilisateur</TableHead>
            <TableHead>Rôles actuels</TableHead>
            <TableHead className="text-right">Gérer</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {users.map((u) => {
            const roles = userRoles
              .filter((ur) => ur.user_id === u.id)
              .map((ur) => ur.role);
            return (
              <TableRow key={u.id}>
                <TableCell>
                  <div className="font-medium">{u.nom}</div>
                  <div className="text-xs text-muted-foreground">{u.email}</div>
                </TableCell>
                <TableCell>
                  <div className="flex gap-1">
                    {roles.map((r) => (
                      <Badge key={r} variant="secondary">
                        {r}
                      </Badge>
                    ))}
                  </div>
                </TableCell>
                <TableCell className="text-right space-x-1">
                  {(["user", "manager", "admin"] as AppRole[]).map((r) => (
                    <Button
                      key={r}
                      size="sm"
                      variant={roles.includes(r) ? "default" : "outline"}
                      disabled={u.id === me?.id && r === "admin"}
                      onClick={() => toggle(u.id, r, roles.includes(r))}
                    >
                      {roles.includes(r) ? `- ${r}` : `+ ${r}`}
                    </Button>
                  ))}
                </TableCell>
              </TableRow>
            );
          })}
        </TableBody>
      </Table>
    </div>
  );
}

// Est tu toujours là ?