variable "project_id" {
  type        = string
  description = "GCP project that hosts the lab."
}

variable "region" {
  type        = string
  description = "Cloud Run region."
  default     = "asia-south1"
}

variable "billing_account_id" {
  type        = string
  description = "Billing account that receives the ₹400 budget alert."
}

variable "orchestrator_image" {
  type        = string
  description = "Container image for the NestJS orchestrator."
}

variable "mcp_image" {
  type        = string
  description = "Container image for the stateless MCP server."
}

variable "indexer_image" {
  type        = string
  description = "Container image for the BullMQ index worker."
}

variable "secret_ids" {
  type        = list(string)
  description = "Secret Manager ids mounted into every service. Add versions out of band; Terraform does not store secret values."
  default = [
    "GEMINI_API_KEY",
    "DATABASE_URL",
    "REDIS_URL",
    "UPSTASH_REDIS_REST_URL",
    "UPSTASH_REDIS_REST_TOKEN",
    "PINECONE_API_KEY",
    "PINECONE_INDEX_HOST",
    "LANGFUSE_PUBLIC_KEY",
    "LANGFUSE_SECRET_KEY",
  ]
}
