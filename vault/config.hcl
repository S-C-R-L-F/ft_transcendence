# Stockage chiffrement 'volume'
storage "file" {
	path 		= "/vault/file"
}
# Listen on 8200 port | Disable https between Django & Vault (cause network backend)
listener "tcp" {
	address 	= "0.0.0.0:8200"
	tls_disable	= true
}

api_addr		= "http://vault:8200"
# Activate web interface of Vault 
disable_mlock		= true
ui			= true
