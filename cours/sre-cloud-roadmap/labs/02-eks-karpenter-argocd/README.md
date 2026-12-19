# Lab 02 — Amazon EKS, Pod Identity, Karpenter Spot & ArgoCD GitOps

Correspond au **Chapitre 2** du cours.

## Ce que ce lab contient
- `main.tf` : Cluster **Amazon EKS 1.32**, addon **EKS Pod Identity Agent**, Node Group système ARM Graviton (`t4g.medium`) et module IAM/SQS **Karpenter**.
- `karpenter-nodepool.yaml` : `NodePool` + `EC2NodeClass` Spot/On-Demand avec consolidation FinOps (`WhenEmptyOrUnderutilized`).
- `argocd-and-gateway.yaml` : Exemple d'`Application` ArgoCD (`selfHeal: true`) + `HTTPRoute` Gateway API en canary 90/10.

## Déploiement rapide
```bash
terraform init
terraform apply -var="vpc_id=<VPC_ID_LAB_01>" -var='private_subnet_ids=["subnet-a","subnet-b","subnet-c"]'

# Configurer kubectl
aws eks update-kubeconfig --region eu-west-1 --name sre-lab-eks

# Installer Karpenter via Helm puis appliquer le NodePool
helm upgrade --install karpenter oci://public.ecr.aws/karpenter/karpenter \
  --namespace kube-system --set "settings.clusterName=sre-lab-eks"

# Remplacer REPLACE_WITH_KARPENTER_NODE_ROLE_NAME puis :
kubectl apply -f karpenter-nodepool.yaml
```

## Nettoyage (important : supprimer d'abord les NodePools Karpenter avant terraform destroy)
```bash
kubectl delete nodepool --all
terraform destroy -var="vpc_id=<VPC_ID_LAB_01>" -var='private_subnet_ids=["subnet-a","subnet-b","subnet-c"]'
```
