#!/usr/bin/env bash
set -euo pipefail

project_dir=/home/rey/freelingo/deploy
routing=/etc/nginx/streams-enabled/443-routing.conf
backup=/etc/nginx/streams-enabled/443-routing.conf.pre-freelingo-20260920
stream_upstream=/etc/nginx/streams-enabled/lang-upstream.conf
backend_site=/etc/nginx/sites-available/lang-backend
backend_link=/etc/nginx/sites-enabled/lang-backend

if [[ -e "$backup" || -e "$stream_upstream" || -e "$backend_site" || -e "$backend_link" ]]; then
    echo 'FreeLingo Nginx paths already exist; refusing to overwrite' >&2
    exit 1
fi

cp -a "$routing" "$backup"

rollback() {
    install -m 644 "$backup" "$routing"
    rm -f "$stream_upstream" "$backend_link" "$backend_site"
    nginx -t && systemctl reload nginx || true
}
trap rollback ERR

install -m 644 "$project_dir/nginx-lang-stream.conf" "$stream_upstream"
install -m 644 "$project_dir/nginx-lang-backend.conf" "$backend_site"
ln -s "$backend_site" "$backend_link"
install -m 644 "$project_dir/nginx-443-routing.conf" "$routing"
nginx -t
systemctl reload nginx

trap - ERR
