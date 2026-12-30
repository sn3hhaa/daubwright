import { blob, curve, ellipse, limb, ring, union, makeRng } from "./engine/index.js";
import { makeRig } from "./rig.js";
const R = (d) => (d * Math.PI) / 180;

/** Every animal's line is a dark, broken shade of its own colour. */
export const LINE = { capy: "#5b3019", duck: "#8d6a45", frog: "#2f5220", cat: "#2a1d2c", goat: "#80583a", heron: "#4b4148", bike: "#7a1512" };

export function painter(h, rough) {
  const subj = (s, shapes, o) => {
    if (!rough) return h.subject(s, shapes, o);
    const list = Array.isArray(shapes) ? shapes : [shapes];
    s.wash(list, { color: Array.isArray(o.color) ? o.color[0] : o.color, patches: 0, family: 0, mottle: 0.1, pooling: 0.1, seed: o.seed });
    s.contour(list, { color: o.line, width: (o.width ?? 4.6) * 0.8, wobble: 1, slip: 0.5, breaks: 0, overshoot: 0, seed: o.seed + "l", ...(o.open && { without: o.open }) });
    if (o.inner) s.stroke(o.inner, { color: o.line, width: 3, seed: o.seed + "i" });
  };
  return { subj, rough };
}

// ---------- capybara, painted as he rides. (0,0) is the ground under the rear hub ----------
export const PED = [105, -64], CRANK = 23;
export function capybara(stage, h, P, k) {
  const C = ["#b0743f", "#9f6434", "#c08649"], D = ["#7f4d2a", "#74452a"], line = LINE.capy, t = !P.rough;
  const fur = (s, line_, seed, o = {}) => t && s.stroke(line_, { color: o.color ?? "#d9a566", width: 2.4, tooth: 0.7, taper: 0.8, wobble: 1.5, pressure: 0.7, seed, ...o });
  const leg = (far) => (s) => {
    const x = far ? 8 : 0;
    P.subj(s, limb([[78 + x, -205], [92 + x, -160], [102 + x, -122]], [84, 66, 42]), { color: far ? D : C, line, seed: "thigh" + far, angle: 1.1, open: ellipse(72 + x, -208, 50, 40), width: 4, light: far ? false : "#d6a468" });
  };
  const shin = (far) => (s) => {
    const x = far ? 8 : 0;
    P.subj(s, union([limb([[102 + x, -124], [98 + x, -84], [96 + x, -50]], [42, 32, 26]), blob([[84 + x, -58], [104 + x, -62], [128 + x, -50], [140 + x, -40], [138 + x, -32], [110 + x, -31], [86 + x, -33]])], { smooth: 2 }), { color: far ? D : C, line, seed: "shin" + far, angle: 1.4, open: ellipse(102 + x, -128, 26, 20), width: 4, light: false, inner: [curve([[128 + x, -46], [124 + x, -38]]), curve([[136 + x, -42], [133 + x, -35]])] });
  };
  const arm = (far) => (s) => {
    const x = far ? 14 : 0;
    P.subj(s, union([limb([[176 + x, -300], [184 + x, -258], [214 + x, -212]], [58, 40, 26]), blob([[202 + x, -222], [222 + x, -222], [234 + x, -208], [228 + x, -196], [208 + x, -198]])], { smooth: 2 }), { color: far ? D : C, line, seed: "arm" + far, angle: 1.1, open: ellipse(172 + x, -306, 40, 34), width: 4, light: far ? false : "#d6a468", inner: [curve([[222 + x, -214], [230 + x, -206]])] });
  };
  return makeRig(stage, {
    id: "capy", k, box: { x: -110, y: -540, w: 520, h: 570 },
    joints: {
      root: { at: [70, -200], tip: [160, -330] }, neck: { at: [165, -350], parent: "root", tip: [225, -400] }, head: { at: [165, -375], parent: "neck", tip: [300, -400] },
      ear: { at: [146, -456], parent: "head", tip: [140, -480] },
      thighN: { at: [78, -205], parent: "root", tip: [102, -124] }, shinN: { at: [102, -124], parent: "thighN", tip: [97, -44] }, thighF: { at: [86, -205], parent: "root", tip: [110, -124] }, shinF: { at: [110, -124], parent: "thighF", tip: [105, -44] },
      footN: { at: [97, -46], parent: "shinN", tip: [138, -36] }, footF: { at: [105, -46], parent: "shinF", tip: [146, -36] },
      armN: { at: [178, -298], parent: "root", tip: [186, -254] }, handN: { at: [186, -254], parent: "armN", tip: [214, -208] }, armF: { at: [192, -298], parent: "root", tip: [200, -254] }, handF: { at: [200, -254], parent: "armF", tip: [228, -208] },
    },
    groups: { far: ["armF", "thighF", "shinF"], near: ["body", "earF", "head", "earN", "armN", "thighN", "shinN"], headOnly: ["earF", "head", "earN"] },
    parts: [
      { name: "thighF", bones: ["thighF"], fill: leg(true) }, { name: "shinF", bones: ["shinF", "footF"], stiff: 5, fill: shin(true) }, { name: "armF", bones: ["armF", "handF"], fill: arm(true) },
      { name: "body", bones: ["root", "neck"], stiff: 4, fill(s) {
        P.subj(s, blob([[36, -146], [-14, -172], [-34, -220], [-16, -282], [34, -338], [92, -384], [140, -414], [206, -390], [226, -330], [218, -262], [186, -198], [128, -156], [80, -140]]), { color: C, line, seed: "body", angle: -0.75, width: 5, light: "#dbab6c", open: ellipse(190, -398, 58, 48), shade: blob([[60, -140], [150, -164], [206, -230], [216, -270], [170, -230], [110, -186], [30, -170]]) });
        [[[0, -262], [16, -284], [30, -296]], [[20, -238], [38, -262], [56, -274]], [[-8, -218], [2, -238], [14, -250]], [[60, -300], [80, -322], [96, -332]], [[74, -262], [92, -282], [110, -292]], [[112, -330], [128, -346], [144, -352]], [[34, -196], [46, -214], [60, -224]], [[130, -286], [146, -304], [160, -310]]].forEach((l, i) => fur(s, curve(l), "fur" + i, { color: i % 2 ? "#dcae72" : "#7d4a26" }));
        if (t) {
          const b = blob([[36, -146], [-14, -172], [-34, -220], [-16, -282], [34, -338], [92, -384], [140, -414], [206, -390], [226, -330], [218, -262], [186, -198], [128, -156], [80, -140]]);
          s.wash([limb([[-22, -222], [0, -276], [44, -326]], [14, 22, 9]), limb([[30, -300], [70, -342], [112, -368]], [10, 20, 8]), limb([[6, -196], [28, -246], [64, -280]], [8, 17, 7])], { color: ["#cf955a", "#c58a4e"], within: b, seed: "lit", patches: 0.7, pooling: 0.6, opacity: 0.8, rough: 0.8 });
          s.wash([limb([[112, -170], [160, -206], [190, -262]], [12, 22, 9]), limb([[84, -230], [120, -262], [150, -300]], [8, 18, 7]), limb([[20, -166], [70, -160], [110, -166]], [8, 15, 7])], { color: ["#85502c", "#7a4527"], within: b, seed: "dim", patches: 0.7, pooling: 0.6, opacity: 0.75, rough: 0.8 });
          h.loose(s, curve([[-28, -232], [-10, -284], [38, -334], [92, -376]]), "#f2cf92", { seed: "rim", width: 7, press: 0.7, within: b });
        }
      } },
      { name: "earF", bones: ["ear"], fill: (s) => P.subj(s, ellipse(168, -466, 15, 17, 0.2), { color: D, line, seed: "earF", light: false, width: 3.6 }) },
      { name: "head", bones: ["head"], fill(s) {
        const skull = blob([[112, -392], [116, -432], [140, -460], [182, -470], [224, -466], [268, -460], [304, -452], [322, -434], [326, -404], [322, -374], [304, -352], [262, -344], [208, -338], [160, -322], [122, -346]]);
        P.subj(s, skull, { color: C, line, seed: "head", angle: 0.1, width: 5, free: 0.6, light: "#dfb074", open: ellipse(128, -350, 44, 42), shade: blob([[130, -340], [210, -352], [300, -360], [300, -344], [200, -330], [140, -318]]) });
        if (t) {
          s.wash([limb([[158, -458], [204, -459], [262, -452]], [8, 15, 6]), limb([[140, -420], [168, -412], [196, -414]], [8, 15, 6])], { color: ["#cf955a", "#c58a4e"], within: skull, seed: "hlit", patches: 0.7, pooling: 0.6, opacity: 0.8, rough: 0.8 });
          s.wash([limb([[150, -352], [204, -360], [256, -358]], [8, 17, 7]), limb([[232, -412], [250, -404], [270, -404]], [6, 12, 6])], { color: ["#85502c", "#7a4527"], within: skull, seed: "hdim", patches: 0.7, pooling: 0.6, opacity: 0.6, rough: 0.8 });
          h.loose(s, curve([[156, -464], [204, -464], [268, -456]]), "#f2cf92", { seed: "hrim", width: 6, press: 0.7, within: skull });
        }
        const muzzle = blob([[284, -462], [308, -458], [326, -438], [330, -404], [324, -370], [306, -350], [282, -352], [272, -380], [276, -420]]);
        s.wash(muzzle, { color: ["#8a5835", "#7b4c2f"], soft: t ? 7 : 0, within: skull, patches: 0.3, family: 0, seed: "muz", opacity: 0.85 });
        if (t) h.rub(s, blob([[288, -454], [310, -450], [318, -436], [292, -440]]), "#b98a62", { seed: "muzl", within: skull, angle: 0.3, width: 5, press: 0.5 });
        s.wash(ellipse(311, -431, 7, 5.5, 0.6), { color: "#3b1e12", seed: "nos", patches: 0 });
        s.stroke(curve([[322, -384], [304, -374], [276, -372], [258, -378]]), { color: "#371a0e", width: 6, tooth: 0.12, taper: 0.5, seed: "mouth" });
        if (t) s.dabs([[290, -392], [298, -398], [284, -400], [294, -386]], { color: "#5b3019", size: 3, seed: "wh" });
        fur(s, curve([[150, -400], [172, -404], [190, -402]]), "hf1"); fur(s, curve([[158, -376], [182, -378], [204, -374]]), "hf2", { color: "#7d4a26" }); fur(s, curve([[222, -396], [240, -396], [254, -392]]), "hf3"); fur(s, curve([[180, -354], [204, -358], [226, -356]]), "hf4");
      } },
      { name: "earN", bones: ["ear"], stiff: 2, fill(s) { P.subj(s, blob([[130, -452], [126, -474], [138, -490], [156, -488], [164, -470], [156, -452]]), { color: C, line, seed: "earN", light: false, width: 4 }); s.wash(ellipse(146, -468, 8, 11, 0.2), { color: "#6d3d24", soft: 2, seed: "earin", patches: 0 }); } },
      { name: "armN", bones: ["armN", "handN"], fill: arm(false) }, { name: "thighN", bones: ["thighN"], fill: leg(false) }, { name: "shinN", bones: ["shinN", "footN"], stiff: 5, fill: shin(false) },
    ],
  });
}
/** His eye is its own drawing, so that he can blink once. Head units as above. open 1 to 0. */
export function capyEye(s, open) {
  const x = 214, y = -432;
  if (open > 0.1) {
    s.dabs([[x, y]], { color: "#2a130b", size: [17, 17.5], squash: 0.95, tooth: 0, seed: "eye" });
    s.dabs([[x + 3, y - 1]], { color: "#f1d6a4", size: [4, 4.4], squash: 0.9, tooth: 0, seed: "gl" });
    const lid = y - 9 + (1 - open) * 15;
    s.wash(blob([[x - 13, lid + 1], [x - 11, y - 14], [x, y - 17], [x + 11, y - 14], [x + 13, lid + 1], [x, lid + 1]]), { color: "#a56a39", seed: "lid", patches: 0, family: 0 });
    s.stroke(curve([[x - 13, lid + 1], [x, lid], [x + 13, lid + 1]]), { color: "#4a2614", width: 4, tooth: 0.15, seed: "lash" });
  } else s.stroke(curve([[x - 13, y], [x, y + 5], [x + 13, y]]), { color: "#4a2614", width: 4.6, tooth: 0.15, seed: "shut" });
}

