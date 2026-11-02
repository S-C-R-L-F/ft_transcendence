# Monitoring Advice

## TroubleShooting execution of 'Exporter-Podman'
*If you are in the position where you need to use this, please send the problem to infra admin seruff. And don't only apply the solution without informing it. cheers*

If using 'make ps', container 'exporter-podman Exited(x)' follow this:

.Check status of podman.socket:
 - systemctl --user status podman.socket
 - podman logs exporter-podman | tail -20

If the result of those commands is "service disable" and "Address already in used"

### Solution
systemctl --user status podman.socket podman.service --no-pager
systemctl --user stop podman.socket podman.service
systemctl --user enable --now podman.socket
(if `ls -l $XDG_RUNTIME_DIR/podman/podman.sock` didn't show a `s` at start of the line, do the next part. Otherwise if it starting by `s` stop the manipulation right here)
rm -rf $XDG_RUNTIME_DIR/podman/podman.sock
systemctl --user enable --now podman.socket
systemctl --user status podman.socket (Service should be active)
podman compose up -d --build
Test the connection with the podman.socket should output `OK`:
`curl -s --unix-socket $XDG_RUNTIME_DIR/podman/podman.sock http://d/v5.0.0/libpod/_ping `
podman compose up -d --force-recreate podman-exporter
podman logs --tail 20 exporter-podman (Should not output the error)
podman compose ps (Should output working)
