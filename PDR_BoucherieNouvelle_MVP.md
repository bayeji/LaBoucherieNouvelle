# PDR — Application Mobile · Boucherie Nouvelle
**Product Definition Requirements — MVP v1.0**
*Préparé pour Antigravity · Juin 2026*

---

## 1. Contexte & Objectifs

### 1.1 Présentation de la boucherie

**Boucherie Nouvelle** est une boucherie établie à Dakar (Point E — Allées Seydou Nourou Tall × Rue de Louga, en face du CityDia). Ouverte depuis plus de 10 ans, elle opère du mardi au dimanche avec une clientèle fidèle et un ancrage fort dans son quartier.

**Contacts actuels :**
- Téléphone fixe : 33 825 40 45
- WhatsApp / Mobile : +221 78 536 48 83
- Email : laboucherienouvelle@gmail.com
- Instagram : [@laboucherienouvelle](https://www.instagram.com/laboucherienouvelle)
- Facebook : [@laboucherienouvelle](https://www.facebook.com/laboucherienouvelle)

**Horaires :**
| Jour | Matin | Après-midi |
|------|-------|------------|
| Mardi → Vendredi | 08h30 – 13h00 | 17h00 – 20h00 |
| Samedi | 08h30 – 20h00 | — |
| Dimanche | 09h00 – 13h00 | — |
| Lundi | *Fermé* | — |

### 1.2 Situation actuelle

Le processus commercial repose aujourd'hui sur trois canaux informels :

1. **Appel téléphonique** — le client commande par téléphone, puis vient récupérer.
2. **WhatsApp** — le client envoie sa commande par message, puis vient récupérer.
3. **Présentation spontanée** — le client se rend directement en boutique.

Cette organisation fonctionne, mais elle génère des **angles morts importants** :

- Aucune traçabilité des commandes et des clients.
- Pas de visibilité sur les comportements d'achat (fréquence, panier moyen, produits préférés).
- Communication clients uniquement réactive, jamais proactive.
- Difficulté à informer les clients de disponibilités ou promotions en temps réel.
- Perte de commandes potentielles faute d'outil de suivi.

### 1.3 Vision produit

> Offrir à la Boucherie Nouvelle une application mobile simple et agréable qui améliore l'expérience client, digitalise les commandes et donne à l'équipe la connaissance nécessaire pour mieux servir et mieux communiquer.

---

## 2. Périmètre du MVP

Le MVP doit être **volontairement simple** : l'objectif n°1 est que le client ait envie d'ouvrir l'application. Chaque fonctionnalité doit apporter une valeur immédiate et perceptible.

### Ce qui est dans le MVP

- Catalogue produits avec disponibilité en temps réel
- Commande en ligne (click & collect)
- Paiement mobile intégré (Wave / Orange Money) ou paiement à la remise
- Espace client (compte optionnel)
- Notifications push (disponibilités, promos, informations)
- Dashboard administrateur avec métriques clients
- Interface Boucherie (gestion des commandes et du catalogue)

### Ce qui est hors MVP (backlog)

- Programme de fidélité formalisé (carte, points, paliers) — *envisagé à 6 mois*
- Livraison à domicile
- Abonnements / commandes récurrentes
- Intégration comptabilité
- Application web (version browser)

---

## 3. Profils utilisateurs

### 3.1 Administrateur (`ADMIN`)

Propriétaire ou gérant de la boucherie. Accès total à la plateforme.

**Besoins :**
- Visualiser les métriques de vente et de comportement client
- Adapter les gestes commerciaux en fonction des données (sans engagement public)
- Gérer le catalogue, les prix et la disponibilité des produits
- Pousser des notifications ou annonces vers les clients
- Gérer les comptes utilisateurs
- Paramétrer l'application (horaires, contacts, etc.)

### 3.2 Boucherie — Personnel (`STAFF`)

Équipe en boutique, préparateurs de commandes.

**Besoins :**
- Voir les commandes entrantes en temps réel
- Changer le statut d'une commande (reçue → en préparation → prête → remise)
- Mettre à jour la disponibilité des produits
- Contacter un client si nécessaire

### 3.3 Client avec compte (`CLIENT_REGISTERED`)

Client ayant créé un compte dans l'application.

**Besoins :**
- Commander facilement et rapidement
- Savoir quand sa commande est prête
- Connaître les disponibilités et les promos en temps réel
- Consulter son historique de commandes
- Choisir son mode de paiement (Wave, Orange Money, cash)

### 3.4 Client sans compte (`CLIENT_GUEST`)

Visiteur utilisant l'application sans créer de compte.

**Besoins :**
- Consulter le catalogue et les disponibilités
- Passer une commande (en fournissant nom + téléphone)
- Recevoir une confirmation par SMS ou WhatsApp
- Bénéficier des notifications s'il accepte les push

> **Remarque design :** La création de compte ne doit jamais être imposée. Elle doit se proposer naturellement après une bonne expérience (ex. : "Sauvegarder ma commande pour la prochaine fois").

---

## 4. Fonctionnalités détaillées

### 4.1 Catalogue produits

| # | Fonctionnalité | Profil |
|---|---------------|--------|
| F-01 | Affichage du catalogue par catégorie (bœuf, agneau, volaille, abats, etc.) | Tous |
| F-02 | Fiche produit : photo, description, prix au kg / à l'unité | Tous |
| F-03 | Indicateur de disponibilité en temps réel (disponible / épuisé / stock limité) | Tous |
| F-04 | Badge "Promotion" sur les produits concernés | Tous |
| F-05 | Mise à jour de la disponibilité et des prix | STAFF / ADMIN |
> **Source catalogue initial :** Les produits et visuels existants sont disponibles sur les réseaux sociaux de la boucherie :
> - Instagram : [@laboucherienouvelle](https://www.instagram.com/laboucherienouvelle)
> - Facebook : [@laboucherienouvelle](https://www.facebook.com/laboucherienouvelle)
>
> Antigravity devra extraire les produits, descriptions et photos depuis ces sources pour alimenter le catalogue initial de l'application.

### 4.2 Commande (Click & Collect)

| # | Fonctionnalité | Profil |
|---|---------------|--------|
| F-07 | Ajout au panier avec sélection de quantité (kg ou unité) | CLIENT_* |
| F-08 | Récapitulatif de commande avant validation | CLIENT_* |
| F-09 | Saisie nom + numéro de téléphone pour commande sans compte | CLIENT_GUEST |
| F-10 | Choix du créneau de retrait (selon horaires d'ouverture) | CLIENT_* |
| F-11 | Confirmation de commande par notification push / SMS / WhatsApp | CLIENT_* |
| F-12 | Suivi de statut de commande en temps réel | CLIENT_* |
| F-13 | Vue liste des commandes entrantes (temps réel) | STAFF / ADMIN |
| F-14 | Changement de statut commande | STAFF / ADMIN |
| F-15 | Alerte commande prête au client | Automatique |

**Statuts de commande :**
`Reçue` → `En préparation` → `Prête` → `Remise au client`

### 4.3 Paiement

| # | Fonctionnalité | Profil |
|---|---------------|--------|
| F-16 | Paiement via Wave (intégration API Wave Sénégal) | CLIENT_* |
| F-17 | Paiement via Orange Money | CLIENT_* |
| F-18 | Option "Paiement en espèces à la remise" | CLIENT_* |
| F-19 | Confirmation de paiement automatique et reçu numérique | CLIENT_* |
| F-20 | Vue des paiements reçus | STAFF / ADMIN |

**Répartition cible des paiements (référence) :**

| Mode | Part estimée |
|------|-------------|
| Wave / Orange Money | ~55 % |
| Espèces | ~43 % |
| Virement bancaire | ~2 % |

> **Note :** Le virement bancaire ne sera pas intégré dans le MVP en raison de sa faible fréquence.

### 4.4 Notifications & Communication

| # | Fonctionnalité | Profil |
|---|---------------|--------|
| F-21 | Notification push : disponibilité d'un produit | CLIENT_REGISTERED |
| F-22 | Notification push : nouvelle promotion | CLIENT_REGISTERED |
| F-23 | Notification push : commande prête | CLIENT_REGISTERED |
| F-24 | Alerte SMS / WhatsApp pour clients sans compte | CLIENT_GUEST |
| F-25 | Envoi de messages ciblés ou groupés depuis le dashboard | ADMIN |
| F-26 | Gestion des préférences de notification (opt-in/opt-out) | CLIENT_REGISTERED |

> Les notifications sont un levier clé. Exemples de messages à forte valeur perçue :
> - *"🥩 Filet de bœuf disponible ce matin — quantité limitée !"*
> - *"🎉 Agneau en promotion ce samedi dès 08h30"*

### 4.5 Espace Client

| # | Fonctionnalité | Profil |
|---|---------------|--------|
| F-27 | Inscription : nom, prénom, téléphone (+ email optionnel) | CLIENT_REGISTERED |
| F-28 | Connexion par OTP SMS (sans mot de passe complexe) | CLIENT_REGISTERED |
| F-29 | Historique de commandes | CLIENT_REGISTERED |
| F-30 | Adresse de retrait pré-remplie (Point E) | CLIENT_REGISTERED |
| F-31 | Gestion du profil | CLIENT_REGISTERED |

> **Choix UX :** Authentification par OTP SMS — pas de mot de passe à retenir. Simple, adapté au contexte mobile sénégalais.

### 4.6 Dashboard Administrateur

| # | Fonctionnalité | Profil |
|---|---------------|--------|
| F-32 | Vue synthétique : commandes du jour, CA du jour | ADMIN |
| F-33 | Métriques clients : nombre de clients actifs, nouveaux clients | ADMIN |
| F-34 | Analyse comportementale : fréquence d'achat, panier moyen par client | ADMIN |
| F-35 | Top produits vendus | ADMIN |
| F-36 | Répartition des modes de paiement | ADMIN |
| F-37 | Historique des commandes avec filtres | ADMIN |
| F-38 | Gestion des comptes STAFF | ADMIN |

> Les métriques permettront à l'administrateur d'identifier discrètement ses meilleurs clients et d'adapter ses actions commerciales (geste, priorité, offre) **sans engagement public de programme de fidélité**.

---

## 5. Expérience utilisateur (UX)

### 5.1 Principes directeurs

- **Simplicité avant tout** : 3 actions maximum pour passer une commande.
- **Confiance immédiate** : photos appétissantes, prix clairs, disponibilité en temps réel.
- **Fluidité mobile** : conçu pour un usage sur smartphone en situation de mobilité.
- **Inclusif** : fonctionnel sans compte, sans forcer l'inscription.
**Identité visuelle :**
- Logo fourni (fonds de couteaux croisés + typographie "BOUCHERIE Nouvelle")
- Palette : rouge sang `#8B1A1A`, brun/noir `#2B1007`, blanc `#FFFFFF`
- Style : robuste, artisanal, fort — typographie display pour "BOUCHERIE", script pour "Nouvelle"
- Sources photos produits : Instagram & Facebook @laboucherienouvelle

### 5.2 Parcours client principal (avec compte)

```
Ouverture app → Catalogue → Sélection produit(s) → Panier
→ Choix créneau → Paiement (Wave/OM/cash) → Confirmation
→ Notification "Commande prête" → Retrait en boutique
```

### 5.3 Parcours client invité

```
Ouverture app → Catalogue → Sélection produit(s) → Panier
→ Saisie nom + téléphone → Choix créneau → Choix paiement
→ Confirmation SMS/WhatsApp → Retrait en boutique
→ [Proposition douce de créer un compte]
```

### 5.4 Parcours Boucherie (STAFF)

```
Connexion → Vue commandes du jour → Commande entrante [notification]
→ Mise en préparation → Commande prête → Notification client → Remise
```

---

## 6. Architecture technique (orientations)

| Composant | Recommandation |
|-----------|---------------|
| Application mobile | React Native (iOS + Android depuis une base unique) |
| Backend | Node.js / API REST ou GraphQL |
| Base de données | PostgreSQL |
| Notifications push | Firebase Cloud Messaging (FCM) |
| SMS / WhatsApp | Twilio ou API WhatsApp Business |
| Paiement Wave | Intégration API Wave Sénégal |
| Paiement Orange Money | Intégration API Orange Money Sénégal |
| Hébergement | Cloud (AWS, GCP ou équivalent) |
| Authentification | OTP SMS (via Twilio ou AWS SNS) |

> **Numéro WhatsApp Business :** +221 78 536 48 83. Ce numéro est distinct du fixe 33 825 40 45 et sera utilisé pour les notifications automatiques et la communication client.

> **Langue de l'application :** Français uniquement (MVP).

---

## 7. Données & Confidentialité

- Les données clients (nom, téléphone) sont collectées avec consentement explicite.
- Respect de la réglementation locale (CDP Sénégal — Commission de Protection des Données Personnelles).
- Les données comportementales (historique, fréquence) sont réservées à l'usage interne de l'ADMIN.
- Aucune donnée client n'est partagée avec des tiers.

---

## 8. Métriques de succès du MVP

| Indicateur | Cible à 3 mois |
|-----------|----------------|
| Nombre de téléchargements de l'app | > 200 |
| Taux de commandes passées via app | > 30 % des commandes totales |
| Taux de création de compte | > 50 % des utilisateurs actifs |
| Taux d'opt-in notifications | > 60 % |
| Note moyenne app store | ≥ 4 / 5 |
| Taux d'abandon de panier | < 20 % |

---

## 9. Roadmap

### Phase 1 — MVP (M0 → M3)
- Catalogue produits + disponibilité
- Commande click & collect
- Paiement Wave / Orange Money / cash
- Espace client (inscription OTP, historique)
- Notifications push
- Interface STAFF (gestion commandes)
- Dashboard ADMIN (métriques essentielles)

### Phase 2 — Consolidation (M3 → M6)
- Affinage UX selon retours utilisateurs
- Enrichissement du catalogue (photos, descriptions)
- Métriques avancées (segmentation comportementale)
- Intégration WhatsApp Business (numéro mobile communiqué)
- Gestes commerciaux ciblés depuis le dashboard

### Phase 3 — Évolution (M6+)
- Évaluation d'un programme de fidélité formalisé
- Livraison à domicile (selon faisabilité)
- Version web
- Abonnements / commandes récurrentes

---

## 10. Points ouverts & Actions à confirmer

| # | Point ouvert | Responsable | Statut |
|---|-------------|-------------|--------|
| A-01 | ~~Communiquer le numéro WhatsApp mobile à Antigravity~~ | Boucherie Nouvelle | ✅ +221 78 536 48 83 |
| A-02 | Valider la liste des catégories et produits du catalogue initial (depuis Instagram/Facebook) | Antigravity | 🔄 En cours |
| A-03 | ~~Fournir les assets visuels (logo haute résolution, photos produits)~~ | Boucherie Nouvelle | ✅ Logo fourni / Photos sur réseaux sociaux |
| A-04 | Confirmer les tarifs et disponibilité des API Wave & Orange Money | Antigravity | ⏳ À faire |
| A-05 | Valider le choix de la plateforme d'envoi SMS (Twilio, etc.) | Antigravity | ⏳ À faire |
| A-06 | Confirmer les accès et environnement de développement | Antigravity | ⏳ À faire |
| A-07 | Décider du mode de gestion du catalogue initial (import réseaux sociaux ou saisie manuelle) | Boucherie Nouvelle + Antigravity | ⏳ À faire |

---

## 11. Glossaire

| Terme | Définition |
|-------|-----------|
| MVP | Minimum Viable Product — version minimale fonctionnelle livrée en priorité |
| Click & Collect | Commande en ligne, retrait en boutique |
| OTP | One-Time Password — code de connexion unique reçu par SMS |
| PDR | Product Definition Requirements — document de cadrage produit |
| ADMIN | Profil administrateur (propriétaire/gérant) |
| STAFF | Profil personnel de la boucherie |
| CLIENT_REGISTERED | Client ayant créé un compte dans l'application |
| CLIENT_GUEST | Client utilisant l'application sans compte |
| FCM | Firebase Cloud Messaging — service de notifications push |

---

*Document préparé en juin 2026 — Version 1.1 (mise à jour : logo, numéro WhatsApp, catalogue réseaux sociaux, langue)*
*À réviser et valider conjointement par la Boucherie Nouvelle et Antigravity avant démarrage du développement.*
