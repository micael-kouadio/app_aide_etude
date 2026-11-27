# CAHIER DES SPÉCIFICATIONS LOGICIELLES (SRS)
## Application de suivi et de pilotage de la progression scolaire

| Information | Valeur |
|---|---|
| Version | 1.0 |
| Statut | Spécifications fonctionnelles initiales |
| Année académique de référence | 2026-2027 |
| Établissement | INP-HB |
| Filière | Technicien Supérieur — Sciences et Technologies de l'Information et de la Communication (TS STIC) |
| Périmètre initial | TS STIC 1 A&B — Semestre 1 |
| Type d'application | Progressive Web App (PWA) |

---

# 1. Présentation générale du projet

## 1.1. Contexte

Le suivi des résultats scolaires peut être difficile pour un étudiant qui doit gérer plusieurs matières, évaluations, coefficients, unités d'enseignement et crédits.

L'application a pour objectif de fournir un outil permettant aux étudiants de suivre leur progression académique, de calculer automatiquement leurs moyennes, d'anticiper leurs résultats et d'organiser leurs efforts de travail.

Elle devra notamment permettre de comprendre rapidement :

- Les matières dans lesquelles l'étudiant obtient de bons ou de mauvais résultats.
- Les UE présentant un risque d'invalidation.
- Les notes nécessaires pour atteindre un objectif donné.
- La situation académique prévisionnelle à la fin du semestre.

## 1.2. Objectif principal

Développer une application web progressive (Progressive Web App — PWA), accessible depuis un ordinateur ou un téléphone, permettant à chaque étudiant de gérer ses résultats scolaires et de piloter sa progression académique.

## 1.3. Public cible

La première version est exclusivement destinée aux étudiants de TS STIC 1 A&B de l'INP-HB.

L'architecture devra toutefois permettre d'ajouter ultérieurement d'autres promotions et filières sans devoir reconstruire toute l'application.

---

# 2. Gestion des utilisateurs et authentification

## 2.1. Création de compte

L'application doit permettre à un étudiant de :

- Créer un compte personnel.
- Renseigner les informations nécessaires à son profil.
- Définir un mot de passe.
- Se connecter à son espace personnel.

## 2.2. Gestion du compte

L'utilisateur doit pouvoir :

- Consulter son profil.
- Modifier ses informations personnelles.
- Modifier son mot de passe.
- Se déconnecter.

## 2.3. Confidentialité des données

Les données scolaires sont strictement privées.

Chaque utilisateur ne doit pouvoir consulter, modifier ou supprimer que ses propres :

- Notes.
- Évaluations.
- Matières.
- UE et ECUE personnalisés.
- Objectifs.
- Préférences.

Aucun utilisateur ne doit pouvoir accéder aux résultats d'un autre étudiant.

---

# 3. Gestion de l'organisation pédagogique

Cette fonctionnalité constitue l'un des modules fondamentaux de l'application.

## 3.1. Organisation hiérarchique

L'application doit respecter l'organisation pédagogique suivante :

**Année académique → Semestre → UE → ECUE → Évaluations.**

Chaque niveau doit être associé aux informations nécessaires à son identification et à ses calculs.

## 3.2. Gestion des semestres

L'utilisateur doit pouvoir :

- Consulter les semestres disponibles.
- Ajouter un semestre si nécessaire.
- Modifier les informations d'un semestre.
- Accéder aux matières de chaque semestre.
- Archiver un semestre terminé.

Chaque semestre possède notamment :

- Un nom ou numéro.
- Une année académique.
- Une liste d'UE.
- Des paramètres académiques applicables.

Les UE d'un semestre ne doivent pas être automatiquement mélangées avec celles d'un autre semestre.

## 3.3. Gestion des UE

L'application doit proposer des UE préconfigurées pour TS STIC 1 A&B.

L'utilisateur doit également pouvoir :

