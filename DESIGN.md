---
name: "/void ! — bord de nuage"
description: "Documentation technique (Zola) sur un champ blanc : encre ardoise, couleur confinée à des bandes de 2 px, marges larges."
colors:
  ink: "#2f3640"
  ink-strong: "#1d232b"
  ink-muted: "#5b6472"
  ink-faint: "#6a7482"
  cloud: "#ffffff"
  cloud-subtle: "#f7f8f9"
  rule: "#dfe3e8"
  rule-subtle: "#eceff2"
  fringe-mint: "#8fd9c4"
  fringe-iris: "#b9b6ec"
  fringe-rose: "#e6b3c6"
  violet: "#6b5bd2"
typography:
  display:
    fontFamily: "Source Sans 3, Segoe UI, system-ui, sans-serif"
    fontSize: "clamp(2.3rem, 5vw, 3.6rem)"
    fontWeight: 300
    lineHeight: 1.05
    letterSpacing: "-0.03em"
  headline:
    fontFamily: "Source Sans 3, Segoe UI, system-ui, sans-serif"
    fontSize: "clamp(1.9rem, 3.4vw, 2.7rem)"
    fontWeight: 600
    lineHeight: 1.1
    letterSpacing: "-0.025em"
  body:
    fontFamily: "Source Sans 3, Segoe UI, system-ui, sans-serif"
    fontSize: "17px"
    fontWeight: 400
    lineHeight: 1.7
  lead:
    fontFamily: "Source Sans 3, Segoe UI, system-ui, sans-serif"
    fontSize: "1.12rem"
    fontWeight: 300
    lineHeight: 1.6
  data:
    fontFamily: "JetBrains Mono, ui-monospace, monospace"
    fontSize: "0.78rem"
    fontWeight: 400
    lineHeight: 1.6
    letterSpacing: "0.02em"
rounded:
  sm: "2px"
  md: "3px"
spacing:
  xs: "4px"
  sm: "8px"
  md: "16px"
  lg: "28px"
  xl: "48px"
  section: "72px"
components:
  button-primary:
    backgroundColor: "{colors.ink-strong}"
    textColor: "{colors.cloud}"
    rounded: "{rounded.md}"
    padding: "10px 18px"
  nav-link-active:
    backgroundColor: "transparent"
    textColor: "{colors.ink-strong}"
  code-block:
    backgroundColor: "{colors.cloud-subtle}"
    textColor: "{colors.ink}"
    rounded: "{rounded.md}"
    padding: "17px 18px"
  card:
    backgroundColor: "transparent"
    textColor: "{colors.ink}"
    rounded: "0"
    padding: "19px 22px 21px 0"
  section-row:
    backgroundColor: "transparent"
    textColor: "{colors.ink}"
    padding: "14px 0"
  count-cell:
    backgroundColor: "transparent"
    textColor: "{colors.ink-strong}"
    padding: "18px 19px 18px 0"
---

# Design System: /void !

## Overview

**Creative North Star: "Bord de nuage"**

Le site est un champ blanc d'observation : du papier nuage, de l'encre ardoise, des marges larges, et une seule couleur qui n'existe que dans une bande de 2 px. Cette bande — menthe, iris, rose — est la signature : sous l'en-tête, sous un titre de page, au survol d'une ligne, en haut d'un bloc de code. Partout ailleurs, le texte est achromatique.

La couleur ne décore pas, elle signale. Deux teintes seulement sortent de la bande : le violet Catppuccin-like de l'état actif, et l'encre forte des titres. Quand une page est finie, elle doit ressembler à une planche d'observation : du texte net, des filets fins, et un liseré coloré qui indique où l'on est.

La typographie est une seule voix humaniste (Source Sans 3), du très léger au demi-gras : les grands titres sont fins, les titres de section demi-gras, le texte courant régulier. JetBrains Mono ne sert qu'aux données : dates, compteurs, chemins, raccourcis.

