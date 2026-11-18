data "google_project" "current" {}

resource "google_project_service" "run" {
  service            = "run.googleapis.com"
  disable_on_destroy = false
}

resource "google_project_service" "secretmanager" {
  service            = "secretmanager.googleapis.com"
  disable_on_destroy = false
}

resource "google_project_service" "billingbudgets" {
  service            = "billingbudgets.googleapis.com"
  disable_on_destroy = false
}

locals {
  services = {
    orchestrator = {
      image = var.orchestrator_image
      port  = 4000
    }
    mcp-server = {
      image = var.mcp_image
      port  = 5001
    }
    indexer = {
      image = var.indexer_image
      port  = 8080
    }
  }
}

resource "google_secret_manager_secret" "lab" {
  for_each  = toset(var.secret_ids)
  secret_id = lower(replace(each.value, "_", "-"))

  replication {
    auto {}
  }

  depends_on = [google_project_service.secretmanager]
}

resource "google_secret_manager_secret_iam_member" "runtime" {
  for_each  = google_secret_manager_secret.lab
  secret_id = each.value.id
  role      = "roles/secretmanager.secretAccessor"
  member    = "serviceAccount:${data.google_project.current.number}-compute@developer.gserviceaccount.com"
}

resource "google_cloud_run_v2_service" "lab" {
  for_each            = local.services
  name                = each.key
  location            = var.region
  ingress             = "INGRESS_TRAFFIC_ALL"
  deletion_protection = false

  template {
    scaling {
      min_instance_count = 0
      max_instance_count = 2
    }

    containers {
      image = each.value.image

      ports {
        container_port = each.value.port
      }

      resources {
        limits = {
          cpu    = "1"
          memory = "512Mi"
        }
      }

      dynamic "env" {
        for_each = google_secret_manager_secret.lab
        content {
          name = upper(replace(env.key, "-", "_"))
          value_source {
            secret_key_ref {
              secret  = env.value.secret_id
              version = "latest"
            }
          }
        }
      }
    }
  }

  depends_on = [google_project_service.run]
}

resource "google_billing_budget" "lab" {
  billing_account = var.billing_account_id
  display_name    = "sai-ai-systems-lab 400 INR"

  amount {
    specified_amount {
      currency_code = "INR"
      units         = "400"
    }
  }

  threshold_rules {
    threshold_percent = 0.5
  }

  threshold_rules {
    threshold_percent = 1.0
  }

  depends_on = [google_project_service.billingbudgets]
}