// ---------- goat, painted standing. (0,0) is the ground under the middle ----------
export function goat(stage, h, P, k) {
  const C = ["#f0e2c8", "#e6d3b2", "#f7ecd8"], D = ["#c9ae88", "#bfa27c"], T = ["#b7763f", "#a4642f"], line = LINE.goat, t = !P.rough;
  const fore = (far) => (s) => { const x = far ? 14 : 0; P.subj(s, limb([[46 + x, -112], [49 + x, -58], [50 + x, -8]], [36, 19, 15]), { color: far ? D : C, line, seed: "fore" + far, angle: 1.4, open: ellipse(46 + x, -116, 26, 20), width: 3.6, light: false }); s.wash(blob([[41 + x, -12], [59 + x, -12], [63 + x, 1], [40 + x, 1]]), { color: "#5a3a28", seed: "hoof" + far, patches: 0 }); };
  const hind = (far) => (s) => { const x = far ? 12 : 0; P.subj(s, limb([[-46 + x, -116], [-42 + x, -78], [-56 + x, -48], [-50 + x, -8]], [58, 38, 18, 14]), { color: far ? D : C, line, seed: "hind" + far, angle: 1.4, open: ellipse(-46 + x, -120, 34, 26), width: 3.6, light: false }); s.wash(blob([[-59 + x, -12], [-42 + x, -12], [-37 + x, 1], [-60 + x, 1]]), { color: "#5a3a28", seed: "hoofh" + far, patches: 0 }); };
  return makeRig(stage, {
    id: "goat", k, box: { x: -210, y: -430, w: 430, h: 530 },
    joints: {
      hip: { at: [-46, -112], tip: [0, -118] }, chest: { at: [0, -118], parent: "hip", tip: [50, -124] }, neck: { at: [54, -134], parent: "chest", tip: [86, -196] }, head: { at: [86, -200], parent: "neck", tip: [146, -186] }, ear: { at: [82, -212], parent: "head", tip: [50, -206] },
      tail: { at: [-72, -138], parent: "hip", tip: [-96, -160] },
      foreN: { at: [47, -112], parent: "chest", tip: [49, -58] }, kneeN: { at: [49, -58], parent: "foreN", tip: [50, 0] }, foreF: { at: [61, -112], parent: "chest", tip: [63, -58] }, kneeF: { at: [63, -58], parent: "foreF", tip: [64, 0] },
      hindN: { at: [-46, -112], parent: "hip", tip: [-54, -52] }, hockN: { at: [-54, -52], parent: "hindN", tip: [-50, 0] }, hindF: { at: [-34, -112], parent: "hip", tip: [-42, -52] }, hockF: { at: [-42, -52], parent: "hindF", tip: [-38, 0] },
    },
    parts: [
      { name: "hindF", bones: ["hindF", "hockF"], fill: hind(true) }, { name: "foreF", bones: ["foreF", "kneeF"], fill: fore(true) },
      { name: "tail", bones: ["tail"], fill: (s) => P.subj(s, blob([[-62, -138], [-80, -146], [-94, -166], [-98, -156], [-90, -136], [-70, -126]]), { color: C, line, seed: "tail", light: false, width: 3.4 }) },
      { name: "body", bones: ["hip", "chest"], stiff: 2, fill(s) {
        const b = blob([[-78, -118], [-68, -148], [-30, -154], [10, -150], [46, -160], [72, -144], [74, -108], [48, -84], [4, -76], [-46, -84]]);
        P.subj(s, b, { color: C, line, seed: "gbody", angle: 0.1, width: 4.2, light: "#fdf6e6", open: [ellipse(66, -140, 26, 24)], shade: blob([[-60, -90], [0, -84], [60, -94], [40, -74], [-40, -74]]) });
        s.wash(blob([[-82, -120], [-68, -156], [-26, -158], [-14, -134], [-34, -112], [-60, -96]]), { color: T, within: b, seed: "patch", soft: t ? 3 : 0, patches: 0.4, family: 0.1, opacity: 0.92 });
        if (t) h.rub(s, blob([[-70, -140], [-30, -152], [-24, -138], [-60, -120]]), "#d69a5e", { seed: "prub", within: b, width: 5, press: 0.45 });
      } },
      { name: "neck", bones: ["chest", "neck", "head"], stiff: 3, fill: (s) => P.subj(s, limb([[40, -122], [60, -152], [84, -200]], [70, 50, 34]), { color: C, line, seed: "gneck", angle: -1.1, width: 4, light: "#fdf6e6", open: [ellipse(40, -118, 42, 34), ellipse(90, -206, 24, 22)] }) },
      { name: "hornF", bones: ["head"], fill: (s) => P.subj(s, limb([[96, -222], [94, -248], [76, -268]], [12, 9, 3]), { color: ["#8d7a66", "#7c6a58"], line, seed: "hornF", light: false, width: 3 }) },
      { name: "head", bones: ["head"], fill(s) {
        const sk = blob([[68, -206], [76, -228], [96, -234], [116, -222], [140, -204], [156, -192], [156, -178], [142, -172], [116, -174], [88, -180], [70, -190]]);
        s.wash(blob([[126, -178], [146, -174], [142, -156], [130, -140], [126, -158]]), { color: C, seed: "beard", patches: 0.3, family: 0 });
        s.stroke([curve([[130, -172], [130, -156], [131, -142]]), curve([[140, -172], [138, -158], [132, -144]])], { color: "#b08a62", width: 2.6, seed: "bl" });
        P.subj(s, sk, { color: C, line, seed: "ghead", angle: 0.5, width: 4, free: 0.6, light: "#fdf6e6", open: ellipse(72, -196, 20, 20) });
        s.wash(blob([[92, -236], [118, -222], [120, -204], [98, -204], [84, -218]]), { color: T, within: sk, seed: "gpatch", soft: t ? 2 : 0, patches: 0.2, family: 0 });
        s.dabs([[108, -208]], { color: "#3a2116", size: [9, 9.5], squash: 0.9, tooth: 0, seed: "geye" });
        s.stroke(curve([[154, -182], [138, -180], [128, -184]]), { color: line, width: 3, tooth: 0.25, seed: "gm" }); s.dabs([[150, -190]], { color: "#6b4530", size: [4.5, 5], tooth: 0, seed: "gn" });
        if (t) h.rub(s, ellipse(120, -190, 8, 6), "#e39a7a", { seed: "gck", within: sk, width: 4, press: 0.6 });
      } },
      { name: "hornN", bones: ["head"], fill: (s) => P.subj(s, limb([[84, -226], [78, -256], [54, -276]], [14, 11, 3]), { color: ["#a08c74", "#8d7a66"], line, seed: "hornN", light: false, width: 3.2 }) },
      { name: "ear", bones: ["ear"], fill: (s) => P.subj(s, limb([[82, -212], [62, -208], [42, -198]], [12, 17, 5]), { color: ["#e2cba6", "#d8bd94"], line, seed: "gear", light: false, width: 3.2 }) },
      { name: "hindN", bones: ["hindN", "hockN"], fill: hind(false) }, { name: "foreN", bones: ["foreN", "kneeN"], fill: fore(false) },
    ],
  });
}

