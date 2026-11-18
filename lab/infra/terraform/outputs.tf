output "service_uris" {
  value = {
    for name, service in google_cloud_run_v2_service.lab : name => service.uri
  }
}
