#!/usr/bin/python3
"""Витрина приложений на домашнем сервере (Ubuntu + Tailscale). Приложение работает отдельно от других:
своя база данных, своя программа, свой пользователь системы, свои картинки, свои копии, свой адрес.

  sudo vitrina install     поставить сайт и задать пароль владельца
  sudo vitrina live        открыть сайт для всех
  sudo vitrina close       закрыть сайт для всех, владелец видит его дальше
  sudo vitrina status      адрес и состояние
  sudo vitrina parol       задать новый пароль владельца
  sudo vitrina update      взять новую версию сейчас
  sudo vitrina stop        остановить
  sudo vitrina start       запустить
  sudo vitrina backup      сделать копию сейчас
  sudo vitrina backups     список копий
  sudo vitrina restore     вернуть данные из последней копии
  sudo vitrina remove      убрать сайт, данные и копии остаются

Другие приложения и сайты сервера программа не меняет.
"""
import base64, builtins, datetime, getpass, hashlib, io, json, os, pwd, re, secrets, shutil, signal, socket, subprocess, sys, tarfile, time, unicodedata, urllib.error, urllib.request

GH = 'https://codeload.github.com/woodlasercutshop/%s/tar.gz/refs/heads/%s'
REPO = ('ScannerProduct', 'vitrina')    # отдельная ветка хранилища: программа сервера и страницы сайта
TITLE, APP, CMD, PATH = 'Витрина приложений', 'vitrina', 'vitrina', '/Vitrina'
PORT, KEEP = 10000, 30
BIN, USER, UNIT = '/usr/local/bin/vitrina', 'shop_vitrina', 'shop-vitrina'
LIB, DATA, COPIES, STAGE = '/usr/local/lib/shop-vitrina', '/var/lib/shop-vitrina', '/var/backups/shop-vitrina', '/var/lib/shop-vitrina-fetch'
SOCK, TOOL = '/run/shop-vitrina/http.sock', LIB + '/tool.py'
OK_PATH = re.compile(r'^(?:[\w-]+/)*[\w-][\w.-]*\.(?:html|js|css|json|webmanifest|woff2|png|jpe?g|webp|svg|ico|txt)$')
MAX_FILE, MAX_ALL = 12 << 20, 200 << 20


CREATE = "create database %s owner %s encoding 'UTF8' locale 'C.UTF-8' locale_provider icu icu_locale 'en-US' template template0;"
TUNE = ('revoke all on database {0} from public;', 'alter database {0} set search_path = "$user", public, extensions;', "alter database {0} set timezone = 'UTC';")
NO_LAN = '127.0.0.0/8 10.0.0.0/8 172.16.0.0/12 192.168.0.0/16 169.254.0.0/16 100.64.0.0/10 ::1/128 fc00::/7 fe80::/10'


def installed():
    return os.path.exists(f'/etc/systemd/system/{UNIT}.service')


def units(port, base, own):
    """Программы systemd одного магазина."""
    at = '58'
    return {f'{UNIT}-update.service': f"""[Unit]
Description={UNIT}: new version from GitHub
Wants=network-online.target
After=network-online.target

[Service]
Type=oneshot
ExecStart=/usr/bin/python3 -I {TOOL} fetch
ExecStartPost=+/usr/bin/python3 -I {TOOL} apply
DynamicUser=yes
StateDirectory={UNIT}-fetch
UMask=0022
NoNewPrivileges=yes
ProtectSystem=strict
ProtectHome=yes
PrivateDevices=yes
CapabilityBoundingSet=
RestrictAddressFamilies=AF_INET AF_INET6 AF_UNIX AF_NETLINK
MemoryMax=900M
TimeoutStartSec=1200
""", f'{UNIT}-update.timer': f"""[Unit]
Description={UNIT}: check for a new version

[Timer]
OnBootSec=4min
OnUnitActiveSec=30min
RandomizedDelaySec=120

[Install]
WantedBy=timers.target
""", f'{UNIT}.service': f"""[Unit]
Description=Vitrina
Wants=postgresql.service network-online.target
After=postgresql.service network-online.target tailscaled.service
StartLimitIntervalSec=0

[Service]
User={USER}
Group={USER}
ExecStart=/usr/bin/node {LIB}/srv/current/server.mjs
Environment=NODE_ENV=production SHOP_DB={USER} SHOP_SOCK={SOCK} SHOP_FILES={DATA}/files SHOP_WWW={LIB}/www SHOP_PGPORT={port} SHOP_BASE={base}
Restart=always
RestartSec=3
RuntimeDirectory={UNIT}
RuntimeDirectoryMode=0750
StateDirectory={UNIT}
StateDirectoryMode=0700
UMask=0077
RestrictAddressFamilies=AF_UNIX AF_INET AF_INET6 AF_NETLINK
IPAddressDeny={NO_LAN}
IPAddressAllow=127.0.0.53 127.0.0.54 100.100.100.100 {own}
NoNewPrivileges=yes
ProtectSystem=strict
ProtectHome=yes
PrivateTmp=yes
PrivateDevices=yes
ProtectKernelTunables=yes
ProtectKernelModules=yes
ProtectControlGroups=yes
RestrictSUIDSGID=yes
RestrictNamespaces=yes
LockPersonality=yes
CapabilityBoundingSet=
MemoryMax=700M
TasksMax=200

[Install]
WantedBy=multi-user.target
""", f'{UNIT}-copy.service': f"""[Unit]
Description={UNIT}: daily copy of data
After=postgresql.service

[Service]
Type=oneshot
ExecStart=/usr/bin/python3 -I {TOOL} backup
Nice=10
""", f'{UNIT}-copy.timer': f"""[Unit]
Description={UNIT}: daily copy of data

[Timer]
OnCalendar=*-*-* 03:{at}:00 Asia/Almaty
Persistent=true

[Install]
WantedBy=timers.target
""", f'{UNIT}-keep.service': f"""[Unit]
Description={UNIT}: own address on the shared port
After=tailscaled.service postgresql.service

[Service]
Type=oneshot
ExecStart=/usr/bin/python3 -I {TOOL} keep
""", f'{UNIT}-keep.timer': f"""[Unit]
Description={UNIT}: own address on the shared port

[Timer]
OnBootSec=2min
OnUnitActiveSec=2min
AccuracySec=5s

[Install]
WantedBy=timers.target
"""}


