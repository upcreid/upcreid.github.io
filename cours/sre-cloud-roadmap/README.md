# Ingénierie SRE Senior & Staff — Cours Encyclopédique Complet

Cours autonome de référence couvrant l'ensemble des piliers modernes du **Site Reliability Engineering** de niveau Senior et Staff : noyau Linux et performance système, Cloud AWS & FinOps d'ingénierie, Kubernetes en production & Platform Engineering, eBPF (Cilium, Hubble, Tetragon), systèmes distribués & Data SRE, observabilité OpenTelemetry & SLO Burn Rate, sécurité cloud-native & supply chain, infrastructure IA/ML (GPU, vLLM, MIG, DRA, KEDA), gestion d'incidents (ICS), Chaos Engineering et System Design.

---

## Ouvrir le cours interactif (100 % hors-ligne)

Ouvrez directement [`index.html`](./index.html) dans un navigateur moderne (Firefox, Chrome, Safari, Brave) — aucun serveur requis, progression, favoris et notes sauvegardés dans `localStorage`, mode clair/sombre, schémas animés *Flow Stage*, calculateurs interactifs, lexique contextuel au survol et questionnaires de validation à la fin de chaque sous-chapitre :

```bash
open index.html       # macOS
# ou xdg-open index.html (Linux)
```

---

## Programme complet (~11h 40 · 9 chapitres · 36 sous-chapitres · 180 questions)

1. **Chapitre 1 — Fondations Linux, Kernel & Performance Système** *(76 min)* : cgroups v2 & namespaces, scheduler EEVDF, mémoire/Page Cache/OOM/PSI/NUMA, stack TCP & conntrack, diagnostic USE Method, `perf`, `strace` et flamegraphs.
2. **Chapitre 2 — Cloud Public AWS & FinOps d'Ingénierie** *(80 min)* : VPC Multi-AZ & Transit Gateway, IAM/STS/PrivateLink & Landing Zone multi-comptes, Terraform/OpenTofu & blast radius, FinOps, egress & unit economics.
3. **Chapitre 3 — Kubernetes en Production, Platform Engineering & GitOps** *(82 min)* : internals Control Plane & EKS Pod Identity, Karpenter v1/Spot/HPA/VPA/PDB, Gateway API/Envoy/Canary/mTLS, ArgoCD multi-clusters & Golden Paths.
4. **Chapitre 4 — eBPF dans le Noyau Linux : Cilium, Hubble & Tetragon** *(78 min)* : vérificateur statique, JIT, Maps, Ring Buffers & CO-RE/BTF, XDP/TC/Socket LB, Cilium KPR/L7/Cluster Mesh, Hubble & Tetragon.
5. **Chapitre 5 — Systèmes Distribués, Stockage & Data SRE** *(80 min)* : consensus Raft & etcd en production, RDS/Aurora Multi-AZ & PgBouncer, Kafka/SQS/Redis & cache stampede, retries/jitter, circuit breakers & load shedding.
6. **Chapitre 6 — Observabilité Moderne, SLO & Ingénierie de la Fiabilité** *(76 min)* : OpenTelemetry Collector & tail sampling, PromQL/TSDB & haute cardinalité, SLO/Error Budgets & alerting MWMBR, exemplars & profiling continu.
7. **Chapitre 7 — Sécurité Cloud-Native & Supply Chain (DevSecOps)** *(72 min)* : Zero Trust, SPIFFE, Vault/ESO & KMS, Policy-as-Code (Kyverno, OPA Gatekeeper, PSS), SBOM/SLSA/Cosign/Distroless, Seccomp, gVisor & Kata.
8. **Chapitre 8 — Infrastructure IA / ML en Production : GPU, vLLM & Scaling** *(80 min)* : physique Prefill/Decode & KV Cache, vLLM/PagedAttention/Disaggregated Serving, GPU Operator/MIG/DRA/DCGM, TTFT/ITL, KEDA/Cold Start & FinOps GPU.
9. **Chapitre 9 — Incident Management, Chaos Engineering & Architecture Staff SRE** *(76 min)* : Incident Command System (ICS) & MTTR, culture blameless, post-mortems & toil, Chaos Engineering (AWS FIS/Chaos Mesh) & multi-région (RTO/RPO), System Design Staff, RFC & PRR.
