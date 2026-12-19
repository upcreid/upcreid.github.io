# SRE Senior → Cloud (AWS), eBPF & Infra IA

Parcours complet, autonome et prêt pour GitHub conçu pour un **SRE expérimenté venant du bare-metal** qui souhaite maîtriser les standards 2027 : **AWS & FinOps**, **Kubernetes Cloud (EKS, Karpenter, ArgoCD, Gateway API)**, **eBPF (Cilium, Hubble, Tetragon)**, **Infra IA/ML (vLLM, GPU Operator, MIG, KEDA)** et **Entretiens Staff SRE**.

---

## 1. Ouvrir le cours interactif (100 % hors-ligne)

Ouvre simplement [`index.html`](./index.html) dans ton navigateur (Firefox, Chrome, Brave, Safari) — aucun serveur requis, progression et notes sauvegardées dans `localStorage`, mode clair/sombre, schémas animés *Flow Stage*, glossaire au survol et quiz interactifs à chaque sous-chapitre :

```bash
xdg-open index.html   # Linux
# ou ouvre directement : file:///home/creid/Projects/sre-cloud-roadmap/index.html
```

### Programme du cours (~3h47 · 5 chapitres · 15 sous-chapitres · 60 questions)
1. **Chapitre 1 — Cloud Public AWS & FinOps** (48 min) : VPC Multi-AZ, NAT vs Gateway Endpoint, IAM/STS/PrivateLink, Terraform/OpenTofu & FinOps.
2. **Chapitre 2 — Kubernetes Managé, Platform Engineering & Observabilité** (46 min) : Amazon EKS, Pod Identity, Karpenter, Gateway API, ArgoCD GitOps, OpenTelemetry & SLO Burn Rate.
3. **Chapitre 3 — eBPF dans le noyau Linux** (45 min) : Vérificateur/JIT/Maps/XDP, Cilium kube-proxy replacement & L7, Hubble & Tetragon.
4. **Chapitre 4 — Infrastructure IA / ML** (46 min) : Prefill/Decode, PagedAttention & vLLM, NVIDIA GPU Operator & MIG, métriques TTFT/ITL, KEDA & FinOps GPU.
5. **Chapitre 5 — Entretiens Senior / Staff SRE & Plan 6 Mois** (42 min) : System Design Infra, Coding SRE (Python/Go), Storytelling STAR & feuille de route AWS SAA-C03.

---

## 2. Les 5 Labs pratiques (prêts pour GitHub)

| Dossier | Thème | Coût estimé |
|---|---|---|
| [`labs/01-aws-vpc-terraform/`](./labs/01-aws-vpc-terraform/) | VPC Multi-AZ AWS, subnets publics/privés, S3 Gateway Endpoint, alerte Budget 20 $/mois | ~0–5 $/mois (`terraform destroy` après session) |
| [`labs/02-eks-karpenter-argocd/`](./labs/02-eks-karpenter-argocd/) | EKS + Pod Identity + Karpenter Spot/On-Demand + Gateway API + ArgoCD GitOps | ~5–10 $/mois (détruire après session) |
| [`labs/03-ebpf-cilium-hubble-tetragon/`](./labs/03-ebpf-cilium-hubble-tetragon/) | Cluster local `kind` sans `kube-proxy`, Cilium, Hubble UI, `CiliumNetworkPolicy` & `TracingPolicy` Tetragon | **0 € (100 % local)** |
| [`labs/04-ai-ml-infra-vllm/`](./labs/04-ai-ml-infra-vllm/) | Manifests vLLM + MIG + Prometheus `ServiceMonitor` + KEDA `ScaledObject` + script load-test TTFT/ITL | ~2 $ ponctuel (1–2h sur 1 GPU) |
| [`labs/05-sre-interview-prep/`](./labs/05-sre-interview-prep/) | Scripts SRE Python/Go (streaming logs, retry+jitter, worker pool), templates System Design & STAR | **0 € (100 % local)** |

---

## 3. Pousser sur GitHub

```bash
git init
git add .
git commit -m "Initial SRE Cloud, eBPF & AI Infra roadmap and labs"
# Crée un repo sur GitHub puis :
git remote add origin git@github.com:<ton-user>/sre-cloud-roadmap.git
git branch -M main
git push -u origin main
```
