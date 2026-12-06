# upcreid — documentation personnelle (Zola)

Site statique personnel : aide-mémoire techniques, guides de jeux et blog.

Migré depuis [upcreid.github.io](https://github.com/upcreid/upcreid.github.io) (MkDocs Material) vers
[Zola](https://www.getzola.org/), pour avoir un moteur unique, binaire, et sans plugins à faire
cohabiter.

## Commandes

```bash
zola serve          # serveur local avec rechargement sur http://127.0.0.1:1111
zola build          # génère le site dans public/
zola check          # vérifie les liens internes et les liens externes
```

Zola 0.23.6 est requis. `zola.toml` référence les thèmes de coloration `catppuccin-latte` / `catppuccin-macchiato`.

## Structure

```
zola.toml            configuration du site et de la navigation
content/             contenu Markdown, front matter TOML entre +++
templates/           templates Tera (base, index, section, blog, page, 404, partials)
static/              CSS, JS, images
public/              sortie générée (ignorée par git)
```

## URLs

Les anciennes URLs sont conservées via `aliases` dans le front matter (pages de redirection
générées par Zola), y compris celles de la version précédente du site :

- les articles de blog gardent leur URL datée : `/blog/2026/10/13/deepseek-flash-4-1/` ;
- les aide-mémoire passent de `/cheat-sheet/docker/docker/` à `/cheat-sheet/docker/`, l'ancienne URL
  redirige.

Les pages d'archive `/blog/archive/AAAA/` de MkDocs n'ont pas d'équivalent et ne sont pas
redirigées.

## Déploiement

La CI (`.github/workflows/ci.yml`) installe Zola, lance `zola check`, construit le site et pousse
`public/` sur la branche `gh-pages`.

`base_url` dans `zola.toml` vaut `https://upcreid.github.io` : à adapter si le site est publié sous
un sous-chemin (par exemple `https://upcreid.github.io/upcreid-zola/`).

## Détails d'implémentation

- `skip_content_templating = ["**"]` : le contenu Markdown n'est pas interprété par Tera, sinon les
  exemples de code contenant `{{ }}` (Ansible, GitHub Actions) cassent le build.
- La recherche est un filtre client léger (`static/js/search.js`) qui charge l'index JSON du site.
- Les onglets de contenu de MkDocs ont été convertis en sous-titres (`#### titre`) et les
  admonitions en alertes GitHub (`> [!NOTE]`).
- `edit_base` dans `[extra]` active le lien « Modifier cette page » ; le laisser vide le désactive.
