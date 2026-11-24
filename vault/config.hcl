# Stockage chiffrement 'volume'
storage "file" {
	path 		= "/vault/file"
}
# Listen on 8200 port | Disable https between Django & Vault (cause network backend)
listener "tcp" {
	address 	= "0.0.0.0:8200"
  tls_cert_file = "/vault/tls/vault.crt"
  tls_key_file = "/vault/tls/vault.key"
  tls_min_version = "tls12"
}

api_addr		= "https://vault:8200"
# Activate web interface of Vault 
disable_mlock		= true
ui			= true
