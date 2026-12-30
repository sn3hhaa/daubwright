# Packs the three networks people.ts runs: a flat list of steps with fixed places in memory, channels last, weights in 8 bits with one scale per output channel.
# Needs numpy, onnx, tflite, and beside it selfie_multiclass_256x256.tflite, face_landmarks_detector.tflite, face_detection_yunet_2023mar.onnx.
import json, struct, sys, numpy as np, onnx, tflite
from onnx import numpy_helper as nh
CONV, DEEP, COPY, SWAP, ADD, MUL, SOFTMAX, SUM, SMOOTH, NEAR, SPREAD, POOL, PAD, SIGMOID = range(14)
OPS = {v: k for k, v in vars(tflite.BuiltinOperator).items() if isinstance(v, int)}

def from_tflite(path):
    m = tflite.Model.GetRootAsModel(open(path, 'rb').read(), 0); g = m.Subgraphs(0); K = {}; shape = {}; steps = []; kinds = {0: '<f4', 1: '<f2', 2: '<i4'}
    for i in range(g.TensorsLength()):
        t = g.Tensors(i); shape[i] = tuple(int(v) for v in t.ShapeAsNumpy()) if t.ShapeLength() else (); b = m.Buffers(t.Buffer())
        if b.DataLength(): K[i] = np.frombuffer(b.DataAsNumpy().tobytes(), kinds[t.Type()]).reshape(shape[i])
    for j in range(g.OperatorsLength()):
        o = g.Operators(j); c = m.OperatorCodes(o.OpcodeIndex()); op = OPS[max(c.BuiltinCode(), c.DeprecatedBuiltinCode())]; ins = [int(i) for i in o.InputsAsNumpy()]; out = int(o.OutputsAsNumpy()[0])
        def opt(name): q = getattr(tflite, name)(); t = o.BuiltinOptions(); q.Init(t.Bytes, t.Pos); return q
        live = [i for i in ins if i not in K]
        if op == 'DEQUANTIZE': K[out] = K[ins[0]].astype('f4'); continue
        s = dict(ins=live, out=out, act=0)
        if op in ('CONV_2D', 'DEPTHWISE_CONV_2D'):
            q = opt('Conv2DOptions' if op == 'CONV_2D' else 'DepthwiseConv2DOptions'); w = K[ins[1]]; k, st = w.shape[1:3], q.StrideW(); h = shape[ins[0]][1:3]; pad = [max((-(-n // st) - 1) * st + z - n, 0) // 2 if q.Padding() == 0 else 0 for n, z in zip(h, k)]
            s.update(op=CONV if op == 'CONV_2D' else DEEP, w=w if op == 'CONV_2D' else np.moveaxis(w, 3, 0), b=K[ins[2]], k=k[0], st=st, pad=pad, act=q.FusedActivationFunction())
        elif op == 'PRELU': 
            a = K[ins[1]].reshape(-1); maker = next((p for p in steps if p['out'] == ins[0]), None)
            if maker and 'w' in maker and not maker['act'] and not any(ins[0] in p['ins'] for p in steps): maker.update(act=2, slope=a, out=out); continue
            s.update(op=DEEP, w=np.ones((len(a), 1, 1), 'f4'), b=np.zeros(len(a), 'f4'), k=1, st=1, pad=[0, 0], act=2, slope=a)
        elif op == 'TRANSPOSE_CONV': s.update(op=SPREAD, ins=[ins[2]], w=K[ins[1]], b=K[ins[3]])
        elif op == 'RESHAPE': s.update(op=COPY)
        elif op == 'TRANSPOSE': assert list(K[ins[1]]) == [0, 2, 1, 3]; s.update(op=SWAP)
        elif op in ('ADD', 'MUL'):
            if len(live) == 1: v = K[[i for i in ins if i in K][0]].astype('f4').reshape(-1); one = np.ones_like(v); s.update(op=DEEP, w=(v if op == 'MUL' else one).reshape(-1, 1, 1), b=0 * v if op == 'MUL' else v, k=1, st=1, pad=[0, 0])
            else: s.update(op=ADD if op == 'ADD' else MUL)
        elif op == 'PAD': s.update(op=PAD)
        else: s.update(op=dict(SOFTMAX=SOFTMAX, SUM=SUM, RESIZE_BILINEAR=SMOOTH, RESIZE_NEAREST_NEIGHBOR=NEAR, MAX_POOL_2D=POOL, LOGISTIC=SIGMOID)[op])
        steps.append(s)
    return steps, shape, int(g.Inputs(0)), [int(i) for i in g.OutputsAsNumpy()]

def from_onnx(path, size):
    m = onnx.load(path); g = m.graph; K = {i.name: nh.to_array(i) for i in g.initializer}; at = g.input[0].name; steps = []; shape = {at: (1, size, size, 3)}; same = {}; name = lambda n: same.get(n, n)
    for n in g.node:
        a = {x.name: x for x in n.attribute}; i = name(n.input[0]); out = n.output[0]
        if n.op_type in ('Transpose', 'Reshape'): same[out] = i; continue
        _, h, w, c = shape[i]; s = dict(ins=[i], out=out, act=0)
        if n.op_type == 'Relu': steps[-1].update(act=1, out=out); shape[out] = shape[i]; continue
        if n.op_type == 'Conv':
            W = K[n.input[1]]; k, st, p, deep = W.shape[2], a['strides'].ints[0], a['pads'].ints[0], a['group'].i > 1; s.update(op=DEEP if deep else CONV, w=W[:, 0] if deep else np.moveaxis(W, 1, 3), b=K[n.input[2]], k=k, st=st, pad=[p, p]); shape[out] = (1, (h + 2 * p - k) // st + 1, (w + 2 * p - k) // st + 1, W.shape[0])
        elif n.op_type == 'MaxPool': s.update(op=POOL); shape[out] = (1, h // 2, w // 2, c)
        elif n.op_type == 'Resize': s.update(op=NEAR); shape[out] = (1, h * 2, w * 2, c)
        elif n.op_type == 'Add': s.update(op=ADD, ins=[name(x) for x in n.input]); shape[out] = shape[i]
        elif n.op_type == 'Sigmoid': s.update(op=SIGMOID); shape[out] = shape[i]
        else: raise Exception(n.op_type)
        steps.append(s)
    return steps, shape, at, [name(o.name) for o in g.output]

def pack(steps, shape, at, outs):
    last = {}; free = []; top = 0; place = {}
    for i, s in enumerate(steps):
        for x in s['ins']: last[x] = i
    for x in outs: last[x] = len(steps)
    size = lambda x: (int(np.prod(shape[x])) + 7) // 4 * 4
    def take(n):
        nonlocal top
        for k, (o, s) in enumerate(free):
            if s >= n: free[k] = (o + n, s - n); return o
        o = top; top += n; return o
    def give(o, n):
        free.append((o, n)); free.sort(); k = 0
        while k < len(free) - 1:
            if free[k][0] + free[k][1] == free[k + 1][0]: free[k] = (free[k][0], free[k][1] + free[k + 1][1]); del free[k + 1]
            else: k += 1
    full = lambda s: [1] * (4 - len(s)) + list(s); place[at] = take(size(at)); blob = bytearray(); recs = []; macs = 0
    def put(a):
        while len(blob) % 4: blob.extend(b'\0')
        p = len(blob); blob.extend(a.tobytes()); return p
    for i, s in enumerate(steps):
        place[s['out']] = take(size(s['out'])); r = [s['op'], place[s['out']], full(shape[s['out']]), [[place[x], full(shape[x])] for x in s['ins']]]
        if 'w' in s:
            w = s['w'].astype('f4').reshape(s['w'].shape[0], -1); sc = np.abs(w).max(1) / 127 + 1e-20; q = np.round(w / sc[:, None]).astype('i1'); p = put(sc.astype('<f4')); put(s['b'].astype('<f4').reshape(-1)); put(q)
            r += [s.get('k', 2), s.get('st', 2), s.get('pad', [0, 0]), s['act'], p, put(s['slope'].astype('<f4')) if s['act'] == 2 else 0]
        recs.append(r)
        for x in set(s['ins']):
            if last[x] == i: give(place[x], size(x))
    head = json.dumps(dict(cells=top, input=[place[at], full(shape[at])], outputs=[[place[x], full(shape[x])] for x in outs], steps=recs), separators=(',', ':')).encode(); head += b' ' * (-len(head) % 4)
    while len(blob) % 4: blob.extend(b'\0')
    print(len(recs), 'steps', round(top * 4 / 1e6, 1), 'MB of memory', len(head) + len(blob), 'bytes')
    return struct.pack('<II', len(head), len(blob)) + head + bytes(blob)

open('people.bin', 'wb').write(b''.join(pack(*n) for n in (from_tflite('selfie_multiclass_256x256.tflite'), from_onnx('face_detection_yunet_2023mar.onnx', 640), from_tflite('face_landmarks_detector.tflite'))))