- Ajouter une nouvelle UE à un semestre.
- Modifier le nom d'une UE.
- Ajouter ou retirer des ECUE d'une UE.
- Modifier les informations d'une UE.
- Supprimer une UE, sous réserve de la gestion de ses données associées.
- Archiver une UE sans perdre son historique de résultats.

Chaque UE doit posséder :

- Un nom.
- Un semestre de rattachement.
- Une liste d'ECUE.
- Un nombre total de crédits, calculé à partir des crédits de ses ECUE, conformément à la règle retenue.

## 3.4. Gestion des ECUE

L'utilisateur doit pouvoir :

- Ajouter un ECUE à une UE.
- Modifier le nom d'un ECUE.
- Modifier son volume horaire.
- Renseigner ou modifier ses crédits.
- Ajouter des évaluations.
- Supprimer ou archiver un ECUE.

Chaque ECUE doit être rattaché à une seule UE dans un semestre donné.

Les informations d'un ECUE comprennent :

- Nom de la matière.
- UE de rattachement.
- Volume horaire.
- Nombre de crédits.
- Liste des évaluations.
- Moyenne calculée.
- Objectif personnel éventuel.

## 3.5. Calcul des crédits

Une règle de conversion initiale est retenue :

**15 heures d'enseignement = 1 crédit.**

L'application doit pouvoir proposer automatiquement le nombre de crédits correspondant au volume horaire renseigné.

Exemples :

| Volume horaire | Crédits |
|---:|---:|
| 15 h | 1 |
| 30 h | 2 |
| 45 h | 3 |
| 60 h | 4 |

Le système doit également permettre de corriger manuellement le nombre de crédits lorsque la maquette pédagogique officielle l'exige.

Le total des crédits d'une UE correspond à la somme des crédits de ses ECUE.

Le total des crédits d'un semestre correspond à la somme des crédits de ses UE.

Toute modification doit entraîner une mise à jour des calculs concernés.

## 3.6. Structure pédagogique préconfigurée

La première version doit proposer une configuration initiale pour TS STIC 1 A&B, semestre 1.

Les ECUE sont regroupés dans les UE selon les couleurs de l'emploi du temps 2026-2027, conformément à la confirmation de l'utilisateur.

### UE 1 — Technique de communication

| ECUE | Volume horaire | Crédits |
|---|---:|---:|
| Technique de communication | 30 h | 2 |
| **Total** | **30 h** | **2** |

### UE 2 — Informatique

| ECUE | Volume horaire | Crédits |
|---|---:|---:|
| Algorithmique et structures de données | 30 h | 2 |
| Programmation langage C | 30 h | 2 |
| Système d'exploitation | 15 h | 1 |
| Langage Python | 30 h | 2 |
| Service numérique | 15 h | 1 |
| **Total** | **120 h** | **8** |

### UE 3 — Mathématiques

| ECUE | Volume horaire | Crédits |
|---|---:|---:|
| Analyse fondamentale | 45 h | 3 |
| Algèbre fondamentale | 45 h | 3 |
| **Total** | **90 h** | **6** |

### UE 4 — Électronique et électricité

| ECUE | Volume horaire | Crédits |
|---|---:|---:|
| Électronique analogique 1 | 30 h | 2 |
| Circuits électriques | 30 h | 2 |
| Électronique numérique | 30 h | 2 |
| **Total** | **90 h** | **6** |

### UE 5 — Enseignements complémentaires

| ECUE | Volume horaire | Crédits |
|---|---:|---:|
| Anglais | 30 h | 2 |
| Organisation et gestion des entreprises | 30 h | 2 |
| Droit de la propriété industrielle | 15 h | 1 |
| Architecture des ordinateurs | 15 h | 1 |
| **Total** | **90 h** | **6** |

### UE 6 — EPS et secourisme

| ECUE | Volume horaire | Crédits |
|---|---:|---:|
| Éducation physique et sportive + secourisme | 15 h | 1 |
| **Total** | **15 h** | **1** |

**Total provisoire du semestre : 435 heures et 29 crédits.**

Le TPE est exclu de cette configuration initiale.

