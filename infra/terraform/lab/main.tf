variable "environment" {
  type    = string
  default = "local"
}

locals {
  name = "cloudvault-${var.environment}"
}

resource "terraform_data" "deployment" {
  input = local.name
}

output "deployment_name" {
  value = terraform_data.deployment.output
}