# Labs Compagnon — Kubernetes en Production (Sécurité, Autoscaling, GitOps & Operator .NET 8)

Ce dossier rassemble tous les manifestes de production et le prototype d'**Operator Kubernetes en C# (.NET 8)** qui accompagnent le cours **Kubernetes en Production — Sécurité, Autoscaling, GitOps & Platform Engineering**.

## Structure

```text
labs/
├── 01-security/                  # Namespace PSS restricted, RBAC minimal, NetworkPolicies Zero-Trust, Kyverno
├── 02-autoscaling/               # HPA v2 asymétrique, KEDA ScaledObject, Karpenter NodePool, ResourceQuota/LimitRange
├── 03-gitops-argocd/             # Argo CD Application, ApplicationSet multi-env, Argo Rollouts Canary + AnalysisTemplate
├── 04-observability-cilium/      # Prometheus Operator ServiceMonitor + PrometheusRule, CiliumNetworkPolicy L7/FQDN
└── 05-crd-dotnet-operator/       # CRD OpenAPI v3 + CEL (KubeShopApp) & Operator C# .NET 8 validé par tests xUnit
```

---

## Lab 1 — Sécurité Zero-Trust (Chapitres 1 & 2)

Manifestes prêts à appliquer dans `01-security/` :
- `namespace-pss-restricted.yaml` : active `pod-security.kubernetes.io/enforce: restricted` + `warn` + `audit`.
- `rbac-least-privilege.yaml` : `ServiceAccount` dédié (`automountServiceAccountToken: false`), `Role` de lecture sans `secrets` ni `pods/exec`, et `RoleBinding`.
- `networkpolicies-zerotrust.yaml` : `default-deny-all` (Ingress & Egress), ouverture explicite DNS 53 vers `kube-system`, Gateway → API (`:8080`) et API → PostgreSQL (`:5432`).
- `kyverno-policies.yaml` : `ClusterPolicy` interdisant `:latest` et imposant `requests`/`limits`.

Vérification RBAC sur cluster :
```bash
kubectl apply -f labs/01-security/namespace-pss-restricted.yaml
kubectl apply -f labs/01-security/rbac-least-privilege.yaml
kubectl auth can-i list secrets -n kubeshop-prod --as=system:serviceaccount:kubeshop-prod:kubeshop-auditor-sa
# Résultat attendu : no
kubectl auth can-i get pods/log -n kubeshop-prod --as=system:serviceaccount:kubeshop-prod:kubeshop-auditor-sa
# Résultat attendu : yes
```

---

## Lab 2 — Autoscaling Multi-Couches & Quotas (Chapitres 3 & 8)

- `hpa-kubeshop.yaml` : HPA `autoscaling/v2` avec `behavior` asymétrique (scale-up rapide, scale-down stabilisé 300 s).
- `keda-scaledobject.yaml` : scale-to-zero `0 → 25` piloté par une métrique Prometheus.
- `karpenter-nodepool.yaml` : NodePool Spot + On-Demand + ARM64/AMD64, garde-fou `limits.cpu: "200"` et consolidation FinOps.
- `resourcequota-limitrange.yaml` : budget Namespace + défauts/bornes par conteneur.

---

## Lab 3 — GitOps Argo CD & Progressive Delivery (Chapitre 4)

- `application-kubeshop.yaml` : `Application` Argo CD avec `prune: true`, `selfHeal: true`, `ServerSideApply=true` et `ignoreDifferences` sur `spec.replicas`.
- `applicationset-envs.yaml` : `ApplicationSet` générant automatiquement `dev`, `staging` et `prod`.
- `rollout-canary.yaml` : `Rollout` Canary (`10 % → 50 % → 100 %`) + `AnalysisTemplate` PromQL avec rollback automatique si les erreurs 5xx dépassent 1 %.

---

## Lab 4 — Observabilité & Cilium eBPF L7 (Chapitres 5 & 6)

- `servicemonitor-kubeshop.yaml` : découverte déclarative Prometheus Operator + alertes SLO `PrometheusRule` (CPU throttling & mémoire Working Set).
- `cilium-l7-policy.yaml` : `CiliumNetworkPolicy` combinant filtrage DNS/FQDN (`api.stripe.com`) et règle HTTP L7.

---

## Lab 5 — CRD KubeShopApp & Operator C# .NET 8 (Chapitre 7)

Ce lab est **100 % exécutable localement sans cluster Kubernetes** grâce aux tests unitaires xUnit vérifiant l'idempotence de la boucle `ReconcileAsync()`, la propagation des `OwnerReferences`, le calcul de `Status.ObservedGeneration` et le nettoyage par `Finalizer` :

```bash
cd labs/05-crd-dotnet-operator
dotnet test
```
