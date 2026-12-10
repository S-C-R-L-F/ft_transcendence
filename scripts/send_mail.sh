#!/usr/bin/env bash
# Send a test email to Mailpit through the Django (web) container.
# Uses Django's own email settings (EMAIL_HOST=mailpit, port 1025):
# the real configuration of the application is tested.
#
# Usage (from the root directory):
#   make mail-test                                    -> interactive
#   make mail-test MAIL_SUBJECT="Test" MAIL_BODY="Hello" [MAIL_TO=...] [MAIL_FROM=...]
#
# Read the email: https://localhost:8443/mailpit/ (password: make mailpit-password)

set -euo pipefail

WEB="web"
MAILPIT="mailpit"
DEFAULT_TO="scrlf@trance.local"

running() { [ "$(podman inspect -f '{{.State.Running}}' "$1" 2>/dev/null)" = "true" ]; }

# 1. Both containers must already run (started by "make", never created here)
for c in "$WEB" "$MAILPIT"; do
	if ! running "$c"; then
		echo "Error: container '$c' is not running. Launch 'make' first." >&2
		exit 1
	fi
done

MAIL_TO="${MAIL_TO:-}"
MAIL_FROM="${MAIL_FROM:-}"
MAIL_SUBJECT="${MAIL_SUBJECT:-}"
MAIL_BODY="${MAIL_BODY:-}"

# 2. Interactive mode only if subject or body is missing and a terminal is available
if [ -z "$MAIL_SUBJECT" ] || [ -z "$MAIL_BODY" ]; then
	if [ ! -t 0 ]; then
		echo "Error: MAIL_SUBJECT and MAIL_BODY are required (no terminal for interactive mode)." >&2
		exit 1
	fi
	[ -n "$MAIL_TO" ]      || read -rp "Recipient [$DEFAULT_TO]: " MAIL_TO
	[ -n "$MAIL_FROM" ]    || read -rp "Sender [Django default address]: " MAIL_FROM
	[ -n "$MAIL_SUBJECT" ] || read -rp "Subject: " MAIL_SUBJECT
	[ -n "$MAIL_BODY" ]    || read -rp "Message: " MAIL_BODY
fi

MAIL_TO="${MAIL_TO:-$DEFAULT_TO}"

if [ -z "$MAIL_SUBJECT" ] || [ -z "$MAIL_BODY" ]; then
	echo "Error: subject and message can't be empty. Mail not sent." >&2
	exit 1
fi

# 3. Send from the web container with Django's settings.
#    Values are passed as environment variables, never inserted into the Python code.
podman exec \
	-e MAIL_TO="$MAIL_TO" \
	-e MAIL_FROM="$MAIL_FROM" \
	-e MAIL_SUBJECT="$MAIL_SUBJECT" \
	-e MAIL_BODY="$MAIL_BODY" \
	"$WEB" python manage.py shell --no-imports -c '
import os
from django.conf import settings
from django.core.mail import send_mail
sender = os.environ["MAIL_FROM"] or settings.DEFAULT_FROM_EMAIL
sent = send_mail(os.environ["MAIL_SUBJECT"], os.environ["MAIL_BODY"], sender, [os.environ["MAIL_TO"]])
print("Mail sent to Mailpit." if sent == 1 else "Mail not sent.")
'

echo "Read it on https://localhost:8443/mailpit/ (password: make mailpit-password)"
