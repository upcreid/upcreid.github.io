# Lab 01 — AWS VPC Multi-AZ, Gateway Endpoint S3 & Alerte FinOps

Correspond au **Chapitre 1** du cours.

## Ce que ce lab déploie
- Un **VPC `/16`** sur 3 Availability Zones (`eu-west-1a/b/c`).
- 3 subnets publics (`/24`) et 3 subnets privés (`/20`, soit 4 091 IPs utilisables par AZ, tagués pour EKS et Karpenter).
- Une **NAT Gateway** unique (`single_nat_gateway = true` pour limiter les coûts en labo).
- Un **VPC Gateway Endpoint S3** (0 $/GB) injecté dans les tables de routage privées.
- Une alerte **AWS Budgets** à **20 $/mois** (notification à 80 % réel et 100 % prévisionnel).

## Prérequis
- `terraform` (>= 1.10) ou `tofu`
- `aws` CLI configuré via **AWS IAM Identity Center (SSO)** ou rôle STS (`aws sts get-caller-identity`).

## Exécution
```bash
cp terraform.tfvars.example terraform.tfvars
# Édite alert_email dans terraform.tfvars

terraform init
terraform plan
terraform apply
```

## Vérifications recommandées
1. Dans la console AWS → **VPC → Route Tables**, observe la route `pl-xxxxxxxx → vpce-...` (S3 Gateway Endpoint) sur la table privée.
2. Vérifie que ton alerte est active dans **Billing and Cost Management → Budgets**.

## Nettoyage (important pour garder 0 $ de facture)
```bash
terraform destroy
```
