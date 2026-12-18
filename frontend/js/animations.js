export const ACTION_DURATIONS = {
  turn: 0.16,
  hug: 1.2,
  kiss: 1.0,
  cuddle: 1.8,
  wave: 1.0,
  dance: 1.6,
  laugh: 1.2,
  cry: 1.3,
  punch: 0.42,
  kick: 0.45,
  hit: 0.45,
  fall: 0.85,
  getup: 0.45,
  shoot: 0.35,
  throw: 0.38,
  hold: 0.25,
  party: 1.3,
  shy: 1.4,
  sleep: 2.2,
  shock: 0.9,
  sit: 2.4,
  kneel: 3.5,
  cool: 1.6,
  angry: 1.4,
  adore: 1.6,
  think: 1.5,
  fire: 1.6
};

/**
 * Computes local pose offsets and facial expression from the avatar's current state.
 */
export function computePose(avatar, nowSec) {
  const anim = avatar.action || (avatar.isJumping ? 'jump' : (avatar.isMoving ? 'walk' : 'idle'));
  const t = avatar.actionTime || 0;
  const dur = ACTION_DURATIONS[anim] || 0.6;
  const p = Math.min(1, t / dur);

  const pose = {
    anim,
    bobY: 0,
    slideX: 0,
    tilt: 0,
    squashX: 1,
    squashY: 1,
    armFrontAngle: 0.3,
    armBackAngle: -0.3,
    legPhase: 0,
    kickLeg: 0,
    expression: 'normal', // normal, happy, sad, ouch, determined, shock, shy, sleep
    showToyGun: false,
    showHeart: false,
    showKiss: false,
    showCuddle: false,
    showSweat: false,
    showStars: false,
    showAdore: false,
    showFire: false,
    floatingIcon: null
  };

  if (anim === 'idle') {
    const breath = Math.sin(nowSec * 3.2 + (avatar.isLocal ? 0 : 1.7));
    pose.bobY = breath * 2;
    pose.squashY = 1 + breath * 0.025;
    pose.squashX = 1 - breath * 0.02;
  } else if (anim === 'walk') {
    const stride = Math.sin(nowSec * 14);
    pose.bobY = Math.abs(stride) * -5;
    pose.legPhase = stride;
    pose.armFrontAngle = stride * 0.6;
    pose.armBackAngle = -stride * 0.6;
    pose.tilt = 0.05;
  } else if (anim === 'jump') {
    pose.squashX = 0.92;
    pose.squashY = 1.08;
    pose.armFrontAngle = -0.9;
    pose.armBackAngle = -0.7;
  } else if (anim === 'turn') {
    pose.squashX = 0.72 + Math.abs(p - 0.5) * 0.56;
  } else if (anim === 'wave') {
    pose.armFrontAngle = -2.2 + Math.sin(t * 16) * 0.45;
    pose.expression = 'happy';
  } else if (anim === 'dance') {
    const groove = Math.sin(t * 14);
    pose.bobY = Math.abs(groove) * -8;
    pose.tilt = groove * 0.16;
    pose.armFrontAngle = -1.6 + groove * 0.5;
    pose.armBackAngle = -1.6 - groove * 0.5;
    pose.legPhase = groove * 0.7;
    pose.expression = 'happy';
  } else if (anim === 'hug') {
    pose.armFrontAngle = -0.3 + Math.sin(p * Math.PI) * -0.5;
    pose.armBackAngle = -0.3;
    pose.tilt = 0.08 * Math.sin(p * Math.PI);
    pose.expression = 'happy';
    pose.showHeart = true;
  } else if (anim === 'kiss') {
    const lean = Math.sin(p * Math.PI);
    pose.tilt = 0.14 * lean;
    pose.armFrontAngle = -0.6 * lean;
    pose.expression = 'happy';
    pose.showKiss = true;
  } else if (anim === 'cuddle') {
    const blend = p < 0.22 ? p / 0.22 : (p > 0.8 ? (1 - p) / 0.2 : 1);
    const nuzzle = Math.sin(t * 9);
    pose.slideX = 24 * blend;
    pose.bobY = 26 * blend + (blend === 1 ? Math.sin(t * 11) * 3 : 0);
    pose.tilt = 0.95 * blend + (blend === 1 ? nuzzle * 0.08 : 0);
    pose.squashX = 1 + 0.12 * blend;
    pose.squashY = 1 - 0.1 * blend;
    pose.armFrontAngle = -0.95 + nuzzle * 0.15;
    pose.armBackAngle = -0.75 - nuzzle * 0.15;
    pose.expression = 'happy';
    pose.showCuddle = true;
  } else if (anim === 'laugh') {
    pose.bobY = Math.abs(Math.sin(t * 22)) * -6;
    pose.tilt = Math.sin(t * 22) * 0.08;
    pose.expression = 'happy';
  } else if (anim === 'cry') {
    pose.bobY = Math.sin(t * 18) * 2;
    pose.tilt = 0.08;
    pose.armFrontAngle = -1.5;
    pose.expression = 'sad';
    pose.showSweat = true;
  } else if (anim === 'punch') {
    const thrust = Math.sin(p * Math.PI);
    pose.armFrontAngle = -0.2 - thrust * 1.1;
    pose.tilt = thrust * 0.18;
    pose.expression = 'determined';
  } else if (anim === 'kick') {
    const snap = Math.sin(p * Math.PI);
    pose.kickLeg = snap;
    pose.tilt = -snap * 0.22;
    pose.expression = 'determined';
  } else if (anim === 'hit') {
    const recoil = Math.sin(p * Math.PI);
    pose.tilt = -recoil * 0.35;
    pose.squashX = 1 + recoil * 0.12;
    pose.squashY = 1 - recoil * 0.12;
    pose.expression = 'ouch';
    pose.showStars = true;
  } else if (anim === 'fall') {
    const fallAmt = Math.min(1, p * 1.8);
    pose.tilt = -1.35 * fallAmt;
    pose.bobY = 18 * fallAmt;
    pose.expression = 'ouch';
    pose.showStars = true;
  } else if (anim === 'getup') {
    const rise = 1 - p;
    pose.tilt = -1.35 * rise;
    pose.bobY = 18 * rise;
    pose.squashY = 0.9 + p * 0.1;
  } else if (anim === 'shoot') {
    pose.armFrontAngle = -0.25;
    pose.tilt = -Math.sin(p * Math.PI) * 0.08;
    pose.showToyGun = true;
    pose.expression = 'determined';
  } else if (anim === 'throw') {
    pose.armFrontAngle = -2.2 + p * 2.0;
    pose.tilt = Math.sin(p * Math.PI) * 0.14;
    pose.expression = 'determined';
  } else if (anim === 'hold') {
    pose.armFrontAngle = -1.1;
  } else if (anim === 'party') {
    const hop = Math.abs(Math.sin(t * 10));
    pose.bobY = -hop * 18;
    pose.armFrontAngle = -2.1 + Math.sin(t * 14) * 0.3;
    pose.armBackAngle = -2.1 - Math.sin(t * 14) * 0.3;
    pose.expression = 'happy';
    pose.floatingIcon = '🎉';
  } else if (anim === 'shy') {
    pose.tilt = -0.12;
    pose.squashX = 0.96;
    pose.squashY = 1.03;
    pose.armFrontAngle = 0.1;
    pose.armBackAngle = 0.1;
    pose.expression = 'shy';
    pose.floatingIcon = '😳';
  } else if (anim === 'sleep') {
    const breath = Math.sin(t * 3);
    pose.bobY = 18;
    pose.squashX = 1.16 + breath * 0.03;
    pose.squashY = 0.78 - breath * 0.03;
    pose.expression = 'sleep';
    pose.floatingIcon = '💤';
  } else if (anim === 'shock') {
    const jolt = Math.sin(Math.min(1, p * 3) * Math.PI);
    pose.bobY = -jolt * 14;
    pose.squashX = 0.92;
    pose.squashY = 1.1;
    pose.armFrontAngle = -1.7;
    pose.armBackAngle = -1.7;
    pose.expression = 'shock';
    pose.floatingIcon = '❗';
  } else if (anim === 'sit') {
    pose.bobY = 12;
    pose.squashX = 1.08;
    pose.squashY = 0.88;
    pose.armFrontAngle = 0.55;
    pose.armBackAngle = 0.35;
    pose.expression = 'happy';
  } else if (anim === 'kneel') {
    pose.bobY = 16;
    pose.tilt = 0.08;
    pose.squashX = 1.05;
    pose.squashY = 0.84;
    pose.armFrontAngle = -0.5;
    pose.expression = 'happy';
    pose.showHeart = true;
  } else if (anim === 'cool') {
    pose.tilt = -0.08;
    pose.armFrontAngle = -0.35;
    pose.expression = 'cool';
  } else if (anim === 'angry') {
    pose.slideX = Math.sin(t * 36) * 3;
    pose.bobY = -Math.abs(Math.sin(t * 16)) * 4;
    pose.armFrontAngle = -1.2;
    pose.armBackAngle = -1.2;
    pose.expression = 'angry';
    pose.floatingIcon = '💢';
  } else if (anim === 'adore') {
    pose.tilt = Math.sin(t * 5) * 0.1;
    pose.squashX = 1.04;
    pose.squashY = 0.97;
    pose.expression = 'happy';
    pose.showAdore = true;
  } else if (anim === 'think') {
    pose.tilt = -0.14;
    pose.armFrontAngle = -1.45;
    pose.floatingIcon = '❓';
  } else if (anim === 'fire') {
    pose.bobY = -Math.abs(Math.sin(t * 14)) * 8;
    pose.armFrontAngle = -1.8 + Math.sin(t * 16) * 0.25;
    pose.armBackAngle = -1.8 - Math.sin(t * 16) * 0.25;
    pose.expression = 'determined';
    pose.showFire = true;
  }

  return pose;
}