// ---------- cat, painted standing ----------
export function cat(stage, h, P, k) {
  const C = ["#55465a", "#483a50", "#66566a"], D = ["#382c3e", "#322638"], line = LINE.cat, W = ["#efe6da", "#e4d8ca"], t = !P.rough;
  const leg = (x, far, hind) => (s) => { P.subj(s, limb(hind ? [[x, -66], [x + 6, -40], [x - 6, -22], [x, -5]] : [[x, -64], [x + 1, -34], [x + 2, -5]], hind ? [36, 24, 12, 11] : [24, 13, 11]), { color: far ? D : C, line, seed: "cl" + x, angle: 1.4, open: ellipse(x, -68, 22, 17), width: 3.2, light: false }); s.wash(ellipse(x + 5, -4, 9, 5.5), { color: W, seed: "paw" + x, patches: 0 }); };
  return makeRig(stage, {
    id: "cat", k, box: { x: -180, y: -230, w: 330, h: 290 },
    joints: {
      hip: { at: [-34, -62], tip: [0, -66] }, chest: { at: [0, -66], parent: "hip", tip: [34, -68] }, head: { at: [44, -80], parent: "chest", tip: [80, -98] }, earN: { at: [48, -118], parent: "head", tip: [42, -138] },
      tail1: { at: [-46, -72], parent: "hip", tip: [-76, -86] }, tail2: { at: [-76, -86], parent: "tail1", tip: [-98, -114] }, tail3: { at: [-98, -114], parent: "tail2", tip: [-100, -150] },
      foreN: { at: [32, -62], parent: "chest", tip: [33, -34] }, kneeN: { at: [33, -34], parent: "foreN", tip: [34, 0] }, foreF: { at: [42, -62], parent: "chest", tip: [43, -34] }, kneeF: { at: [43, -34], parent: "foreF", tip: [44, 0] },
      hindN: { at: [-34, -62], parent: "hip", tip: [-38, -24] }, hockN: { at: [-38, -24], parent: "hindN", tip: [-34, 0] }, hindF: { at: [-24, -62], parent: "hip", tip: [-28, -24] }, hockF: { at: [-28, -24], parent: "hindF", tip: [-24, 0] },
    },
    parts: [
      { name: "tail", bones: ["tail1", "tail2", "tail3"], stiff: 2, fill: (s) => P.subj(s, limb([[-42, -70], [-76, -86], [-98, -114], [-100, -152]], [14, 13, 12, 9]), { color: C, line, seed: "ctail", light: false, width: 3.2 }) },
      { name: "hindF", bones: ["hindF", "hockF"], fill: leg(-24, true, true) }, { name: "foreF", bones: ["foreF", "kneeF"], fill: leg(42, true, false) },
      { name: "body", bones: ["hip", "chest"], stiff: 1.5, fill(s) { const b = blob([[-54, -66], [-46, -86], [-10, -92], [24, -92], [50, -88], [56, -66], [40, -46], [0, -42], [-40, -46]]); P.subj(s, b, { color: C, line, seed: "cbody", angle: 0.05, width: 3.8, light: "#8a7690", open: ellipse(46, -84, 20, 18) }); s.wash(blob([[36, -80], [56, -84], [60, -60], [42, -46], [30, -56]]), { color: W, within: b, seed: "bib", patches: 0.3, family: 0, soft: t ? 2 : 0 }); } },
      { name: "earF", bones: ["head"], fill: (s) => P.subj(s, blob([[66, -120], [80, -146, 1], [86, -116]]), { color: D, line, seed: "cearF", light: false, width: 3 }) },
      { name: "head", bones: ["head"], fill(s) {
        const sk = blob([[34, -96], [38, -118], [56, -130], [78, -126], [90, -112], [96, -98], [90, -86], [72, -76], [48, -76]]);
        P.subj(s, sk, { color: C, line, seed: "chead", angle: 0.2, width: 3.6, free: 0.6, light: "#8a7690", open: ellipse(44, -84, 14, 13) });
        s.wash(blob([[80, -100], [96, -100], [94, -84], [76, -76], [70, -86]]), { color: W, within: sk, seed: "cmuz", patches: 0, family: 0 });
        s.wash(blob([[66, -108], [76, -114], [85, -108], [76, -101]]), { color: "#f0c23c", seed: "ceye", patches: 0, family: 0 }); s.stroke(curve([[77, -113], [78, -102]]), { color: "#20131f", width: 3.6, tooth: 0, seed: "cpu" });
        s.stroke(curve([[64, -109], [76, -115], [86, -109]]), { color: "#1f1420", width: 3.2, tooth: 0.1, seed: "clid" });
        s.dabs([[95, -97]], { color: "#d98080", size: [5, 6], tooth: 0, seed: "cnose" });
        s.stroke([curve([[84, -90], [104, -92], [118, -98]]), curve([[84, -87], [104, -86], [118, -86]])], { color: "#efe6da", width: 1.8, tooth: 0.3, seed: "wh" });
      } },
      { name: "earN", bones: ["earN"], fill(s) { P.subj(s, blob([[38, -116], [42, -146, 1], [62, -126]]), { color: C, line, seed: "cearN", light: false, width: 3.2 }); s.wash(blob([[44, -122], [45, -137, 1], [55, -126]]), { color: "#b9808a", seed: "cei", patches: 0, family: 0 }); } },
      { name: "hindN", bones: ["hindN", "hockN"], fill: leg(-34, false, true) }, { name: "foreN", bones: ["foreN", "kneeN"], fill: leg(32, false, false) },
    ],
  });
}

