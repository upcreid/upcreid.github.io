# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Stack

Zola 0.23.6 (générateur de site statique, binaire unique, templates Tera, contenu Markdown
avec front matter TOML). Pas de CMS, pas de page builder, pas de plugin : le site est écrit et
versionné à la main dans le dépôt. Déploiement GitHub Pages : la CI installe Zola, lance
`zola check`, construit le site et pousse `public/` sur la branche `gh-pages`.

## Users

Des gens de la tech : l'auteur lui-même, ses collègues, et des recruteurs ou lecteurs qui
tombent sur le site. Ils viennent chercher une réponse précise (un aide-mémoire, un guide de
jeu, un retour d'expérience) ou évaluer le parcours et la stack de l'auteur.

## Product Purpose

Documentation personnelle publique : aide-mémoire techniques, guides de jeux, retours
d'expérience en blog et parcours professionnel. Sert à la fois de mémoire de travail pour
l'auteur et de vitrine de compétence technique lisible par des pairs.

## Positioning

Aucun claim produit différenciant n'est revendiqué au-delà de l'outil : c'est un site Zola,
statique et fait main. La valeur vient du contenu (fiches techniques et retours d'expérience
réels), pas d'un mécanisme ou d'une promesse unique.

## Operating Context

- Auteur : `upcreid`, ingénieur infrastructure / automatisation / fiabilité (SRE). Parcours
  documenté dans `Who?` : Criteo (SRE), Opéra national de Paris, Veolia (2013, 2017), Bosch,
  Accor, Caisse des Dépôts, Towercast.
- Le contenu est publié en continu, par opportunité (outil appris, incident, article) plutôt
  qu'à un rythme éditorial fixe.
- Le site est consulté en lecture courte : on arrive sur une page depuis une recherche ou un
  lien direct, on repart avec la réponse.
- Le dépôt public sert aussi de preuve du savoir-faire : le code du site est visible.

## Capabilities and Constraints

- Le contenu Markdown n'est pas interprété par Tera (`skip_content_templating = ["**"]`) :
  les exemples de code contenant `{{ }}` (Ansible, GitHub Actions) doivent continuer à
  s'afficher littéralement.
- Recherche client légère (`static/js/search.js`) chargeant un unique index (`search_index.en.json`).
- Sujets traités : outils DevOps/infra (Ansible, Docker, kubectl, Terraform, Prometheus…),
  langages (Go, Python, C#/dotnet, SQL), systèmes (Linux, macOS, shell, tmux, vim), agents de
  code et IDE, StarCraft 2.
- `base_url` vaut `https://upcreid.github.io` ; un sous-chemin d'hébergement imposerait de
  l'adapter.

## Brand Commitments

- Nom du site : `/void !`. Auteur et signature : `upcreid`. Dépôt :
  `https://github.com/upcreid/upcreid.github.io`.
- Le site doit se distinguer d'une production d'IA générique : pas de rendu « template IA »
  interchangeable. Cette contrainte est volontairement fixée par l'auteur ; sa traduction
  visuelle est décidée dans le travail de design, pas ici.
- Palette de coloration du code en place : Catppuccin Latte (clair) et Macchiato (sombre),
  avec bascule de thème clair/sombre.

## Evidence on Hand

- Contenu réel et déjà publié : 23 aide-mémoire, 10 articles de blog, 9 entrées d'expérience
  professionnelle, 1 guide StarCraft 2.
- Images existantes : `static/images/logo.png` (logo et favicon), `ghrepocreation.png`,
  `glrepocreation.png`, `mouse.jpeg`, `pixel-computer.svg` (visuel d'accueil).
- Absences à ne pas combler par invention : aucun témoignage client, aucun cas client nommé,
  aucun chiffre de performance, aucune offre commerciale, aucun tarif, aucun avis tiers.

## Product Principles

1. **Le contenu d'abord.** Chaque page doit livrer une réponse utilisable ; la mise en forme
   sert la lecture, elle ne se met pas en avant.
2. **Rien d'inventé.** Faits, expériences et captures viennent du vécu de l'auteur ; pas de
   témoignage, de métrique ou de client fabriqué.
3. **Le site reste fait main.** Zola, Markdown, Tera et un peu de CSS/JS : pas de dépendance
   à un CMS, un page builder ou un service tiers pour publier.
4. **Les URL publiées tiennent.** Un lien partagé ou indexé continue de fonctionner.

## Accessibility & Inclusion

- Bascule de thème clair/sombre exposée dans l'interface ; contrastes à maintenir dans les
  deux thèmes.
- Aucun standard formel (WCAG AA, RGAA) n'a été déclaré par l'auteur à ce jour.
