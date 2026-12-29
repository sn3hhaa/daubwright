const HEAD = `#version 300 es
precision highp float; precision highp int; precision highp sampler2D;
uniform mat4 uView; uniform vec3 uEye; uniform vec4 uBack; uniform float uTime; uniform vec2 uLand; uniform ivec2 uGrid;
uniform sampler2D uHeight, uTrace, uGrain;
// xy: direction over length; z: amount; w: phase in turns.
uniform vec4 uSwell[3];
float swell(vec2 p) { float y = 0.; for (int i = 0; i < 3; i++) y += uSwell[i].z * sin((dot(p, uSwell[i].xy) + uSwell[i].w) * 6.2831853); return y; }
float cellH(ivec2 p) { return texelFetch(uHeight, clamp(p, ivec2(0), uGrid - 1), 0).r; }
float landY(vec2 p) {
  vec2 g = clamp(p / uLand + .5, 0., 1.) * vec2(uGrid - 1); ivec2 i = min(ivec2(g), uGrid - 2); vec2 f = g - vec2(i);
  return mix(mix(cellH(i), cellH(i + ivec2(1, 0)), f.x), mix(cellH(i + ivec2(0, 1)), cellH(i + 1), f.x), f.y) + swell(p);
}
vec4 traceAt(vec2 p) { return texture(uTrace, p / uLand + .5); }
`;

// Grain is locked to the surface. Two octaves, one twice the size of the other, are chosen by the size of a pixel on the ground and cross-faded,
// so tooth keeps about the same size on screen while every fleck stays on its own piece of ground.
const PAINT = `
uniform vec3 uHazeNear, uHazeFar; uniform vec4 uHaze; uniform vec4 uLow; uniform vec4 uLevel; uniform float uGrainSize; uniform int uMethod;
float grain(vec2 p) {
  float foot = sqrt(length(dFdx(p)) * length(dFdy(p))) * uGrainSize, l = log2(max(foot, 1e-5) * 512.), o = floor(l), f = smoothstep(.2, .8, l - o), s = exp2(-o);
  return mix(texture(uGrain, p * s).r, texture(uGrain, p * s * .5).r, f);
}
// Light belongs to spots: up to six lamps over an even tone. Their edges break on the same tooth as everything else.
uniform vec3 uTone; uniform int uLamps; uniform vec4 uLamp[6], uLampColor[6];
// A sleeping place shows one quiet colour; its own soaks back out from the point it is woken at.
uniform vec4 uSleep, uWake;
vec3 lit(vec3 c, vec3 at, float g) {
  vec3 l = uTone;
  for (int i = 0; i < uLamps; i++) {
    float f = 1. - smoothstep(.2, 1., distance(at, uLamp[i].xyz) / uLamp[i].w);
    l = mix(l, uLampColor[i].rgb, uLampColor[i].a * mix(f, smoothstep(.3, .7, f + (g - .5) * .6), .5));
  }
  c *= l;
  if (uSleep.a <= 0.) return c;
  float woken = uWake.w <= 0. ? 0. : smoothstep(0., 1.4, uWake.w - distance(at, uWake.xyz) + (g - .5) * 2.4 * min(1., uWake.w));
  return mix(c, uSleep.rgb * (.5 + .7 * dot(c, vec3(.3, .59, .11))), uSleep.a * (1. - woken));
}
vec3 haze(vec3 c, vec3 world, float g, float open, float keep) {
  c = lit(c, world, g);
  float d = distance(world, uEye), a = (1. - exp(-pow(max(0., d - uHaze.x) / uHaze.y, 1.4))) * uHaze.z;
  float low = uLow.x * exp(-max(0., dot(uLevel, vec4(world, 1.)) - uLow.y) / uLow.z) * smoothstep(uLow.w * .4, uLow.w * 1.6, d) * (1. - open);
  a = clamp((1. - (1. - a) * (1. - low)) * keep, 0., 1.);
  float edge = smoothstep(.34, .66, a + (g - .5) * .75);
  return mix(c, mix(uHazeNear, uHazeFar, smoothstep(uHaze.x, uHaze.x + uHaze.y * 2., d)), mix(a, edge, uHaze.w * 4. * a * (1. - a)));
}
`;

