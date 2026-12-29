//! The four slow steps of a small convolution network. The caller owns all memory; every argument is a byte address or a count.
#![no_std]
use core::arch::wasm32::*;
#[panic_handler]
fn stop(_: &core::panic::PanicInfo) -> ! { unreachable() }

/// out[o] = bias[o] + sum over inputs of a 3x3 or 1x1 kernel with dilation d; then relu. pad holds the input with d cells of zero around it.
#[no_mangle]
pub unsafe extern "C" fn conv(src: *const f32, ci: usize, h: usize, w: usize, dst: *mut f32, co: usize, k: *const f32, bias: *const f32, size: usize, d: usize, relu: u32, pad: *mut f32) {
    let r = if size == 3 { d } else { 0 };
    let (pw, ph) = (w + 2 * r, h + 2 * r);
    core::ptr::write_bytes(pad, 0, ci * pw * ph);
    for c in 0..ci { for y in 0..h { core::ptr::copy_nonoverlapping(src.add((c * h + y) * w), pad.add((c * ph + y + r) * pw + r), w); } }
    let cells = size * size;
    let zero = f32x4_splat(0.0);
    for y in 0..h {
        let mut o = 0;
        while o < co {
            let row = dst.add((o * h + y) * w);
            let base = f32x4_splat(*bias.add(o));
            let mut x = 0;
            // Sixteen pixels at once, all inputs summed in registers.
            while x < w {
                let step = if x + 16 <= w { 16 } else if x + 4 <= w { 4 } else { 1 };
                if step == 16 {
                    let (mut a, mut b, mut e, mut f) = (base, base, base, base);
                    for c in 0..ci {
                        let kk = k.add((o * ci + c) * cells);
                        for q in 0..cells {
                            let p = pad.add((c * ph + y + (q / size) * d) * pw + x + (q % size) * d);
                            let v = f32x4_splat(*kk.add(q));
                            a = f32x4_add(a, f32x4_mul(v, v128_load(p as *const v128)));
                            b = f32x4_add(b, f32x4_mul(v, v128_load(p.add(4) as *const v128)));
                            e = f32x4_add(e, f32x4_mul(v, v128_load(p.add(8) as *const v128)));
                            f = f32x4_add(f, f32x4_mul(v, v128_load(p.add(12) as *const v128)));
                        }
                    }
                    if relu != 0 { a = f32x4_pmax(zero, a); b = f32x4_pmax(zero, b); e = f32x4_pmax(zero, e); f = f32x4_pmax(zero, f); }
                    v128_store(row.add(x) as *mut v128, a); v128_store(row.add(x + 4) as *mut v128, b); v128_store(row.add(x + 8) as *mut v128, e); v128_store(row.add(x + 12) as *mut v128, f);
                } else if step == 4 {
                    let mut a = base;
                    for c in 0..ci { let kk = k.add((o * ci + c) * cells); for q in 0..cells { a = f32x4_add(a, f32x4_mul(f32x4_splat(*kk.add(q)), v128_load(pad.add((c * ph + y + (q / size) * d) * pw + x + (q % size) * d) as *const v128))); } }
                    if relu != 0 { a = f32x4_pmax(zero, a); }
                    v128_store(row.add(x) as *mut v128, a);
                } else {
                    let mut a = *bias.add(o);
                    for c in 0..ci { let kk = k.add((o * ci + c) * cells); for q in 0..cells { a += *kk.add(q) * *pad.add((c * ph + y + (q / size) * d) * pw + x + (q % size) * d); } }
                    if relu != 0 && a < 0.0 { a = 0.0; }
                    *row.add(x) = a;
                }
                x += step;
            }
            o += 1;
        }
    }
}
/// Largest of each 2x2 block, with a half block kept at odd ends.
#[no_mangle]
pub unsafe extern "C" fn pool(src: *const f32, c: usize, h: usize, w: usize, dst: *mut f32) {
    let (hh, ww) = ((h + 1) / 2, (w + 1) / 2);
    for k in 0..c { for y in 0..hh { for x in 0..ww {
        let mut m = f32::MIN;
        for v in 0..2 { for u in 0..2 { let (yy, xx) = (y * 2 + v, x * 2 + u); if yy < h && xx < w { let q = *src.add((k * h + yy) * w + xx); if q > m { m = q; } } } }
        *dst.add((k * hh + y) * ww + x) = m;
    } } }
}
/// Bilinear, by half-pixel centres.
#[no_mangle]
pub unsafe extern "C" fn resize(src: *const f32, c: usize, h: usize, w: usize, dst: *mut f32, hh: usize, ww: usize) {
    let (sy, sx) = (h as f32 / hh as f32, w as f32 / ww as f32);
    let at = |v: f32, n: usize| -> (usize, usize, f32) { let v = if v < 0.0 { 0.0 } else if v > (n - 1) as f32 { (n - 1) as f32 } else { v }; let i = v as usize; (i, if i + 1 < n { i + 1 } else { i }, v - i as f32) };
    for y in 0..hh { let (y0, y1, v) = at((y as f32 + 0.5) * sy - 0.5, h); for x in 0..ww { let (x0, x1, u) = at((x as f32 + 0.5) * sx - 0.5, w);
        for k in 0..c { let p = src.add(k * h * w); let a = *p.add(y0 * w + x0) * (1.0 - u) + *p.add(y0 * w + x1) * u; let b = *p.add(y1 * w + x0) * (1.0 - u) + *p.add(y1 * w + x1) * u; *dst.add((k * hh + y) * ww + x) = a * (1.0 - v) + b * v; }
    } }
}
