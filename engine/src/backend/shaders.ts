// The paint itself, as GLSL. cpu.ts holds the same arithmetic in TypeScript: change both together; the parity test compares them.

const HEAD = `#version 300 es
precision highp float; precision highp int;
uniform sampler2D uTile; uniform sampler2D uRamp;
uniform vec2 uOrigin; uniform float uUnit; uniform float uTooth; uniform vec4 uSeed;
out vec4 outColor;
vec4 T(vec2 p){ return textureLod(uTile, p, 0.0); }
vec3 pigment(float tone, float shade){
  return textureLod(uRamp, vec2((clamp(tone,0.,1.)*63.+.5)/64., (clamp(shade*.5+.5,0.,1.)*32.+.5)/33.), 0.0).rgb;
}
vec4 paperAt(vec2 q){ vec2 p = q*uTooth/512.; vec4 a = T(p); a.r = mix(a.r, T(p.yx*.731+.21).r, .28); return a; }
`;
const MASKED = `
uniform sampler2D uMask; uniform sampler2D uField; uniform vec4 uBox; uniform float uRough;
vec2 frayed(vec2 q){
  vec2 a = T(q*.0055+uSeed.xy).ba, b = T(q*.0055+uSeed.zw+.37).ba, c = T(q*.009+uSeed.yz).gb;
  vec4 p = paperAt(q);
  return (vec2(a.x,b.x)-.5)*uRough*6. + (c-.5)*uRough*1.6 + (p.rb-.5)*uRough*1.5;
}
float inMask(vec2 g, vec2 q){ return textureLod(uMask, (g+frayed(q)*uUnit-uBox.xy)/uBox.zw, 0.0).a; }
vec2 fieldAt(vec2 g){ return textureLod(uField, (g-uBox.xy)/uBox.zw, 0.0).rg; }
`;
/** Light on paint: a power curve lifts darks most and does not burn out, so the paint underneath keeps its texture. */
const SHINE = `
vec3 shine(vec3 u, vec3 k){ return min(pow(max(u, vec3(.001)), 1./(1.+1.5*k))+k*.1*(1.-u), vec3(1.)); }
`;
const CLIP = `
uniform sampler2D uClip; uniform vec4 uClipBox; uniform float uHasClip;
float clipAt(vec2 g){ return uHasClip>.5 ? textureLod(uClip, (g-uClipBox.xy)/uClipBox.zw, 0.0).a : 1.; }
`;

export const QUAD_VS = `#version 300 es
uniform vec4 uRect; uniform vec2 uSize;
void main(){ vec2 c = vec2(gl_VertexID&1, gl_VertexID>>1); vec2 p = uRect.xy + c*uRect.zw; gl_Position = vec4(p/uSize*2.-1., 0., 1.); }`;

export const PAPER_FS = HEAD + `
void main(){
  vec2 q = (gl_FragCoord.xy-uOrigin)/uUnit;
  float h = paperAt(q).r, h2 = paperAt(q+vec2(1.6,1.6)).r, c = T(q*.0011+.3).g, c2 = T(q*.007).b;
  outColor = vec4(pigment(.2+c*.6, (h-h2)*.07+(c-.5)*.16+(c2-.5)*.1), 1.);
}`;

