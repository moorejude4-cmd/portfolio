import json,os
for n in('old1','old2','new1','new2','new3','new4'):
    f=f'/home/claude/fx/perf/su_{n}.json'
    if not os.path.exists(f):print(n,'missing');continue
    for k,r in json.load(open(f)).items():print(n,k,r['renderer'],{x:r[x] for x in('first_frame_s','controls_s','prepared_s','requests','cache_hits','not_modified','wire_MB','encoded_MB','decoded_MB','sync_pipelines_before_controls','sync_pipelines_after','last_byte_before_controls_s','long_tasks_before','long_tasks_after')},'rep',len(r['repeated']),r['errors'][:2])
