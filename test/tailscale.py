#!/usr/bin/python3
# Учебная замена команды tailscale для проверки программы установки. Настоящую сеть она не трогает.
import json, sys
F = '/var/tmp/ts.json'; a = sys.argv[1:]
try: s = json.load(open(F))
except OSError: s = {'h': {'/': 'unix:/run/wlc/http.sock', '/Jasmin': 'unix:/run/shop-jasmin/http.sock'}, 'pub': True}
H = 'admin-home-pc.tail0000.ts.net'
if a[0] == 'status': print(json.dumps({'BackendState': 'Running', 'Self': {'DNSName': H + '.', 'TailscaleIPs': ['100.64.0.9']}}))
elif a[:2] == ['serve', 'status']: print(json.dumps({'TCP': {'10000': {'HTTPS': True}}, 'Web': {H + ':10000': {'Handlers': {k: {'Proxy': v} for k, v in s['h'].items()}}}, 'AllowFunnel': {H + ':10000': s['pub']}}))
elif a[0] in ('serve', 'funnel'):
    p = next(x[11:] for x in a if x.startswith('--set-path='))
    if a[-1] == 'off': s['h'].pop(p, None)
    else: s['h'][p] = a[-1]
    s['pub'] = a[0] == 'funnel'; json.dump(s, open(F, 'w'))
