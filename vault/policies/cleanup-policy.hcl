# Policy of the cleanup service
# Read-only, its own secrets only (db password of the "cleanup" user)

path "secret/data/cleanup" {
  capabilities = ["read"]
}
