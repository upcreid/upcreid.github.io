# Guide de préparation Entretiens Senior / Staff SRE

Correspond au **Chapitre 5** du cours.

## 1. Checklist System Design Infra (45 min)
1. **Cadrage (5 min)** : SLO (disponibilité, P99), RTO / RPO, QPS, taille payload, budget.
2. **Ordres de grandeur (5 min)** : bande passante, stockage 1 an, nombre de nœuds.
3. **Architecture High-Level (10 min)** : DNS/Anycast, LB, compute Multi-AZ, cache, BDD, observabilité.
4. **Modes de panne & Résilience (15 min)** : perte d'AZ, perte de région, Retry Storm (Backoff + Jitter), Load Shedding, Circuit Breaker, blast radius.
5. **Opérations & FinOps (10 min)** : déploiement canary, alertes SLO burn rate, postes de coûts Cloud (egress, Spot, Graviton).

## 2. Tes 5 histoires STAR à rédiger (sans jargon interne Criteo)
Remplis ce tableau personnel avant tes entretiens :

| # | Thème | Situation / Enjeu | Mon action / Arbitrage | Résultat chiffré |
|---|---|---|---|---|
| 1 | Incident Sev-1 critique | ... | ... | MTTR réduit de X %, zéro récidive |
| 2 | Migration à zéro coupure | ... | ... | X To / Y QPS migrés sans downtime |
| 3 | Élimination de toil / Plateforme | ... | ... | X h/semaine économisées |
| 4 | Désaccord technique / Leadership | ... | ... | Consensus obtenu par la donnée |
| 5 | Optimisation Perf ou Coûts | ... | ... | -X % latence ou -Y k€/an |

## 3. Code SRE pratique
Exécute et modifie [`sre_patterns.py`](./sre_patterns.py) pour t'entraîner sur :
- Streaming de logs O(1) en mémoire
- Exponential Backoff + Full Jitter
- Worker Pool borné avec gestion d'erreurs