export const GROUND_VS = HEAD + `
layout(location = 0) in vec2 aUv; out vec3 vPos;
void main() { vec2 p = (aUv - .5) * uLand; vPos = vec3(p.x, landY(p), p.y); gl_Position = uView * vec4(vPos, 1.); }`;

export const GROUND_FS = HEAD + PAINT + `
in vec3 vPos; out vec4 oColor;
uniform sampler2D uNormal, uMap, uNear, uMid, uCover; uniform vec3 uNearAt, uMidAt; uniform float uWhole; uniform bool uHasCover;
vec4 coat(vec4 under, sampler2D ring, vec3 at) { vec2 q = (vPos.xz - at.xy) / at.z; vec4 c = texture(ring, q + .5); return mix(c, under, smoothstep(.4, .48, max(abs(q.x), abs(q.y)))); } uniform vec3 uDeep, uLight; uniform vec4 uForm;
void main() {
  vec2 uv = vPos.xz / uLand + .5;
  vec3 n = texture(uNormal, uv * vec2(uGrid - 1) / vec2(uGrid) + .5 / vec2(uGrid)).rgb * 2. - 1.; n = normalize(n);
  float g = uMethod == 1 ? texture(uGrain, gl_FragCoord.xy / 512.).r : uMethod == 2 ? .5 : grain(vPos.xz);
  float broad = uMethod == 1 ? texture(uGrain, gl_FragCoord.xy / 1900.).g : texture(uGrain, vPos.xz / 23.).g;
  vec4 t = traceAt(vPos.xz);
  vec4 laid = coat(coat(texture(uMap, vPos.xz / uWhole + .5), uMid, uMidAt), uNear, uNearAt);
  float rim = clamp((laid.a - .5) / max(fwidth(laid.a), .001) + .5, 0., 1.);
  if (rim < .02) discard;
  vec3 c = laid.rgb / laid.a;
  float away = uForm.x * smoothstep(.1, -.55, dot(n, uLight) - .55 + (broad - .5) * .5);
  c = mix(c, uDeep, away * smoothstep(.25, .6, g + away * .35));
  float graze = dot(n, uBack.w > .5 ? uBack.xyz : normalize(uEye - vPos));
  c = mix(c, uDeep, uForm.y * smoothstep(.13, .0, graze) * smoothstep(.2, .7, g + .2));
  c *= 1. + (g - .5) * uForm.z;
  if (uHasCover) c = mix(texture(uCover, uv).rgb, c, smoothstep(.42, .58, t.a * 1.3 - .15 + (broad - .5) * .55 * step(.001, t.a) + (g - .5) * .3 * step(.001, t.a)));
  oColor = vec4(haze(c, vPos, g * .4 + broad * .6, t.r, 1.), rim);
}`;

// Marks are laid on the ground picture itself, not drawn over the land each frame. The picture is kept at three sizes:
// all the land, and two sharper squares round the camera whose texels are locked to the ground.
export const COAT_VS = `#version 300 es
precision highp float; layout(location = 0) in vec2 aUv; layout(location = 1) in vec4 aPlace; layout(location = 2) in vec4 aLook;
out vec2 vUv, vAt; out float vOpacity; uniform vec3 uAt; uniform vec2 uLand; uniform bool uBase;
void main() {
  vec2 q = (aUv - .5) * vec2(aPlace.z * aLook.z, aPlace.w); float c = cos(aLook.x), s = sin(aLook.x);
  vec2 p = uBase ? (aUv - .5) * uLand : aPlace.xy + vec2(q.x * c - q.y * s, q.x * s + q.y * c);
  vUv = aUv; vAt = p; vOpacity = uBase ? 1. : aLook.y; gl_Position = vec4((p - uAt.xy) / uAt.z * 2., 0., 1.);
}`;
// The base picture is enlarged many times near the camera. Grit bends its edges and bristle marks run through it, both
// fixed to the ground, so an enlarged edge still looks brushed.
export const COAT_FS = `#version 300 es
precision highp float; precision highp sampler2D; in vec2 vUv, vAt; in float vOpacity; out vec4 oColor; uniform sampler2D uPaint, uGrain; uniform vec2 uLand; uniform bool uBase; uniform float uRagged;
void main() {
  if (!uBase) { oColor = texture(uPaint, vUv) * vOpacity; return; }
  vec2 bend = vec2(texture(uGrain, vAt / 5.).b + texture(uGrain, vAt / 1.3).b * .4, texture(uGrain, vAt / 5. + .37).b + texture(uGrain, vAt / 1.3 + .71).b * .4) - .7;
  float hair = texture(uGrain, (vAt + bend * 1.6 + vec2(sin(vAt.y * .5) * 1.1, sin(vAt.x * .37) * 1.4)) / 4.5).a, blot = texture(uGrain, vAt / 9.).g;
  vec4 c = texture(uPaint, vUv + bend * uRagged / uLand);
  float ink = max(c.a, .001);
  oColor = vec4(c.rgb * (1. + (hair - .5) * .13 * smoothstep(.35, .7, texture(uGrain, vAt / 13. + .2).g) + smoothstep(.58, .6, blot) * .07 - smoothstep(.36, .34, blot) * .07), ink);
}`;

