"""Browser contract fixture: uses the real Razor HTML and JS/CSS, mocks HTTP APIs.
Does not exercise ASP.NET Core, SQL, crypto, or production auth."""
import json, pathlib, time, re
from datetime import datetime, timezone
from playwright.sync_api import sync_playwright
ROOT=pathlib.Path(__file__).resolve().parents[1]
HTML=(ROOT/'Views/Portal/Index.cshtml').read_text().replace('@Url.Content("~/")','/')
results=[]
roles=['SuperAdmin','HR','Manager','TeamLead','Employee']
role='Employee'
punches={}
correction_rows=[]
people={'U0001':{'name':'Alex Admin','id':'MC-0001','title':'Administrator','mgr':'U0001','doj':'2025-01-01'},'U0002':{'name':'Morgan Manager','id':'MC-0002','title':'Manager','mgr':'U0001','doj':'2025-01-01'},'U0003':{'name':'Taylor Lead','id':'MC-0003','title':'Lead','mgr':'U0002','doj':'2025-02-01'},'U0004':{'name':'Jamie Analyst','id':'MC-0004','title':'Analyst','mgr':'U0003','doj':'2025-03-01'},'U0005':{'name':'Casey HR','id':'MC-0005','title':'HR','mgr':'U0001','doj':'2025-01-01'}}
keys={'SuperAdmin':'U0001','HR':'U0005','Manager':'U0002','TeamLead':'U0003','Employee':'U0004'}
rule_names=re.findall(r'\["(\w+)"\]\s*=\s*new\(', (ROOT/'Services/Rules.cs').read_text());
def state(role):
    key=keys[role]; reports={'Manager':['U0003','U0004'],'TeamLead':['U0004']}.get(role,[]); scope=list(people) if role in ['HR','SuperAdmin'] else [key]+reports
    docs=[{'c':'E','k':k,'v':people[k],'ver':1} for k in scope]
    if key in punches: docs.append({'c':'punch','k':key,'v':punches[key],'ver':1+len(punches[key]['breaks'])+bool(punches[key]['out'])})
    return {'today':'2026-11-24','timeZone':'America/New_York','me':{'key':key,'email':role+'@example.invalid','role':role,'family':role},'reports':reports,'permissions':{},'rules':{k:{'w':31,'kind':0} for k in rule_names},'docs':docs}