**Key Characteristics:**
- Champ blanc pur, encre ardoise, aucun noir absolu.
- La couleur n'existe que dans une bande de 2 px (menthe → iris → rose) et un violet d'état.
- Une seule famille humaniste, trois graisses ; le mono est réservé aux données.
- Page large (jusqu'à 1600 px), mesure de lecture plafonnée à 68 ch.
- Aucune ombre, aucun arrondi au-delà de 3 px : filets et bandes font tout le travail.

## Colors

Palette achromatique par construction : deux encres, deux blancs, deux filets. La couleur entre par la bande seulement.

### Primary
- **Violet d'état** (#6b5bd2 jour / #a99df0 nuit) : onglet actif, lien survolé, entrée de sommaire en cours de lecture, action principale au survol. Il n'apparaît jamais en aplat large.

### Secondary
- **Bande iridescente** (menthe #8fd9c4 → iris #b9b6ec → rose #e6b3c6) : un dégradé de 2 px de haut, jamais plus. Sous l'en-tête, sous le h1, au survol d'une ligne, en haut des blocs de code et des alertes.

### Neutral
- **Encre forte** (#1d232b / #f2f5f8) : titres, nombres, actions.
- **Encre** (#2f3640 / #e0e5ec) : texte courant.
- **Encre atténuée** (#5b6472 / #a6aeb9) : chapôs, descriptions, texte secondaire.
- **Encre faible** (#6a7482 / #98a1ae) : métadonnées, libellés, pied de page — jamais sous 4.5:1.
- **Nuage** (#ffffff / #14171b) et **nuage doux** (#f7f8f9 / #1a1e24) : fond et surfaces de code.
- **Filet** (#dfe3e8 / #2b313a) et **filet doux** (#eceff2 / #232931) : séparations.

### Named Rules
**The 2px Rule.** La couleur n'a le droit d'exister que sur 2 px d'épaisseur. Une bande plus large devient une décoration, pas un signal.

**The Achromatic Field Rule.** Le champ de texte est achromatique. Le code aussi : il est rendu en encre, sans coloration syntaxique, pour que la seule couleur de la page reste la bande.

## Typography

**Display Font:** Source Sans 3 (fallback Segoe UI, system-ui)
**Body Font:** Source Sans 3
**Label/Mono Font:** JetBrains Mono

**Character:** Une seule voix humaniste, très ouverte, du poids 300 au 600. Le contraste vient de la taille et de la graisse, jamais d'une seconde famille. La voix mono est réservée aux chiffres et aux chemins.

### Hierarchy
- **Display** (300, clamp(2.3rem, 5vw, 3.6rem), 1.05, −0.03em) : titre de la une seulement, fin et large.
- **Headline** (600, clamp(1.9rem, 3.4vw, 2.7rem), 1.1) : titre de page, avec la bande de 2 px sous lui.
- **Title** (600, 1.05–1.35rem, 1.2) : titres de section, titres de fiches, lignes d'index.
- **Body** (400, 17px, 1.7) : texte courant, mesure 66 ch maximum.
- **Lead** (300, 1.12rem, 1.6) : chapôs, 52 ch maximum.
- **Data** (400, 0.78rem, lettres 0.02em) : dates, compteurs, chemins, raccourcis — jamais de capitales forcées sur une phrase.

### Named Rules
**The One Voice Rule.** Pas de seconde famille pour les titres. La hiérarchie se joue en taille, graisse et espace.

**The Mono Is Data Rule.** Le mono ne porte que des données mesurables : dates, nombres, chemins, codes. Un paragraphe en mono n'est pas un paragraphe.

## Layout

Conteneur `1600px` avec une gouttière `clamp(1.1rem, 3.5vw, 3.25rem)` : la page occupe 83 % d'un écran de 1920 et 99 % de 1440, les marges restant lisibles sur téléphone. La colonne de lecture reste plafonnée à `68ch` (environ 80 caractères, la limite de confort) : la largeur gagnée va aux listes, aux grilles et aux blocs de code, pas à la ligne de texte. Barre latérale de `11rem` sur les pages à sommaire de section, sommaire de `12rem` collé à droite au-delà de 78em.

La une suit une autre grille : introduction pleine largeur (titre fin, chapô, bande), puis quatre compteurs en bande (`repeat(4, 1fr)` au-delà de 48em), puis deux colonnes `1.55fr / 1fr` au-delà de 62em — les parutions à gauche, l'index et le parcours à droite.

Le rythme vertical repose sur une échelle unique, base 4 px : `--sp-1` 4, `--sp-2` 8, `--sp-3` 12, `--sp-4` 16, `--sp-5` 24, `--sp-6` 32, `--sp-7` 40, `--sp-8` 48, `--sp-9` 64, `--sp-10` 80. Les intervalles sont volontairement contrastés : 24 px entre deux paragraphes, 64 px avant un `h2`, 48 px de part et d'autre d'une bande, 64 px entre deux groupes. Le rapport paragraphe / titre de section est de 2,67 — un cran au-dessus du minimum de 2.

## Elevation & Depth

Système plat. Aucune ombre sur les cartes, les blocs de code ou les lignes d'index : la séparation vient des filets d'un pixel et des fonds `--bg-subtle`. La seule ombre autorisée est celle du panneau de recherche et du menu de langue, tous deux posés au-dessus du contenu.

### Named Rules
**The Flat Field Rule.** Une surface au repos est plate. Une ombre qui apparaît signale un panneau ouvert, rien d'autre.

## Shapes

Deux rayons seulement : `2px` et `3px`. Les blocs (code, encadrés, panneau de recherche) sont des rectangles à peine adoucis ; les lignes d'index, les compteurs et les cartes n'ont aucun rayon, seulement des filets. Aucune pastille, aucun cercle décoratif, aucune barre latérale colorée.

## Components

### Navigation
- **Style:** barre collante, fond translucide, filet d'un pixel en bas, puis la bande iridescente de 2 px.
- **Onglets:** mono humaniste `0.82rem`, capitales, encre atténuée ; l'onglet actif passe en encre forte avec la bande violette de 2 px dessous.
- **Outils:** boutons carrés de 2.4 rem (recherche, thème, langue), cible tactile de 2.75 rem sur mobile.

### Icônes de fiche
- **Jeu:** marques des outils au trait plein, 24 px, rendues en `mask-image` avec `background-color: currentColor` — donc monochromes, en encre discrète, et qui passent au violet au survol de la ligne. Les fichiers vivent dans `static/icons/` (aucune requête tierce au chargement).
- **Source:** Simple Icons (CC0) pour les marques ; pictogrammes dessinés à la main au même gabarit 24 pour ce qui n'a pas de marque et pour ce qui n'existe pas en 24 px lisible : base de données, netcat, slidev, StarCraft 2, hôtel (Accor), institution (Caisse des dépôts), cible (Criteo), lyre (Opéra de Paris), antenne (Towercast), goutte (Veolia). Les logos de ces entreprises sont des logotypes avec du texte, illisibles à 24 px : un pictogramme métier dit plus qu'une marque réduite à une tache.
- **Portée:** lignes de l'index des aide-mémoire, cartes de section (jeux) et fiches de parcours dans `Who?`. Ajouter une icône se fait par `[extra] icon = "docker"` dans le front matter.

### Lignes d'index (sections de plus de huit entrées)
- **Style:** liste filaire, titre demi-gras, description atténuée, `0.85rem` de padding vertical (≥ 44 px de hauteur de cible).
- **Hover:** décalage de `0.5rem` et bande iridescente de 2 px sur le bord gauche.
- **Layout:** deux colonnes au-delà de 62em, plafonnées à `66rem` sur les pages sans barre latérale.

### Figures d'article
- **Source:** captures d'écran et figures réelles, prises chez l'éditeur du produit ou dans son dépôt, plus une photographie sous licence libre. Chaque raster est déclaré dans `.impeccable/assets.json` avec son origine, son crédit et sa licence.
- **Style:** bordure d'un pixel, rayon 3 px, largeur naturelle plafonnée au conteneur, hauteur maximale de 32 rem (une capture portrait ne mange pas la page), légende en mono discret préfixée par la bande iridescente de 2 px.
- **Placement:** première image en tête de carte sur l'index du blog (`loading="lazy"`), galerie complète sous le chapô de l'article, légende citant la source.
- **Contraintes:** `alt` descriptif en anglais, `loading="lazy"` hors première vue, aucune image inventée, aucun chiffre fabriqué.

### Blocs de code
- **Style:** fond nuage doux, filet d'un pixel, rayon 3 px, texte en encre, sans coloration syntaxique.
- **Action:** bouton « Copier » en mono `0.70rem` en haut à droite, visible au survol et au focus, état « Copié » en violet.

### Compteurs de la une
- **Style:** quatre cellules séparées par des filets doux, grand nombre en poids 300, libellé en petites capitales mono, description atténuée.
- **Hover:** le nombre passe en violet, le fond en nuage doux.

### Boutons
- **Primary:** fond encre forte, texte nuage, rayon 3 px, `0.6rem 1.15rem` ; survol en violet.

### Recherche
- **Style:** panneau sous l'en-tête, champ sans bordure avec un filet bas, résultats en lignes séparées par des filets doux.
- **State:** statut `aria-live` du nombre de résultats ; entrée active marquée par la bande iridescente en bas de ligne ; flèches et Entrée au clavier.

## Do's and Don'ts

### Do:
- **Do** réserver la couleur à des bandes de 2 px et au violet d'état.
- **Do** laisser les titres se couper (`overflow-wrap: break-word`) : un identifiant long ne doit jamais déborder.
- **Do** remplacer le glyphe d'ancre par un croisillon `#` en CSS, jamais un emoji.
- **Do** garder le champ de texte achromatique, code compris.
- **Do** séparer par un filet d'un pixel plutôt que par une carte ou une ombre.
- **Do** plafonner le texte à 68 ch et le chapô à 52 ch, tout en laissant listes et grilles occuper la largeur disponible.
- **Do** vérifier chaque couleur dans les deux thèmes (nuage et ciel profond).

### Don't:
- **Don't** colorer la syntaxe du code ni poser un fond de code coloré.
- **Don't** dépasser 3 px de rayon, ni ajouter d'ombre à une surface au repos.
- **Don't** placer un surtitre en capitales au-dessus d'un grand titre.
- **Don't** utiliser de dégradé en texte, de halo, ni d'emoji comme icône.
- **Don't** mettre du texte courant en capitales : les capitales sont réservées aux onglets et aux libellés courts.