const STAND = `
vec3 stand(vec3 root, vec2 q, float lean, float fixedYaw, bool facing) {
  vec2 to = uBack.w > .5 ? uBack.xz : uEye.xz - root.xz; to = facing ? to / max(.001, length(to)) : vec2(-sin(fixedYaw), cos(fixedYaw));
  vec3 right = vec3(to.y, 0., -to.x), up = normalize(mix(vec3(-to.x, 0., -to.y), vec3(0., 1., 0.), lean));
  return root + right * q.x + up * q.y;
}`;

export const FIELD_VS = HEAD + STAND + `
layout(location = 0) in vec2 aUv; layout(location = 1) in vec4 aPlace; layout(location = 2) in vec4 aLook;
out vec3 vPos, vRoot; out vec2 vUv; out float vShade; uniform vec4 uMove; uniform float uReach, uStand; uniform bool uHasCover;
void main() {
  vec3 root = vec3(aPlace.x, landY(aPlace.xy), aPlace.y); float d = distance(root.xz, uEye.xz); vec4 t = traceAt(root.xz);
  float grow = smoothstep(uReach, uReach * .8, d) * mix(1., smoothstep(.15 + aLook.w * .5, .4 + aLook.w * .5, t.g), uMove.z);
  if (uHasCover) grow *= smoothstep(.3 + aLook.w * .25, .5 + aLook.w * .25, t.a);
  float k = aUv.y * aUv.y;
  vec2 e = uLand / 256.;
  vec2 push = vec2(traceAt(root.xz - vec2(e.x, 0.)).b - traceAt(root.xz + vec2(e.x, 0.)).b, traceAt(root.xz - vec2(0., e.y)).b - traceAt(root.xz + vec2(0., e.y)).b);
  float wind = sin(uTime * 1.4 + root.x * .35 + root.z * .22) * .6 + sin(uTime * 2.7 + aLook.w * 6.28) * .4;
  vec2 q = vec2((aUv.x - .5) * aPlace.z * aLook.z, aUv.y * aPlace.w) * grow;
  vPos = stand(root, q, uStand, 0., true);
  vPos.xz += (vec2(.8, .3) * wind * uMove.x + push * 2.4 * uMove.y) * k * aPlace.w * grow;
  vPos.y -= t.b * uMove.y * k * aPlace.w * .5 * grow;
  vRoot = root; vUv = vec2(aUv.x, 1. - aUv.y); vShade = aLook.y; gl_Position = grow < .01 ? vec4(2., 2., 2., 1.) : uView * vec4(vPos, 1.);
}`;
export const FIELD_FS = HEAD + PAINT + `
in vec3 vPos, vRoot; in vec2 vUv; in float vShade; out vec4 oColor; uniform sampler2D uPaint;
void main() {
  vec4 p = texture(uPaint, vUv); if (p.a < .06) discard;
  vec2 size = vec2(textureSize(uPaint, 0)); vec2 dx = dFdx(vUv * size), dy = dFdy(vUv * size);
  float lod = max(0., .5 * log2(max(dot(dx, dx), dot(dy, dy)))), a = clamp(p.a * (1. + lod * .22), 0., 1.);
  vec3 c = p.rgb / p.a * vShade;
  oColor = vec4(haze(c, vPos, texture(uGrain, vRoot.xz + vUv).r, traceAt(vRoot.xz).r, 1.), a);
}`;

