# Temporal & SDK .NET (C#) — Construire un Ordonnanceur de Jobs HTTP (ChronoHook)

Cours complet hors-ligne (**7h30**) sur [Temporal](https://temporal.io/) avec le SDK officiel .NET (`Temporalio`), construit autour du projet fil rouge **ChronoHook** : un ordonnanceur de jobs HTTP piloté par expressions cron et API REST ASP.NET Core.

## Ouvrir le cours

Ouvrez directement [`index.html`](./index.html) dans votre navigateur (100 % compatible `file://`, sans serveur web ni build requis).

```bash
open index.html
```

## Programme (10 chapitres · 29 sous-chapitres · 7h30 · 145 questions de quiz)

1. **Pourquoi Temporal ? Comprendre la Durable Execution** *(34 min)* — limites des crons/Hangfire, Event History & Replay, architecture du cluster.
2. **Premiers pas avec le SDK .NET (`Temporalio`) & socle ChronoHook** *(36 min)* — `start-dev`, solution .NET, Activities HTTP + DI, Workflows et Worker hébergé.
3. **Planifier les jobs avec Temporal Schedules & l'API ASP.NET Core** *(38 min)* — Schedules vs Cron Workflows, `CreateScheduleAsync`, API CRUD, pause, trigger manuel et backfill.
4. **Résilience : Retries, Timeouts, Heartbeats et Chevauchements** *(37 min)* — HTTP 5xx vs 4xx non-retryables, `Retry-After`, les 4 timeouts, heartbeats, `ScheduleOverlapPolicy` et idempotence.
5. **Enrichir ChronoHook : Multi-étapes, Interactions à chaud et Secrets** *(36 min)* — Workflows composites & alertes/Saga, Signals/Queries/Updates, chiffrement client-side `IPayloadCodec`.
6. **Observabilité, Déterminisme et Maintenance en production** *(31 min)* — Search Attributes, OpenTelemetry, `Workflow.Patched`, Worker Versioning, `Continue-As-New` et diagnostic/Reset.
7. **Tester et déployer ChronoHook en production** *(28 min)* — xUnit (`ActivityEnvironment`, `WorkflowEnvironment` Time Skipping, `WorkflowReplayer`), Namespaces, mTLS/Temporal Cloud, sizing Workers et checklist prod.
8. **Sous le capot : Protocole, Sticky Execution & Déterminisme .NET** *(68 min)* — Commands vs Events, Sticky Cache, `TaskScheduler` déterministe & analyseurs Roslyn, History Shards & Matching Partitions.
9. **Patterns distribués avancés pour ChronoHook** *(72 min)* — Saga LIFO & annulation (`CancellationToken.None`, `WaitCancellationCompleted`), Fan-Out/Fan-In via Child Workflows & `ParentClosePolicy`, Intercepteurs C# et `AsyncActivityCompletion`.
10. **Exploitation, Worker Tuning & Scaling à 100k jobs/min** *(70 min)* — Pollers vs Slots, Resource-Based Tuner, Multi-Cluster Replication, Temporal Nexus et simulateur de Sizing/Actions.

## Lab compagnon exécutable (`labs/`)

Le dossier [`labs/`](./labs/README.md) contient l'implémentation C# complète et compilable de **ChronoHook** (`.NET 8 / 9 / 10`, ASP.NET Core Minimal API, Worker `Temporalio.Extensions.Hosting`, serveur cible webhook mockable 200/503/400, tests xUnit et `docker-compose.yml` avec Temporal Server + PostgreSQL + Temporal UI).
