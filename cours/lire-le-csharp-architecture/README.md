# Lire le C# Moderne à Grande Vitesse — Du Code Simple aux Architectures .NET 9

Cours web interactif et autonome (**100 % hors-ligne**, compatible `file://`) conçu pour **apprendre à lire du code C# de plus en plus vite**, en partant de fondations simples (Niveau 1) jusqu'aux architectures .NET 8/9 récentes et au code haute performance (Niveau 5).

## Nouveautés de cette version XXL

- **Colorisation syntaxique 100 % hors-ligne** (`js/syntax-highlighter.js`) : thèmes Rider / VS Dark+ pour C#, XML (`.csproj`), JSON, CLI et arborescences, avec bouton Copier.
- **Exercices de lecture rapide progressifs** (`js/reading-drills.js`) dans chaque sous-chapitre + un **Dojo dédié** en Chapitre 12 :
  - 🎯 **Repérage dans le code** (cliquer directement sur la ligne concernée dans le code colorisé),
  - ⚡ **Décodage rapide** (extraits simples puis multi-fichiers par onglets),
  - ⏱️ **Chrono optionnel** avec objectif de temps et suivi des records personnels en `localStorage`.
- **12 chapitres · 36 sous-chapitres** (~12 heures de parcours).

## Comment ouvrir le cours

Ouvrez simplement `index.html` directement dans votre navigateur web (double-clic ou `open index.html`) — aucun serveur web ni étape de build n'est nécessaire.

## Structure du cours (12 chapitres)

1. **Échauffement : lire vite du C# simple (Niveau 1)** — Scan en 3 passes, `var`, propriétés, constructeurs, boucles, collections et exceptions
2. **Anatomie rapide d'un type C# moderne (Niveau 1 → 2)** — Modificateurs (`internal`, `sealed`, `file`, `partial`), `class`/`record`/`struct`, primary constructors, `init`/`required`
3. **Interfaces, génériques et contrats (Niveau 2)** — Interfaces avancées, contraintes `where`, variance `in`/`out`, délégués & méthodes d'extension
4. **Syntaxe moderne qui ralentit la lecture (Niveau 2 → 3)** — Nullabilité, pattern matching, `async`/`CancellationToken`/`IAsyncEnumerable`, attributs & LINQ
5. **Lire les idiomes .NET du quotidien (Niveau 3)** — LINQ avancé & EF Core (`IQueryable`, `AsNoTracking`, N+1), Minimal APIs/Middlewares, `IOptions`, Logging & `HttpClient` résilient
6. **Cartographier un gros dépôt C# en 5 minutes (Niveau 3)** — `.sln`/`.csproj`, `Program.cs`/`DependencyInjection.cs`, stratégies Top-Down vs Domain-First
7. **Lire une Architecture Hexagonale & Clean Architecture (Niveau 3 → 4)** — Domain, Application/Ports/CQRS, Infrastructure & Presentation/Adapters
8. **Lire les architectures récentes (Niveau 4)** — Vertical Slice & REPR, Result Pattern / `ErrorOr` / Railway, Event-Driven / Outbox / MassTransit
9. **Lire un Monolithe Modulaire & suivre un flux de bout en bout (Niveau 4)** — Frontières de modules, traversée de 7 fichiers, check-list mentale
10. **Lire du C# Haute Performance & Bas Niveau (Niveau 4 → 5)** — `Span<T>`, `Memory<T>`, `ValueTask`, `ArrayPool<T>`, `Channels`, `stackalloc` et allocations cachées
11. **Lire les Source Generators, Native AOT et les Tests Modernes (Niveau 4 → 5)** — `[GeneratedRegex]`, `[LoggerMessage]`, `JsonSerializerContext`, `IIncrementalGenerator`, xUnit & NSubstitute
12. **Le Dojo de Lecture Rapide — Parcours Progressif Niveaux 1 à 5** — Épreuves chronométrées et étude de cas finale multi-fichiers (6 fichiers d'un microservice e-commerce)
