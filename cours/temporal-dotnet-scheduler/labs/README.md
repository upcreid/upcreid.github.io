# Lab ChronoHook — Ordonnanceur de Jobs HTTP avec Temporal & SDK .NET (C#)

Ce dossier contient le projet complet **ChronoHook** construit pas à pas dans le cours : une API REST ASP.NET Core pour enregistrer et piloter des jobs cron (Temporal Schedules), un Worker .NET qui exécute les appels HTTP de façon résiliente, un serveur webhook mockable pour tester les cas `200`, `503` (retries) et `400` (fail-fast + alerte), ainsi que la suite de tests xUnit.

## Architecture de la solution

- `src/ChronoHook.Contracts` : DTOs (`ScheduledHttpJob`, `CreateJobRequest`...) et `AesGcmPayloadCodec` (chiffrement client-side AES-256-GCM).
- `src/ChronoHook.Worker` : `HttpJobWorkflow`, `SupervisedHttpJobWorkflow` (Signals/Queries/Updates), `HttpCallActivities` (idempotence + classification 5xx/429 vs 4xx) et `AlertActivities`.
- `src/ChronoHook.Api` : Minimal APIs REST CRUD pour créer, lister, modifier, mettre en pause, déclencher (`trigger`), rattraper (`backfill`) et supprimer des Temporal Schedules.
- `src/ChronoHook.MockTarget` : serveur HTTP de test simulant `/webhooks/ok`, `/webhooks/flaky/{failCount}`, `/webhooks/error400`, `/webhooks/slow/{delayMs}` et `/webhooks/alert`.
- `tests/ChronoHook.Tests` : tests automatisés xUnit avec `ActivityEnvironment` et `WorkflowEnvironment.StartTimeSkippingAsync()`.

---

## Option A — Lancer toute la stack avec Docker Compose (recommandé)

```bash
docker compose up --build
```

Services exposés :
- **ChronoHook API** : `http://localhost:5080`
- **Temporal Web UI** : `http://localhost:8080` (onglet **Schedules** et **Workflows**)
- **Mock Target (historique des appels reçus)** : `http://localhost:5090/history`

---

## Option B — Mode dev léger (Temporal dans Docker + `dotnet run` en local)

```bash
# Terminal 1 : Temporal dev server (gRPC :7233 + Web UI :8233) + MockTarget (:5090)
docker compose -f docker-compose.dev.yml up --build

# Terminal 2 : Worker .NET
dotnet run --project src/ChronoHook.Worker

# Terminal 3 : API ASP.NET Core (sur http://localhost:5080)
ASPNETCORE_URLS=http://localhost:5080 dotnet run --project src/ChronoHook.Api
```

---

## Scénarios à tester avec `curl`

*(Si vous utilisez l'Option A en Docker, l'URL interne du mock depuis le Worker est `http://mock-target:8080/...`. En Option B en local, utilisez `http://localhost:5090/...`.)*

### 1. Créer un job HTTP toutes les minutes (succès 200 OK)
```bash
curl -X POST http://localhost:5080/jobs \
  -H "Content-Type: application/json" \
  -d '{
    "jobId": "ping-ok",
    "cronExpression": "* * * * *",
    "url": "http://mock-target:8080/webhooks/ok",
    "method": "POST",
    "timeZone": "Europe/Paris",
    "jitterSeconds": 2,
    "overlapPolicy": "Skip"
  }'
```

### 2. Tester la résilience sur un endpoint instable (2 × HTTP 503 avec `Retry-After`, puis 200 OK)
```bash
curl -X POST http://localhost:5080/jobs \
  -H "Content-Type: application/json" \
  -d '{
    "jobId": "sync-flaky",
    "cronExpression": "*/2 * * * *",
    "url": "http://mock-target:8080/webhooks/flaky/2",
    "maxAttempts": 5
  }'

# Déclencher immédiatement sans attendre le prochain tick cron :
curl -X POST http://localhost:5080/jobs/sync-flaky/trigger
```
Ouvrez la Temporal Web UI (`http://localhost:8080` ou `:8233`) puis `http://localhost:5090/history` : observez la même `Idempotency-Key` sur les 3 tentatives, puis le passage en `Completed` !

### 3. Tester le Fail-Fast (HTTP 400 NonRetryable) + Webhook d'alerte
```bash
curl -X POST http://localhost:5080/jobs \
  -H "Content-Type: application/json" \
  -d '{
    "jobId": "bad-request-demo",
    "cronExpression": "0 0 * * *",
    "url": "http://mock-target:8080/webhooks/error400",
    "alertWebhookUrl": "http://mock-target:8080/webhooks/alert",
    "maxAttempts": 5,
    "pauseOnFailure": true
  }'

curl -X POST http://localhost:5080/jobs/bad-request-demo/trigger
```
Observez que l'Activity échoue dès le **1er essai** (zéro retry inutile), que `/webhooks/alert` reçoit l'alerte JSON, et que le Schedule se met automatiquement en pause (`pauseOnFailure: true`).

### 4. Piloter les jobs (lister, pause, reprise, suppression)
```bash
curl http://localhost:5080/jobs
curl http://localhost:5080/jobs/ping-ok
curl -X POST http://localhost:5080/jobs/ping-ok/pause -H "Content-Type: application/json" -d '{"reason":"Maintenance API"}'
curl -X POST http://localhost:5080/jobs/ping-ok/unpause
curl -X DELETE http://localhost:5080/jobs/ping-ok
```

---

## Lancer la suite de tests automatisés xUnit

```bash
dotnet test
```
Les **11 tests** valident :
- `HttpCallActivitiesTests` (`ActivityEnvironment` : 200 OK + `Idempotency-Key`, 503 retryable + `Retry-After`, 400 non-retryable)
- `HttpJobWorkflowTests` (`WorkflowEnvironment.StartTimeSkippingAsync()` : retries 503, fail-fast 400 + webhook d'alerte, `SupervisedHttpJobWorkflow` Signals/Queries/Updates)
- `AesGcmPayloadCodecTests` (chiffrement/déchiffrement client-side AES-256-GCM)
- `AdvancedPatternsTests` (`TenantContextInterceptor` Client+Worker, `SagaHttpJobWorkflow` avec compensations LIFO, `AsyncActivityCompletion` via `TaskToken`, et non-régression `WorkflowReplayer` sur Event History JSON capturée).
