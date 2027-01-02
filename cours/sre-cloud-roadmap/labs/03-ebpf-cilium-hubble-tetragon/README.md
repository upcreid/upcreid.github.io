# Lab 03 — eBPF 100 % local (0 €) : Cilium, Hubble & Tetragon

Correspond au **Chapitre 3** du cours. Tourne intégralement sur ta machine Linux avec Docker + `kind`.

## Prérequis
- `docker`, `kind`, `kubectl`, `helm`, `cilium` CLI, `hubble` CLI.

## 1. Créer un cluster Kubernetes sans CNI ni kube-proxy
```bash
kind create cluster --config kind-config.yaml
```

## 2. Installer Cilium en mode kube-proxy replacement + Hubble UI
```bash
cilium install \
  --set kubeProxyReplacement=true \
  --set hubble.enabled=true \
  --set hubble.relay.enabled=true \
  --set hubble.ui.enabled=true

cilium status --wait
```

## 3. Installer Tetragon (sécurité runtime eBPF)
```bash
helm repo add cilium https://helm.cilium.io/
helm repo update
helm install tetragon cilium/tetragon -n kube-system
kubectl rollout status -n kube-system ds/tetragon -w
```

## 4. Tester les politiques L7 et le blocage synchrone Tetragon
```bash
kubectl apply -f policies.yaml

# Observer les flux réseau L3/L4/L7 en temps réel :
cilium hubble port-forward &
hubble observe --follow

# Ouvrir la Service Map Hubble UI dans ton navigateur :
cilium hubble ui

# Observer les événements noyau Tetragon :
kubectl logs -n kube-system -l app.kubernetes.io/name=tetragon -c export-stdout -f
```

## Nettoyage
```bash
kind delete cluster --name ebpf-lab
```