Cette structure est une reconstitution à partir de l'emploi du temps et des indications fournies. Elle devra pouvoir être modifiée si une maquette pédagogique officielle plus détaillée est disponible.

---

# 4. Gestion des évaluations et des notes

## 4.1. Ajout des évaluations

Pour chaque ECUE, l'utilisateur doit pouvoir ajouter autant d'évaluations que nécessaire.

Chaque évaluation doit contenir :

- Un intitulé.
- Une note obtenue.
- Un coefficient.
- Une date facultative.
- Un statut permettant de distinguer une note obtenue d'une évaluation à venir.

Exemples :

- Devoir surveillé.
- Interrogation.
- Travaux pratiques.
- Projet.
- Examen final.

## 4.2. Modification des évaluations

L'utilisateur doit pouvoir :

- Ajouter une évaluation.
- Modifier une note.
- Modifier un coefficient.
- Supprimer une évaluation.
- Ajouter une évaluation future sans note pour effectuer une simulation.

## 4.3. Calcul de la moyenne d'un ECUE

La moyenne d'un ECUE est calculée à partir des notes obtenues et de leurs coefficients.

**Formule :**

Moyenne ECUE = Somme(note × coefficient) / Somme des coefficients.

Les évaluations sans note ne sont pas intégrées à la moyenne réelle.

---

# 5. Calcul des moyennes académiques

## 5.1. Moyenne d'un ECUE

Calcul pondéré des évaluations en fonction de leurs coefficients.

## 5.2. Moyenne d'une UE

La moyenne d'une UE est calculée à partir des moyennes de ses ECUE, pondérées par leurs crédits.

**Formule :**

Moyenne UE = Somme(moyenne ECUE × crédits ECUE) / Somme des crédits ECUE.

Un ECUE dispensé doit être exclu du calcul lorsque le règlement applicable prévoit cette exclusion.

## 5.3. Moyenne semestrielle

La moyenne semestrielle est calculée à partir des moyennes des UE pondérées par leurs crédits.

**Formule :**

Moyenne semestre = Somme(moyenne UE × crédits UE) / Somme des crédits UE.

## 5.4. Moyenne corrigée

Le système doit prendre en charge la correction de la moyenne semestrielle lorsque les absences non justifiées sont renseignées.

Le règlement de référence prévoit un malus de 0,1 point par heure d'absence non justifiée.

Le suivi détaillé des absences pourra être intégré dans le module académique.

## 5.5. Actualisation automatique

Toute modification d'une note, d'un coefficient, d'un crédit ou de la structure pédagogique doit entraîner le recalcul des moyennes concernées.

---

# 6. Référentiel académique et validation

## 6.1. Règlement de référence

Le règlement-cadre INP-HB 2024-2025 constitue la base initiale de la logique académique.

Il ne doit pas être considéré automatiquement comme le règlement définitif applicable à 2026-2027.

Les règles doivent être paramétrables afin de permettre leur mise à jour.

## 6.2. Règles initiales à intégrer

Selon le règlement fourni :

- Un ECUE est invalidé si sa moyenne est strictement inférieure à 6/20.
- Une UE est invalidée si au moins un ECUE est invalidé.
- Une UE théorique est également invalidée si sa moyenne est strictement inférieure à 10/20.
- Un semestre est invalidé si au moins une UE est invalidée ou si sa moyenne corrigée est strictement inférieure à 12/20.
- Le semestre est validé lorsque toutes les UE sont validées et que la moyenne corrigée est supérieure ou égale à 12/20.

## 6.3. Gestion du rattrapage

Le système doit pouvoir identifier :

- Les ECUE dont la moyenne est inférieure à 6/20 et qui doivent être repris.
- Les ECUE dont la moyenne est supérieure ou égale à 12/20 et qui ne doivent pas être repris.
- Les autres ECUE appartenant à une UE invalidée et pouvant être concernés par le choix de rattrapage.

## 6.4. Présentation des résultats

L'application doit distinguer :

- La moyenne calculée.
- L'état prévisionnel de validation.
- Le risque de rattrapage.
- La décision académique officielle.

