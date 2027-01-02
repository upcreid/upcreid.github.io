# Labs Compagnon — Kubernetes Fondamentaux, Architecture & KubeShop

Ce dossier contient tous les manifestes exécutables qui accompagnent le cours **Kubernetes — Fondamentaux, Architecture & Déploiement Applicatif**.

## Prérequis

- `kubectl` (>= 1.28, incluant `kubectl kustomize`)
- `helm` (>= 3.12)
- Optionnel pour exécuter dans un cluster local : `kind` (ou `minikube` / `k3d` / Docker Desktop Kubernetes)

## Structure des labs

```text
labs/
├── kind-config.yaml                 # Cluster Kind 3 nœuds (1 control-plane + 2 workers multi-zones)
├── kustomize/
│   ├── base/                        # Manifestes canoniques KubeShop (Deployment, Service, StatefulSet, PDB, HTTPRoute)
│   └── overlays/
│       ├── dev/                     # Overlay dev (1 réplica, ressources réduites, config dev)
│       └── prod/                    # Overlay prod (3 réplicas, QoS renforcée, config prod)
├── charts/
│   └── kubeshop/                    # Helm Chart complet avec values.schema.json, checksum/config et pre-upgrade hook
└── troubleshooting/                 # 4 manifestes cassés volontairement pour s'entraîner au diagnostic
    ├── 01-pending-resources.yaml
    ├── 02-crashloop-oom.yaml
    ├── 03-service-selector-mismatch.yaml
    └── 04-missing-configmap.yaml
```

---

## Lab 1 — Créer un cluster multi-nœuds Kind (Chapitres 1 & 8)

```bash
kind create cluster --name kubeshop --config labs/kind-config.yaml
kubectl get nodes --show-labels
```

Vérifie les labels de zone (`topology.kubernetes.io/zone=eu-west-1a` et `eu-west-1b`) utilisés par `topologySpreadConstraints`.

---

## Lab 2 — Rendu & Déploiement Kustomize (Chapitres 2, 3, 5, 6, 7, 8 & 9)

### Prévisualiser les manifestes générés (sans cluster requis)

```bash
kubectl kustomize labs/kustomize/overlays/dev
kubectl kustomize labs/kustomize/overlays/prod
```

Compare la différence entre `dev` et `prod` : nombre de réplicas, `resources`, `ConfigMap` avec hash suffixé (qui force le rolling update automatique lors d'un changement de configuration).

### Appliquer sur un cluster local

```bash
kubectl apply -k labs/kustomize/overlays/dev
kubectl -n kubeshop-dev get all,pdb,pvc
```

---

## Lab 3 — Linter, Rendre & Installer le Helm Chart KubeShop (Chapitre 9)

### Valider le Chart et le schéma JSON (sans cluster requis)

```bash
helm lint labs/charts/kubeshop
helm lint labs/charts/kubeshop -f labs/charts/kubeshop/values-prod.yaml
helm template kubeshop labs/charts/kubeshop -f labs/charts/kubeshop/values-prod.yaml
```

Observe dans le rendu YAML :
1. L'annotation `checksum/config` sur le Pod template (déclenche un rollout si `configmap.yaml` change).
2. Le `Job` annoté `"helm.sh/hook": pre-upgrade` pour les migrations de schéma.
3. La validation automatique par `values.schema.json` (essaie `--set replicaCount=0` pour voir Helm rejeter la release avant d'appeler l'API Server).

### Installer / Mettre à jour / Rollback sur un cluster

```bash
helm upgrade --install kubeshop labs/charts/kubeshop -n kubeshop-helm --create-namespace
helm history kubeshop -n kubeshop-helm
```

---

## Lab 4 — Scénarios de Troubleshooting guidé (Chapitre 10)

Crée un namespace isolé et applique un scénario à la fois :

```bash
kubectl create namespace k8s-debug
```

1. **`01-pending-resources.yaml`** : Pourquoi le Pod reste-t-il `Pending` ? (`kubectl describe pod`, `Events`, `FailedScheduling`).
2. **`02-crashloop-oom.yaml`** : Pourquoi le conteneur redémarre-t-il avec `Exit Code 137` (`OOMKilled`) ?
3. **`03-service-selector-mismatch.yaml`** : Le Pod est `Running 1/1`, pourtant le `Service` ne route aucun trafic (`kubectl get endpointslice`).
4. **`04-missing-configmap.yaml`** : Le Pod bloque sur `CreateContainerConfigError` (`kubectl describe pod`).

Nettoyage :

```bash
kubectl delete namespace k8s-debug
```
