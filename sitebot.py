#!/usr/bin/python3
"""Общий бот заменён. Теперь каждый магазин имеет своего бота."""
import sys
G = 'https://raw.githubusercontent.com/woodlasercutshop/ScannerProduct/home-server/'
print('Общего бота больше нет. У каждого магазина свой бот:')
for t, c in (('«Жасмин»', 'jasminbot'), ('Rise', 'risebot'), ('WoodLasercut', 'woodbot'), ('«Свой магазин»', 'marketbot')):
    print(f'\n{t}:\nsudo curl -fsSL {G}{c}.py -o /usr/local/bin/{c} && sudo python3 /usr/local/bin/{c} install')
print('\nНовая программа сама остановит прежнего общего бота.')
sys.exit(1)
