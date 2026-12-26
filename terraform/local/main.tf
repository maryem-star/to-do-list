terraform {
  required_providers {
    docker = {
      source  = "kreuzwerker/docker"
      version = "~> 3.0"
    }
  }
}

provider "docker" {}

resource "docker_volume" "data" {
  name = "todo-data-staging"
}

resource "docker_container" "app" {
  name    = "todo-app-staging"
  image   = "todo-app:latest"
  restart = "unless-stopped"
  env     = ["APP_ENV=staging"]

  ports {
    internal = 3000
    external = 8090
  }

  volumes {
    volume_name    = docker_volume.data.name
    container_path = "/etc/todos"
  }
}

output "url" {
  value = "http://localhost:8090"
}
