output "vpc_id" {
  description = "ID du VPC créé"
  value       = module.vpc.vpc_id
}

output "private_subnet_ids" {
  description = "Subnets privés (/20 par AZ) prêts pour EKS"
  value       = module.vpc.private_subnets
}

output "public_subnet_ids" {
  description = "Subnets publics (ALB / NAT)"
  value       = module.vpc.public_subnets
}

output "s3_gateway_endpoint_id" {
  description = "ID du Gateway Endpoint S3 (gratuit)"
  value       = aws_vpc_endpoint.s3.id
}
