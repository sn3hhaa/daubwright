# Packs u2netp.onnx for engine/src/repaint/finder.ts: a flat list of steps with fixed places in memory, and 16-bit weights.
import onnx, numpy as np, onnxruntime as ort, json, struct, sys, base64
from onnx import numpy_helper as nh
SIZE=int(sys.argv[1]) if len(sys.argv)>1 else 320
m=onnx.load('u2netp.onnx')
for q in m.graph.input[0].type.tensor_type.shape.dim[2:]: q.dim_value=SIZE
for o in m.graph.output: o.type.tensor_type.ClearField('shape')
del m.graph.value_info[:]
onnx.save(m,'sized.onnx'); g=m.graph; W={i.name:nh.to_array(i) for i in g.initializer}; OUT=g.output[0].name; IN=g.input[0].name
keep={'Conv','Relu','MaxPool','Resize','Concat','Add','Sigmoid'}
real={IN}; steps=[]
for n in g.node:
    if n.op_type not in keep: continue
    ins=[i for i in n.input[:1]] if n.op_type in('Conv','Relu','MaxPool','Resize','Sigmoid') else list(n.input)
    if not all(i in real for i in ins): continue
    real.add(n.output[0]); steps.append((n,ins))
need={OUT}; live=[]
for n,ins in reversed(steps):
    if n.output[0] in need: live.append((n,ins)); need|=set(ins)
live.reverse()
mm=onnx.load('sized.onnx'); del mm.graph.output[:]
for n,_ in live: mm.graph.output.append(onnx.helper.make_empty_tensor_value_info(n.output[0]))
s=ort.InferenceSession(mm.SerializeToString()); r=s.run(None,{IN:np.zeros((1,3,SIZE,SIZE),'f')}); shape={n.output[0]:x.shape[1:] for (n,_),x in zip(live,r)}; shape[IN]=(3,SIZE,SIZE)
# relu runs inside the conv before it
alias={}; name=lambda x: alias.get(x,x)
ops=[]
for n,ins in live:
    a={x.name:x for x in n.attribute}; o=n.output[0]; ins=[name(i) for i in ins]
    if n.op_type=='Relu': assert ops[-1]['out']==ins[0]; ops[-1]['relu']=1; alias[o]=ins[0]; continue
    ops.append(dict(op=n.op_type,ins=ins,out=o,d=a['dilations'].ints[0] if n.op_type=='Conv' else 0,w=list(n.input[1:]) if n.op_type=='Conv' else None))
last={}
for i,o in enumerate(ops):
    for x in o['ins']: last[x]=i
last[name(OUT)]=len(ops); free=[]; top=0; place={}
def take(n):
    global top
    for k,(o,s) in enumerate(free):
        if s>=n: free[k]=(o+n,s-n); 
        if s>=n: return o
    o=top; top+=n; return o
def give(o,n):
    free.append((o,n)); free.sort(); k=0
    while k<len(free)-1:
        if free[k][0]+free[k][1]==free[k+1][0]: free[k]=(free[k][0],free[k][1]+free[k+1][1]); del free[k+1]
        else: k+=1
size=lambda x:int(np.prod(shape[x])+3)//4*4
place[IN]=take(size(IN)); out=[]; blob=b''; macs=0
CODE={'Conv':0,'MaxPool':1,'Resize':2,'Concat':3,'Add':4,'Sigmoid':5}
for i,o in enumerate(ops):
    place[o['out']]=take(size(o['out'])); c,h,w=shape[o['out']]; rec=[CODE[o['op']],place[o['out']],c,h,w,[[place[x],*shape[x]] for x in o['ins']]]
    if o['op']=='Conv':
        k,b=W[o['w'][0]],W[o['w'][1]]; sc=np.abs(k).reshape(k.shape[0],-1).max(1)/32767+1e-12; q=np.round(k/sc[:,None,None,None]).astype('<i2'); macs+=k.size*h*w
        while len(blob)%4: blob+=b'\0'
        rec+=[k.shape[2],o['d'],o.get('relu',0),len(blob)]; blob+=sc.astype('<f4').tobytes()+b.astype('<f4').tobytes()+q.tobytes()
    out.append(rec)
    for x in set(o['ins']):
        if last[x]==i: give(place[x],size(x))
head=json.dumps(dict(size=SIZE,cells=top,input=place[IN],output=place[name(OUT)],steps=out),separators=(',',':')).encode(); head+=b' '*(-len(head)%4)
data=struct.pack('<I',len(head))+head+blob; open('finder.bin','wb').write(data); print(len(ops),'steps',top*4/1e6,'MB',macs/1e9,'GMAC',len(data))