export const WASH_FS = HEAD + SHINE + MASKED + CLIP + `
uniform sampler2D uUnder;
uniform float uOpacity, uCloud, uVariation, uMottle, uPatches, uPooling, uDry, uWet, uRelief, uSoft, uGlaze, uLight, uLose, uCrumble;
uniform vec2 uAngle; uniform vec4 uBlooms[8]; uniform int uBloomCount;
float smoothed(vec2 p){ return (T(p+vec2(-.017,-.009)).g+T(p+vec2(.009,-.017)).g+T(p+vec2(.017,.009)).g+T(p+vec2(-.009,.017)).g)*.25; }
float ks(float r){ r = clamp(r*r, .004, 1.); return (1.-r)*(1.-r)/(2.*r); }
float unks(float k){ return sqrt(1.+k-sqrt(k*k+2.*k)); }
vec3 blendWet(vec3 a, vec3 b, float t){ return vec3(unks(mix(ks(a.r),ks(b.r),t)), unks(mix(ks(a.g),ks(b.g),t)), unks(mix(ks(a.b),ks(b.b),t))); }
void main(){
  vec2 g = gl_FragCoord.xy, q = (g-uOrigin)/uUnit;
  vec2 f = fieldAt(g);
  if (f.g <= .002 && f.r <= .002) discard;
  vec4 paper = paperAt(q);
  vec2 bend = (vec2(T(q*uCloud*2.1+uSeed.xy).g, T(q*uCloud*2.1+uSeed.zw).g)-.5)*(.13/uCloud);
  vec2 w = q+bend;
  float c1 = smoothed(w*uCloud+uSeed.yx), c2 = smoothed(w*uCloud*2.9+uSeed.wz), c3 = T(q*.0065+uSeed.zy).b;
  vec2 y = q+bend*.07, r = vec2(y.x*uAngle.x+y.y*uAngle.y, -y.x*uAngle.y+y.y*uAngle.x);
  float hair = .5+(T(vec2(r.x*.0013, r.y*.0021)+uSeed.xw).a-.5)*smoothstep(.25,.8,T(q*uCloud*1.9+uSeed.zx).g);
  float e = uSoft>.5 ? smoothstep(.24,.76, f.r+(paper.r-.5)*.2+(c2-.5)*.14+(T(vec2(r.x*.0016, r.y*.0017)+uSeed.wy).a-.5)*.3) : mix(inMask(g,q), smoothstep(.12,.88,f.g+(c2-.5)*.5+(paper.r-.5)*.12), smoothstep(.44,.72, T(q*.0024+uSeed.wy).g)*uLose);
  float a = e;
  if (a <= .003) discard;
  float deep = uSoft>.5 ? 1. : f.g;
  if (uDry>0.) { float lack = uDry*(.35+.75*c2+.45*(1.-smoothstep(.5,1.,deep))); a *= smoothstep(lack-.13, lack+.13, hair*.6+paper.r*.36+.04); }
  if (uCrumble>0.) a *= smoothstep(-.16,.12,(f.r-.5)*2.-uCrumble*1.5*(paper.r-.12));
  float tone = .5+(c1-.5)*1.5*uVariation+(hair-.5)*.16*uMottle+(c2-.5)*.5*uMottle;
  float shade = (c2-.5)*.62*uMottle+(smoothed(q*uCloud*4.7+uSeed.xz)-.5)*.28*uMottle+(hair-.5)*.09*uMottle+(c3-.5)*.10*uMottle+(paper.r-.5)*(.10+.14*uMottle)+(T(q*.017+uSeed.xw).b-.5)*.24*uMottle;
  float pool = smoothed(q*.0021+uSeed.xw)+(c3-.5)*.07, bloom = smoothed(q*.0029+uSeed.zy)+(c3-.5)*.09;
  shade += uMottle*(-.34*smoothstep(.55,.72,pool)-.08*smoothstep(.555,.585,pool)*(1.-smoothstep(.585,.66,pool))+.22*smoothstep(.57,.74,bloom)-.07*smoothstep(.545,.57,bloom)*(1.-smoothstep(.57,.60,bloom)));
  if (uPatches>0.) {
    float p = c1*.62+c2*.38+(c3-.5)*.035, lost = smoothstep(.35,.65, T(q*uCloud*1.3+uSeed.wx).g);
    float wa = mix(.02,.19,lost), wb = mix(.19,.02,lost);
    float A = smoothstep(.60-wa,.60+wa,p), B = 1.-smoothstep(.37-wb,.37+wb,p);
    shade += uPatches*(-.40*A-.05*(1.-lost)*A*exp(-max(p-.60,0.)/.016)+.32*B-.04*lost*B*exp(-max(.37-p,0.)/.014));
    tone += uPatches*(.42*A-.36*B);
  }
  for (int i=0;i<uBloomCount;i++) {
    vec4 b = uBlooms[i]; float d = length(q-b.xy)/b.z+(T(q*.004+b.w).g-.5)*.55+(T(q*.013+b.w).b-.5)*.16;
    shade += .5*(1.-smoothstep(.45,1.,d))-.42*smoothstep(.80,.97,d)*(1.-smoothstep(.97,1.03,d));
  }
  float dust = smoothstep(.55,.8,T(q*.0031+uSeed.wx).g)*uMottle;
  shade += dust*(.55*smoothstep(.975,.99,1.-paper.r)-.8*smoothstep(.972,.99,paper.r));
  if (uPooling>0. && uSoft<.5) shade -= uPooling*smoothstep(.42,.66,T(q*.0023+uSeed.xz).g)*(.40*(1.-smoothstep(.55,.98,deep))*c2+.90*(1.-smoothstep(.62,.93,f.r))*(.3+c3));
  if (uRelief>0.) { vec2 n = vec2(2.2*uUnit); shade += uRelief*2.4*(fieldAt(g+n).r-fieldAt(g-n).r); }
  float thin = uMottle*(.07*smoothstep(.55,.98,hair)+.05*smoothstep(.6,.95,c3));
  a *= uOpacity*(1.-thin)*clipAt(g);
  vec3 col = pigment(tone, shade);
  vec4 under = texelFetch(uUnder, ivec2(g-uBox.xy), 0);
  if (uLight>.5) { outColor = vec4(shine(under.rgb/max(under.a, .001), col*a)*under.a, under.a); return; }
  if (uGlaze>.5) { outColor = vec4(under.rgb*(1.-a+a*col)+col*a*(1.-under.a), under.a+a*(1.-under.a)); return; }
  if (uWet>0.) {
    vec2 d = uAngle*11.*uUnit; vec4 u = under; vec2 lim = uBox.zw-1.;
    u += texelFetch(uUnder, ivec2(clamp(g-uBox.xy-d,vec2(0.),lim)),0)+texelFetch(uUnder, ivec2(clamp(g-uBox.xy-2.*d,vec2(0.),lim)),0)+texelFetch(uUnder, ivec2(clamp(g-uBox.xy+d,vec2(0.),lim)),0);
    if (u.a>.02) col = blendWet(col, clamp(u.rgb/u.a,0.,1.), clamp(uWet*.85*(u.a*.25)*(.35+.9*c2+.4*(hair-.5)+1.5*(1.-smoothstep(.45,.95,f.g))),0.,.92));
  }
  outColor = vec4(under.rgb*(1.-a)+col*a, under.a+a*(1.-under.a));
}`;