def print(*a, **k):
    try:
        builtins.print(*a, **k)
    except OSError:
        pass


def stop(text):
    print('\nСТОП. ' + text)
    sys.exit(1)


def run(*a, check=True, env=None):
    r = subprocess.run(a, stdin=subprocess.DEVNULL, capture_output=True, text=True, env={**os.environ, **(env or {})})
    if check and r.returncode:
        stop(f'Команда не сработала: {" ".join(a)}\n{(r.stderr or r.stdout).strip()[-600:]}')
    return r.stdout


def write(path, text, mode=0o644):
    with open(path + '.new', 'w' if isinstance(text, str) else 'wb', opener=lambda p, f: os.open(p, f, mode)) as f:
        f.write(text)
    os.chmod(path + '.new', mode)
    os.replace(path + '.new', path)


def point(link, target):
    """Заменяет ссылку без перерыва."""
    if os.path.lexists(link + '.new'):
        os.unlink(link + '.new')
    os.symlink(target, link + '.new')
    os.replace(link + '.new', link)


def download(repo, branch, name):
    """Архив хранилища или None, если версия не изменилась."""
    tag_file = f'{STAGE}/{name}.etag'
    tag = open(tag_file).read() if os.path.exists(tag_file) else ''
    req = urllib.request.Request(GH % (repo, branch), headers={'User-Agent': 'home-server', **({'If-None-Match': tag} if tag else {})})
    try:
        with urllib.request.urlopen(req, timeout=120) as r:
            data, new = r.read(MAX_ALL + 1), r.headers.get('ETag', '')
    except urllib.error.HTTPError as e:
        if e.code == 304:
            return None
        raise
    if len(data) > MAX_ALL:
        raise SystemExit('Архив слишком большой.')
    files, total = {}, 0
    with tarfile.open(fileobj=io.BytesIO(data), mode='r:gz') as t:
        for m in t:
            n = m.name.partition('/')[2]
            if not m.isreg() or m.size > MAX_FILE:
                continue
            total += m.size
            if total > MAX_ALL:
                raise SystemExit('Архив слишком большой.')
            files[n] = t.extractfile(m).read()
    return files, new


def stage(name, files):
    """Кладёт новую версию рядом. Содержимое не изменилось: магазин не перезапускается."""
    mark = hashlib.sha256(b''.join(n.encode() + b'\0' + hashlib.sha256(files[n]).digest() for n in sorted(files))).hexdigest()
    old = f'{STAGE}/{name}.mark'
    same = os.path.exists(old) and open(old).read() == mark
    todo = []
    if not same:
        ver = time.strftime('%Y%m%d-%H%M%S', time.gmtime())
        top = f'{STAGE}/{name}.d'
        shutil.rmtree(top, ignore_errors=True)
        for n, body in files.items():
            p = f'{top}/{ver}/{n}'
            os.makedirs(os.path.dirname(p), exist_ok=True)
            with open(p, 'wb') as f:
                f.write(body)
        todo += [(f'{name}.next', ver), (f'{name}.mark', mark)]
    for n, v in todo:
        with open(f'{STAGE}/{n}', 'w') as f:
            f.write(v)
    print(f'{name}: ' + ('версия не изменилась.' if same else f'загружена версия {ver}, файлов {len(files)}.'))


