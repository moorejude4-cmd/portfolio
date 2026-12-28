import sys,json,os
f='/v/game/assets/klein/buildings.json';L=json.load(open(f)) if os.path.exists(f) else [];L=L if sys.argv[1] in L else L+[sys.argv[1]];json.dump(L,open(f,'w'));print('buildings',L)
