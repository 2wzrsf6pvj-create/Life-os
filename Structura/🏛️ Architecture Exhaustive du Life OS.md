# 🏛️ Architecture Exhaustive du Life OS / CRM
**Tags:** #react #architecture #frontend #spa #documentation

---

```mermaid
graph LR
    classDef pink fill:#f472b6,stroke:#db2777,stroke-width:2px,color:#000,font-weight:bold
    classDef blue fill:#38bdf8,stroke:#0284c7,stroke-width:2px,color:#000,font-weight:bold
    classDef green fill:#4ade80,stroke:#16a34a,stroke-width:2px,color:#000,font-weight:bold

    App[App + Contextes]:::pink
    
    T[Temps - Agenda et Capital24h]:::blue
    C[Carrière - Career CRM]:::blue
    F[Finance - Charges et Patrimoine]:::blue
    S[Santé - Health et Protocol]:::blue
    M[Mental - Garden, Dojo et Lab]:::blue
    R[Réseau - Network CRM]:::blue
    D[Discipline - Habits et Goals]:::blue
    O[Outils - Skills, Software et Tools]:::blue
    L[Logistique - Inventory et Maintenance]:::blue
    P[Paramètres - Profile et Workspace]:::blue

    DB[(LocalStorage via Hooks)]:::green

    App --> T & C & F & S & M & R & D & O & L & P
    T & C & F & S & M & R & D & O & L & P --> DB
```

## 📂 Cartographie Exhaustive du Code (`/src`)

### 1. 🚀 Racine (Points d'entrée)

- `main.jsx` : Initialisation de React.
    
- `App.jsx` : Routeur principal et Context Providers.
    
- `index.css` : Entrée Tailwind CSS et variables globales.
    
- `App.css` : Styles spécifiques additionnels.
    

### 2. 🧠 Contextes (`/context`)

- `AppContext.jsx` : Thème, Profil, configuration globale et Notifications.
    
- `TimerContext.jsx` : Chronomètre Deep Work (isolé pour les performances).
    

### 3. ⚙️ Moteurs Logiques (`/hooks`)

_Ces fichiers gèrent la data, les calculs et le LocalStorage._

- `useAgendaEngine.js`
    
- `useCountUp.js` _(UI Hook)_
    
- `useDisciplineEngine.js`
    
- `useFinanceEngine.js`
    
- `useHealthData.js` _(À renommer idéalement en useHealthEngine)_
    
- `useLogistics.js` _(À renommer idéalement en useLogisticsEngine)_
    
- `useMentalEngine.js`
    
- `useNetworkEngine.js`
    
- `useSettings.js`
    
- `useSkillsEngine.js`
    
- `useSoftwareEngine.js`
    
- `useToolsEngine.js`
    

### 4. 🗂️ Données & Configurations (`/config`, `/data`, `/utils`)

- **`/config`** : `crmConfigs.js`, `onboardingData.js`, `skillCatalog.js`, `softwareConfig.jsx`
    
- **`/data`** : `assetsList.js`
    
- **`/utils`** : `capitalHelpers.js`, `emojiDB.js`, `helpers.js`, `networkUtils.js`
    
- **`/assets`** : `react.svg`
    

### 5. 🖥️ Pages Principales (`/pages`)

_Assemblent les composants en fonction des routes de `App.jsx`._

- `Agenda.jsx`, `Capital24h.jsx`, `Career.jsx`, `Dashboard.jsx`, `DisciplinePage.jsx`, `Finance.jsx`, `Health.jsx`, `Landing.jsx`, `Login.jsx`, `Logistics.jsx`, `Mental.jsx`, `Network.jsx`, `Onboarding.jsx`, `Pricing.jsx`, `Settings.jsx`, `Signup.jsx`, `Skills.jsx`, `Software.jsx`, `Tools.jsx`
    

### 6. 🧱 Composants Métiers (`/components`)

_Isolés par domaine (Feature-Driven Design)._

- **`/capital24h`** : `BlockEditorModal.jsx`, `CapitalHistory.jsx`, `DailyReview.jsx`, `SleepDashboard.jsx`, `TimeProgressBar.jsx`, `WeeklyPlanner.jsx`
    
- **`/career` (CRM)** : `DealCard.jsx`, `DealModal.jsx`, `KanbanColumn.jsx`
    
- **`/dashboard`** : `Fab.jsx`, `Header.jsx`, `PerformancePill.jsx`, `SortableGrid.jsx`
    
    - ↳ `/cards` : `CareerCard.jsx`, `FinanceCard.jsx`, `HealthCard.jsx`, `index.js`, `LogisticsCard.jsx`, `MentalCard.jsx`, `NetworkCard.jsx`
        
- **`/discipline`** : `GoalsCard.jsx`, `HabitGrid.jsx`, `ReflectionCard.jsx`, `ScoreCard.jsx`
    
- **`/finance`** : `Charges.jsx`, `Liquidites.jsx`, `Patrimoine.jsx`
    
- **`/health`** : `ExerciseRegistry.jsx`, `FocusCard.jsx`, `HealthCharts.jsx`, `HealthHeader.jsx`, `Journal.jsx`, `Protocol.jsx`, `Supplements.jsx`, `WeekWidget.jsx`
    
    - ↳ `/agenda` : `MonthlyCalendar.jsx`, `SessionActive.jsx`, `SessionPreview.jsx`, `SessionRecap.jsx`
        
    - ↳ `/metabolism` : `MealsManager.jsx`, `Metabolisme.jsx`
        
    - ↳ `/protocol` : `DayDetail.jsx`, `protocolUtils.js`, `StrategyPanel.jsx`
        
- **`/logistics`** : `AddModal.jsx`, `Admin.jsx`, `Inventory.jsx`, `Maintenance.jsx`
    
- **`/mental`** : `BooksTab.jsx`, `ConfirmModal.jsx`, `Dojo.jsx`, `Journal.jsx`, `Lab.jsx`, `Library.jsx`, `MentalDashboard.jsx`, `SidebarWidgets.jsx`, `TrainingsTab.jsx`
    
    - ↳ `/garden` : `Garden.jsx`, `GardenEditor.jsx`, `GardenGraph.jsx`, `GardenGrid.jsx`, `gardenUtils.jsx`
        
- **`/network`** : `AddContactModal.jsx`, `ContactCard.jsx`, `ContactDetailModal.jsx`, `LogInteractionModal.jsx`, `NetworkHeader.jsx`, `NetworkToolbar.jsx`
    
- **`/settings`** : `ProfileTab.jsx`, `WorkspaceTab.jsx`
    
- **`/skills`** : `CatalogModal.jsx`, `ReorderButtons.jsx`, `ResourcesList.jsx`, `RoadmapView.jsx`, `SkillCard.jsx`
    
- **`/software`** : `AppCard.jsx`, `AppFormModal.jsx`
    
- **`/tools`** : `AppCard.jsx`, `AppForm.jsx`, `AppStack.jsx`, `ToolCard.jsx`, `ToolForm.jsx`, `ToolToolbar.jsx`
    
- **`/ui` (Design System Global)** : `Card.jsx`, `ConfirmModal.jsx`, `KpiRing.jsx`, `NotificationToast.jsx`, `TaskItem.jsx`
    
- **Racine Components** : `Logo.tsx` _(Note technique : mériterait d'être déplacé dans `/ui`)_