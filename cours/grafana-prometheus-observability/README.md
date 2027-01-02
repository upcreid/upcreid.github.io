# Prometheus & Grafana — Observabilité, PromQL, Alerting et Dashboards As-Code

Cours complet hors-ligne (**7h30**) sur **Prometheus** et **Grafana**, construit autour du projet fil rouge **PulseShop** : une API ASP.NET Core instrumentée (`/metrics` OpenTelemetry), un générateur de trafic + injection de chaos, Prometheus avec Recording & Alerting Rules testées via `promtool`, Alertmanager, OpenTelemetry Collector et Grafana auto-provisionné as-code en Docker Compose.

## Ouvrir le cours

Ouvrez directement [`index.html`](./index.html) dans votre navigateur (100 % compatible `file://`, sans serveur web ni build requis).

```bash
open index.html
```

## Programme (10 chapitres · 29 sous-chapitres · 7h30 · 145 questions de quiz)

1. **Architecture Prometheus & Modèle de données Time-Series** *(34 min)* — modèle Pull/Push, TSDB/WAL, cardinalité, Counter/Gauge/Histogram/Native Histograms.
2. **Instrumenter son application (PulseShop) et configurer le Scraping** *(35 min)* — RED/USE/Golden Signals, `.NET System.Diagnostics.Metrics` + OpenTelemetry, `prometheus.yml`, Exporters et `relabel_configs`.
3. **Maîtriser PromQL de A à Z** *(39 min)* — Instant vs Range Vectors, `rate`/`irate`/`increase`, agrégations, jointures `group_left`, `histogram_quantile` et sous-requêtes.
4. **Recording Rules, Alerting Rules et tests unitaires `promtool`** *(34 min)* — convention `level:metric:operations`, `for`/`keep_firing_for`, tests CI `promtool test rules`.
5. **Alertmanager : Routage, Groupement, Inhibition et Silences** *(32 min)* — déduplication HA, `group_by`/`group_wait`, arbre `route` + `continue`, `inhibit_rules`, silences et `mute_time_intervals`.
6. **Construire des Dashboards Grafana efficaces et dynamiques** *(36 min)* — `$__rate_interval`, variables `label_values`, Transformations & Overrides, Provisioning as-code et Grafana Unified Alerting.
7. **SLOs, Burn Rate Alerting et Passage à l'échelle en Production** *(30 min)* — SLI/SLO/Error Budget, alertes Multi-Window Multi-Burn-Rate (simulateur interactif), Remote Write, Mimir/Thanos, Watchdog et checklist prod.
8. **Internals TSDB, Staleness et PromQL Expert** *(70 min)* — Index inversé Postings, Chunks Gorilla/XOR, Out-of-Order Ingestion, `StaleNaN`, `absent_over_time`, `predict_linear`, `hashmod` et `ServiceMonitor`.
9. **Observabilité Corrélée (Stack LGTM : Prometheus, Loki, Tempo & Exemplars)** *(70 min)* — Exemplars OpenMetrics, corrélation Loki/Tempo (Derived Fields, Span Metrics) et OpenTelemetry Collector (`memory_limiter`, `tail_sampling`).
10. **Scaling distribué (Mimir/Thanos), Dashboards-as-Code & FinOps** *(70 min)* — Write/Read Path Mimir, Grafonnet & Foundation SDK, `query_log`, FinOps des métriques et simulateur de Sizing TSDB.

## Lab compagnon exécutable (`labs/`)

Le dossier [`labs/`](./labs/README.md) contient toute la stack Docker prête à démarrer (`docker compose up --build`) :
- `PulseShop.Api` (.NET 8 + OpenTelemetry Prometheus `/metrics` + endpoints `/chaos/errors`, `/chaos/latency`, `/alerts/webhook`)
- Générateur de trafic continu (`traffic-gen`) pour animer les graphes immédiatement
- `Prometheus` + `Node Exporter` + Recording/Alerting Rules + **tests unitaires `promtool test rules`**
- `Alertmanager` (routage, groupement, inhibition)
- `Grafana` avec Datasource Prometheus + **2 Dashboards JSON auto-provisionnés** !