// ---------- duck, painted standing ----------
export function duck(stage, h, P, k) {
  const C = ["#f8efdc", "#efe2c8", "#fdf7ea"], D = ["#e2d0ae", "#d8c49e"], O = ["#ec8a2c", "#dc7420"], line = LINE.duck;
  const wing = (far) => (s) => { const w = blob([[12, -64], [-6, -78], [-34, -112], [-62, -146], [-74, -146], [-72, -132], [-80, -128], [-72, -114], [-78, -106], [-64, -94], [-62, -82], [-40, -66], [-10, -52]]); P.subj(s, w, { color: far ? D : C, line, seed: "dw" + far, angle: 0.9, width: 3.6, light: far ? false : "#fffaf0", inner: [curve([[-70, -130], [-44, -100]]), curve([[-72, -110], [-44, -86]]), curve([[-60, -90], [-36, -74]])] }); };
  const leg = (x) => (s) => { s.wash(limb([[x, -22], [x + 1, -3]], [7, 6]), { color: O, seed: "dl" + x, patches: 0 }); s.wash(blob([[x - 5, -5], [x + 8, -7], [x + 24, 0], [x + 4, 2], [x - 6, 1]]), { color: O, seed: "df" + x, patches: 0 }); s.contour(blob([[x - 5, -5], [x + 8, -7], [x + 24, 0], [x + 4, 2], [x - 6, 1]]), { color: "#a5521a", width: 2.4, seed: "dfl" + x }); };
  return makeRig(stage, {
    id: "duck", k, box: { x: -130, y: -200, w: 250, h: 260 },
    joints: { body: { at: [0, -46], tip: [40, -50] }, neck: { at: [30, -62], parent: "body", tip: [42, -96] }, head: { at: [42, -98], parent: "neck", tip: [80, -100] }, wingN: { at: [10, -62], parent: "body", tip: [-34, -106] }, tipN: { at: [-34, -106], parent: "wingN", tip: [-74, -140] }, wingF: { at: [10, -62], parent: "body", tip: [-34, -106] }, legN: { at: [2, -24], parent: "body", tip: [3, 0] }, legF: { at: [14, -24], parent: "body", tip: [15, 0] }, tail: { at: [-44, -54], parent: "body", tip: [-68, -70] } },
    parts: [
      { name: "wingF", bones: ["wingF"], fill: wing(true) }, { name: "legF", bones: ["legF"], fill: leg(14) }, { name: "legN", bones: ["legN"], fill: leg(0) },
      { name: "tail", bones: ["tail"], fill: (s) => P.subj(s, blob([[-34, -66], [-58, -74], [-74, -78], [-66, -62], [-72, -56], [-56, -48], [-36, -38]]), { color: C, line, seed: "dtail", light: false, width: 3.4, open: ellipse(-36, -52, 14, 18) }) },
      { name: "body", bones: ["body"], fill: (s) => P.subj(s, blob([[-52, -52], [-36, -72], [0, -76], [32, -74], [50, -56], [46, -34], [22, -20], [-14, -18], [-42, -32]]), { color: C, line, seed: "dbody", angle: 0.2, width: 4, light: "#fffaf0", open: ellipse(36, -70, 18, 14), shade: blob([[-40, -34], [0, -28], [40, -36], [20, -18], [-20, -16]]) }) },
      { name: "neck", bones: ["body", "neck", "head"], stiff: 3, fill: (s) => P.subj(s, limb([[26, -56], [36, -78], [42, -104]], [44, 30, 26]), { color: C, line, seed: "dneck", angle: -1.3, width: 3.6, light: false, open: [ellipse(24, -52, 28, 20), ellipse(44, -108, 18, 14)] }) },
      { name: "head", bones: ["head"], fill(s) {
        const bill = blob([[58, -112], [74, -110], [92, -106], [94, -99], [78, -95], [60, -95]]);
        P.subj(s, bill, { color: O, line: "#a5521a", seed: "bill", light: false, width: 3, inner: [curve([[88, -101], [72, -101], [62, -103]])] });
        P.subj(s, blob([[24, -104], [30, -122], [46, -128], [60, -120], [64, -106], [56, -92], [38, -90]]), { color: C, line, seed: "dhead", angle: 0.2, width: 3.6, free: 0.6, light: "#fffaf0", open: ellipse(38, -90, 15, 9) });
        s.dabs([[52, -111]], { color: "#3a2116", size: [7.5, 8], squash: 0.95, tooth: 0, seed: "deye" });
        if (!P.rough) h.rub(s, ellipse(48, -100, 6, 4.5), "#eea487", { seed: "dck", width: 4, press: 0.6 });
      } },
      { name: "folded", bones: ["body"], fill: (s) => P.subj(s, blob([[16, -66], [-10, -70], [-40, -64], [-62, -62], [-50, -50], [-54, -44], [-30, -34], [0, -36], [18, -48]]), { color: ["#f3e6cc", "#eadab9"], line, seed: "dfold", angle: 0.15, width: 3.4, light: "#fffaf0", inner: [curve([[-50, -52], [-26, -50], [-8, -52]]), curve([[-40, -42], [-20, -42], [-4, -44]])] }) },
      { name: "wingN", bones: ["wingN", "tipN"], fill: wing(false) },
    ],
  });
}

