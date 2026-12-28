---
name: "NotePilot V2 — Maquette Améliorée (UI/UX Pro Max)"
version: "2.0"
base_reference: "references/stitch_student_grade_tracker_design_system"
methodology: "ui-ux-pro-max (Variance 7/10 · Motion 5/10 · Density 7/10)"
target_stack: "React 19 + TypeScript + Tailwind CSS + PWA (Offline-First)"
---

# NotePilot V2 — Spécification de Maquette Améliorée (`ui-ux-pro-max`)

Ce document définit l'évolution **V2** de la maquette **NotePilot (Honeydew & Prussian)**. Il conserve l'âme chaleureuse, tactile et néo-brutaliste douce de la maquette V1 tout en appliquant les standards d'ergonomie, de lisibilité, de visualisation de données et d'accessibilité issus de l'audit `ui-ux-pro-max`.

---

## 1. Synthèse de l'audit V1 → Améliorations V2

| Dimension | Maquette V1 (`stitch_student_grade_tracker`) | Amélioration V2 (`ui-ux-pro-max`) | Impact UX / Accessibilité |
| :--- | :--- | :--- | :--- |
| **Typographie** | `Caveat` utilisée partout (titres, corps, tableaux, formulaires). | **Pairing *Handwritten Charm* + Data** : `Caveat` réservée aux titres/scores héro ; `Quicksand` (ou `Plus Jakarta Sans`) pour le corps/formulaires/tableaux ; `Fira Code` (`tabular-nums`) pour les chiffres de précision. | Lisibilité accrue sur mobile et dans les tableaux denses ; réduction de la fatigue oculaire. |
| **Contraste & Couleurs** | Rouge `#e63946` avec texte clair ou bordure fine ; pas de mode sombre. | Rouge sémantique ajusté (`#C92A37` sur fond plein avec `#F1FAEE` = ratio **≥ 5.1:1** WCAG AA) + **Mode Sombre (Prussian Night)** piloté par variables CSS sémantiques. | Conformité WCAG AA (`≥ 4.5:1`) garantie pour tous les badges (`À risque`, `Malus`) et lecture confortable de nuit. |
| **Icônes** | Ligatures texte `Material Symbols` dépendantes du réseau (risque d'affichage texte brut). | **100% SVG vectoriels inline** (style uniforme `stroke-width: 2px`, grille `24×24`, `aria-hidden="true"` si décoratif). | Rendu instantané hors-ligne, zéro défaut visuel, cohérence de trait parfaite. |
| **Graphiques** | Barres statiques et courbe linéaire simple sans interaction clavier. | **Bullet Charts** par UE (moyenne vs seuil 10/20 vs objectif) + info-bulles accessibles au **clavier (`focus`)** autant qu'au survol (`hover`) + résumé textuel alternatif. | Comparaison immédiate objectif/seuil et accessibilité totale au lecteur d'écran. |
| **Modales & Formulaires** | Validation uniquement au submit ; pas de gestion explicite du focus clavier. | **Focus trap** (`Tab`/`Shift+Tab`), fermeture `Échap`, retour du focus à l'ouvreur, validation inline `onBlur` + `aria-describedby` + résumé d'erreur en tête. | Navigation 100% fluide au clavier et prévention des erreurs de saisie. |
| **Cibles tactiles & Safe Areas** | Boutons d'action parfois compacts dans les tableaux. | Zones de toucher **≥ 44×44px** sur mobile, `env(safe-area-inset-bottom)` sur la barre de navigation, retour tactile stable sans *layout shift*. | Zéro clic accidentel sur smartphone (375px–430px). |

---

## 2. Design Dials & Architecture Globale

Calibration retenue pour un outil académique quotidien (usage étudiant mobile en amphi + bureau pour bilans/simulations) :

- **Variance (`7/10`)** : Néo-brutalisme doux et tactilité assumée (bordures nettes `2px`, ombres franches sans flou `3px 3px 0`, cartes asymétriques en grille Bento 12 colonnes).
- **Motion (`5/10`)** : Micro-interactions mécaniques rapides (`100ms ease-out` à l'enfoncement), entrée de surface propre (`200ms cubic-bezier(0.2, 0, 0, 1)`), respect strict de `@media (prefers-reduced-motion: reduce)`.
- **Density (`7/10`)** : Pattern **App Shell** (Sidebar `240px` + Topbar contextuelle + grille modulaire sur Desktop ; vue mono-colonne aérée + barre basse + FAB sur Mobile).

---

## 3. Design Tokens (Système Sémantique Light & Dark)

### 3.1 Palette de couleurs (Light — *Honeydew & Prussian* & Dark — *Prussian Night*)

```css
:root {
  /* Surfaces */
  --color-surface: #F1FAEE;           /* Honeydew - Fond canevas papier */
  --color-surface-elevated: #A8DADC;  /* Powder Blue - Cartes et zones actives */
  --color-surface-card: #FFFFFF;      /* Blanc pur pour tableaux & champs imbriqués */
  --color-surface-muted: #E3F2E6;     /* Honeydew assombri pour états survolés */

  /* Texte & Bordures */
  --color-primary: #1D3557;           /* Prussian Blue - Texte principal, bordures, CTA */
  --color-on-primary: #F1FAEE;        /* Texte sur fond Prussian */
  --color-secondary: #457B9D;         /* Celadon Blue - Progressions, courbes, icônes inactives */
  --color-on-secondary: #FBFEFA;
  --color-muted-text: #355070;        /* Contraste >= 7.2:1 sur Honeydew */
  --color-border: #1D3557;
  --color-border-subtle: #457B9D;

  /* Sémantique Académique (WCAG AA >= 4.5:1) */
  --color-success: #1D3557;           /* Validée / Atteint */
  --color-on-success: #F1FAEE;
  --color-warning: #B45309;           /* Rattrapage / Vigilance */
  --color-on-warning: #FFFFFF;
  --color-danger: #C92A37;            /* À risque / Note éliminatoire < 6 / Seuil */
  --color-on-danger: #F1FAEE;         /* Ratio contraste 5.15:1 */

  /* Focus & Ombres */
  --color-focus-ring: #1D3557;
  --shadow-hard: 3px 3px 0px #1D3557;
  --shadow-hard-sm: 2px 2px 0px #1D3557;
}

.dark {
  /* Dark Mode: Prussian Night */
  --color-surface: #0F1E33;
  --color-surface-elevated: #1D3557;
  --color-surface-card: #162944;
  --color-surface-muted: #244066;

  --color-primary: #A8DADC;
  --color-on-primary: #0F1E33;
  --color-secondary: #6FB3D2;
  --color-on-secondary: #0F1E33;
  --color-muted-text: #CBE8E9;
  --color-border: #A8DADC;
  --color-border-subtle: #457B9D;

  --color-success: #A8DADC;
  --color-on-success: #0F1E33;
  --color-warning: #F59E0B;
  --color-on-warning: #0F1E33;
  --color-danger: #FF5A65;
  --color-on-danger: #0F1E33;

  --color-focus-ring: #A8DADC;
  --shadow-hard: 3px 3px 0px #060D17;
  --shadow-hard-sm: 2px 2px 0px #060D17;
}
```

### 3.2 Typographie (*Handwritten Charm* + Lisibilité Académique)

```yaml
typography:
  fonts:
    display: '"Caveat", cursive'              # Titres principaux, moyenne héro, encouragements
    ui: '"Quicksand", "Plus Jakarta Sans", sans-serif'  # Corps, boutons, tableaux, libellés
    mono: '"Fira Code", monospace'            # Chiffres critiques si besoin (avec tabular-nums)

  scale:
    display-lg:      { font: display, size: "56px", weight: 700, lineHeight: "1.0", letterSpacing: "-0.02em" }
    display-mobile:  { font: display, size: "40px", weight: 700, lineHeight: "1.05" }
    headline-lg:     { font: display, size: "32px", weight: 700, lineHeight: "1.15" }
    headline-md:     { font: display, size: "26px", weight: 700, lineHeight: "1.2" }
    title-md:        { font: ui,      size: "17px", weight: 700, lineHeight: "1.35" }
    body-lg:         { font: ui,      size: "16px", weight: 500, lineHeight: "1.5" }
    body-md:         { font: ui,      size: "14px", weight: 500, lineHeight: "1.45" }
    label-sm:        { font: ui,      size: "12px", weight: 700, lineHeight: "1.2", letterSpacing: "0.06em", transform: "uppercase" }
```

> **Règle d'or typographique :** `Caveat` apporte la chaleur du cahier de notes sur les titres (`H1`, `H2`) et les grands scores (`12,45 / 20`). `Quicksand` garantit une lecture instantanée dans les tableaux d'évaluations, les badges de statut et les champs de formulaire.

### 3.3 Rythme d'espacement (Grille 4/8px) & Rayons

- **Spacing :** `4px` (`xs`), `8px` (`sm`), `16px` (`md`), `24px` (`lg`), `32px` (`xl`), `48px` (`section`).
- **Rayons :** `8px` (`sm` toggles/tags), `14px` (`md` cartes/inputs/modales), `9999px` (`full` pilules/onglets/avatars).
- **Bordures :** `2px solid var(--color-border)` sur toutes les cartes et champs ; `2px dashed var(--color-border)` réservé exclusivement aux éléments **simulés** ou **à venir**.
- **Anti-patterns proscrits :** Aucun flou (`backdrop-blur` interdit), aucune ombre douce diffuse, aucun dégradé.

---

## 4. Composants Standards & États Interactifs

### 4.1 Boutons & Retour Tactile
- **Bouton Primaire (`.nb-btn-primary`)** :
  - Fond `--color-primary`, texte `--color-on-primary`, bordure `2px solid var(--color-border)`, ombre `var(--shadow-hard)`.
  - `:hover` : légère élévation contrastée (sans décalage de mise en page).
  - `:active` : `transform: translate(3px, 3px); box-shadow: 0 0 0;` en `100ms ease-out`.
  - `:focus-visible` : `outline: 3px solid var(--color-focus-ring); outline-offset: 2px;`.
- **Bouton Secondaire (`.nb-btn-secondary`)** :
  - Fond `--color-surface`, texte `--color-primary`, bordure `2px solid var(--color-border)`, plat (pas d'ombre).
- **Cibles tactiles** : `min-height: 44px; min-width: 44px;` sur tous les éléments interactifs.

### 4.2 Badges & Pilules de Statut (Double Encodage Couleur + Icône + Texte)
1. **Validée / Atteint** : Fond plein `--color-success`, texte `--color-on-success`, icône `check` (14px SVG).
2. **À risque / Malus** : Fond plein `--color-danger`, texte `--color-on-danger`, icône `warning` ou `!` gras.
3. **Note éliminatoire (< 6/20)** : Fond plein `--color-danger`, bordure `2px dashed var(--color-on-danger)`, icône `alert-octagon`.
4. **Simulée / À venir** : Fond `--color-surface`, bordure `2px dashed var(--color-border)`, texte `--color-primary`.

### 4.3 Icônes SVG Vectorielles Unifiées
- Tous les icônes proviennent d'un composant unique `<Icon name="..." size={20} />` (SVG purs inline ou `@phosphor-icons/react` / `lucide-react` avec `strokeWidth={2}`).
- **Sémantique ARIA :**
  - Icône accompagnée d'un texte visible → `aria-hidden="true"`.
  - Bouton icône seul (ex. Retour, Fermer, Supprimer) → `aria-label="..."` explicite + infobulle `title`.

---

## 5. Spécification Écran par Écran (Desktop & Mobile)

### 5.1 Shell de Navigation (`AppShell`)

```text
+--------------------+--------------------------------------------------------------+
|  [Logo] NotePilot  |  Tableau de bord       [Semestre 1 v] [+ Ajouter note] [CL] |
+--------------------+--------------------------------------------------------------+
|  * Tableau de bord |                                                              |
|    Matières        |   CONTENU PRINCIPAL (max-w-6xl, grille 12 colonnes)         |
|    Simuler         |                                                              |
|    Objectifs       |                                                              |
|    Diagnostic      |                                                              |
|    Profil          |                                                              |
|                    |                                                              |
|  [Status: En ligne]|                                                              |
|  [Thème: Clair/Som]|                                                              |
+--------------------+--------------------------------------------------------------+
```

- **Desktop (≥ 768px)** :
  - Sidebar fixe `240px` (`nb-sidebar`), navigation par onglets pilules (`rounded-full`).
  - Topbar sticky (`nb-topbar`) contenant : titre de la page, sélecteur de semestre, indicateur de synchronisation hors-ligne discret (si hors-ligne ou actions en attente), CTA primaire `+ Ajouter une note`, bouton toggle Clair/Sombre rapide, et avatar `CL`.
- **Mobile (< 768px)** :
  - Header compact avec logo + titre + badge réseau si hors-ligne.
  - **Bottom Nav Bar** fixe respectant `pb-[env(safe-area-inset-bottom)]` avec 4 onglets principaux + accès Diagnostic/Profil, onglet actif en pilule pleine.
  - **FAB (`+`)** flottant (`56×56px`, `bottom: 84px`, `right: 24px`) avec ombre franche.

---

### 5.2 Tableau de bord (`Dashboard`)

**Objectif UX :** Répondre en moins de 2 secondes à la question *« Où j'en suis ce semestre et qu'est-ce qui est en danger ? »*

- **Zone Héro (Colonne gauche — 8/12 cols)** :
  - Eyebrow `TA MOYENNE` (`label-sm`).
  - Score géant en `Caveat` `display-lg` : **`12,45`** `/ 20` (`tabular-nums`).
  - Sous-titre statut : `5 UE sur 6 validées` + pilule pleine rouge `Malus d'assiduité : -0,3 pt` (si > 0) + mention discrète *« Estimation indicative »*.
- **Grille des UE (3 colonnes Desktop / 1 colonne Mobile)** :
  - Chaque carte UE affiche : Titre de l'UE, moyenne (`13,2`), badge plein (`Validée` ou `À risque`), et une **mini barre de progression (Bullet Bar)** indiquant le repère `10/20`.
  - Clic sur une carte → navigation directe vers cette UE dans l'onglet *Matières*.
- **Graphique « Moyennes par UE » (Accessible SVG)** :
  - Barres colorées `--color-secondary` (ou fond clair avec bordure rouge pointillée si `< 10`).
  - Ligne horizontale rouge pointillée à `10/20` étiquetée **`seuil`**.
  - Chaque barre est focusable au clavier (`tabIndex={0}`, `role="button"`) et affiche une info-bulle au focus/survol (`UE 3 : 9,5/20 — Manque 0,5 pt`).
- **Colonne droite (4/12 cols)** :
  1. **Carte d'encouragement** (fond plein `--color-primary`, texte clair) : message contextuel dynamique (ex. *"Tu gères ! Plus qu'une UE à valider pour boucler le semestre."*).
  2. **Widget « Tes objectifs »** : 3 barres de progression compactes avec lien `Voir tout`.
  3. **Graphique d'évolution « Suivi de ma moyenne »** : Courbe lissée `Sept. → Oct. → Nov.` avec ligne rouge pointillée `seuil semestre (12/20)` et badge delta (`+1,65 pt`).

---

### 5.3 Matières & Détail UE (`Matières`)

**Objectif UX :** Explorer les ECUE d'une UE et gérer les évaluations sans quitter le contexte.

- **Layout Desktop (Master-Detail 5/12 + 7/12)** :
  - **Panneau gauche** : Liste des 6 UE. L'UE sélectionnée prend le fond plein `--color-primary` ; les autres restent en `--color-surface-elevated`. Affiche titre, moyenne et chevron.
  - **Panneau droit** : En-tête de l'UE (`ECTS` + moyenne), puis cartes détaillées pour chaque matière (ECUE) avec :
    - Nom de la matière, volume horaire (`36 h`), crédits (`4 ECTS`), moyenne actuelle.
    - Bouton `+ Évaluation` pré-ciblant directement cette matière.
    - **Tableau des évaluations** (bordures nettes, lignes pleines pour notes réelles, lignes en pointillés pour notes simulées ou à venir) avec actions `Modifier` et `Supprimer` (cibles `40×40px` min, confirmation douce pour suppression).
- **Layout Mobile** :
  - Liste en accordéon fluide : taper sur une UE déplie ses matières et boutons d'ajout sur place.

---

### 5.4 Simulateur & Solveur (`Simuler`)

**Objectif UX :** Tester des scénarios *« Et si j'ai 15 au final ? »* sans polluer les notes réelles.

- **Panneau Simulateur (7/12 cols)** :
  - Sélecteur de matière (`<select>` bordure 2px).
  - **Chips « Notes réelles »** (fond Powder Blue, bordure pleine).
  - **Chips « Notes simulées »** (fond Honeydew, bordure pointillée, tag `simulée` + bouton `×` accessible `aria-label="Supprimer la note simulée 14,0"`).
  - Formulaire rapide d'ajout de note test (saisie intuitive note + coeff avec validation inline).
  - **Carte résultat « Ta moyenne prévue »** (fond plein `--color-primary`) : grande moyenne prévisionnelle + delta (`+2,44 pts · Tu passes au-dessus de 10 !`).
- **Panneau Solveur « Quelle note me faut-il ? » (5/12 cols)** :
  - Contrôles interactifs (curseur `Moyenne visée` de `8` à `18` + sélecteur `Coeff. du prochain contrôle`).
  - Affichage en grand format (`12,25 / 20`) + badge sémantique (`Atteignable` / `Ambitieux` / `Hors de portée > 20`).

---

### 5.5 Objectifs (`Objectifs`)

**Objectif UX :** Suivre et ajuster ses cibles personnelles matière par matière.

- Grille 3 colonnes (Desktop) / 1 colonne (Mobile).
- Chaque carte affiche : Nom de l'ECUE, cible (`Objectif : 14 / 20`), badge plein `Atteint` ou pourcentage `63 %`, barre de progression (`nb-bar-track`), moyenne actuelle et écart (`+0,5 pt` ou `Plus que 5,5 pts !`).
- Édition en ligne accessible via bouton dédié `Modifier l'objectif` (avec validation `0–20` et annulation via `Échap`).

---

### 5.6 Diagnostic (`Diagnostic`)

**Objectif UX :** Identifier immédiatement les risques réglementaires (note `< 6/20`, UE `< 10/20`, malus d'assiduité) et les leviers rapides.

- **Bannière « En bref »** (fond `--color-primary`) résumant la situation globale du semestre.
- **Grille Bento 2×2** :
  1. **Matières à renforcer** : Liste des ECUE `< 12/20` avec calcul automatique de la note requise pour repasser au-dessus de `10`.
  2. **UE à risque / Invalidées** : Alertes précises (ex. *« Note éliminatoire < 6/20 en Algèbre »* ou *« UE à 9,5/20 — Plus que 0,5 pt »*).
  3. **Objectifs prioritaires** : Progression vers les cibles critiques.
  4. **Améliorations & Points forts** : Matières dépassant les objectifs avec badges positifs (`+0,6 pt`).

---

### 5.7 Profil & Paramètres (`Profil`)

- **Carte Identité** : Avatar initiales (`CL`), nom complet, filière/classe, bouton `Déconnexion`.
- **Carte Informations personnelles** : Formulaire avec validation `onBlur`, labels associés et sauvegarde locale/API.
- **Carte Apparence & Synchronisation** :
  - Sélecteur de thème : `Clair (Honeydew)` / `Sombre (Prussian Night)`.
  - État de la base locale `IndexedDB`, nombre d'actions en attente, bouton `Synchroniser maintenant`.

---

### 5.8 Modales (`Ajouter une note` & `Connexion`)

1. **Modale `Ajoute ta note`** (Bottom sheet sur Mobile, modale centrée sur Desktop) :
   - **Switch binaire accessible (`role="radiogroup"`)** : `À venir` | `Notée`.
   - Si `À venir` : masque le champ note et crée une épreuve planifiée (date + coeff).
   - Case à cocher claire : `Marquer comme simulation (n'affecte pas la moyenne officielle)`.
   - Piégeage de focus (`Tab`), fermeture `Échap`, et validation inline (`0 <= note <= maxGrade`, `coeff > 0`).
2. **Écran `Connexion / Inscription`** :
   - Compatible gestionnaires de mots de passe (`autocomplete="email"`, `autocomplete="current-password"`), bouton afficher/masquer mot de passe avec `aria-pressed`, bouton `Compte démo rapide`, et option `Continuer hors-ligne (stockage local)`.

---

## 6. Checklist Pré-Livraison (`ui-ux-pro-max`)

Avant de valider toute implémentation de la V2, vérifier impérativement :

- [ ] **Icônes :** Aucun emoji utilisé comme icône structurelle ; uniquement des SVG vectoriels uniformes (`stroke-width: 2px`).
- [ ] **Contrastes :** Ratio `>= 4.5:1` vérifié sur tous les textes normaux (y compris badges rouges `#C92A37` + `#F1FAEE` et textes secondaires) en mode **Clair** et **Sombre**.
- [ ] **Clavier & Focus :** Toutes les cartes cliquables sont de vrais `<button>` ou `<a>` (pas de `<div>` cliquable sans rôle) ; anneau de focus visible (`focus-visible:ring-2`) jamais masqué par un header/footer sticky.
- [ ] **Modales :** Focus déplacé à l'ouverture, piégé pendant l'ouverture, fermé par `Échap`, restitué au bouton déclencheur à la fermeture.
- [ ] **Formulaires :** Validation `onBlur`, messages d'erreur liés via `aria-describedby`, et résumé d'erreurs focusable si plusieurs champs sont invalides.
- [ ] **Mouvement :** `@media (prefers-reduced-motion: reduce)` désactive les transitions et animations d'entrée ; les états actifs (`:active`) ne provoquent aucun *layout shift*.
- [ ] **Responsive & Safe Areas :** Testé en `375px` (iPhone SE), `390px`, `768px`, `1024px`, `1440px` ; contenu défilant jamais masqué par la barre de navigation fixe.
- [ ] **Data Viz :** Les graphiques SVG incluent des attributs `role="img"`, `aria-label` descriptifs, des repères textuels sur les seuils (`10/20`, `12/20`) et ne reposent jamais uniquement sur la couleur.
