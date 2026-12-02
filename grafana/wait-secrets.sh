#!/bin/sh
set -eu

PW_FILE="/run/grafana-secrets/admin_password"
DB="${GF_PATHS_DATA:-/var/lib/grafana}/grafana.db"

# 1. Attendre le fichier écrit par vault-init (60 s maximum)
i=0
until [ -s "$PW_FILE" ]; do
  i=$((i + 1))
  if [ "$i" -ge 60 ]; then
    echo "grafana: $PW_FILE absent après 60 s" >&2
    exit 1
  fi
  sleep 1
done

# 2. Base déjà existante : aligner le mot de passe admin sur Vault
if [ -f "$DB" ]; then
  echo "grafana: base existante, synchronisation du mot de passe admin"
  grafana cli --homepath "$GF_PATHS_HOME" --config "$GF_PATHS_CONFIG" \
    admin reset-admin-password --password-from-stdin < "$PW_FILE" >/dev/null
fi

# 3. Lancer Grafana normalement
exec /run.sh "$@"
