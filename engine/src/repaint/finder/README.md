# Figure finder

`net.bin` is U²-Netp by Xuebin Qin and others (https://github.com/xuebinqin/U-2-Net, Apache-2.0), taken as `u2netp.onnx` from the rembg v0.0.0 release and packed by `pack.py` for a 192 px input with 16-bit weights. `kernel.wasm` is built from `kernel.rs`:

```sh
python pack.py 192        # needs onnx, onnxruntime, numpy, and u2netp.onnx beside it; writes finder.bin
RUSTFLAGS="-C target-feature=+simd128 -C link-arg=--import-memory" cargo rustc --release --target wasm32-unknown-unknown
```

On six test frames its answers were within 0.001 of onnxruntime's, on average.
