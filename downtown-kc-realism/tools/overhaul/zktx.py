"""KTX2 files stored with no supercompression get the format's own lossless Zstandard layer. The picture data is identical after unpacking."""
import sys,os,struct,zstandard as Z,glob,subprocess
def convert(s):
    assert s[:12]==bytes([0xAB,0x4B,0x54,0x58,0x20,0x32,0x30,0xBB,13,10,0x1A,10]);h=list(struct.unpack('<9I',s[12:48]));n=max(1,h[7]);
    if h[8]!=0:return None
    dfd,dl,kv,kl=struct.unpack('<4I',s[48:64]);sgd,sl=struct.unpack('<2Q',s[64:80]);L=[struct.unpack('<3Q',s[80+24*i:104+24*i]) for i in range(n)]
    c=Z.ZstdCompressor(level=22,write_checksum=False);D=[c.compress(s[o:o+l]) for o,l,u in L]
    h[8]=2;head=80+24*n;D1=bytearray(s[dfd:dfd+dl]);
    for i in range(8):D1[4+16+i-0+0]=D1[4+16+i] # bytesPlane left as is
    body=bytes(D1);kvo=head+len(body);K=s[kv:kv+kl] if kl else b'';pos=kvo+len(K);idx=[None]*n;blob=b''
    for i in reversed(range(n)):idx[i]=(pos+len(blob),len(D[i]),L[i][2] or L[i][1]);blob+=D[i]
    out=s[:12]+struct.pack('<9I',*h)+struct.pack('<4I',head,len(body),kvo if K else 0,len(K))+struct.pack('<2Q',0,0)+b''.join(struct.pack('<3Q',*x) for x in idx)+body+K+blob
    d=Z.ZstdDecompressor()
    for i in range(n):assert d.decompress(out[idx[i][0]:idx[i][0]+idx[i][1]],max_output_size=idx[i][2])==s[L[i][0]:L[i][0]+L[i][1]]
    return out
if __name__=='__main__':
    a=b=k=0
    for f in subprocess.run(['git','ls-files','*.ktx2'],cwd=sys.argv[1],capture_output=True,text=True).stdout.split():
        p=sys.argv[1]+'/'+f;s=open(p,'rb').read();o=convert(s)
        if o and len(o)<len(s):a+=len(s);b+=len(o);k+=1;open(p,'wb').write(o)
    print(k,'files',round(a/1048576,2),'to',round(b/1048576,2),'MB')
