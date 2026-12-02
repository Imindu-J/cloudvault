terraform {
  required_providers {
    aws = {
      source  = "hashicorp/aws"
      version = "~> 6.0"
    }
  }
}

variable "aws_region" {
  type = string
}

provider "aws" {
  region = var.aws_region
}

data "aws_caller_identity" "current" {}

variable "instance_type" {
  type = string
}

variable "ami_id" {
  type = string
}

variable "subnet_id" {
  type = string
}

data "aws_subnet" "selected" {
  id = var.subnet_id
}

resource "aws_security_group" "lab" {
  name_prefix = "cloudvault-lab-"
  description = "CloudVault Terraform lab"
  vpc_id      = data.aws_subnet.selected.vpc_id
}

resource "aws_instance" "cloudvault" {
  ami                         = var.ami_id
  instance_type               = var.instance_type
  subnet_id                   = var.subnet_id
  vpc_security_group_ids      = [aws_security_group.lab.id]
  associate_public_ip_address = true

  credit_specification {
    cpu_credits = "standard"
  }

  root_block_device {
    volume_type           = "gp3"
    volume_size           = 8
    delete_on_termination = true
  }

  tags = {
    Name = "cloudvault-lab-renamed"
  }
}

output "public_ip" {
  value = aws_instance.cloudvault.public_ip
}