export const RIBBON_VS = `#version 300 es
layout(location=0) in vec2 aPos; layout(location=1) in vec4 aRun; layout(location=2) in vec3 aPaint; layout(location=3) in vec2 aSeed;
uniform vec2 uSize; out vec4 vRun; out vec3 vPaint; out vec2 vSeed;
void main(){ vRun=aRun; vPaint=aPaint; vSeed=aSeed; gl_Position = vec4(aPos/uSize*2.-1.,0.,1.); }`;

const RIBBON = HEAD + CLIP + `
in vec4 vRun; in vec3 vPaint; in vec2 vSeed;
uniform float uOpacity, uGrain, uSmudge;
`;
export const STICK_FS = RIBBON + `
uniform sampler2D uUnder; uniform vec4 uBox; uniform float uPick;
vec4 below(vec2 g){ return texelFetch(uUnder, ivec2(clamp(g-uBox.xy, vec2(0.), uBox.zw-1.)), 0); }
void main(){
  float s=vRun.x, len=vRun.y, v=vRun.z, hw=vRun.w, press=vPaint.x;
  vec2 g = gl_FragCoord.xy, q = (g-uOrigin)/uUnit;
  float cap = max(0., 1.-min(s,len-s)/max(hw,.5)), d = sqrt(v*v+cap*cap), k = smoothstep(.1,.7,uGrain), broad = smoothstep(5.,13.,hw);
  if (d >= 1.+1./(hw*uUnit)) discard;
  float h = clamp(.5+(mix(paperAt(q*(.86+.26*k)).r, T(q.yx*uTooth*.42/512.+.37).r, .16*k)-.5)*(1.+.4*k), 0., 1.);
  float streak = T(vec2(s*.012, v*hw*.0017)+vSeed).a-.5, slow = T(vec2(s*.0035, v*hw*.0012)+vSeed.yx).b;
  float tiny = max(0., .5-.6*uUnit), edge = clamp(((1.-d)*hw-(1.-h)*(.8+1.2*k)*min(1.,hw*.4))*uUnit*(.5+tiny)+.3+.45*tiny, 0., 1.);
  float p = press*(1.-.42*d*d*k)+((slow-.5)*.34+(T(q*.0045+.13).g-.5)*.42)*k*(1.+.9*broad), g2 = h+streak*.2*k, soft = .36+.16*broad;
  float flecks = smoothstep(1.-p-soft, 1.-p+soft, g2)*mix(1.,smoothstep(.12,.5,p),k), film = max(p,0.)*(.66-.16*broad)*(1.-d*d)*mix(1.,.8+.5*smoothstep(.75,.3,p),k);
  float clog = smoothstep(.66,.92,p), milk = smoothstep(.5,.78,T(q.yx*.0062+vSeed*.2+.4).g)*.42*press*(1.-d*d);
  film = max(film, milk);
  float solid = clamp(press*1.1, 0., 1.)*(.84+.16*smoothstep(.0,.5,h));
  float rubbed = .9*min(1.,press*1.25)*smoothstep(0.,.7,1.-d)*(.5+.5*smoothstep(.1,.9,h+streak*.5));
  float a = mix(mix(solid, 1.-(1.-max(flecks*mix(.9,.62,broad)*(.62+.38*smoothstep(.2,.7,T(q*.019+.6).b)), clog*(.97-.08*broad)))*(1.-film), k)*edge, rubbed, uSmudge)*uOpacity*clipAt(g);
  if (a<=.003) discard;
  vec3 col = pigment(vPaint.y+(T(q*.006).g-.5)*.9, vPaint.z*(1.-.7*k)+(h-.5)*mix(.3,.12,k)+(slow-.5)*mix(.5,.1,k));
  if (uPick>.5) { float r = 5.*uUnit; vec4 u = below(g+vec2(r,0.))+below(g-vec2(r,0.))+below(g+vec2(0.,r))+below(g-vec2(0.,r)); if (u.a>.02) col = mix(col, u.rgb/u.a, .34*k*(1.-flecks)*(.4+1.2*slow)); }
  outColor = vec4(col*a, a);
}`;
export const BRISTLE_FS = RIBBON + MASKED + `
uniform float uHasMask;
void main(){
  float s=vRun.x, len=vRun.y, v=vRun.z, hw=vRun.w, load=vPaint.x;
  vec2 g = gl_FragCoord.xy, q = (g-uOrigin)/uUnit;
  vec4 paper = paperAt(q);
  float hair = T(vec2(s*.0014, v*hw*.0015)+vSeed).a, clump = T(vec2(s*.0007, v*hw*.0024+.5)+vSeed.yx).g;
  float blur = .09*fract(vSeed.x*7.13);
  float side = abs(v)+(clump-.5)*.34+(hair-.5)*.1, end = min(s, len-s)/max(hw,1.);
  float a = (1.-smoothstep(.80-blur,.80+max(.05,1.2/(hw*uUnit))+blur*.4,side))*smoothstep(.0,.26,end-hair*.2-clump*.24-.5*v*v);
  float run = s/max(len,1.), have = load*(1.-.45*run*run);
  float lack = uGrain*(.30+.55*clump+.5*run);
  a *= smoothstep(lack-.14, lack+.14, hair*.62+paper.r*.34+.06);
  a *= have*uOpacity*clipAt(g);
  if (uHasMask>.5) a *= inMask(g,q);
  if (a<=.003) discard;
  float rim = smoothstep(.56,.76,side)*(1.-smoothstep(.5,.9,uGrain))*(1.-smoothstep(0.,.2,blur));
  outColor = vec4(pigment(vPaint.y+(clump-.5)*.18+(hair-.5)*.05, vPaint.z+(hair-.5)*.08-rim*.24+(paper.r-.5)*.09)*a, a);
}`;