L'application ne doit jamais présenter une estimation comme une décision définitive du jury.

---

# 7. Tableau de bord et diagnostic scolaire

## 7.1. Tableau de bord général

Le tableau de bord doit afficher :

- La moyenne actuelle du semestre.
- Le nombre de crédits du semestre.
- La progression générale.
- Les UE validées ou à risque.
- Les moyennes des différentes UE.
- Les objectifs personnels.
- Les matières nécessitant davantage de travail.

## 7.2. Tableau de bord par UE

Chaque UE doit posséder une vue détaillée présentant :

- Sa moyenne actuelle.
- Ses crédits.
- Ses ECUE.
- La moyenne de chaque ECUE.
- Le niveau de progression.
- Les matières les plus faibles.
- Les matières qui nécessitent davantage d'attention.

## 7.3. Diagnostic automatique

L'application doit analyser les résultats et fournir des indications compréhensibles.

Exemples :

- « Ta moyenne en Python est actuellement inférieure à ton objectif. »
- « L'UE Informatique présente un risque d'invalidation. »
- « Tu progresses correctement en mathématiques. »
- « Tu dois concentrer tes efforts sur l'Algorithmique. »

Le diagnostic doit prendre en compte les moyennes, les règles académiques et les objectifs personnels.

---

# 8. Simulateur de notes et objectifs

## 8.1. Simulation des moyennes

L'utilisateur doit pouvoir saisir des notes hypothétiques pour les évaluations futures.

L'application doit recalculer les moyennes prévisionnelles des ECUE, UE et semestres.

Les notes simulées doivent être distinguées des notes réellement obtenues.

## 8.2. Simulateur inversé

L'utilisateur doit pouvoir définir une moyenne cible pour un ECUE.

L'application doit calculer la note nécessaire aux évaluations restantes pour atteindre cette moyenne.

Le calcul doit prendre en compte :

- Les notes déjà obtenues.
- Les coefficients des évaluations déjà effectuées.
- Les coefficients des évaluations restantes.
- La moyenne cible.

Si la note nécessaire dépasse la note maximale autorisée, l'application doit indiquer que l'objectif est impossible à atteindre dans les conditions actuelles.

## 8.3. Objectifs personnels

L'utilisateur doit pouvoir :

- Définir une moyenne cible pour chaque ECUE.
- Définir des objectifs personnels pour les UE.
- Suivre sa progression vers ces objectifs.
- Modifier ou supprimer ses objectifs.

Les objectifs personnels doivent être indépendants des seuils académiques officiels.

---

# 9. Système de motivation

L'application doit proposer des phrases et messages motivants adaptés à la situation scolaire de l'étudiant.

Les messages peuvent dépendre :

- De la matière.
- De la moyenne obtenue.
- De l'objectif personnel.
- De la progression.
- Des difficultés détectées.

Exemples :

- Encouragement après une amélioration.
- Message de persévérance après une mauvaise note.
- Félicitations lorsqu'un objectif est atteint.
- Conseils d'organisation lorsqu'une matière présente des difficultés.

Les messages doivent rester constructifs et ne pas culpabiliser l'utilisateur.

---

# 10. Interface utilisateur et expérience utilisateur

## 10.1. Principes de conception

L'application doit présenter une interface :

- Moderne.
- Intuitive.
- Responsive.
- Rapide à utiliser.
- Adaptée aux étudiants.
- Lisible sur ordinateur et téléphone.

## 10.2. Écrans principaux

L'application devra comprendre au minimum :

1. Page de connexion et inscription.
2. Tableau de bord général.
3. Page des semestres.
4. Page détaillée d'un semestre.
5. Page de gestion des UE.
6. Page détaillée d'une UE.
7. Page de gestion des ECUE.
8. Page de saisie des notes.
9. Page de simulation.
10. Page des objectifs personnels.
11. Page de profil et paramètres.

## 10.3. Expérience mobile

L'application doit être utilisable sur téléphone avec une navigation adaptée aux petits écrans.

