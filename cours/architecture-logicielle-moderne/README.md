# Architecture Logicielle Moderne — Cours Encyclopédique Senior & Architecte (C# / .NET)

Cours autonome de référence couvrant l'ensemble des patterns modernes d'architecture logicielle illustrés en **C# / .NET moderne** autour d'un fil rouge concret progressif (**NovaCommerce** : Commandes, Catalogue, Paiements, Expéditions) : des fondations et limites du N-tiers jusqu'au DDD, Architecture Hexagonale & Clean, Vertical Slice, Monolithe Modulaire, CQRS/Event Sourcing/Outbox, Microservices & Sagas, Migration Legacy (Strangler Fig), Fitness Functions (`NetArchTest`), Modèle C4 et ADR.

---

## Ouvrir le cours interactif (100 % hors-ligne)

Ouvrez directement [`index.html`](./index.html) dans un navigateur moderne — aucun serveur requis, progression, favoris et notes sauvegardés dans `localStorage`, mode clair/sombre, schémas animés *Flow Stage*, calculateurs d'architecture interactifs, lexique contextuel au survol et questionnaires de validation à la fin de chaque sous-chapitre :

```bash
open index.html       # macOS
# ou xdg-open index.html (Linux)
```

---

## Programme complet (~9h 30 · 9 chapitres · 36 sous-chapitres · 180 questions)

1. **Chapitre 1 — Fondations de l'Architecture Logicielle & Échec du N-Tiers** *(60 min)* : compromis & ISO 25010, Loi de Conway, couplage/cohésion/connascence (+ calculateur), limites du N-tiers sur NovaCommerce, Inversion de Dépendance (DIP) & SOLID.
2. **Chapitre 2 — Domain-Driven Design (DDD) : Stratégique & Tactique** *(66 min)* : Ubiquitous Language, sous-domaines & Bounded Contexts, Context Mapping & Anti-Corruption Layer (ACL), Value Objects/Entities/Aggregates en C#, Domain Events & Repositories.
3. **Chapitre 3 — Protéger le Cœur Métier : Hexagonale, Clean & Onion Architecture** *(64 min)* : Ports primaires/secondaires & Adapters, implémentation .NET + Fakes en mémoire, Clean Architecture & Dependency Rule, nuances et anti-over-engineering.
4. **Chapitre 4 — Penser par Cas d'Usage : Vertical Slice Architecture** *(60 min)* : friction des couches horizontales, tranches verticales ASP.NET Minimal APIs + EF/Dapper, complexité adaptée & Pipeline Behaviors, hybridation avec l'Hexagonale.
5. **Chapitre 5 — Scaler sans se Brûler : le Monolithe Modulaire** *(64 min)* : « Monolith First » & taxe distribuée (+ calculateur), modules `.NET internal` & `Contracts`, isolation SQL par schémas dédiés, combinaison Macro + Micro.
6. **Chapitre 6 — CQRS, Event Sourcing & Architectures Orientées Événements (EDA)** *(68 min)* : CQRS pragmatique EF Core/Dapper, les 4 visages EDA (Martin Fowler), Event Sourcing (Replay, Snapshots, Upcasting, Crypto-Shredding + calculateur), Dual Write & Transactional Outbox/Inbox/Debezium (+ calculateur).
7. **Chapitre 7 — Microservices, Contrats d'API & Patterns Distribués** *(66 min)* : critères d'extraction, Sagas (Chorégraphie vs Orchestration MassTransit), REST/gRPC/GraphQL/AsyncAPI & Contract Testing (Pact), API Gateway, BFF & Polly v8.
8. **Chapitre 8 — Faire Évoluer un Legacy : Migration Progressive & Refactoring Architectural** *(62 min)* : échec du Big Bang Rewrite, Strangler Fig avec YARP (.NET) (+ calculateur), Branch by Abstraction & Parallel Run (Scientist .NET), déconstruction de base de données (Expand & Contract, Vues & CDC).
9. **Chapitre 9 — Gouvernance, Tests d'Architecture (Fitness Functions) & Leadership d'Architecte** *(60 min)* : Fitness Functions en CI, tests d'architecture C# (`NetArchTest` / `ArchUnitNET`), Modèle C4, ADR & RFC, matrice globale de décision et posture *Architect Elevator*.