def fetch():
    """Загружает ветку. Проверяет файлы сервера и страниц. Старая версия остаётся, если новая не подходит."""
    os.umask(0o022)
    try:
        got = download(*REPO, 'all')
        if not got:
            return print('Версия не изменилась.')
        files, tag = got
        srv = {n[8:]: b for n, b in files.items() if re.fullmatch(r'vitrina/(server\.mjs|db/\d{3}_\w+\.sql)', n)}
        web = {n[5:]: b for n, b in files.items() if n.startswith('site/') and OK_PATH.match(n[5:])}
        if 'server.mjs' not in srv or len(srv) < 2:
            raise ValueError('нет файлов сервера')
        miss = [n for n in ('index.html', 'sw.js', 'protect.js', 'manifest.webmanifest', 'js/app.js', 'css/app.css') if not web.get(n)]
        if miss:
            raise ValueError('нет файлов: ' + ', '.join(miss))
        if b'<script src="protect.js"></script>' not in web['index.html'] or web['index.html'].count(b'<head>') != 1:
            raise ValueError('другой вид главной страницы')
        web['index.html'] = web['index.html'].replace(b'<head>', f"<head><script>if(location.pathname==='{PATH}')location.replace('{PATH}/'+location.search+location.hash)</script>".encode())
        stage('server', srv)
        stage('pages', web)
        with open(f'{STAGE}/all.etag', 'w') as f:
            f.write(tag)
    except (OSError, ValueError, tarfile.TarError) as e:
        print(f'Старая версия осталась. {e}')
        if not all(os.path.exists(f'{STAGE}/{n}.next') for n in ('server', 'pages')):
            raise SystemExit(1)


def apply():
    """Ставит загруженное: база, сервер, страницы. Новый сервер не отвечает: возвращается старый."""
    def take(name, root):
        f = f'{STAGE}/{name}.next'
        ver = open(f).read().strip() if os.path.exists(f) else ''
        if not re.fullmatch(r'\d{8}-\d{6}', ver) or os.path.exists(f'{root}/{ver}') or not os.path.isdir(f'{STAGE}/{name}.d/{ver}'):
            return ''
        os.makedirs(root, exist_ok=True)
        shutil.copytree(f'{STAGE}/{name}.d/{ver}', f'{root}/{ver}.part', symlinks=True)
        for d, _, names in os.walk(f'{root}/{ver}.part'):
            for p in (d, *(os.path.join(d, n) for n in names)):
                os.chown(p, 0, 0, follow_symlinks=False)
                if not os.path.islink(p):
                    os.chmod(p, 0o755 if os.path.isdir(p) else 0o644)
        os.rename(f'{root}/{ver}.part', f'{root}/{ver}')
        return ver

    def clean(root, cur):
        for x in sorted(v for v in os.listdir(root) if re.fullmatch(r'\d{8}-\d{6}', v))[:-2]:
            if x != cur:
                shutil.rmtree(f'{root}/{x}', ignore_errors=True)

    if ver := take('pages', LIB + '/pages'):
        point(LIB + '/www', f'{LIB}/pages/{ver}')
        clean(LIB + '/pages', ver)
        print(f'Страницы: версия {ver} работает.')
    srv, cur = LIB + '/srv', LIB + '/srv/current'
    ver = take('server', srv)
    if not ver:
        return
    old = os.readlink(cur) if os.path.islink(cur) else ''
    try:
        schema(f'{srv}/{ver}/db')
        point(cur, ver)
        run('systemctl', 'restart', UNIT + '.service')
        if not healthy():
            raise RuntimeError('Сервер приложения не отвечает.\n' + run('journalctl', '-u', UNIT + '.service', '-n', '8', '-o', 'cat', '--no-pager', check=False))
    except (RuntimeError, SystemExit) as e:
        if old:
            point(cur, old)
            run('systemctl', 'restart', UNIT + '.service')
            healthy()
            print('Вернул старую версию сервера.')     # папка новой версии остаётся: повторной попытки не будет
        raise SystemExit(str(e) or 1)
    clean(srv, ver)
    print(f'Сервер: версия {ver} работает.')


