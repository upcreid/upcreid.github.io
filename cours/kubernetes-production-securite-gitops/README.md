# Kubernetes en Production — Sécurité, Autoscaling, GitOps & Platform Engineering (Masterclass 7h00)

Cours web statique autonome et interactif dédié à l'exploitation avancée de **Kubernetes en production** : sécurité Zero-Trust, autoscaling multi-couches, GitOps, observabilité, Cilium eBPF, CRDs & Operators, FinOps, Disaster Recovery et préparation CKA / CKAD / CKS.

## Ouvrir le cours

Ouvre directement [`index.html`](./index.html) dans ton navigateur (100 % hors-ligne, compatible `file://`, aucun serveur requis).

## Programme (10 chapitres · 30 sous-chapitres · 90 sections · 122 questions · 7h00)

1. **Identité, Authentification & RBAC** (42 min) — Pipeline `kube-apiserver` (AuthN/AuthZ/Admission), OIDC vs X.509, `ServiceAccount` & Projected Tokens, `Role`/`ClusterRole`, `kubectl auth can-i` et Audit Policy.
2. **Sécurité Runtime, Réseau Zero-Trust & Admission** (44 min) — `SecurityContext`, Pod Security Standards (`restricted`), `NetworkPolicies` Default-Deny, Kyverno, `ValidatingAdmissionPolicy` (CEL) et Supply Chain Cosign.
3. **Autoscaling Multi-Couches : HPA, VPA, KEDA & Karpenter** (44 min) — Formule HPA & `behavior`, VPA right-sizing, KEDA (`ScaledObject` 0→N & `ScaledJob`), Cluster Autoscaler vs Karpenter (`NodePool` & consolidation).
4. **GitOps en Production avec Argo CD & Progressive Delivery** (44 min) — Modèle Pull vs Push, `Application`, `ApplicationSet`, Sync Waves & Hooks, Drift Detection / `selfHeal`, Argo Rollouts Canary & `AnalysisTemplate`.
5. **Observabilité Kubernetes de Production** (40 min) — `kube-state-metrics`, `cAdvisor`, `node-exporter`, Prometheus Operator (`ServiceMonitor`, `PrometheusRule`), logs JSON DaemonSet & OpenTelemetry Operator.
6. **Réseau Avancé : eBPF, Cilium, Hubble & Service Mesh** (42 min) — Limites d'`iptables`, Cilium eBPF Socket LB, identités cryptographiques, Hubble, `CiliumNetworkPolicy` (L7 / `toFQDNs`), WireGuard & Istio Ambient.
7. **Étendre Kubernetes : CRDs, Contrôleurs & Operators** (44 min) — OpenAPI v3 CRD, `/status`, CEL, `SharedInformer`/Cache/Workqueue, `ownerReferences` vs `Finalizers`, Leader Election & Operator idempotent en C# .NET / Go.
8. **Multi-Tenancy, Quotas, Isolation & FinOps** (40 min) — `ResourceQuota`, `LimitRange`, `PriorityClass` & Preemption, Soft vs Hard Multi-Tenancy (`vCluster`), FinOps & OpenCost.
9. **Exploitation Control Plane, PKI, Upgrades & Disaster Recovery** (40 min) — Quorum Raft `etcd`, `etcdctl snapshot save/restore`, KMS encryption at-rest, PKI `kubeadm certs`, Version Skew Policy, `cordon`/`drain` zero-downtime & Velero.
10. **Architecture Production, Multi-Clusters & Préparation CKA / CKAD / CKS** (40 min) — Topologies multi-clusters, checklist Go-Live, pièges classiques, productivité `kubectl` et liens vers les labs.

## Labs pratiques compagnon

Retrouve les manifestes **RBAC / PSS / NetworkPolicies / Kyverno**, **HPA / KEDA / Karpenter / Quotas**, **Argo CD / Rollouts**, **ServiceMonitor / Cilium L7** et l'**Operator C# .NET 8 testé par xUnit** dans [`labs/README.md`](./labs/README.md).
