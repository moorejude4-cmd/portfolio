import json,sys
r=json.load(open(f'/home/claude/fx/perf/bench_{sys.argv[1]}.json'));print(r['complete'],r['flags'],'ERR',len(r['harness_errors']),[e[:200] for e in r['harness_errors']][:2],r['startup']['controls_s'],'failed',r['startup']['shaders'].get('failed'),'peak',r['startup']['graphicsMemoryPeakMB'],r['startup']['graphicsMemoryPeakAt_s'])
for l in r['laps']:print(l['lap'],l['averageFPS'],l['frameIntervalMs'],l['graphicsMemoryMB'],l['scriptMemoryMB'])