def http(path, method='GET', body=b'', head=''):
    """Запрос к серверу магазинов через файл-сокет."""
    try:
        with socket.socket(socket.AF_UNIX) as c:
            c.settimeout(20)
            c.connect(SOCK)
            c.sendall(f'{method} {path} HTTP/1.1\r\nHost: home\r\nConnection: close\r\nContent-Type: application/json\r\n{head}Content-Length: {len(body)}\r\n\r\n'.encode() + body)
            out = b''
            while d := c.recv(65536):
                out += d
        return out if out.startswith(b'HTTP/1.1 200') else b''
    except OSError:
        return b''


def healthy(wait=60):
    end = time.time() + wait
    while time.time() < end:
        if b'"ok":true' in http('/health') and b'"site"' in http('/api/content'):
            return True
        if run('systemctl', 'show', UNIT + '.service', '-p', 'NRestarts', '--value', check=False).strip() not in ('', '0', '1'):
            return False
        time.sleep(1)
    return False


def pg_port():
    rows = [r.split() for r in run('pg_lsclusters', '-h', check=False).splitlines()] if shutil.which('pg_lsclusters') else []
    ports = sorted((int(r[2]) for r in rows if len(r) > 3 and r[3].startswith('online')), key=lambda p: (p != 5432, p))
    return ports[0] if ports else None


def unit_text():
    f = f'/etc/systemd/system/{UNIT}.service'
    return open(f).read() if os.path.exists(f) else stop(f'{TITLE}: сайт не стоит. Введите: sudo {CMD} install')


def unit_port():
    return re.search(r'SHOP_PGPORT=(\d+)', unit_text()).group(1)


def base_url():
    return re.search(r'SHOP_BASE=(\S+)', unit_text()).group(1)


def psql(text, user='', db='', port=None, **v):
    args = [x for k, val in v.items() for x in ('-v', f'{k}={val}')]
    r = subprocess.run(['runuser', '-u', user or USER, '--', 'psql', '-XqAt', '-p', str(port or unit_port()), '-d', db or USER, '-v', 'ON_ERROR_STOP=1', *args, '-f', '-'],
                       cwd='/', capture_output=True, input=text if isinstance(text, bytes) else text.encode())
    if r.returncode:
        err = re.sub(r'^.*?ERROR:\s*', '', r.stderr.decode(errors='replace').strip(), flags=re.S).splitlines()
        stop('База: ' + (err[0][:300] if err else 'ошибка'))
    return r.stdout.decode().strip()


def kv(k, v=None):
    if v is None:
        return psql("select value from home.kv where key = :'k';", k=k)
    psql("insert into home.kv values (:'k', :'v') on conflict (key) do update set value = excluded.value;", k=k, v=v)


def schema(folder):
    """Устройство базы: все файлы сразу или ничего."""
    parts = [open(f'{folder}/{n}', 'rb').read() for n in sorted(os.listdir(folder))]
    mark = hashlib.sha256(b'\0'.join(parts)).hexdigest()
    have = psql("select to_regclass('home.kv') is not null;") == 't'
    if have and kv('schema') == mark:
        return
    if have:
        backup('до обновления')
    psql(b'set client_min_messages = warning;\nbegin;\n' + b'\n'.join(parts) + b"\ninsert into home.kv values ('schema', '" + mark.encode() + b"') on conflict (key) do update set value = excluded.value;\ncommit;\n")
    print('Устройство базы обновлено.')


def packages():
    need = []
    if not pg_port():
        need.append('postgresql')
    if not os.path.exists('/usr/bin/node'):
        need.append('nodejs')
    if need:
        print('    Ставлю из Ubuntu: ' + ', '.join(need) + '. Это занимает несколько минут.', flush=True)
        env = {'DEBIAN_FRONTEND': 'noninteractive', 'NEEDRESTART_SUSPEND': '1', 'LC_ALL': 'C.UTF-8'}
        run('apt-get', '-o', 'DPkg::Lock::Timeout=600', '-qq', 'update', env=env, check=False)
        run('apt-get', '-o', 'DPkg::Lock::Timeout=600', '-qq', 'install', '-y', '--no-install-recommends', *need, env=env)
    v = run('/usr/bin/node', '--version')
    if int(re.match(r'v(\d+)', v).group(1)) < 20:
        stop('Нужен Node.js 20 или новее. На сервере стоит ' + v.strip())
    for _ in range(30):
        if p := pg_port():
            return p
        time.sleep(1)
    stop('База PostgreSQL не запустилась. Пришлите снимок ответа команды: pg_lsclusters')


def make_base(port):
    """Своя база и свой пользователь. Другие приложения не могут открыть эту базу."""
    try:
        pwd.getpwnam(USER)
    except KeyError:
        run('useradd', '--system', '--user-group', '--no-create-home', '--home-dir', DATA, '--shell', '/usr/sbin/nologin', USER)
    q = lambda t: psql(t, 'postgres', 'postgres', port)
    for r, opt in ((USER, 'login connection limit 20'),):
        if not q(f"select 1 from pg_roles where rolname = '{r}';"):
            q(f'create role {r} {opt};')
    if not q(f"select 1 from pg_database where datname = '{USER}';"):
        q(CREATE % (USER, USER))
    for t in TUNE:
        q(t.format(USER))


