variable "aws_region" {
  description = "Région AWS cible (eu-west-1 Irlande ou eu-west-3 Paris)"
  type        = string
  default     = "eu-west-1"
}

variable "project_name" {
  description = "Préfixe de nommage des ressources"
  type        = string
  default     = "sre-lab"
}

variable "environment" {
  description = "Environnement (lab, staging, prod)"
  type        = string
  default     = "lab"
}

variable "vpc_cidr" {
  description = "Plage CIDR globale du VPC (/16 recommandé pour EKS)"
  type        = string
  default     = "10.0.0.0/16"
}

variable "enable_nat_gateway" {
  description = "Activer la NAT Gateway (~0.045 $/h)"
  type        = bool
  default     = true
}

variable "single_nat_gateway" {
  description = "true en labo pour limiter les coûts, false en prod (1 NAT par AZ)"
  type        = bool
  default     = true
}

variable "monthly_budget_usd" {
  description = "Plafond mensuel d'alerte AWS Budgets (USD)"
  type        = number
  default     = 20
}

variable "alert_email" {
  description = "Adresse email pour les alertes AWS Budgets"
  type        = string
}