/** Thick paint. Its height comes from the bristles, the bead a brush pushes to its sides and the heap where it lifts; light rakes across that. */
export const OIL_FS = HEAD + CLIP + `
in vec4 vRun; in vec3 vPaint; in vec2 vSeed;
uniform float uOpacity, uGrain, uRidge; uniform vec2 uLamp;
vec2 place(){ return vec2(fract(vSeed.x*7.31), fract(vSeed.x*13.7)); }
float height(float s, float y, float len, float hw){
  float hair = T(vec2(s*.0010, y*.0021)+place()).a, side = abs(y)/hw, e = (len-s)/hw;
  float lip = smoothstep(.40,.72,side)*(1.-smoothstep(.72,.86,side)), heap = (1.-smoothstep(.15,.85,e))*smoothstep(-.05,.2,e);
  return (hair*.62+lip*.42+heap*.40+(1.-side*side)*.34)*(1.-smoothstep(.70,.90,side));
}
void main(){
  float s=vRun.x, len=vRun.y, v=vRun.z, hw=vRun.w, load=vSeed.y, y=v*hw; vec2 g=gl_FragCoord.xy;
  vec2 t = vec2(dFdx(s), dFdy(s)); t /= max(length(t), 1e-5); vec2 n = vec2(-t.y, t.x);
  float hair = T(vec2(s*.0010, y*.0021)+place()).a, clump = T(vec2(s*.0016, y*.0011)+place().yx+.4).g, run = s/max(len,1.);
  float aa = max(.05, .8/(hw*uUnit)), side = abs(v)/.8+(clump-.5)*.34+(hair-.5)*.10;
  float a = 1.-smoothstep(1.-aa, 1.+aa, side);
  a *= smoothstep(0.,.16, s/hw-.10-.35*v*v-(hair-.5)*.12)*smoothstep(0.,.20, (len-s)/hw-hair*.34-.4*v*v);
  float lack = uGrain*(.12+.95*run*run+.35*(clump-.5)); a *= smoothstep(lack-.12, lack+.10, hair*.86+.12*load);
  float d = max(.7, 1./uUnit), h0 = height(s,y,len,hw), up = uRidge*load*min(hw,16.)*.34;
  vec2 slope = (t*(height(s+d,y,len,hw)-h0)+n*(height(s,y+d,len,hw)-h0))*up/d;
  float lit = dot(-slope, uLamp)/sqrt(1.+dot(slope,slope));
  vec3 col = clamp(vPaint+vPaint*((hair-.5)*.20+(clump-.5)*.10)+vec3(.030,.004,-.034)*(clump-.5), 0., 1.);
  col = lit < 0. ? col*(1.+lit*.62) : mix(col, vec3(1.,.985,.95), lit*.30+.42*pow(lit,5.));
  float out1 = abs(v)/.8, away = max(0., -dot(n*sign(v), uLamp)), shade = .42*min(1.,uRidge)*load*away*(1.-smoothstep(.96,1.24,out1))*smoothstep(.1,.6,s/hw)*smoothstep(.1,.6,(len-s)/hw);
  float k = uOpacity*clipAt(g); a = clamp(a,0.,1.)*k; float all = a+shade*k*(1.-a);
  if (all <= .003) discard;
  outColor = vec4(col*a, all);
}`;

export const SHOW_VS = `#version 300 es
uniform mat3 uMatrix; uniform vec2 uSize, uView; out vec2 vUv;
void main(){ vec2 c = vec2(gl_VertexID&1, gl_VertexID>>1); vUv=c; vec3 p = uMatrix*vec3(c*uSize,1.); gl_Position = vec4(p.x/uView.x*2.-1., 1.-p.y/uView.y*2., 0., 1.); }`;
export const SHOW_FS = `#version 300 es
precision highp float; uniform sampler2D uTex, uUnder; uniform float uOpacity, uLight; in vec2 vUv; out vec4 outColor;` + SHINE + `
void main(){ outColor = texture(uTex, vUv)*uOpacity; if (uLight>.5) outColor = vec4(shine(texelFetch(uUnder, ivec2(gl_FragCoord.xy), 0).rgb, outColor.rgb), 1.); }`;
export const COPY_FS = `#version 300 es
precision highp float; uniform sampler2D uTex; uniform vec2 uOffset; out vec4 outColor;
void main(){ outColor = texelFetch(uTex, ivec2(gl_FragCoord.xy-uOffset), 0); }`;