// ---------- frog, painted squatting ----------
export function frog(stage, h, P, k) {
  const C = ["#7da83a", "#6b962f", "#93b94a"], D = ["#54782a", "#4a6c26"], line = LINE.frog;
  const thigh = (x, far) => (s) => P.subj(s, limb([[x, -14], [x + 18, -21]], [18, 13]), { color: far ? D : C, line, seed: "ft" + x, light: false, width: 2.8 });
  const shin = (x, far) => (s) => P.subj(s, limb([[x + 18, -21], [x + 1, -6]], [11, 8]), { color: far ? D : C, line, seed: "fs" + x, light: false, width: 2.6 });
  const foot = (x, far) => (s) => P.subj(s, blob([[x - 2, -7], [x + 12, -7], [x + 24, -1], [x + 10, 1], [x - 3, 0]]), { color: far ? D : C, line, seed: "ff" + x, light: false, width: 2.4 });
  const arm = (x, far) => (s) => P.subj(s, limb([[x, -20], [x + 5, -9], [x + 5, -1], [x + 11, -1]], [9, 7, 6, 5]), { color: far ? D : C, line, seed: "fa" + x, light: false, width: 2.4 });
  const J = (n, x) => ({ ["thigh" + n]: { at: [x, -14], parent: "body", tip: [x + 18, -21] }, ["shin" + n]: { at: [x + 18, -21], parent: "thigh" + n, tip: [x + 1, -6] }, ["foot" + n]: { at: [x + 1, -5], parent: "shin" + n, tip: [x + 24, -1] } });
  return makeRig(stage, {
    id: "frog", k: k * 1.15, box: { x: -90, y: -110, w: 180, h: 170 },
    joints: { body: { at: [0, -20], tip: [22, -34] }, ...J("N", -22), ...J("F", -14), armN: { at: [14, -20], parent: "body", tip: [24, -1] }, armF: { at: [22, -20], parent: "body", tip: [32, -1] } },
    parts: [
      { name: "footF", bones: ["footF"], fill: foot(-14, true) }, { name: "shinF", bones: ["shinF"], fill: shin(-14, true) }, { name: "thighF", bones: ["thighF"], fill: thigh(-14, true) }, { name: "armF", bones: ["armF"], fill: arm(22, true) },
      { name: "body", bones: ["body"], fill(s) {
        const b = blob([[-32, -10], [-30, -24], [-12, -38], [4, -48], [10, -58], [22, -59], [27, -49], [38, -40], [42, -31], [34, -22], [24, -10], [0, -5], [-20, -4]]);
        P.subj(s, b, { color: C, line, seed: "fbody", angle: -0.5, width: 3.4, free: 0.6, light: "#bcd26a" });
        s.wash(blob([[40, -30], [30, -24], [20, -8], [2, -5], [10, -18], [24, -28]]), { color: "#dfe0a0", within: b, seed: "fbel", patches: 0, family: 0, soft: 1.5 });
        s.dabs([[19, -51]], { color: "#f4e6b0", size: [11, 11.5], squash: 0.95, tooth: 0, seed: "fe" }); s.dabs([[21, -51]], { color: "#241a10", size: [6.5, 7], squash: 0.9, tooth: 0, seed: "fp" });
        s.stroke(curve([[40, -33], [28, -29], [16, -32]]), { color: line, width: 2.8, tooth: 0.2, seed: "fm" });
        s.dabs([[-14, -28], [-4, -35], [-20, -19]], { color: "#54782a", size: [5, 8], seed: "fsp" });
      } },
      { name: "footN", bones: ["footN"], fill: foot(-22, false) }, { name: "shinN", bones: ["shinN"], fill: shin(-22, false) }, { name: "thighN", bones: ["thighN"], fill: thigh(-22, false) }, { name: "armN", bones: ["armN"], fill: arm(14, false) },
    ],
  });
}

