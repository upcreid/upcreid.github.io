# Maîtriser C# et l'Écosystème .NET Moderne — Parcours Intégral

Cours web interactif, autonome hors-ligne (`file://`), approfondi de niveau **Intermédiaire → Senior / Staff**, couvrant l'ensemble de l'écosystème .NET moderne, du langage C# 12/13 jusqu'à l'architecture, ASP.NET Core, EF Core, les tests, la sécurité, la production distribuée et le SRE.

## Nouveautés de la version approfondie (~10h 10)

- **6 chapitres · 24 sous-chapitres · 117 sections détaillées · ~135 questions de quiz** (`single`, `multi`, `boolean`, `code-blocks`)
- **Durée totale estimée : 610 min (10h 10)**
- **Coloration syntaxique hors-ligne** (C#, XML/`.csproj`, JSON, SQL, Dockerfile, Protobuf, HTTP, CLI) avec bouton *Copier*
- **Composants interactifs** : diagrammes animés étape par étape (`.flow-stage`), comparateurs Avant/Après (`.compare-card`), cartes de prédiction active (`.curiosity-card`), glossaire au survol (~50 termes), carte conceptuelle interactive, mode Zen et carnet de notes local (`localStorage`).

## Plan du cours (6 chapitres · 24 sous-chapitres · 610 min / 10h 10)

1. **Chapitre 1 — Écosystème .NET, Modèle Mental & Outils** *(96 min / 1h 36)*
   - `1.1` Du monde Python au SDK .NET *(24 min)* — SDK/Runtime/IL/JIT/Dynamic PGO, `.sln`/`.slnx`/`.csproj`/`Directory.Build.props`, Central Package Management, Namespaces/Assemblies/`internal`/`file`, CLI & MSBuild
   - `1.2` Le socle applicatif : DI, Configuration, Logging & Publish *(26 min)* — DI & Captive Dependency & Keyed Services, `IOptions`/`Snapshot`/`Monitor`, `[LoggerMessage]` Source Generator, R2R/Native AOT & `HostApplicationBuilder`
   - `1.3` Plan de progression & Méthode de résolution *(22 min)* — Contrat/invariants, conception guidée par les types, lecture d'un dépôt en 3 passes, arbitrages simplicité vs perf
   - `1.4` Outils algorithmiques de la BCL C# *(24 min)* — Collections BCL & `CollectionsMarshal`, `FrozenDictionary`/`ImmutableArray`, `readonly record struct`, `checked`/`decimal`, `SearchValues<T>` & BenchmarkDotNet
2. **Chapitre 2 — Le Langage C# en Profondeur** *(110 min / 1h 50)*
   - `2.1` Système de types, nullabilité et records *(28 min)* — Stack/Heap, Boxing & `readonly struct`/`in`, NRT & `[NotNullWhen]`/`required`, `record` & primary constructors, Pattern Matching avancé
   - `2.2` Erreurs idiomatiques, Égalité, Hashing & Génériques *(26 min)* — Exceptions vs `Result<T, TError>`, `IEquatable<T>`/`HashCode.Combine`, `StringComparer.Ordinal`, spécialisation JIT & Generic Math, Variance `in`/`out`
   - `2.3` LINQ, Collections et Mémoire sans allocation *(28 min)* — `IEnumerable<T>` & `yield return`, matérialisation & opérateurs .NET 9, `IQueryable<T>`, `Span<T>`/`Memory<T>`/`allows ref struct`, `ArrayPool<T>` & parsing zéro-alloc
   - `2.4` Asynchronisme, Concurrence, Cycle de vie & Sérialisation moderne *(28 min)* — Machine à états `async`/`await`, `ValueTask`/`WhenEach`/`CancellationToken`, `Channel<T>`/`SemaphoreSlim`/`Lock` C# 13, `IDisposable`/`IAsyncDisposable`, `System.Text.Json` AOT & `TimeProvider`
3. **Chapitre 3 — Architecture, APIs ASP.NET Core & Données** *(104 min / 1h 44)*
   - `3.1` Architecture pragmatique et frontières métier *(24 min)* — Clean vs Vertical Slices vs Monolithe Modulaire, `.csproj`/`NetArchTest`, DTOs/Mapperly/ACL, DDD léger & UUIDv7, Domain vs Integration Events
   - `3.2` ASP.NET Core : Pipeline HTTP, Minimal APIs & ProblemDetails *(26 min)* — Kestrel & pipeline middlewares (diagramme animé), `IMiddleware` & ordre canonique, Minimal APIs/`TypedResults`, Model Binding/Validation, RFC 9457 `ProblemDetails` & `IExceptionHandler`
   - `3.3` Entity Framework Core : DbContext, LINQ-to-SQL & Concurrence *(28 min)* — Change Tracker & `AsNoTracking`, LINQ-to-SQL/N+1/`AsSplitQuery`, `ExecuteUpdateAsync`/`IDbContextFactory`, migrations Expand & Contract, concurrence optimiste & Dapper
   - `3.4` Conception d'une API de niveau Pro *(26 min)* — Pagination Offset vs Keyset, filtrage/tri allowlist, ownership & machines à états, `ETag`/`If-Match` (412), transactions & `Idempotency-Key`
4. **Chapitre 4 — Qualité, Tests, Contrats API & Sécurité** *(78 min / 1h 18)*
   - `4.1` Stratégie de tests : xUnit, WebApplicationFactory & Analyzers *(26 min)* — Pyramide vs Trophée, xUnit & `FakeTimeProvider`, Fake/Stub/Mock, `WebApplicationFactory`/`Testcontainers`/`Respawn`, Roslyn Analyzers & Verify
   - `4.2` Sécurité et Identité : AuthN, AuthZ, Claims & Secrets *(26 min)* — OAuth 2.0/OIDC/JWT/`ClaimsPrincipal`, Policies & Resource-Based AuthZ (anti-BOLA), ordre pipeline & CORS/CSRF, Key Vault/Managed Identity, OWASP API Top 10 & `DataProtection`
   - `4.3` Cycle de vie des contrats API : OpenAPI, Versioning & Dépréciation *(26 min)* — Matrice breaking changes, OpenAPI natif .NET 9+ & Scalar, `oasdiff`/Pact, `Asp.Versioning.Http`, en-têtes `Deprecation`/`Sunset` (RFC 8594)
5. **Chapitre 5 — Production, Résilience, Cache & Diagnostic** *(104 min / 1h 44)*
   - `5.1` Résilience HTTP : IHttpClientFactory, Polly & Rate Limiting *(26 min)* — Sockets/`SocketsHttpHandler`, Polly v8 (`Microsoft.Extensions.Http.Resilience`), Timeout/Retry+Jitter/Circuit Breaker/Hedging (diagramme animé), `System.Threading.RateLimiting`, Bulkhead & Load Shedding
   - `5.2` Observabilité distribuée avec OpenTelemetry *(26 min)* — Logs/Métriques (`Meter`)/Traces (`Activity`), propagation W3C `traceparent` (diagramme animé), OTLP & .NET Aspire Dashboard, haute cardinalité, sampling & scrubbing PII
   - `5.3` Caching et Performance Applicative *(26 min)* — `IMemoryCache`/`IDistributedCache`/`OutputCache`/`HybridCache` (.NET 9+), Cache-Aside, TTL/invalidation/Cache Stampede, en-têtes HTTP, sécurité multi-tenant & résilience Redis
   - `5.4` Runtime, Garbage Collector, Conteneurs & Diagnostic *(26 min)* — GC Gen0/1/2/LOH/POH/Server GC/DATAS, `dotnet-counters`/`trace`/`dump`/`gcdump`, fuites mémoire classiques, Docker multi-stage & Chiseled, Health Checks & Graceful Shutdown Kubernetes
6. **Chapitre 6 — Systèmes Distribués, Streaming, Messaging & SRE** *(118 min / 1h 58)*
   - `6.1` gRPC, Streaming & Temps Réel *(24 min)* — REST vs gRPC vs SignalR vs SSE, `.proto` & 4 modes gRPC, `IAsyncEnumerable<T>` & Backpressure, évolution Protobuf & `reserved`, SignalR & backplane Redis
   - `6.2` Indexation et Moteurs de Recherche *(22 min)* — OLTP vs index inversé & BM25, CDC/Outbox & cohérence éventuelle, réindexation zéro-downtime par alias, filtrage ACL dans la requête
   - `6.3` Messaging asynchrone & Background Processing *(26 min)* — `BackgroundService`/`Scoped`/`PeriodicTimer`, `Channel<T>` vs Brokers, Pattern Outbox transactionnel (diagramme animé), Inbox/Idempotence & MassTransit/Wolverine, Poison messages & DLQ
   - `6.4` Design de Librairies & Publication NuGet *(22 min)* — Surface d'API minimale, SemVer & compatibilité binaire (`PublicApiAnalyzers`), packaging NuGet/Deterministic Builds/SourceLink/README, flux privés & gouvernance
   - `6.5` Opérations SRE .NET : SLO, Alerting & Gestion d'incidents *(24 min)* — SLI/SLO/SLA/Error Budget, Multi-Window Burn Rate, Playbook d'incidents .NET (OOMKilled, ThreadPool starvation, pool SQL), Feature Flags & Canary, Incident Commander & Post-mortem sans blâme

## Comment ouvrir le cours

Ouvrez simplement `index.html` dans votre navigateur (`open ~/perso/cours/csharp-dotnet-mastery/index.html`).
