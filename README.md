# 📊 SFA Pro — Guide de Démarrage Complet

## 🚀 Étape 1: Installer les outils (une seule fois)

### 1.1 — Node.js
Télécharger depuis: https://nodejs.org (version 18 ou plus)
Vérifier l'installation:
```bash
node --version   # doit afficher v18.x.x ou plus
npm --version
```

### 1.2 — PostgreSQL (base de données)
Télécharger depuis: https://www.postgresql.org/download/
- Windows: installer PostgreSQL 16, retenir le mot de passe créé
- Note votre mot de passe PostgreSQL, vous en aurez besoin

---

## 🗄️ Étape 2: Préparer la base de données

### 2.1 — Créer la base de données
Ouvrir pgAdmin (installé avec PostgreSQL) ou le terminal:
```sql
CREATE DATABASE sfa_db;
```

### 2.2 — Configurer le fichier .env
Copier le fichier `.env.example` et le renommer `.env`:
```bash
cp .env.example .env
```
Modifier le fichier `.env`:
```
DATABASE_URL="postgresql://postgres:VOTRE_MOT_DE_PASSE@localhost:5432/sfa_db"
JWT_SECRET="mettez_une_longue_phrase_secrete_ici_2024"
PORT=3000
NODE_ENV=development
```

---

## 📦 Étape 3: Installer et lancer le backend

```bash
# Dans le dossier sfa-backend:
npm install

# Créer les tables dans la base de données:
npx prisma db push

# Remplir avec les données de départ:
npm run db:seed

# Lancer le serveur:
npm run dev
```

Le serveur tourne sur: **http://localhost:3000**

---

## ✅ Étape 4: Tester l'API

Tester avec un navigateur ou Postman/Insomnia:

### Test de base:
```
GET http://localhost:3000/
```
Réponse attendue: `{ "message": "🚀 SFA Pro API — Opérationnelle" }`

### Login:
```
POST http://localhost:3000/api/auth/login
Body (JSON):
{
  "email": "ahmed.benali@sfa.ma",
  "password": "password123"
}
```
Réponse: `{ "token": "eyJ...", "user": {...} }`

### Utiliser le token dans les requêtes suivantes:
```
Authorization: Bearer eyJ...
```

---

## 🔌 Toutes les Routes API

### Auth
| Méthode | Route | Description | Auth |
|---------|-------|-------------|------|
| POST | /api/auth/login | Connexion | Non |
| GET | /api/auth/me | Profil connecté | Oui |
| POST | /api/auth/change-password | Changer mdp | Oui |

### Utilisateurs
| Méthode | Route | Description | Rôle requis |
|---------|-------|-------------|-------------|
| GET | /api/users | Liste vendeurs | Admin/Manager |
| POST | /api/users | Créer vendeur | Admin |
| PATCH | /api/users/:id/actif | Activer/désactiver | Admin |

### Clients
| Méthode | Route | Description |
|---------|-------|-------------|
| GET | /api/clients | Liste clients (filtrable) |
| GET | /api/clients/:id | Détail client |
| POST | /api/clients | Créer client |
| PUT | /api/clients/:id | Modifier client |
| DELETE | /api/clients/:id | Désactiver client |

### Visites
| Méthode | Route | Description |
|---------|-------|-------------|
| GET | /api/visites | Liste visites |
| GET | /api/visites/:id | Détail visite |
| POST | /api/visites | Planifier visite |
| POST | /api/visites/:id/checkin | Check-in GPS |
| POST | /api/visites/:id/checkout | Check-out + CR |

### Commandes
| Méthode | Route | Description |
|---------|-------|-------------|
| GET | /api/commandes | Liste commandes |
| GET | /api/commandes/:id | Détail commande |
| POST | /api/commandes | Créer commande |
| PATCH | /api/commandes/:id/statut | Changer statut |

