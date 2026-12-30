//! The slow steps of the small networks in people.ts. Channels last. The caller owns all memory; every argument is a byte address or a count.
#![no_std]
use core::arch::wasm32::*;
#[panic_handler]
fn stop(_: &core::panic::PanicInfo) -> ! { unreachable() }

#[inline(always)]
unsafe fn bend(v: v128, act: u32, slope: *const f32) -> v128 {
    match act { 0 => v, 1 => f32x4_pmax(f32x4_splat(0.0), v), _ => { let z = f32x4_splat(0.0); f32x4_add(f32x4_pmax(z, v), f32x4_mul(v128_load(slope as *const v128), f32x4_pmin(z, v))) } }
}
/// N rows of ci numbers times weights packed in panels of 8 outputs, plus bias, then the bend: 0 none, 1 relu, 2 prelu.
#[inline(always)]
unsafe fn rows<const N: usize>(src: *const f32, ci: usize, dst: *mut f32, co: usize, k: *const f32, bias: *const f32, act: u32, slope: *const f32) {
    let mut o = 0;
    while o < co {
        let kk = k.add(o * ci); let b0 = v128_load(bias.add(o) as *const v128); let b1 = v128_load(bias.add(o + 4) as *const v128);
        let mut a = [[b0, b1]; N];
        for c in 0..ci {
            let w0 = v128_load(kk.add(c * 8) as *const v128); let w1 = v128_load(kk.add(c * 8 + 4) as *const v128);
            for n in 0..N { let v = v128_load32_splat(src.add(n * ci + c) as *const u32); a[n][0] = f32x4_add(a[n][0], f32x4_mul(v, w0)); a[n][1] = f32x4_add(a[n][1], f32x4_mul(v, w1)); }
        }
        for n in 0..N {
            let d = dst.add(n * co + o); let p = bend(a[n][0], act, slope.add(o)); let q = bend(a[n][1], act, slope.add(o + 4));
            if o + 8 <= co { v128_store(d as *mut v128, p); v128_store(d.add(4) as *mut v128, q); }
            else { let mut t = [0f32; 8]; v128_store(t.as_mut_ptr() as *mut v128, p); v128_store(t.as_mut_ptr().add(4) as *mut v128, q); for i in 0..co - o { *d.add(i) = t[i]; } }
        }
        o += 8;
    }
}
unsafe fn many(mut src: *const f32, mut n: usize, ci: usize, mut dst: *mut f32, co: usize, k: *const f32, bias: *const f32, act: u32, slope: *const f32) {
    while n >= 4 { rows::<4>(src, ci, dst, co, k, bias, act, slope); src = src.add(4 * ci); dst = dst.add(4 * co); n -= 4; }
    while n > 0 { rows::<1>(src, ci, dst, co, k, bias, act, slope); src = src.add(ci); dst = dst.add(co); n -= 1; }
}
/// size x size convolution. room holds size * size * ci * w2 numbers.
#[no_mangle]
pub unsafe extern "C" fn conv(src: *const f32, h: usize, w: usize, ci: usize, dst: *mut f32, h2: usize, w2: usize, co: usize, k: *const f32, bias: *const f32, size: usize, step: usize, top: usize, left: usize, act: u32, slope: *const f32, room: *mut f32) {
    if size == 1 && step == 1 { many(src, h * w, ci, dst, co, k, bias, act, slope); return; }
    let cells = size * size * ci;
    for y in 0..h2 {
        for x in 0..w2 { for v in 0..size { for u in 0..size {
            let to = room.add(x * cells + (v * size + u) * ci); let yy = (y * step + v) as isize - top as isize; let xx = (x * step + u) as isize - left as isize;
            if yy < 0 || xx < 0 || yy >= h as isize || xx >= w as isize { core::ptr::write_bytes(to, 0, ci); } else { core::ptr::copy_nonoverlapping(src.add((yy as usize * w + xx as usize) * ci), to, ci); }
        } } }
        many(room, w2, cells, dst.add(y * w2 * co), co, k, bias, act, slope);
    }
}
/// One size x size kernel for each channel. Weights are laid out cell by cell, channels last, and channels are padded to 4.
#[no_mangle]
pub unsafe extern "C" fn deep(src: *const f32, h: usize, w: usize, c: usize, dst: *mut f32, h2: usize, w2: usize, k: *const f32, bias: *const f32, size: usize, step: usize, top: usize, left: usize, act: u32, slope: *const f32) {
    let wide = (c + 3) / 4 * 4;
    for y in 0..h2 { for x in 0..w2 {
        let d = dst.add((y * w2 + x) * c); let mut o = 0;
        while o < c {
            let mut a = v128_load(bias.add(o) as *const v128);
            for v in 0..size { let yy = (y * step + v) as isize - top as isize; if yy < 0 || yy >= h as isize { continue; } for u in 0..size {
                let xx = (x * step + u) as isize - left as isize; if xx < 0 || xx >= w as isize { continue; }
                a = f32x4_add(a, f32x4_mul(v128_load(src.add((yy as usize * w + xx as usize) * c + o) as *const v128), v128_load(k.add((v * size + u) * wide + o) as *const v128)));
            } }
            let a = bend(a, act, slope.add(o));
            if o + 4 <= c { v128_store(d.add(o) as *mut v128, a); } else { let mut t = [0f32; 4]; v128_store(t.as_mut_ptr() as *mut v128, a); for i in 0..c - o { *d.add(o + i) = t[i]; } }
            o += 4;
        }
    } }
}
