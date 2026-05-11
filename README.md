# ColdGuard — Surveillance Intelligente de la Chaîne du Froid

ColdGuard est une plateforme complète de surveillance en temps réel pour les infrastructures nécessitant un contrôle strict de la température (frigos médicaux, stockage alimentaire, transport logistique). Le système intègre des prédictions basées sur l'IA pour anticiper les pannes et assurer la conformité HACCP.

## 🚀 Fonctionnalités Principales

- **Tableau de bord en temps réel** : Visualisation des données de température et d'humidité via des graphiques interactifs.
- **Analyse Prédictive (IA)** : Calcul d'un score de risque et prédiction des variations de température pour prévenir les pertes.
- **Gestion Multi-Sites & Multi-Capteurs** : Organisation hiérarchique des équipements.
- **Système d'Alertes** : Notification immédiate en cas de dépassement de seuil ou de comportement anormal.
- **Conformité HACCP** : Génération de rapports d'exportation pour les audits sanitaires.
- **Gestion des Abonnements** : Système de paliers (Starter, Pro, Enterprise) avec limitations de ressources.
- **Contrôle d'Accès (RBAC)** : Rôles différenciés pour les administrateurs, managers et utilisateurs.

## 🛠️ Stack Technique

### Backend
- **Runtime** : Node.js
- **Framework** : Express.js
- **Base de données** : PostgreSQL
- **Authentification** : JSON Web Token (JWT) & Bcrypt (hachage de mots de passe)

### Frontend
- **Framework** : React (via Vite)
- **Navigation** : TanStack Router
- **Visualisation** : Recharts
- **Stylisation** : Tailwind CSS & Shadcn/UI
- **Icônes** : Lucide React

## 📂 Structure du Projet

```text
cold-sense-pro-main/
├── src/                # Code source Frontend (React)
│   ├── components/     # Composants UI réutilisables
│   ├── hooks/          # Hooks personnalisés (auth, etc.)
│   ├── routes/         # Définition des pages (Dashboard, Features, etc.)
│   └── integrations/   # Client API (Axios/Fetch)
├── server.js           # Point d'entrée Backend (Express)
├── package.json        # Dépendances et scripts
└── .env                # Variables d'environnement (à créer)
```

## ⚙️ Installation et Configuration

### 1. Prérequis
- Node.js (v18+)
- PostgreSQL installé et configuré

### 2. Configuration de la Base de Données
Créez une base de données PostgreSQL et exécutez les scripts nécessaires pour créer les tables : `utilisateurs`, `user_roles`, `sites`, `capteurs`, `mesures`, `alertes`, `abonnements`.

### 3. Backend
Installez les dépendances à la racine du projet :
```bash
npm install
```

Créez un fichier `.env` à la racine :
```env
PORT=3001
DB_HOST=localhost
DB_PORT=5432
DB_NAME=votre_bdd
DB_USER=votre_utilisateur
DB_PASSWORD=votre_mot_de_passe
JWT_SECRET=votre_cle_secrete_super_longue
```

Démarrez le serveur :
```bash
npm run start:api
```

### 4. Frontend
Naviguez dans le dossier source (si séparé) ou restez à la racine selon votre configuration Vite, puis installez les dépendances :
```bash
npm install
```

Lancez l'application en mode développement :
```bash
npm run dev
```

## 🔐 Rôles et Permissions

| Fonctionnalité | Admin | Manager | User |
| :--- | :---: | :---: | :---: |
| Gérer les utilisateurs | ✅ | ❌ | ❌ |
| Créer/Modifier des sites | ✅ | ❌ | ❌ |
| Gérer les capteurs | ✅ | ❌ | ❌ |
| Voir les mesures | ✅ | ✅ (ses sites) | ✅ (ses capteurs) |
| Acquitter les alertes | ✅ | ✅ | ✅ |
| Export HACCP | ✅ | ✅ (Plan Pro) | ❌ |

## 💳 Plans d'Abonnement

- **Starter** : Jusqu'à 5 capteurs, 1 site, 7 jours d'historique.
- **Pro** : Jusqu'à 50 capteurs, 10 sites, 90 jours d'historique, accès IA et SMS.
- **Enterprise** : Illimité, support prioritaire, conformité totale.

---
*Projet développé dans le cadre de la session d'hiver 2026.*