# Her adımın en erken Tier'ını ham dosyadan bağımsız hesaplar, ekrandakiyle karşılaştırır. python3 -I tier_denet.py sema_ana.json
import json,re,sys
G=json.loads(open('/home/user/Satisfactory/veri-ham/oyun/en-US.json','rb').read().decode('utf-16')); C={c['ClassName']:c for g in G for c in g['Classes']}
SC={c['ClassName']:c for g in G if 'FGSchematic' in g['NativeClass'] for c in g['Classes']}
R={c['ClassName']:c for g in G if 'FGRecipe' in g['NativeClass'] for c in g['Classes']}
cls=lambda s:re.findall(r'\.([A-Za-z0-9_\-]+_C)\b',s or '')
nm=lambda i:C.get(i,{}).get('mDisplayName',i)
amt=lambda s:[(re.search(r'\.([A-Za-z0-9_]+_C)',a).group(1),float(b)) for a,b in re.findall(r'ItemClass="([^"]*)",Amount=([0-9.]+)',s)]
unl={}
for s in SC.values():
    for u in s.get('mUnlocks') or []:
        if isinstance(u,dict) and u.get('Class')=='BP_UnlockRecipe_C':
            for r in cls(u['mRecipes']): unl.setdefault(r,[]).append(s['ClassName'])
def dep(s):
    out=[]
    for d in SC[s].get('mSchematicDependencies') or []:
        if isinstance(d,dict) and 'mSchematics' in d: out.append((cls(d['mSchematics']),d.get('mRequireAllSchematicsToBePurchased')=='True'))
    return out
if len(sys.argv)<2:
    from collections import Counter
    print('MAM açan', [(s,SC[s]['mDisplayName'],SC[s]['mTechTier']) for r in unl if 'Mam' in r for s in unl[r]])
    print(Counter((s['mType'],s['mTechTier']) for s in SC.values() if s['mType'] in('EST_MAM','EST_Alternate','EST_Custom','EST_Tutorial')))
    for n in ['Recipe_IngotCaterium_C','Recipe_Quickwire_C','Recipe_IngotSAM_C','Recipe_Silica_C','Recipe_QuartzCrystal_C','Recipe_CircuitBoard_C','Recipe_AILimiter_C','Recipe_GasMask_C','Recipe_FilterGasMask_C','Recipe_Fabric_C','Recipe_SAMFluctuator_C','Recipe_Gunpowder_C','Recipe_SyntheticPowerShard_C','Recipe_CrystalOscillator_C','Recipe_HighSpeedConnector_C','Recipe_AlienPowerFuel_C','Recipe_Alternate_Wire_2_C','Recipe_CompactedCoal_C','Recipe_PackagedRocketFuel_C','Recipe_RocketFuel_C','Recipe_IonizedFuel_C','Recipe_Alternate_RocketFuel_Nitro_C','Recipe_AlienPowerBuilding_C']:
        print(n,[(s,SC[s]['mType'][4:],SC[s]['mTechTier'],dep(s),[(nm(i),a) for i,a in amt(SC[s]['mCost'])]) for s in unl.get(n,[])])
    sys.exit()
INF=99
build={}  # bina -> onu açan tarif
for r in R.values():
    for i,_ in amt(r['mProduct']):
        if i.startswith('Desc_') and 'Build_'+i[5:] in C: build['Build_'+i[5:]]=r['ClassName']
        elif i.startswith('BP_'): pass
# binaların ürünü Build tanımının Desc_ karşılığıdır
machine=lambda r:[m for m in re.findall(r'(Build_[A-Za-z0-9_]+_C)',r['mProducedIn']) if m in C and 'Workshop' not in m and 'WorkBench' not in m and 'Automated' not in m]
RAW={'Desc_OreIron_C':0,'Desc_OreCopper_C':0,'Desc_Stone_C':0,'Desc_Coal_C':0,'Desc_OreGold_C':0,'Desc_Sulfur_C':0,'Desc_RawQuartz_C':0,'Desc_OreBauxite_C':0,'Desc_OreUranium_C':0,'Desc_SAM_C':0}
HAND=['Desc_Wood_C','Desc_Leaves_C','Desc_Mycelia_C','Desc_HogParts_C','Desc_SpitterParts_C','Desc_StingerParts_C','Desc_HatcherParts_C','Desc_Crystal_C','Desc_Crystal_mk2_C','Desc_Crystal_mk3_C','Desc_WAT1_C','Desc_WAT2_C','Desc_HardDrive_C','Desc_Gift_C']
st={}; it={**RAW,**{h:0 for h in HAND}}; rt={}
EXT={'Desc_Water_C':'Build_WaterPump_C','Desc_LiquidOil_C':'Build_OilPump_C','Desc_NitrogenGas_C':'Build_FrackingExtractor_C'}
def T(d,k): return d.get(k,INF)
for _ in range(60):
    ch=False
    for s in SC.values():
        ty=s['mType'][4:]; t=int(s['mTechTier'] or 0)
        deps=[(min if not a else max)([T(st,x) for x in l] or [0]) for l,a in dep(s['ClassName'])]
        if ty=='Milestone': v=t
        elif ty=='Tutorial': v=0
        elif ty=='Custom': v=t
        elif ty=='MAM': v=max([1]+deps+[T(it,i) for i,_ in amt(s['mCost'])])
        elif ty=='Alternate': v=max([1]+deps)
        else: continue
        if v<T(st,s['ClassName']): st[s['ClassName']]=v; ch=True
    for r in R.values():
        v=min([T(st,s) for s in unl.get(r['ClassName'],[])] or [INF])
        if v<T(rt,r['ClassName']): rt[r['ClassName']]=v; ch=True
    bt=lambda b:T(rt,build.get(b,''))
    for i,b in EXT.items():
        if bt(b)<T(it,i): it[i]=bt(b); ch=True
    for r in R.values():
        ms=machine(r)
        if not ms or T(rt,r['ClassName'])>=INF: continue
        v=max([T(rt,r['ClassName']),min(bt(m) for m in ms)]+[T(it,i) for i,_ in amt(r['mIngredients'])])
        for i,_ in amt(r['mProduct']):
            if v<T(it,i): it[i]=v; ch=True
    # elle/atölyede yapılanlar (Craft Bench) da bir yoldur ama aynı tariftir
    if not ch: break
