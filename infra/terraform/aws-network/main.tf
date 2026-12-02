terraform {
  required_providers {
    aws = {
      source = "hashicorp/aws"
    }
  }
}

variable "aws_region" {
  type = string
}

provider "aws" {
  region = var.aws_region
}

variable "instance_type" {
  type = string
}

variable "ami_id" {
  type = string
}

module "network" {
  source = "./modules/network"
}

module "compute" {
  source            = "./modules/compute"
  ami_id            = var.ami_id
  instance_type     = var.instance_type
  subnet_id         = module.network.subnet_id
  security_group_id = module.network.security_group_id
}

output "public_ip" {
  value = module.compute.public_ip
}