// ---------- heron, painted standing ----------
export function heron(stage, h, P, k) {
  const C = ["#a9a7a6", "#979593", "#bdbab4"], D = ["#7d7876", "#736d6b"], W = ["#f1ebdf", "#e6ddcd"], line = LINE.heron, O = "#c98a3a";
  const leg = (x, far) => (s) => { s.wash([limb([[x, -90], [x - 5, -48], [x, -3]], [8, 5, 5]), limb([[x - 8, -1], [x + 18, -1]], [4, 3])], { color: far ? "#a06c30" : O, seed: "hl" + x, patches: 0 }); s.contour(limb([[x, -90], [x - 5, -48], [x, -3]], [8, 5, 5]), { color: "#7b4a20", width: 2.2, breaks: 0.3, seed: "hll" + x }); };
  const wing = (far) => (s) => {
    const w = blob([[22, -112], [0, -128], [-30, -160], [-64, -206], [-96, -246], [-112, -250], [-110, -232], [-124, -228], [-114, -208], [-126, -200], [-110, -182], [-116, -170], [-94, -154], [-92, -140], [-60, -122], [-20, -98], [6, -92]]);
    P.subj(s, w, { color: far ? D : C, line, seed: "hw" + far, angle: 0.95, width: 4, light: far ? false : "#d8d4cb", inner: [curve([[-108, -234], [-70, -180]]), curve([[-116, -206], [-72, -160]]), curve([[-108, -178], [-64, -140]])] });
    s.wash(blob([[-96, -246], [-112, -252], [-110, -232], [-124, -228], [-114, -208], [-126, -200], [-110, -182], [-98, -196], [-92, -222]]), { color: "#5a5152", within: w, seed: "htip" + far, soft: 4, patches: 0.2, family: 0, opacity: 0.85 });
  };
  return makeRig(stage, {
    id: "heron", k, box: { x: -190, y: -330, w: 380, h: 400 },
    joints: { body: { at: [0, -104], tip: [30, -118] }, n1: { at: [26, -118], parent: "body", tip: [48, -146] }, n2: { at: [48, -146], parent: "n1", tip: [32, -178] }, n3: { at: [32, -178], parent: "n2", tip: [42, -208] }, head: { at: [42, -210], parent: "n3", tip: [100, -208] }, wingN: { at: [14, -112], parent: "body", tip: [-50, -170] }, tipN: { at: [-50, -170], parent: "wingN", tip: [-110, -240] }, wingF: { at: [14, -112], parent: "body", tip: [-50, -170] }, tipF: { at: [-50, -170], parent: "wingF", tip: [-110, -240] },
      legN: { at: [0, -88], parent: "body", tip: [-5, -48] }, kneeN: { at: [-5, -48], parent: "legN", tip: [0, 0] }, legF: { at: [10, -88], parent: "body", tip: [5, -48] }, kneeF: { at: [5, -48], parent: "legF", tip: [10, 0] } },
    parts: [
      { name: "wingF", bones: ["wingF", "tipF"], fill: wing(true) }, { name: "legF", bones: ["legF", "kneeF"], stiff: 6, fill: leg(10, true) }, { name: "legN", bones: ["legN", "kneeN"], stiff: 6, fill: leg(0, false) },
      { name: "neck", bones: ["body", "n1", "n2", "n3", "head"], stiff: 3, fill(s) { P.subj(s, limb([[16, -112], [40, -124], [48, -146], [34, -170], [32, -188], [44, -210]], [34, 26, 18, 14, 13, 15]), { color: W, line, seed: "hneck", light: false, width: 3.4, open: [ellipse(14, -110, 20, 18), ellipse(46, -214, 12, 10)] }); s.stroke(curve([[46, -128], [55, -146], [42, -170], [39, -186]]), { color: "#6b5f62", width: 2.6, tooth: 0.6, taper: 0.5, seed: "hstr" }); } },
      { name: "body", bones: ["body"], fill: (s) => P.subj(s, blob([[-78, -80], [-54, -98], [-20, -122], [14, -130], [34, -120], [32, -100], [10, -84], [-24, -78], [-56, -72]]), { color: C, line, seed: "hbody", angle: -0.35, width: 4, light: "#d8d4cb", open: ellipse(28, -118, 14, 14), inner: [curve([[-62, -84], [-30, -100], [-8, -104]]), curve([[-44, -78], [-16, -88], [6, -92]])], shade: blob([[-50, -80], [0, -88], [10, -80], [-40, -70]]) }) },
      { name: "head", bones: ["head"], fill(s) {
        s.wash(limb([[34, -218], [16, -214], [-6, -204]], [8, 6, 2]), { color: "#3c3236", seed: "hcr", patches: 0 });
        P.subj(s, blob([[58, -220], [80, -214], [108, -205], [80, -204], [58, -206]]), { color: ["#e0a03a", "#d38e2c"], line: "#8a5420", seed: "hbk", light: false, width: 2.8 });
        P.subj(s, blob([[32, -212], [38, -224], [52, -226], [64, -218], [64, -208], [50, -202], [36, -204]]), { color: W, line, seed: "hhead", light: false, width: 3, free: 0.5 });
        s.wash(blob([[34, -218], [40, -225], [54, -226], [50, -219], [38, -215]]), { color: "#3c3236", seed: "hcap", patches: 0 }); s.dabs([[55, -215]], { color: "#241a18", size: [5.5, 6], tooth: 0, seed: "hey" });
      } },
      { name: "wingN", bones: ["wingN", "tipN"], fill: wing(false) },
    ],
  });
}