export const CARD_VS = HEAD + STAND + `
layout(location = 0) in vec2 aUv; out vec3 vPos; out vec2 vUv;
uniform vec4 uPlace; uniform vec4 uBox; uniform float uYaw, uSway, uStand; uniform bool uFacing, uFlip;
void main() {
  vec2 q = vec2((aUv.x - uBox.z) * uBox.x, (aUv.y - uBox.w) * uBox.y); if (uFlip) q.x = -q.x;
  float s = sin(uPlace.w), c = cos(uPlace.w); q = vec2(q.x * c - q.y * s, q.x * s + q.y * c);
  vPos = stand(uPlace.xyz, q, uStand, uYaw, uFacing);
  vPos.x += sin(uTime * .9 + uPlace.x) * uSway * aUv.y * aUv.y;
  vUv = vec2(aUv.x, 1. - aUv.y); gl_Position = uView * vec4(vPos, 1.);
}`;
export const CARD_FS = HEAD + PAINT + `
in vec3 vPos; in vec2 vUv; out vec4 oColor; uniform sampler2D uPaint; uniform vec4 uLook; uniform mat4 uToLand; uniform float uSize;
void main() {
  vec4 p = texture(uPaint, vUv); float d = distance(vPos, uEye), a = p.a * uLook.x; vec3 q = (uToLand * vec4(vPos, 1.)).xyz;
  float over = step(max(abs(q.x / uLand.x), abs(q.z / uLand.y)), .5), open = traceAt(q.xz).r * over;
  if (uLook.y > 0.) {
    float g = texture(uGrain, vUv * 3.).r;
    a *= mix(1., smoothstep(0., uLook.y, q.y - landY(q.xz)), over * step(landY(q.xz) - 6., q.y)) * smoothstep(uSize, 7. * uSize, d);
    a *= smoothstep(0., .5, 1. - open * 1.25 + (g - .5) * .35 * step(.01, open));
  }
  if (a < .004) discard;
  oColor = vec4(haze(p.rgb / max(p.a, .001), vPos, texture(uGrain, vUv * uLook.w).r, open, uLook.z) * a, a);
}`;

export const SKY_VS = `#version 300 es
precision highp float; out vec2 vNdc;
void main() { vec2 p = vec2(gl_VertexID == 1 ? 3. : -1., gl_VertexID == 2 ? 3. : -1.); vNdc = p; gl_Position = vec4(p, .99999, 1.); }`;
export const SKY_FS = `#version 300 es
precision highp float; precision highp sampler2D;
in vec2 vNdc; out vec4 oColor; uniform sampler2D uPaint, uNext, uGrain; uniform float uMix; uniform vec3 uRight, uUp, uForward; uniform vec4 uSky; uniform float uTurn;
void main() {
  vec3 r = normalize(uForward + uRight * vNdc.x * uSky.x + uUp * vNdc.y * uSky.y);
  float flatR = length(r.xz), v = 1. - (atan(r.y, flatR) - uSky.z) / (uSky.w - uSky.z), a = atan(r.x, -r.z) / 6.2831853 + uTurn, lap = .08;
  // The painted strip is one lap longer than the circle; the lap dissolves into the start so the join is paint over paint.
  float u = fract(a), span = 1. / (1. + lap); vec2 gx = vec2(dFdx(a), dFdy(a)); gx -= round(gx);
  v = clamp(v, .002, .998); vec2 dx = vec2(gx.x * span, dFdx(v)), dy = vec2(gx.y * span, dFdy(v));
  #define STRIP(t) (u < lap ? mix(textureGrad(t, vec2((u + 1.) * span, v), dx, dy), textureGrad(t, vec2(u * span, v), dx, dy), smoothstep(.15, .85, u / lap)) : textureGrad(t, vec2(u * span, v), dx, dy))
  vec4 c = STRIP(uPaint);
  // The next sky soaks through the first in blots, each fixed to its own part of the sky.
  if (uMix > 0.) { float blot = texture(uGrain, vec2(a * 3., v * .8)).g * .8 + texture(uGrain, vec2(a * 40., v * 10.)).r * .2; c = mix(c, STRIP(uNext), smoothstep(-.12, .12, uMix * 1.24 - .12 - blot)); }
  oColor = vec4(c.rgb / max(c.a, .001), 1.);
}`;

