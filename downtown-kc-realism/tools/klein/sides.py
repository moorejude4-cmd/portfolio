import sys,json
from bake import build
from plan import side_views
w=build(*sys.argv[1:3]);json.dump(side_views(w.B,w.side),open(sys.argv[2]+'/sides.json','w'));print(w.side,'front patches',w.front)
