// Map detected geometry and expression signals into a small animation state.
// The renderer receives motion only; it does not receive a reference photograph.
const clamp = (v, min, max) => Math.max(min, Math.min(max, Number.isFinite(v) ? v : 0));
export const neutralMotion = () => ({
  tracked:false, x:0, y:0, roll:0, yaw:0, pitch:0, mouth:0, jaw:0, pucker:0, stretch:0, upperLip:0, lowerLip:0, jawX:0, smile:0, smileL:0, smileR:0, frownL:0, frownR:0, blinkL:0, blinkR:0, brow:0
});

const score = (categories, names, fallback = 0) => {
  const values = names.map(name => categories.find(c => c.categoryName === name)?.score)
    .filter(Number.isFinite);
  return clamp(values.length ? values.reduce((sum, value) => sum + value, 0) / values.length : fallback, 0, 1);
};
const dist = (a, b, aspect = 1) => Math.hypot((a.x - b.x) * aspect, a.y - b.y);

// Compare forehead and chin depth. MediaPipe z is scaled like x, so convert
// y to x units before measuring the angle. Positive pitch means looking down.
// This is an approximate relative angle, not a metric 3D pose.
export function measurePitch(landmarks, aspect = 4 / 3) {
  const top = landmarks?.[10], chin = landmarks?.[152];
  if (!(Number.isFinite(aspect) && aspect > 0) ||
      ![top, chin].every(p => p && [p.x, p.y, p.z].every(Number.isFinite))) return null;
  const span = Math.hypot(chin.x - top.x, (chin.y - top.y) / aspect);
  if (span < .04) return null;
  return Math.atan2(chin.z - top.z, span);
}

export function motionFromFace(landmarks, categories = [], aspect = 4 / 3, neutralPitch = 0) {
  if (!landmarks) return neutralMotion();
  const needed = [1,10,13,14,33,61,133,145,152,159,234,263,291,362,374,386,454];
  if (needed.some(i => !landmarks[i] || !Number.isFinite(landmarks[i].x) || !Number.isFinite(landmarks[i].y))) {
    return neutralMotion();
  }
  const p = i => landmarks[i];
  const cx = (p(234).x + p(454).x) / 2;
  const cy = (p(10).y + p(152).y) / 2;
  const width = Math.max(.02, Math.abs(p(454).x - p(234).x));
  const eyeL = {x:(p(33).x+p(133).x)/2, y:(p(33).y+p(133).y)/2};
  const eyeR = {x:(p(362).x+p(263).x)/2,y:(p(362).y+p(263).y)/2};
  const mouthFallback = clamp(dist(p(13),p(14),aspect) / Math.max(.015,dist(p(61),p(291),aspect))*2.0,0,1);
  const blink = (upper, lower, inner, outer) => clamp(1 - dist(p(upper),p(lower),aspect) / Math.max(.008,dist(p(inner),p(outer),aspect)) / .28,0,1);
  const pitch = measurePitch(landmarks, aspect);
  const jaw=score(categories,['jawOpen'],mouthFallback);
  const close=score(categories,['mouthClose']);
  const upperLip=score(categories,['mouthUpperUpLeft','mouthUpperUpRight']);
  const lowerLip=score(categories,['mouthLowerDownLeft','mouthLowerDownRight']);
  return {
    tracked:true,
    x:clamp((.5-cx)*2,-.65,.65),  // mirror the camera
    y:clamp((cy-.5)*2,-.65,.65),
    roll:clamp(-Math.atan2(eyeR.y-eyeL.y,(eyeR.x-eyeL.x)*aspect),-.55,.55),
    yaw:clamp(-(p(1).x-cx)/width*3,-.8,.8),
    pitch:pitch === null ? 0 : clamp((pitch - (Number.isFinite(neutralPitch) ? neutralPitch : pitch))*1.25,-.85,.85),
    mouth:clamp(jaw*(1-close*.95)+upperLip*.10+lowerLip*.15,0,1),
    jaw,
    pucker:Math.max(score(categories,['mouthPucker']),score(categories,['mouthFunnel'])),
    stretch:score(categories,['mouthStretchLeft','mouthStretchRight']),
    upperLip, lowerLip,
    jawX:clamp(score(categories,['jawLeft'])-score(categories,['jawRight']),-1,1),
    smileL:score(categories,['mouthSmileRight']),
    smileR:score(categories,['mouthSmileLeft']),
    frownL:score(categories,['mouthFrownRight']),
    frownR:score(categories,['mouthFrownLeft']),
    smile:score(categories,['mouthSmileLeft','mouthSmileRight']),
    blinkL:score(categories,['eyeBlinkLeft'],blink(386,374,362,263)),
    blinkR:score(categories,['eyeBlinkRight'],blink(159,145,33,133)),
    brow:score(categories,['browInnerUp','browOuterUpLeft','browOuterUpRight'])
  };
}
export function smoothMotion(previous, next, amount = .45) {
  const blend = clamp(amount, 0, 1);
  const out = neutralMotion();
  for (const k of Object.keys(out)) {
    if (k === 'tracked') out[k] = Boolean(next.tracked);
    else {
      // Respond more quickly to a nod without removing smoothing.
      const b = ['pitch','mouth','jaw','pucker','stretch','upperLip','lowerLip','jawX','smileL','smileR','frownL','frownR','blinkL','blinkR'].includes(k) ? 1 - (1 - blend)**2 : blend;
      out[k] = (previous[k] || 0) * (1 - b) + (next[k] || 0) * b;
    }
  }
  return out;
}