bt=lambda b:T(rt,build.get(b,''))
print({C[b]['mDisplayName']:bt(b) for b in ['Build_SmelterMk1_C','Build_FoundryMk1_C','Build_ConstructorMk1_C','Build_AssemblerMk1_C','Build_ManufacturerMk1_C','Build_OilRefinery_C','Build_Blender_C','Build_Packager_C','Build_HadronCollider_C','Build_Converter_C','Build_QuantumEncoder_C','Build_WaterPump_C','Build_OilPump_C','Build_FrackingExtractor_C','Build_FrackingSmasher_C','Build_MinerMk1_C','Build_MinerMk2_C','Build_MinerMk3_C','Build_GeneratorCoal_C','Build_GeneratorFuel_C','Build_GeneratorNuclear_C','Build_AlienPowerBuilding_C','Build_ResourceSink_C','Build_Mam_C','Build_WorkBench_C','Build_ConveyorBeltMk1_C','Build_ConveyorBeltMk2_C','Build_ConveyorBeltMk3_C','Build_ConveyorBeltMk4_C','Build_ConveyorBeltMk5_C','Build_ConveyorBeltMk6_C','Build_Pipeline_C','Build_PipelineMK2_C','Build_PipelinePumpMk2_C','Build_ConveyorAttachmentSplitterSmart_C','Build_CentralStorage_C']} )
d=json.load(open(sys.argv[1])); steps=[]; 
for f in d:
    L=f['fac'][0] if f['fac'] else f['jobs'][0]['id'][0]
    for n,j in enumerate(f['jobs']):
        for b in j['box']:
            m=re.search(r'^Tier (\d)$',b['t'],re.M)
            if b['key'].startswith('s:'): steps.append(dict(L=L,id=b['id'],rid=b['key'][2:],shown=int(m[1]),job=n+1,jt=int(j['id'].split(':')[-1]) if j['id'].count(':')>1 else None,head=j['head']))
inplan={}
def calc():
    t={}
    for x in steps:
        if x['rid'].startswith('Yak_'): t[(x['L'],x['id'])]=bt('Build_GeneratorNuclear_C'); continue
        r=R[x['rid']]; t[(x['L'],x['id'])]=max(T(rt,x['rid']),min(bt(m) for m in machine(r)))
    ing=lambda x:[i for i,_ in amt(R[x['rid']]['mIngredients'])] if not x['rid'].startswith('Yak_') else []
    prod=lambda x:[i for i,_ in amt(R[x['rid']]['mProduct'])] if not x['rid'].startswith('Yak_') else []
    for _ in range(60):
        ch=False; made={}
        for x in steps:
            for i in prod(x): made[i]=min(made.get(i,INF),t[(x['L'],x['id'])])
        for x in steps:
            v=max([t[(x['L'],x['id'])]]+[made[i] if i in made and i not in RAW and i not in EXT else it.get(i,INF) if i in RAW or i in EXT or i in HAND else INF for i in ing(x)])
            if v>t[(x['L'],x['id'])]: t[(x['L'],x['id'])]=v; ch=True
        if not ch: break
    return t
t=calc(); bad=[]
for x in steps:
    v=t[(x['L'],x['id'])]; n=R[x['rid']]['mDisplayName'] if x['rid'] in R else x['rid']
    if v!=x['shown']: bad.append((x['L'],x['id'],n,'ekranda',x['shown'],'ham dosyadan',v,'tarif',T(rt,x['rid']),[ (s,st.get(s)) for s in unl.get(x['rid'],[])][:2]))
print('fark',len(bad)); [print(' ',b) for b in bad]
