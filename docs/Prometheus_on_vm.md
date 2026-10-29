# Use With VM and Computer

Open a terminal with podman container running
Another one with a tunnel cmd (after typing it don't use it anymore and don't close it too)
    ssh -N -L 9090:localhost:9091 -p <ssh-port-to-connected-to-VM>  <user-VM-Name>@<VM-Name>

Check Before those ports are available with : ss -tlnp | grep 9090 
And ss -tlnp | grep 9091


go to http://localhost:9090 on Chrome page (on your computer not on the VM)

# Use without VM
http://localhost:9090


# Test nginx-exporter
Add a query: nginx-up or rate(nginx_http_requests_total[1m])
Wait for the container to be running at least since 15s
If you use the second query, please reload the website page : https://localhsot:8443, at least a few time




