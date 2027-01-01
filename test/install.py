# Проверка программы установки на чистой Ubuntu: настоящий systemd, настоящий PostgreSQL, учебный tailscale.
import json, os, pty, re, select, subprocess, sys, time
SRC, H = sys.argv[1], 'admin-home-pc.tail0000.ts.net'; bad = []; R = lambda c: subprocess.run(c, shell=True, capture_output=True, text=True)
def ok(c, t): print('верно:' if c else 'ОШИБКА:', t, flush=True); c or bad.append(t)
def tty(cmd, answers=()):
    """Запускает команду как в ConnectBot и отвечает на вопросы о пароле."""
    pid, fd = pty.fork()
    if not pid: os.execvp('bash', ['bash', '-c', cmd])
    out, n, end = '', 0, time.time() + 900
    while time.time() < end:
        r, _, _ = select.select([fd], [], [], 1)
        if r:
            try: d = os.read(fd, 65536).decode(errors='replace')
            except OSError: break
            if not d: break
            out += d; print(d, end='', flush=True)
        if n < len(answers) and out.count('ароль: ') > n: os.write(fd, (answers[n] + '\n').encode()); n += 1
    os.waitpid(pid, 0); return out
def web(p='', out=0, body=None):
    r = R(f"curl -s -o /tmp/o -w '%{{http_code}}' {'-H x-out:1' if out else ''} {'-H X-Vitrina:1 -H content-type:application/json -d ' + repr(body) if body else ''} https://{H}:10000/Vitrina/{p}"); return int(r.stdout or 0), open('/tmp/o', errors='replace').read()
before = json.loads(R('tailscale serve status --json').stdout)['Web'][H + ':10000']['Handlers']
o = tty(f'sudo cp {SRC} /usr/local/bin/vitrina && sudo python3 /usr/local/bin/vitrina install', ['korotk1', 'moi-parol-2027', 'drugoi-parol-1', 'moi-parol-2027', 'moi-parol-2027'])
ok('Витрина приложений: ГОТОВО' in o, 'установка закончилась словом ГОТОВО'); ok('меньше 10 знаков' in o and 'Пароли разные' in o, 'плохой пароль отклонён'); ok('moi-parol' not in o, 'экран не показывает пароль')
ok(web()[0] == 200 and 'protect.js' in web()[1], 'сайт открыт в сети владельца'); ok(web('', 1)[0] == 503, 'другие видят, что сайт ещё не открыт'); ok(web('api/login', 0, '{"p":"moi-parol-2027"}')[0] == 200, 'вход с паролем с ноутбука')
after = json.loads(R('tailscale serve status --json').stdout)['Web'][H + ':10000']['Handlers']; ok(all(after.get(k) == v for k, v in before.items()) and '/Vitrina' in after, 'адреса других приложений не изменены')
ok('ОТКРЫТ ДЛЯ ВСЕХ' in tty('sudo vitrina live') and web('', 1)[0] == 200, 'live открывает сайт для всех'); ok('видите только вы' in tty('sudo vitrina close') and web('', 1)[0] == 503, 'close закрывает сайт'); tty('sudo vitrina live')
web('api/say', 0, json.dumps({'key': 'a' * 48, 't': 'privet', 'need': 1})); ok('посетителей: 1' in tty('sudo vitrina status'), 'сообщение лежит в базе'); ok('Копия готова' in tty('sudo vitrina backup'), 'копия'); web('api/say', 0, json.dumps({'key': 'a' * 48, 't': 'vtoroe'})); ok('восстановлены' in tty('sudo vitrina restore') and 'посетителей: 1' in tty('sudo vitrina status'), 'восстановление из копии'); ok(web('', 1)[0] == 200, 'после восстановления сайт открыт')
ok('ОТКРЫТ' in tty('sudo vitrina update'), 'обновление'); ok('задан' in tty('sudo vitrina parol', ['novyi-parol-77', 'novyi-parol-77']) and web('api/login', 0, '{"p":"moi-parol-2027"}')[0] == 403 and web('api/login', 0, '{"p":"novyi-parol-77"}')[0] == 200, 'новый пароль заменяет старый')
R("sudo python3 - <<'X'\nimport json\ns=json.load(open('/var/tmp/ts.json'));s['h'].pop('/Vitrina');json.dump(s,open('/var/tmp/ts.json','w'))\nX"); tty('sudo systemctl start shop-vitrina-keep.service'); ok(web()[0] == 200, 'адрес возвращается сам'); R('sudo systemctl kill -s KILL shop-vitrina.service'); time.sleep(8); ok(web()[0] == 200, 'сервер поднимается после сбоя')
ok(R('systemctl is-enabled shop-vitrina.service').stdout.strip() == 'enabled' and R('systemctl is-active shop-vitrina-copy.timer').stdout.strip() == 'active', 'запуск после перезагрузки и ночная копия включены'); print(R('sudo systemd-analyze security shop-vitrina.service --no-pager | tail -1').stdout)
ok('остановлено' in tty('sudo vitrina stop'), 'остановка'); ok('ГОТОВО' in tty('sudo vitrina start'), 'запуск'); ok('Данные остались' in tty('sudo vitrina remove') and '/Vitrina' not in R('cat /var/tmp/ts.json').stdout, 'удаление программы'); o = tty('sudo python3 ' + SRC + ' install'); ok('ГОТОВО' in o and 'Пароль уже задан' in o and 'посетителей: 1' in o, 'повторная установка находит прежние данные')
print('ИТОГ установки, ошибок:', len(bad)); open('/tmp/install.txt', 'w').write('\n'.join(bad) or 'ошибок нет'); sys.exit(bool(bad))
