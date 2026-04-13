# 🏛️ Architecture Globale de Structura

> *"Un système complexe qui fonctionne a invariablement évolué à partir d'un système simple qui fonctionnait."* - Loi de Gall

Ce document cartographie l'organisation technique et visuelle de **Structura**. Le système est pensé autour d'un Dashboard centralisant les KPIs, d'un QG transverse pour la discipline, et de 6 pôles de vie ultra-spécialisés.

---

## 🏰 1. Le Hub Transverse (Dashboard & QG)
Ce sont les espaces globaux qui chapeautent l'application.

- **Le Dashboard Central :** Affiche la synthèse des 6 pôles en temps réel (Poids, Séances, Cibles Carrière, Liquidités, Achats, Humeur).
- **Le Registre Web (Signets) :** Accessible en permanence via l'icône "marque-page" dans la barre de navigation supérieure. C'est le portail d'accès rapide aux outils externes (Anytype, ChatGPT, Coursera, etc.).
- **Le QG de Performance (Objectifs & Systèmes) :** Le moteur de la discipline quotidienne.
  - *Alignement :* Score du jour et Consistance Mensuelle (Heatmap).
  - *Routines :* Matin, Systèmes (actions récurrentes), Soir.
  - *Garde-fous :* La Zone Rouge (Not-To-Do List).
  - *Décharge :* Vider la RAM Mentale (idées, frustrations).

---

## ⚙️ 2. Les 6 Pôles de Vie (L'Intérieur des Pages)

### 🔴 1. Santé & Physique
*L'optimisation du véhicule physique.*
- **Entraînement :** Focus du jour, Endurance & Course, Vision & Stratégie (Macro-cycle, Répartition). Bouton vers l'Agenda d'exécution.
- **Métabolisme :** Jauges quotidiennes de Kcal, Protéines et Hydratation.
- **Journal :** Notes spécifiques à la santé et récupération.

### 🟢 2. Pôle Finance
*Dashboard Bento séparant gestion court terme et vision long terme.*
- **Vue Macro :** Patrimoine Net Total (Cash vs Investi) et Sorties Fixes mensuelles.
- **Gestion Cash :** Liquidités disponibles, Flux du mois, Budget, Opérations (Comptes pro/perso).
- **Portefeuille Actifs :** Valorisation en temps réel et répartition (Bourse/PEA, Cryptomonnaies).
- **Engagements :** Provisions (Charges Sociales type URSSAF/CFE) et Coûts Fixes détaillés.

### 🟠 3. Logistique & Foyer
*La gestion asynchrone du quotidien.*
- **Inventaire & Courses :** Liste d'achats filtrable par zones (Cuisine, Maison, Tech, SDB) avec gestion des stocks.
- **Entretien :** Liste des tâches de maintenance (ex: Révision Chaudière) avec alertes de retards et échéances.
- **Administratif :** Suivi de la paperasse et des démarches.

### 🟣 4. Réseau (Le Clan)
*Le CRM personnel et professionnel.*
- **Fiches Contacts :** Segmentation par "Clan" (Famille/Amis) ou "Affaires".
- **Santé de la relation :** Jauge en pourcentage mesurant le délai depuis la dernière interaction par rapport à l'objectif fixé.

### 🔵 5. Carrière
*Le pipeline de création de valeur.*
- *(D'après le Dashboard) :* Suivi des cibles (Prospects), des dossiers actifs, et du volume financier généré.

### 🧠 6. Mental OS
*Le système d'exploitation cognitif avec sa propre sous-navigation latérale.*
- **Menu Latéral :** Le Jardin, La Matrice, Journal Intime, Dojo (Révision), Laboratoire.
- **Outils d'état d'esprit :** Sélection du niveau d'énergie, lecteur de Fréquences (bruit blanc, café, pluie) pour le focus.
- **La Matrice :** Base de connaissances (Livres & Ressources, Suivi de formation).
- **Boîte à pensées :** Déchargement cognitif rapide.

---

## 💾 3. Le Flux de Données (Data Flow)
Le système repose sur un triptyque fluide :
1. **Saisie Rapide :** Des boutons accessibles (ex: "+ Interaction" dans le Réseau, ou les cases à cocher du QG).
2. **Stockage Local :** Sauvegarde immédiate dans le navigateur (`LocalStorage`).
3. **Mise à jour en direct :** Les jauges du Dashboard et des pôles se remplissent instantanément à chaque action.

---
**Navigation :** ⬅️ Précédent : [[Philosophie Structura]] | 🏠 Retour à l'[[Index]] | ➡️ Prochaine étape : [[Stack et Déploiement]]
**Tags :** #MasterBrain #Architecture #Structura #Design