def link_tree(a, b):
    """Копия папки фото. Фото не меняются, поэтому копия не занимает место второй раз."""
    def one(x, y):
        try:
            os.link(x, y)
        except OSError:
            shutil.copy2(x, y)
    shutil.copytree(a, b, copy_function=one, ignore=shutil.ignore_patterns('*.tmp', '*.new'))


def copies():
    return sorted((x for x in (os.listdir(COPIES) if os.path.isdir(COPIES) else []) if re.fullmatch(r'\d{4}-\d\d-\d\d_\d\d-\d\d-\d\d', x)), reverse=True)


def backup(why=''):
    os.makedirs(COPIES, exist_ok=True)
    os.chmod(COPIES, 0o700)
    while True:
        name = datetime.datetime.now(datetime.timezone(datetime.timedelta(hours=5))).strftime('%Y-%m-%d_%H-%M-%S')
        if not os.path.exists(f'{COPIES}/{name}') and not os.path.exists(f'{COPIES}/.{name}'):
            break
        time.sleep(0.3)
    tmp, port = f'{COPIES}/.{name}', unit_port()
    os.mkdir(tmp, 0o700)
    um = os.umask(0o077)
    with open(tmp + '/base.dump', 'wb') as f:
        r = subprocess.run(['runuser', '-u', USER, '--', 'pg_dump', '-p', port, '-d', USER, '-Fc'], cwd='/', stdout=f, stderr=subprocess.PIPE)
        f.flush()
        os.fsync(f.fileno())
    if r.returncode or subprocess.run(['pg_restore', '-l', tmp + '/base.dump'], capture_output=True).returncode:
        shutil.rmtree(tmp)
        stop('Копия не сделана: ' + r.stderr.decode(errors='replace')[-300:])
    if os.path.isdir(DATA + '/files'):
        link_tree(DATA + '/files', tmp + '/files')
    if why:
        write(tmp + '/why.txt', why, 0o600)
    os.rename(tmp, f'{COPIES}/{name}')
    for x in copies()[KEEP:]:
        shutil.rmtree(f'{COPIES}/{x}')
    os.umask(um)
    print(f'    Копия готова: {name}')


def backups():
    for x in copies() or stop(f'Копий ещё нет. Введите: sudo {CMD} backup'):
        why = open(f'{COPIES}/{x}/why.txt').read() if os.path.exists(f'{COPIES}/{x}/why.txt') else ''
        print(f'{x}  {os.path.getsize(f"{COPIES}/{x}/base.dump") / 1024:.0f} КБ  {why}'.rstrip())


def restore(which=''):
    port = unit_port()
    src = which if which.startswith('/') else f'{COPIES}/{which or (copies() or [stop("Копий нет.")])[0]}'
    if not os.path.isfile(src + '/base.dump'):
        stop(f'Нет такой копии. Введите: sudo {CMD} backups')
    adm, mode = lambda t: psql(t, 'postgres', 'postgres', port), kv('mode')
    print('1/4 Сохраняю нынешние данные')
    backup('до восстановления')
    print('2/4 Читаю копию ' + os.path.basename(src))
    adm(f'drop database if exists {USER}_new;')
    adm(CREATE % (USER + '_new', USER))
    with open(src + '/base.dump', 'rb') as f:
        r = subprocess.run(['runuser', '-u', USER, '--', 'pg_restore', '-p', port, '-d', USER + '_new', '--no-owner', '--exit-on-error'], cwd='/', stdin=f, capture_output=True)
    if r.returncode:
        adm(f'drop database if exists {USER}_new;')
        stop('Копия не читается. Данные не изменены.\n' + r.stderr.decode(errors='replace')[-300:])
    new = DATA + '/files.new'
    shutil.rmtree(new, ignore_errors=True)
    if os.path.isdir(src + '/files'):
        link_tree(src + '/files', new)
    else:
        os.mkdir(new)
    u = pwd.getpwnam(USER)
    for d, _, names in os.walk(new):
        for p in (d, *(os.path.join(d, n) for n in names)):
            os.chown(p, u.pw_uid, u.pw_gid)
    print('3/4 Меняю данные')
    run('systemctl', 'stop', UNIT + '.service')
    adm(f"select pg_terminate_backend(pid) from pg_stat_activity where datname = '{USER}';")
    adm(f'drop database if exists {USER}_old;')
    adm(f'begin; alter database {USER} rename to {USER}_old; alter database {USER}_new rename to {USER}; commit;')
    for t in TUNE:
        adm(t.format(USER))
    shutil.rmtree(DATA + '/files', ignore_errors=True)
    os.rename(new, DATA + '/files')
    print('4/4 Запускаю сервер')
    schema(LIB + '/srv/current/db')
    if mode:
        kv('mode', mode)                 # старая копия не возвращает режим проверки
    run('systemctl', 'start', UNIT + '.service')
    if not healthy():
        stop('Сервер не отвечает после восстановления. Пришлите снимок этого текста.')
    adm(f'drop database if exists {USER}_old;')
    print('ГОТОВО. Данные восстановлены.')