### Produits & Stock
| Méthode | Route | Description |
|---------|-------|-------------|
| GET | /api/produits | Catalogue produits |
| POST | /api/produits | Créer produit |
| GET | /api/stock | État du stock |
| POST | /api/stock/entree | Entrée stock |

### Objectifs
| Méthode | Route | Description |
|---------|-------|-------------|
| GET | /api/objectifs | Objectifs (filtrables) |
| POST | /api/objectifs | Créer/modifier objectif |

### Dashboard
| Méthode | Route | Description |
|---------|-------|-------------|
| GET | /api/dashboard/stats | KPIs principaux |
| GET | /api/dashboard/ca-mensuel | CA 6 derniers mois |
| GET | /api/dashboard/top-vendeurs | Classement vendeurs |
| GET | /api/dashboard/activites | Activités récentes |

---

## 📋 Exemples d'appels API

### Créer une visite:
```json
POST /api/visites
{
  "clientId": 1,
  "typeVisite": "VENTE"
}
```

### Check-in avec GPS:
```json
POST /api/visites/1/checkin
{
  "latitude": 33.5731,
  "longitude": -7.5898
}
```

### Créer une commande:
```json
POST /api/commandes
{
  "clientId": 1,
  "visiteId": 1,
  "dateLivSouhaitee": "2025-01-30",
  "lignes": [
    { "produitId": 1, "quantite": 10, "prixUnitaireHT": 65, "tauxTVA": 20 },
    { "produitId": 2, "quantite": 5, "prixUnitaireHT": 45, "tauxTVA": 20 }
  ]
}
```

### Entrée stock:
```json
POST /api/stock/entree
{
  "produitId": 6,
  "quantite": 500,
  "motif": "Livraison BL-00234"
}
```

---

## 🗃️ Explorer la base de données (optionnel)
```bash
npx prisma studio
```
Ouvre une interface web pour voir/modifier les données: http://localhost:5555

---

## 🌐 Étape 5: Hébergement Cloud (quand l'app est prête)

### Railway.app (recommandé — gratuit pour commencer):
1. Créer un compte sur railway.app
2. "New Project" → "Deploy from GitHub"
3. Railway créé automatiquement une base PostgreSQL
4. Ajouter les variables d'environnement dans Railway
5. Votre API sera disponible sur: https://sfa-backend.up.railway.app

---

## 📁 Structure du Projet

```
sfa-backend/
├── prisma/
│   ├── schema.prisma      ← Structure base de données
│   └── seed.js            ← Données initiales
├── src/
│   ├── index.js           ← Serveur principal
│   ├── middleware/
│   │   └── auth.middleware.js   ← JWT vérification
│   ├── controllers/
│   │   ├── auth.controller.js
│   │   ├── client.controller.js
│   │   ├── visite.controller.js
│   │   ├── commande.controller.js
│   │   └── dashboard.controller.js
│   └── routes/
│       ├── auth.routes.js
│       ├── client.routes.js
│       ├── visite.routes.js
│       ├── commande.routes.js
│       ├── produit.routes.js
│       ├── stock.routes.js
│       ├── objectif.routes.js
│       ├── user.routes.js
│       └── dashboard.routes.js
├── .env.example           ← Template configuration
├── .env                   ← VOS variables (ne pas partager!)
└── package.json
```

---

## 🔜 Prochaines Étapes (Mois 3)

Après que le backend marche:
1. **React Native (Mobile)** — App vendeur
2. **React.js (Web)** — Dashboard admin

Chaque étape avec son propre guide et code complet!

---

## ❓ Problèmes fréquents

**"Cannot connect to database"**
→ Vérifier que PostgreSQL est démarré + mot de passe dans .env correct

**"JWT_SECRET is not defined"**
→ Vérifier que le fichier .env existe et est bien configuré

**"Module not found"**
→ Relancer `npm install`

**Port 3000 déjà utilisé**
→ Changer PORT=3001 dans .env