Elle doit être installable comme une PWA.

---

# 11. Exigences de sécurité et confidentialité

L'application doit respecter les bonnes pratiques de sécurité web.

Exigences :

- Hachage sécurisé des mots de passe.
- Authentification et gestion sécurisée des sessions.
- Contrôle des autorisations côté serveur.
- Isolation des données de chaque utilisateur.
- Validation des données côté serveur.
- Protection contre les accès non autorisés.
- Utilisation de connexions HTTPS en production.
- Protection contre les vulnérabilités web courantes.

Les données scolaires ne doivent jamais être publiquement accessibles.

---

# 12. Exigences techniques et contraintes

## 12.1. Plateforme

- Application web progressive.
- Utilisable sur ordinateur et téléphone.
- Installation possible sur téléphone.
- Interface responsive.

## 12.2. Gestion des données

Les données doivent être persistantes.

La structure de stockage doit permettre de gérer :

- Les utilisateurs.
- Les années académiques.
- Les semestres.
- Les UE.
- Les ECUE.
- Les évaluations.
- Les notes.
- Les coefficients.
- Les crédits.
- Les objectifs personnels.
- Les paramètres du règlement.

## 12.3. Évolutivité

L'application doit être conçue de manière à faciliter :

- L'ajout de nouvelles promotions.
- L'ajout de nouvelles filières.
- L'ajout de nouveaux semestres.
- La modification des structures pédagogiques.
- La mise à jour des règles académiques.

## 12.4. Exportation

Aucune fonctionnalité d'exportation PDF ou Excel n'est prévue dans la première version.

---

# 13. Fonctionnalités hors périmètre de la première version

Les éléments suivants ne sont pas prévus pour le MVP :

- Comparaison de plusieurs scénarios de simulation.
- Exportation des résultats en PDF ou Excel.
- Partage public des notes.
- Comparaison des résultats entre étudiants.
- Gestion d'autres filières que TS STIC 1 A&B.
- Gestion du TPE dans la configuration initiale.

---

# 14. Critères d'acceptation

La première version sera considérée comme fonctionnelle lorsque les conditions suivantes seront satisfaites :

1. Un étudiant peut créer un compte et se connecter.
2. Ses données sont privées.
3. Il peut accéder à la structure pédagogique préconfigurée.
4. Il peut ajouter, modifier et supprimer une UE dans un semestre.
5. Il peut ajouter, modifier et supprimer un ECUE dans une UE.
6. Il peut ajouter plusieurs évaluations à un ECUE.
7. Les moyennes des ECUE sont calculées correctement.
8. Les moyennes des UE sont calculées en fonction des crédits.
9. La moyenne du semestre est calculée correctement.
10. Les règles académiques configurées sont appliquées correctement.
11. Le tableau de bord présente les informations utiles.
12. Le simulateur calcule les notes nécessaires aux objectifs.
13. Les objectifs personnels peuvent être créés et suivis.
14. Les messages motivants sont affichés.
15. L'application fonctionne sur ordinateur et téléphone.
16. L'application peut être installée comme une PWA.

---

# 15. Points restant à confirmer

Les points suivants doivent être clarifiés avant la finalisation complète du modèle académique :

1. Le crédit manquant dans la structure provisoire du semestre 1, actuellement estimée à 29 crédits.
2. La maquette pédagogique officielle et les éventuelles corrections de crédits.
3. Le règlement INP-HB applicable à l'année académique 2026-2027.
4. Les modalités exactes de prise en compte des absences.
5. Les particularités éventuelles des évaluations et de leurs coefficients.

---

# 16. Principe directeur du produit

L'application doit être un outil personnel de pilotage académique.

Elle doit permettre à chaque étudiant de comprendre sa situation, de suivre sa progression, d'anticiper ses résultats et de prendre de meilleures décisions concernant son travail.

La fiabilité des calculs, la confidentialité des données, la simplicité d'utilisation et la flexibilité de la structure pédagogique constituent les priorités du projet.