def ts_json(*a):
    try:
        return json.loads(run('tailscale', *a, '--json') or '{}') or {}
    except ValueError:
        return {}


def ts_ready():
    exe = shutil.which('tailscale') or stop('Tailscale не найден на этом сервере.')
    if '/snap/' in exe:
        stop('Tailscale стоит как snap. Пришлите снимок этого текста.')
    st = ts_json('status')
    if st.get('BackendState') != 'Running':
        stop('Tailscale не подключён. Введите: sudo tailscale up')
    return st['Self']['DNSName'].rstrip('.'), ' '.join(st['Self'].get('TailscaleIPs') or [])


def handlers():
    """Адреса порта магазинов: путь и программа. Открыт ли порт для всех."""
    cfg = ts_json('serve', 'status')
    out, public = {}, False
    for hp, web in (cfg.get('Web') or {}).items():
        if hp.endswith(f':{PORT}'):
            out.update({p.rstrip('/') or '/': h.get('Proxy') or '?' for p, h in (web.get('Handlers') or {}).items()})
            public = public or bool((cfg.get('AllowFunnel') or {}).get(hp))
    return out, public


def ours():
    return handlers()[0].get(PATH) == 'unix:' + SOCK


def port_busy():
    """Мешает ли другая программа. Порт общий: у каждого магазина свой путь, чужие пути не меняются."""
    have = handlers()[0]
    if have:
        return have.get(PATH, 'unix:' + SOCK) != 'unix:' + SOCK
    cfg = ts_json('serve', 'status')
    used = {int(p) for p in (cfg.get('TCP') or {})}
    for fg in (cfg.get('Foreground') or {}).values():
        used |= {int(p) for p in (fg.get('TCP') or {})}
    for f in ('/proc/net/tcp', '/proc/net/tcp6'):
        try:
            used |= {int(x.split()[1].rpartition(':')[2], 16) for x in open(f).readlines()[1:] if x.split()[3] == '0A'}
        except OSError:
            pass
    return PORT in used


def serve(public):
    """Добавляет путь приложения. Порт уже открыт для всех: он остаётся открытым, другие приложения не меняются."""
    want = public
    for n in range(6):                       # другая программа может менять адреса в ту же секунду
        before, was = handlers()
        if want and not was and any(p != PATH and not re.fullmatch(r'unix:/run/shop-[\w-]+/http\.sock', v) for p, v in before.items()):
            stop(f'На порту {PORT} стоит другое приложение, закрытое для всех. Порт открывается целиком. Ничего не изменено. Пришлите снимок этого текста.')
        public = want or was
        r = subprocess.run(['tailscale', 'funnel' if public else 'serve', '--bg', '--yes', f'--https={PORT}', '--set-path=' + PATH, 'unix:' + SOCK], stdin=subprocess.DEVNULL, capture_output=True, text=True)
        if not r.returncode or 'etag mismatch' not in r.stdout + r.stderr:
            break
        time.sleep(1 + secrets.randbelow(20) / 10)
    after, now = handlers()
    if r.returncode or not ours() or now != public or any(after.get(p) != v for p, v in before.items()):
        stop('Tailscale не открыл адрес. Если ниже есть ссылка, откройте её. Потом повторите команду. Если ссылки нет, пришлите снимок.\n' + (r.stdout + r.stderr).strip()[-600:])


def get(url):
    with urllib.request.urlopen(urllib.request.Request(url, headers={'User-Agent': 'home-server'}), timeout=30) as r:
        return r.read(MAX_FILE)


def answer(url):
    """Открывается ли сайт по своему адресу."""
    try:
        if b'protect.js' not in get(url + '/'):
            return 'открывается не та страница'
        return b'"site"' in get(url + '/api/content') or 'база не отвечает'
    except Exception as e:
        return str(e)


def wait_answer(url):
    end = time.time() + 120
    while (r := answer(url)) is not True and time.time() < end:
        time.sleep(4)
    return r


