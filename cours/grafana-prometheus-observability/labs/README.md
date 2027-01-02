# Lab PulseShop — Stack complète Prometheus, Alertmanager & Grafana (Docker)

Ce lab déploie en une commande toute la chaîne d'observabilité étudiée dans le cours :
- **PulseShop.Api** (`.NET 8` + OpenTelemetry Prometheus `/metrics` + endpoints de chaos & webhook receiver) sur `http://localhost:5095`
- **Traffic Generator** : génère automatiquement des appels continus sur `/catalog`, `/orders` et `/checkout`
- **Node Exporter** : métriques système sur `http://localhost:9100/metrics`
- **Prometheus** (avec Recording Rules, Alerting Rules, `--web.enable-lifecycle`, `--web.enable-otlp-receiver`) sur `http://localhost:9090`
- **Alertmanager** (grouping, arbre de routage, `continue: true`, `inhibit_rules`) sur `http://localhost:9093`
- **Grafana** (Datasource `prometheus-main` + **3 dashboards JSON auto-provisionnés** dans le dossier *PulseShop* : RED & Latence, Santé TSDB & Alertes, et **SLO 99.9% & Burn Rate**) sur `http://localhost:3000` (`admin` / `admin` ou accès anonyme direct)
- **OpenTelemetry Collector** (profil optionnel `--profile otel` : `memory_limiter` → `batch` → Prometheus OTLP) sur `:4317` (gRPC) / `:4318` (HTTP)

---

## 1. Démarrer toute la stack

```bash
docker compose up --build

# Ou avec le profil OpenTelemetry Collector (OTLP gRPC :4317 / HTTP :4318 -> Prometheus OTLP) :
docker compose --profile otel up --build
```

Ouvrez ensuite :
- **Grafana** : `http://localhost:3000` → dossier **PulseShop** → *PulseShop — RED, Latence p95 & SLO*
- **Prometheus** : `http://localhost:9090` (onglets **Targets**, **Graph**, **Alerts**, **Status → TSDB Status**)
- **Alertmanager** : `http://localhost:9093`
- **Métriques brutes de l'API** : `http://localhost:5095/metrics`

---

## 2. Scénarios de Chaos Engineering à observer en direct

### Scénario A — Injecter 25 % d'erreurs HTTP 500/503 (déclenche `PulseShopHighErrorRate` + `PulseShopErrorBudgetFastBurn`)
```bash
curl -X POST "http://localhost:5095/chaos/errors?rate=0.25"
```
Observez :
1. Sur Grafana (`:3000`), la courbe *E — Taux d'erreurs 5xx par route* franchit immédiatement la ligne rouge 5 %.
2. Sur Prometheus (`:9090/alerts`), `PulseShopHighErrorRate` passe `Pending` puis `Firing` après 1 min.
3. Sur Alertmanager (`:9093`) et sur `http://localhost:5095/alerts/received`, observez les notifications groupées routées vers `pagerduty` **et** `slack-checkout` grâce à `continue: true` !

### Scénario B — Injecter +700 ms de latence (déclenche `PulseShopHighLatencyP95`)
```bash
curl -X POST "http://localhost:5095/chaos/latency?ms=700"
```
Observez la montée des percentiles `p50 / p95 / p99` sur le graphe Histogram et l'alerte warning `PulseShopHighLatencyP95`.

### Scénario C — Réinitialiser le chaos et vérifier la notification `Resolved`
```bash
curl -X POST "http://localhost:5095/chaos/reset"
```

### Scénario D — Tester l'inhibition (`TargetDown` coupe les `warning`)
```bash
docker compose stop pulseshop-api
# Après ~30s, PulseShopTargetDown passe Firing et inhibe les warnings du service pulseshop !
docker compose start pulseshop-api
```

---

## 3. Valider la config & exécuter les tests unitaires `promtool` et `amtool`

Sans rien installer sur votre poste (via les images officielles Docker) :

```bash
# 1. Valider prometheus.yml et les règles
docker run --rm --entrypoint promtool \
  -v "$(pwd)/prometheus:/etc/prometheus:ro" \
  prom/prometheus:latest check config /etc/prometheus/prometheus.yml

# 2. Lancer les tests unitaires PromQL (pulseshop_rules_test.yml)
docker run --rm --entrypoint promtool \
  -v "$(pwd)/prometheus/rules:/rules:ro" \
  prom/prometheus:latest test rules /rules/pulseshop_rules_test.yml

# 3. Valider alertmanager.yml et simuler le routage
docker run --rm --entrypoint amtool \
  -v "$(pwd)/alertmanager:/etc/alertmanager:ro" \
  prom/alertmanager:latest check-config /etc/alertmanager/alertmanager.yml

docker run --rm --entrypoint amtool \
  -v "$(pwd)/alertmanager:/etc/alertmanager:ro" \
  prom/alertmanager:latest config routes test \
  --config.file=/etc/alertmanager/alertmanager.yml \
  severity=critical team=checkout alertname=PulseShopHighErrorRate
```
