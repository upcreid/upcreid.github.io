# Kubernetes — Fondamentaux, Architecture & Déploiement Applicatif (Masterclass 7h00)

Cours web statique autonome et interactif dédié à la maîtrise de **Kubernetes** de zéro jusqu'au déploiement applicatif propre en production, articulé autour du fil rouge **KubeShop**.

## Ouvrir le cours

Ouvre directement [`index.html`](./index.html) dans ton navigateur (100 % hors-ligne, compatible `file://`, aucun serveur requis).

## Programme (10 chapitres · 30 sous-chapitres · 90 sections · 150 questions · 7h00)

1. **Pourquoi Kubernetes & Anatomie du Control Plane** (42 min) — Boucle de réconciliation, `kube-apiserver`, `etcd`, `kube-scheduler`, `kube-controller-manager`, `kubelet`, `kube-proxy`, CRI/CNI/CSI.
2. **Pods, Cycle de vie & Probes** (44 min) — Modèle Pod, Init/Sidecar natifs, `startupProbe`, `readinessProbe`, `livenessProbe`, `SIGTERM`/`preStop` et Graceful Shutdown.
3. **Workloads Stateless & Batch** (42 min) — `Deployment`, `ReplicaSet`, Rolling Update (`maxSurge`/`maxUnavailable`), `DaemonSet`, `Job`, `CronJob`.
4. **Configuration & Secrets** (38 min) — `ConfigMap`, `Secret`, `envFrom`, volumes montés, rotation, limites de base64, External Secrets / CSI.
5. **Networking Kubernetes : CNI, Services & DNS** (44 min) — Modèle réseau plat, `ClusterIP`, `NodePort`, `LoadBalancer`, Headless Services, `EndpointSlice`, `kube-proxy` (iptables/IPVS) et CoreDNS.
6. **Exposition HTTP/L7 : Ingress & Gateway API** (40 min) — `Ingress` vs **Gateway API** (`GatewayClass`, `Gateway`, `HTTPRoute`), TLS, routage canary pondéré.
7. **Stockage Persistant & Workloads Stateful** (44 min) — `PV`, `PVC`, `StorageClass`, Provisionnement dynamique CSI, `StatefulSet` (identités réseau stables, `volumeClaimTemplates`).
8. **Scheduling, Ressources, QoS & Haute Disponibilité** (44 min) — `requests`/`limits`, classes QoS (`Guaranteed`/`Burstable`/`BestEffort`), CPU throttling vs OOMKill (137), Affinity, Taints/Tolerations, `TopologySpreadConstraints`, `PodDisruptionBudget`.
9. **Packaging & Déploiement : Kustomize & Helm** (42 min) — `kubectl apply` / Server-Side Apply, Kustomize Bases & Overlays, Helm Charts, templates, `checksum/config`, hooks et `values.schema.json`.
10. **Troubleshooting Systématique & Projet KubeShop** (40 min) — Diagnostic de `Pending`, `ImagePullBackOff`, `CrashLoopBackOff`, `OOMKilled`, `CreateContainerConfigError`, `kubectl debug`, et liens vers les labs.

## Labs pratiques compagnon

Retrouve les manifestes **Kind**, **Kustomize**, le **Helm Chart KubeShop** et les **4 scénarios de dépannage** dans [`labs/README.md`](./labs/README.md).
