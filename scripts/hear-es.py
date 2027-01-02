"""Makes public/hear/es-1/model.onnx (20 MB) from QuartzNet 15x5 Spanish (77 MB): the weights are rounded to 8 bits, nothing else changes.

  python hear-es.py model.onnx out.onnx

model.onnx: the folder "onnx" of quartznet15x5-es 2.0.0, https://gitlab.com/storyteller-platform/storyteller/-/packages/76476793
(also https://huggingface.co/storyteller-platform/quartznet15x5-es), trained by NVIDIA, CC BY 4.0. Needs onnx and numpy.
"""
import sys

import numpy as np
import onnx
from onnx import helper, numpy_helper

m = onnx.load(sys.argv[1])
g = m.graph
weights = {n.input[1] for n in g.node if n.op_type == 'Conv'}
keep, undo = [], []
for t in g.initializer:
    a = numpy_helper.to_array(t)
    if t.name not in weights or a.dtype != np.float32 or a.size <= 20000:
        keep.append(t)
        continue
    scale = np.maximum(np.abs(a).max(tuple(range(1, a.ndim))), 1e-9) / 127
    q = np.clip(np.round(a / scale.reshape(-1, *[1] * (a.ndim - 1))), -127, 127).astype(np.int8)
    parts = {'q': q, 's': scale.astype(np.float32), 'z': np.zeros(len(scale), np.int8)}
    keep += [numpy_helper.from_array(v, f'{t.name}_{k}') for k, v in parts.items()]
    undo.append(helper.make_node('DequantizeLinear', [f'{t.name}_{k}' for k in parts], [t.name], axis=0))
nodes = list(g.node)
del g.initializer[:], g.node[:]
g.initializer.extend(keep)
g.node.extend(undo + nodes)
onnx.checker.check_model(m)
onnx.save(m, sys.argv[2])