// A painted surface given point by point: a wall, a tower, a fin. uPart turns it about its own hinge.
export const SHEET_VS = HEAD + `
layout(location = 0) in vec2 aUv; layout(location = 1) in vec3 aPoint; out vec3 vPos; out vec2 vUv; uniform mat4 uPart;
void main() { vPos = (uPart * vec4(aPoint, 1.)).xyz; vPos.y += swell(vPos.xz); vUv = aUv; gl_Position = uView * vec4(vPos, 1.); }`;
export const SHEET_FS = HEAD + PAINT + `
in vec3 vPos; in vec2 vUv; out vec4 oColor; uniform sampler2D uPaint; uniform float uKeep; uniform bool uCutaway;
void main() {
  if (uCutaway && !gl_FrontFacing) discard;
  vec4 p = texture(uPaint, vUv); if (p.a < .06) discard;
  oColor = vec4(haze(p.rgb / p.a, vPos, texture(uGrain, vUv * 2.).r, traceAt(vPos.xz).r, uKeep), p.a);
}`;

// A stroke hanging in the air, or lying flat as a way to walk on. It is drawn from its start as uDrawn grows.
export const RIBBON_VS = HEAD + `
layout(location = 0) in vec4 aPoint; layout(location = 1) in vec4 aAlong; out vec3 vPos; out vec2 vUv; out float vAlong; uniform float uWidth, uRepeat; uniform bool uFlat;
void main() {
  vec3 p = aPoint.xyz, side = normalize(cross(aAlong.xyz, uFlat ? vec3(0., 1., 0.) : uBack.w > .5 ? uBack.xyz : uEye - p) + vec3(1e-5, 0., 0.));
  vPos = p + side * aPoint.w * uWidth * .5; vAlong = aAlong.w; vUv = vec2(aAlong.w / uRepeat, aPoint.w * .5 + .5); gl_Position = uView * vec4(vPos, 1.);
}`;
export const RIBBON_FS = HEAD + PAINT + `
in vec3 vPos; in vec2 vUv; in float vAlong; out vec4 oColor; uniform sampler2D uPaint; uniform float uDrawn, uOpacity;
void main() {
  float g = texture(uGrain, vUv * vec2(2., .5)).r; vec4 p = texture(uPaint, vUv); float a = p.a * uOpacity * smoothstep(.0, .25, uDrawn - vAlong + (g - .5) * .5);
  if (a < .05) discard;
  oColor = vec4(haze(p.rgb / max(p.a, .001), vPos, g, 1., .6), a);
}`;

// Rain, snow, sparks, petals: pieces that move for ever in one direction, anywhere near the eye. Each keeps its own line through the place.
export const FALL_VS = HEAD + `
layout(location = 0) in vec2 aUv; layout(location = 1) in vec4 aSeed; out vec3 vPos; out vec2 vUv; uniform vec3 uBox, uSpeed; uniform vec2 uPiece, uSpan;
void main() {
  vec3 c = uEye + (fract(aSeed.xyz + (uSpeed * uTime * (.8 + .4 * aSeed.w) - uEye) / uBox) - .5) * uBox, up = normalize(uSpeed), right = normalize(cross(up, uEye - c) + vec3(1e-5, 0., 0.));
  vec3 e = abs(c - uEye) / uBox * 2.; float grow = smoothstep(1., .8, max(e.x, max(e.y, e.z))) * (.6 + .8 * aSeed.w), ground = landY(c.xz);
  if (any(greaterThan(abs(c.xz), uLand * uSpan.x * .5)) || c.y < ground || c.y > ground + uSpan.y) grow = 0.;
  vPos = c + right * (aUv.x - .5) * uPiece.x * grow + up * (aUv.y - .5) * uPiece.y * grow;
  vUv = vec2(aUv.x, 1. - aUv.y); gl_Position = grow < .01 ? vec4(2., 2., 2., 1.) : uView * vec4(vPos, 1.);
}`;
export const FALL_FS = HEAD + PAINT + `
in vec3 vPos; in vec2 vUv; out vec4 oColor; uniform sampler2D uPaint;
void main() { vec4 p = texture(uPaint, vUv); if (p.a < .08) discard; oColor = vec4(haze(p.rgb / p.a, vPos, texture(uGrain, vUv).r, 1., .7), p.a); }`;
