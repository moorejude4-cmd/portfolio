"""Serves a build the way GitHub Pages does (gzip for text types, ETag, max-age=600) and optionally at a phone's network speed."""
import http.server,socketserver,sys,os,gzip,time,threading,email.utils
D=sys.argv[1];P=int(sys.argv[2]);RATE=float(sys.argv[3])*125000 if len(sys.argv)>3 else 0;LAT=float(sys.argv[4])/1000 if len(sys.argv)>4 else 0
Z={'.glb','.bin','.hdr','.js','.json','.html','.css','.svg','.wasm','.txt'};C={};lock=threading.Lock();free=[0.]
MT={'.js':'application/javascript','.json':'application/json','.html':'text/html','.wasm':'application/wasm','.glb':'model/gltf-binary','.webp':'image/webp','.jpg':'image/jpeg','.png':'image/png','.svg':'image/svg+xml','.css':'text/css'}
class H(http.server.BaseHTTPRequestHandler):
    protocol_version='HTTP/1.1'
    def log_message(s,*a):pass
    def do_GET(s):
        f=os.path.normpath(D+'/'+s.path.split('?')[0].split('#')[0].lstrip('/'));f=f+'/index.html' if os.path.isdir(f) else f
        if LAT:time.sleep(LAT)
        if not os.path.isfile(f):s.send_response(404);s.send_header('Content-Length','0');s.end_headers();return
        e=os.path.splitext(f)[1];st=os.stat(f);tag=f'"{st.st_mtime_ns:x}-{st.st_size:x}"'
        if s.headers.get('If-None-Match')==tag:s.send_response(304);s.send_header('ETag',tag);s.send_header('Cache-Control','max-age=600');s.end_headers();return
        k=(f,tag)
        if k not in C:b=open(f,'rb').read();C[k]=gzip.compress(b,6) if e in Z else b
        b=C[k];s.send_response(200);s.send_header('Content-Type',MT.get(e,'application/octet-stream'));s.send_header('Cache-Control','max-age=600');s.send_header('ETag',tag);s.send_header('Last-Modified',email.utils.formatdate(st.st_mtime,usegmt=True))
        if e in Z:s.send_header('Content-Encoding','gzip')
        s.send_header('Content-Length',str(len(b)));s.end_headers()
        try:
            if not RATE:s.wfile.write(b);return
            for i in range(0,len(b),16384):   # one shared pipe, like one phone connection
                c=b[i:i+16384]
                with lock:t=max(time.time(),free[0]);free[0]=t+len(c)/RATE;w=free[0]-time.time()
                if w>0:time.sleep(w)
                s.wfile.write(c)
        except (BrokenPipeError,ConnectionResetError):pass
class S(socketserver.ThreadingMixIn,http.server.HTTPServer):daemon_threads=True;request_queue_size=256
S(('127.0.0.1',P),H).serve_forever()