def keep():
    """Другая программа на общем порту может убрать весь порт. Проверка возвращает адрес сайта."""
    if not installed() or not kv('mode'):
        return
    have, public = handlers()
    if have.get(PATH):
        return                               # адрес на месте или занят: ничего не меняется
    serve(kv('mode') == 'live' and not (have and not public))
    print('Адрес возвращён.')


def parol(ask=True):
    """Пароль владельца. Пароль виден только на этом ноутбуке при вводе, в базу идёт его отпечаток."""
    unit_text()
    print('\n    Придумайте пароль владельца сайта. Не меньше 10 знаков, буквы и цифры.')
    print('    Экран не показывает пароль. Запишите его.')
    try:
        while True:
            p = getpass.getpass('    Новый пароль: ').strip()
            bad = 'меньше 10 знаков' if len(p) < 10 else 'слишком длинный' if len(p) > 200 else 'нужны буквы и цифры' if not re.search(r'[^\W\d_]', p) or not re.search(r'\d', p) else ''
            if bad:
                print(f'    Пароль не подходит: {bad}.')
            elif getpass.getpass('    Повторите пароль: ').strip() != p:
                print('    Пароли разные. Введите их ещё раз.')
            else:
                break
    except (EOFError, OSError):
        if not ask:
            return print(f'\n    Пароля ещё нет. Введите: sudo {CMD} parol')
        stop('Ввод прерван. Пароль не изменён.')
    salt = secrets.token_bytes(16)
    b = lambda x: base64.urlsafe_b64encode(x).decode().rstrip('=')
    h = 's1$' + b(salt) + '$' + b(hashlib.scrypt(unicodedata.normalize('NFC', p).encode(), salt=salt, n=32768, r=8, p=3, maxmem=80 << 20, dklen=32))
    psql("insert into vit.owner(id, hash) values (1, :'h') on conflict (id) do update set hash = excluded.hash, ver = vit.owner.ver + 1, at = now();", h=h)
    run('systemctl', 'restart', UNIT + '.service')   # счётчики неверных попыток начинаются заново
    healthy()
    print('    Пароль задан. Прежние входы закрыты.')


def install():
    print(f'\n===== {TITLE} =====')
    print('1/6 Проверяю Tailscale')
    host, ips = ts_ready()
    if port_busy():
        stop(f'Адрес {PATH} на порту {PORT} занят. Ничего не изменено. Пришлите снимок этого текста.')
    print(f'2/6 Готовлю программы и свою базу {USER}', flush=True)
    db, url = packages(), f'https://{host}:{PORT}{PATH}'
    make_base(db)
    os.makedirs(LIB, exist_ok=True)
    me = open(os.path.realpath(__file__), 'rb').read()
    if os.path.realpath(__file__) != BIN:
        write(BIN, me, 0o755)
    os.chmod(BIN, 0o755)
    write(TOOL, me, 0o755)
    for name, text in units(db, url, ips).items():
        write('/etc/systemd/system/' + name, text)
    run('systemctl', 'daemon-reload')
    run('systemctl', 'enable', UNIT + '.service')
    print('3/6 Загружаю сайт с GitHub', flush=True)
    if os.path.exists(LIB + '/srv/current'):
        run('systemctl', 'restart', UNIT + '.service')
    update()
    if not healthy():
        stop(f'Сервер сайта не отвечает. Введите: sudo journalctl -u {UNIT} -n 20 --no-pager')
    if not kv('mode'):
        kv('mode', 'check')
    run('systemctl', 'enable', '--now', UNIT + '-update.timer', UNIT + '-keep.timer', UNIT + '-copy.timer')
    print(f'4/6 Открываю адрес {PATH}')
    if not ours():
        serve(False)
    print('5/6 Проверяю адрес. Первый раз это занимает до двух минут', flush=True)
    wait_answer(url)
    print('6/6 Пароль владельца')
    if psql('select count(*) from vit.owner;') == '0':
        parol(False)
    else:
        print('    Пароль уже задан.')
    backup('после установки')
    print()
    status()


def live():
    print(f'\n===== {TITLE} =====')
    unit_text()
    ts_ready()
    if psql('select count(*) from vit.owner;') == '0':
        stop(f'Пароля владельца ещё нет. Введите: sudo {CMD} parol')
    print('1/2 Открываю сайт для всех')
    kv('mode', 'live')
    run('systemctl', 'restart', UNIT + '.service')
    healthy()
    if not (ours() and handlers()[1]):
        serve(True)
    print('2/2 Проверяю адрес', flush=True)
    wait_answer(base_url())
    print()
    status()


def close():
    """Сайт снова видит только владелец. Порт и другие приложения не меняются."""
    unit_text()
    kv('mode', 'check')
    run('systemctl', 'restart', UNIT + '.service')
    healthy()
    status()


