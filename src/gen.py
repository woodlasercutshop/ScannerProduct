# Делает отдельную программу для каждого приложения: python3 gen.py
import os
H=os.path.dirname(os.path.abspath(__file__)); s=open(H+'/app.py').read()
for app,cmd,title in (('jasmin','jasmin','Магазин «Жасмин»'),('botjasmin','jasminbot','Бот магазина «Жасмин»'),('botrise','risebot','Бот магазина Rise'),('botwood','woodbot','Бот магазина WoodLasercut'),('botmarket','marketbot','Бот магазина «Свой магазин»'),('zharnama','zharnama','ShielyZharnama'),('scanner','scanner','Scanner Product'),('market','market','«Свой магазин»'),('diamond','diamond','DIAMOND')):
    t=s.replace('%APP%',app).replace('%CMD%',cmd).replace('%TITLE%',title); compile(t,cmd,'exec'); open(f'{H}/{cmd}.py','w').write(t)
