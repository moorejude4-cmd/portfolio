import json,sys
for n in sys.argv[1:]:
    r=json.load(open(f'/home/claude/fx/perf/bench_{n}.json'));print('==',n,r['complete'],r['flags'],r['harness_errors'],'controls',r['startup']['controls_s'],'prepared',r['startup']['backgroundPreparationDone_s'],'links',(r['startup']['shaders'] or {}).get('links'))
    for l in r['laps']:print('  ',l['lap'],l['averageFPS'],l['frameIntervalMs'],'1%',l['onePercentLowFPS'],'mem',l['graphicsMemoryMB']['total'],l['shaderNames'])
    S=sorted(r['slowFrames'],key=lambda x:-x['made'].get('createBindGroup',0))[:6];print('  most made:');[print('    ',x) for x in S]
    print('  passes',json.dumps(r['graphicsMsPerPass'])[:1500])
