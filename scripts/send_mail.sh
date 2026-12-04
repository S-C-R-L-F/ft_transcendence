#!/usr/bin/env bash
# Send a mail of test to Mailpit service by Django container
# Launch it from the root

set -euo pipefail

CONTAINER_WEB="web"
NETWORK="trance_backend"
DEST_DEFAUT="scrlf@trance.local"

# 1. Check if Django's container is running
if ! podman container exists "$CONTAINER_WEB"; then
    echo "Error :  container $CONTAINER_WEB doesn't exist."
    echo "Launch 'make'"
    exit 1
fi

# 2. Start Mailpit (if necessary)
if podman container exists mailpit; then
    podman start mailpit > /dev/null
else
    echo "Create container Mailpit service..."
    podman run -d --name mailpit --network "$NETWORK" -p 8025:8025 \
        docker.io/axllent/mailpit > /dev/null
fi

# 3. Ask informations
read -rp "Recipient [$DEST_DEFAUT] : " dest
read -rp "Sender [Write the exact mail you used on the website]: " exp
read -rp "Subject : " subject
read -rp "Message : " message
dest="${dest:-$DEST_DEFAUT}"

if [ -z "$subject" ] || [ -z "$message" ] ; then
    echo "Error : the subject, the message or the expeditor couldn't be empty. Mail isn't send."
    exit 1
fi

# 4. Send the mail from the django(web) container
podman exec \
    -e MAIL_SUBJECT="$subject" \
    -e MAIL_MESSAGE="$message" \
    -e MAIL_DEST="$dest" \
	-e MAIL_EXP="$exp" \
    "$CONTAINER_WEB" python manage.py shell -c '
import os
from django.core.mail import get_connection, send_mail
conn = get_connection("django.core.mail.backends.smtp.EmailBackend",
                      host="mailpit", port=1025, use_tls=False)
n = send_mail(os.environ["MAIL_SUBJECT"], os.environ["MAIL_MESSAGE"],
              os.environ["MAIL_EXP"], [os.environ["MAIL_DEST"]],
              connection=conn)
print("Mail send." if n == 1 else "Failed to send..")
'