def log(name,status,detail=''): results.append({'test':name,'status':status,'detail':detail})
def api(route):
    path=route.request.url.split('http://127.0.0.1:8765/',1)[-1].split('?')[0]
    if not path or path=='index.html': return route.fulfill(body=HTML,content_type='text/html')
    if path.startswith('api/'):
        if path=='api/me': obj={'stage':'ok','key':keys[role],'role':role,'policy':{'minLen':12}}
        elif path=='api/state': obj=state(role)
        elif path=='api/admin/users': obj={'users':[],'availableEmployees':[]}
        elif path=='api/admin/permissions': obj={'roles':{r:{'family':r,'actions':{}} for r in roles},'collections':rule_names,'actions':['view','create','edit','delete','submit','approve','reject','return','download','export','configure']}
        elif path=='api/sync': obj={'ok':True,'results':[{'c':o['c'],'k':o['k'],'ver':o['ver']+1} for o in route.request.post_data_json['ops']]}
        elif path=='api/files' and route.request.method=='POST': obj={'id':'c527684a-3b71-4aaa-bd6e-503fa12fe985','name':'fixture.pdf'}
        elif path=='api/attendance/punch':
            k=keys[role];action=route.request.post_data_json['action'];n=int(datetime(2026,11,24,15,tzinfo=timezone.utc).timestamp()*1000)
            if action=='in': punches[k]={'in':n,'out':0,'breaks':[]}
            elif action=='break-start': punches[k]['breaks'].append({'type':route.request.post_data_json['type'],'start':n+60000,'end':0})
            elif action=='break-end': punches[k]['breaks'][-1]['end']=n+120000
            elif action=='out': punches[k]['out']=n+180000
            obj={'ok':True}
        elif path=='api/attendance/history': obj=[{'emp':keys[role],'date':'2026-11-24','punch':punches[keys[role]]}] if keys[role] in punches else []
        elif path=='api/attendance/corrections': obj=correction_rows
        elif path=='api/attendance/correction':
            correction_rows.append({'id':'fixture','emp':keys[role],'value':{'date':route.request.post_data_json['date'],'reason':route.request.post_data_json['reason'],'status':'Pending'},'canReview':False});obj={'ok':True}
        elif path=='api/helpdesk': obj={'id':'HD-fixture','emailSent':True}
        elif path=='api/payslips': obj=[{'id':'123456','name':'Fixture November payslip','date':'2026-11-24'}]
        elif path=='api/files' or path=='api/audit': obj=[]
        else: obj={'ok':True}
        return route.fulfill(json=obj)
    f=ROOT/'wwwroot'/path
    if f.is_file(): return route.fulfill(path=str(f))
    return route.fulfill(status=404,body='not found')
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox'])
    for role in roles:
        page=browser.new_page(viewport={'width':1440,'height':900});errors=[];page.on('pageerror',lambda e:errors.append(str(e)));page.route('http://127.0.0.1:8765/**',api)
        try:
            page.goto('http://127.0.0.1:8765/'); page.locator('#app').wait_for(state='visible',timeout=7000)
            log(role+' boot','PASS')
            links=page.locator('#nav a').evaluate_all('(xs)=>xs.map(x=>x.getAttribute("href"))')
            for link in links:
                before=len(errors)
                try:
                    page.locator('#nav a[href="'+link+'"]').first.click(timeout=1500);page.wait_for_timeout(60)
                    if len(errors)>before: raise Exception(errors[-1])
                    if not page.locator('#main').inner_text().strip(): raise Exception('Empty main')
                    log(role+' '+link,'PASS')
                except Exception as e: log(role+' '+link,'FAIL',str(e)[:240])
            if role in ['Manager','TeamLead','HR','SuperAdmin']:
                page.locator('#nav a[href="#attendance"]').first.click();panel=page.locator('.monitor');panel.wait_for(timeout=2000)
                panel.locator('#monitor-filter').select_option('Working');page.wait_for_timeout(100); assert 'No employees match' in panel.inner_text(); log(role+' monitor status filter','PASS')
                panel.locator('[data-act="monitor-reset"]').click(); assert 'Showing' in panel.inner_text();log(role+' monitor reset','PASS')
                if role=='Manager':
                    page.screenshot(path=str(ROOT/'tests/monitor-desktop.png'),full_page=True);page.set_viewport_size({'width':390,'height':844});page.wait_for_timeout(150); page.screenshot(path=str(ROOT/'tests/monitor-mobile.png'),full_page=True)
                    sizes=page.evaluate('({scroll:document.documentElement.scrollWidth,viewport:innerWidth})');log('mobile document overflow','PASS' if sizes['scroll']<=sizes['viewport'] else 'FAIL',str(sizes))
            if role=='Employee':
                page.locator('#nav a[href="#attendance"]').first.click();button=page.locator('[data-act="punch-in"]');button.click(timeout=1500);page.wait_for_timeout(400);assert page.locator('[data-act="punch-out"]').count()>0;log('employee punch in','PASS')
                page.locator('[data-act="brk-start"]').first.click(timeout=1500);page.locator('[data-act="brk-end"]').first.click(timeout=1500);page.locator('[data-act="punch-out"]').first.click(timeout=1500);page.wait_for_timeout(400);log('employee punch and break flow','PASS')
                page.locator('#nav a[href="#breaksheet"]').first.click();page.get_by_text('Lunch',exact=True).first.wait_for(timeout=2000);log('employee break sheet','PASS')
                page.locator('#nav a[href="#reconciliation"]').first.click();page.locator('[data-act="att-correction"]').wait_for(timeout=2000);log('employee reconciliation screen','PASS')
                page.locator('#nav a[href="#pay"]').first.click();page.get_by_text('Fixture November payslip').wait_for(timeout=2000);log('employee Zoho payslip fixture','PASS')
        except Exception as e: log(role+' flow','FAIL',str(e)[:350])
        if errors: log(role+' browser exceptions','FAIL','; '.join(errors)[:1000])
        page.close()
    browser.close()
(ROOT/'tests/results.json').write_text(json.dumps(results,indent=2));print(json.dumps({'pass':sum(r['status']=='PASS' for r in results),'fail':sum(r['status']=='FAIL' for r in results),'failures':[r for r in results if r['status']=='FAIL']},indent=2))