def update():
    if subprocess.run(['systemctl', 'start', UNIT + '-update.service'], capture_output=True).returncode:
        stop('Загрузка не удалась.\n' + run('journalctl', '-u', UNIT + '-update.service', '-n', '10', '-o', 'cat', '--no-pager', check=False))


def lid():
    r = run('systemd-analyze', 'cat-config', 'systemd/logind.conf', check=False)
    v = dict(re.findall(r'^\s*(HandleLidSwitch\w*)\s*=\s*(\S+)', r, re.M))
    return v.get('HandleLidSwitchExternalPower', v.get('HandleLidSwitch', 'suspend'))


def status():
    if not installed():
        return print(f'{TITLE}: не стоит. Команда: sudo {CMD} install')
    url, mode, have = base_url(), kv('mode'), psql('select count(*) from vit.owner;') != '0'
    on = run('systemctl', 'is-active', UNIT + '.service', check=False).strip() == 'active'
    res = f'остановлено. Команда: sudo {CMD} start' if not on else answer(url) if ours() else 'адрес не открыт'
    public = mode == 'live' and handlers()[1]
    print(f'{TITLE}: ' + ('НЕ ОТВЕЧАЕТ: ' + str(res) if res is not True else 'ГОТОВО' if have else f'НУЖЕН ПАРОЛЬ. Введите: sudo {CMD} parol'))
    print(f'  Адрес:  {url}/')
    print('          Не копируйте адрес с этого экрана: экран делит его на две строки. Откройте ссылку из чата.')
    print('  Режим:  ' + ('рабочий, ОТКРЫТ ДЛЯ ВСЕХ' if public else f'проверка, сайт видите только вы. Открыть для всех: sudo {CMD} live'))
    print('  Вход:   ' + ('пароль владельца задан' if have else 'пароля ещё нет'))
    print(f'  База:   {USER}, только для этого сайта. Сообщений посетителей: ' + psql("select count(*) from vit.msg where w = 'me';") + '.')
    print(f'  Копий:  {len(copies())}, новая каждую ночь.')


def switch(on):
    unit_port()
    run('systemctl', 'enable' if on else 'disable', '--now', UNIT + '.service')
    if on:
        healthy()
    status()


def remove():
    if installed() and pg_port():
        backup('до удаления')
    if shutil.which('tailscale') and ours():
        public = handlers()[1]
        run('tailscale', 'funnel' if public else 'serve', f'--https={PORT}', '--set-path=' + PATH, 'off')
    for u in (f'{UNIT}-keep.timer', f'{UNIT}-update.timer', f'{UNIT}-copy.timer', f'{UNIT}-keep.service', f'{UNIT}-update.service', f'{UNIT}-copy.service', f'{UNIT}.service'):
        run('systemctl', 'disable', '--now', u, check=False)
        if os.path.exists('/etc/systemd/system/' + u):
            os.unlink('/etc/systemd/system/' + u)
    run('systemctl', 'daemon-reload')
    for p in (f'/var/lib/private/shop-{APP}-fetch', LIB):
        shutil.rmtree(p, ignore_errors=True)
    if os.path.islink(STAGE):
        os.unlink(STAGE)
    print(f'{TITLE}: сайт убран. Другие приложения и сайты не изменены.')
    print(f'Данные остались: база {USER}, картинки в {DATA}, копии в {COPIES}.')


def main():
    cmd, args = (sys.argv[1:] or ['status'])[0], sys.argv[2:]
    todo = {'install': install, 'status': status, 'live': live, 'close': close, 'parol': lambda: (parol(), status()), 'update': lambda: (update(), status()), 'start': lambda: switch(True), 'stop': lambda: switch(False), 'backup': backup, 'backups': backups,
            'restore': lambda: restore(*args[:1]), 'remove': remove, 'fetch': fetch, 'apply': apply, 'keep': keep}.get(cmd)
    if not todo:
        stop('Команды: install, live, close, status, parol, update, start, stop, backup, backups, restore, remove')
    if cmd != 'fetch' and os.geteuid():
        stop(f'Введите команду с sudo: sudo {CMD} {cmd}')
    os.umask(0o022)
    signal.signal(signal.SIGHUP, signal.SIG_IGN)  # связь с телефоном прервалась: работа идёт дальше
    todo()
    if cmd in ('install', 'status', 'live') and lid() != 'ignore':
        print('\nВнимание: ноутбук может уснуть с закрытой крышкой. Не закрывайте крышку.')


if __name__ == '__main__':
    sys.stdout.reconfigure(encoding='utf-8', errors='replace', line_buffering=True)
    main()
