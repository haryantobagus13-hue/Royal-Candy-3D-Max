import * as THREE from 'three';
import {FabricTextureId, TowerFinish} from '../types/game';

function seededRand(seed: number) {
  let s = seed % 2147483647;
  if (s <= 0) s += 2147483646;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

export function createContactShadowTexture(): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createRadialGradient(size / 2, size / 2, size * 0.04, size / 2, size / 2, size * 0.49);
  grad.addColorStop(0, 'rgba(0, 0, 0, 0.72)');
  grad.addColorStop(0.45, 'rgba(0, 0, 0, 0.34)');
  grad.addColorStop(0.75, 'rgba(0, 0, 0, 0.09)');
  grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(canvas);
  tex.needsUpdate = true;
  return tex;
}

export function createSoftGlowTexture(): THREE.CanvasTexture {
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  grad.addColorStop(0, 'rgba(255, 255, 255, 1)');
  grad.addColorStop(0.3, 'rgba(255, 244, 214, 0.65)');
  grad.addColorStop(0.7, 'rgba(220, 180, 110, 0.14)');
  grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export interface StoneTextureSet {
  map: THREE.CanvasTexture;
  bumpMap: THREE.CanvasTexture;
  roughnessMap: THREE.CanvasTexture;
}

export function createStoneTextureSet(finish: TowerFinish, maxAnisotropy = 4): StoneTextureSet {
  const size = 512;
  const rand = seededRand(finish.id.length * 997 + finish.price + 41);

  const albedoCanvas = document.createElement('canvas');
  albedoCanvas.width = size;
  albedoCanvas.height = size;
  const aCtx = albedoCanvas.getContext('2d')!;

  const bumpCanvas = document.createElement('canvas');
  bumpCanvas.width = size;
  bumpCanvas.height = size;
  const bCtx = bumpCanvas.getContext('2d')!;

  const roughCanvas = document.createElement('canvas');
  roughCanvas.width = size;
  roughCanvas.height = size;
  const rCtx = roughCanvas.getContext('2d')!;

  // Base fill
  aCtx.fillStyle = finish.baseHex;
  aCtx.fillRect(0, 0, size, size);

  bCtx.fillStyle = '#808080';
  bCtx.fillRect(0, 0, size, size);

  rCtx.fillStyle = '#8c8c8c';
  rCtx.fillRect(0, 0, size, size);

  if (finish.id === 'titanium') {
    // Precision woven carbon fiber twill pattern
    const step = 16;
    for (let y = 0; y < size; y += step) {
      for (let x = 0; x < size; x += step) {
        const alt = ((x / step) + (y / step)) % 2 === 0;
        const grad = aCtx.createLinearGradient(x, y, x + step, y + step);
        if (alt) {
          grad.addColorStop(0, '#181a1f');
          grad.addColorStop(0.5, '#343943');
          grad.addColorStop(1, '#181a1f');
        } else {
          grad.addColorStop(0, '#2b2f38');
          grad.addColorStop(0.5, '#191b20');
          grad.addColorStop(1, '#2b2f38');
        }
        aCtx.fillStyle = grad;
        aCtx.fillRect(x, y, step, step);
        bCtx.fillStyle = alt ? '#9c9c9c' : '#686868';
        bCtx.fillRect(x + 1, y + 1, step - 2, step - 2);
        rCtx.fillStyle = alt ? '#666666' : '#aaaaaa';
        rCtx.fillRect(x, y, step, step);
      }
    }
  } else {
    // Organic cloudy mottling
    for (let i = 0; i < 42; i++) {
      const cx = rand() * size;
      const cy = rand() * size;
      const rad = 40 + rand() * 140;
      const grad = aCtx.createRadialGradient(cx, cy, 4, cx, cy, rad);
      grad.addColorStop(0, finish.accentHex);
      grad.addColorStop(1, 'rgba(0,0,0,0)');
      aCtx.globalAlpha = 0.16 + rand() * 0.2;
      aCtx.fillStyle = grad;
      aCtx.fillRect(cx - rad, cy - rad, rad * 2, rad * 2);

      const rg = rCtx.createRadialGradient(cx, cy, 4, cx, cy, rad);
      const val = Math.floor(95 + rand() * 100);
      rg.addColorStop(0, `rgb(${val},${val},${val})`);
      rg.addColorStop(1, 'rgba(140,140,140,0)');
      rCtx.globalAlpha = 0.35;
      rCtx.fillStyle = rg;
      rCtx.fillRect(cx - rad, cy - rad, rad * 2, rad * 2);
    }
    aCtx.globalAlpha = 1;
    rCtx.globalAlpha = 1;

    // Flowing mineral veins
    const veinCount = finish.id === 'marmer' ? 14 : 9;
    for (let v = 0; v < veinCount; v++) {
      let x = rand() * size;
      let y = rand() * size;
      const angleBase = rand() * Math.PI * 2;
      aCtx.beginPath();
      bCtx.beginPath();
      aCtx.moveTo(x, y);
      bCtx.moveTo(x, y);
      const steps = 18;
      for (let s = 0; s < steps; s++) {
        const ang = angleBase + (rand() - 0.5) * 1.1;
        x += Math.cos(ang) * (16 + rand() * 24);
        y += Math.sin(ang) * (16 + rand() * 24);
        aCtx.lineTo(x, y);
        bCtx.lineTo(x, y);
      }
      aCtx.strokeStyle = finish.veinHex;
      aCtx.globalAlpha = finish.id === 'marmer' ? 0.28 + rand() * 0.25 : 0.18 + rand() * 0.2;
      aCtx.lineWidth = 0.8 + rand() * 3.2;
      aCtx.stroke();

      bCtx.strokeStyle = '#5c5c5c';
      bCtx.globalAlpha = 0.35;
      bCtx.lineWidth = 1.5 + rand() * 2;
      bCtx.stroke();
    }
    aCtx.globalAlpha = 1;
    bCtx.globalAlpha = 1;

    // Subtle crystalline mineral flecks
    for (let i = 0; i < 650; i++) {
      const fx = rand() * size;
      const fy = rand() * size;
      const r = rand() * 1.5;
      aCtx.fillStyle = rand() > 0.5 ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.09)';
      aCtx.fillRect(fx, fy, r, r);
      bCtx.fillStyle = rand() > 0.5 ? 'rgba(255,255,255,0.12)' : 'rgba(0,0,0,0.12)';
      bCtx.fillRect(fx, fy, r, r);
    }

    // Subtle architectural hairline gold inset veins on luxury stones
    if (finish.id === 'marmer' || finish.id === 'giok' || finish.id === 'safir') {
      aCtx.strokeStyle = finish.trimHex;
      aCtx.globalAlpha = 0.22;
      aCtx.lineWidth = 1.2;
      aCtx.beginPath();
      aCtx.moveTo(0, size * 0.32);
      aCtx.bezierCurveTo(size * 0.35, size * 0.2, size * 0.65, size * 0.58, size, size * 0.44);
      aCtx.stroke();
      aCtx.globalAlpha = 1;
    }
  }

  const map = new THREE.CanvasTexture(albedoCanvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = map.wrapT = THREE.RepeatWrapping;
  map.anisotropy = maxAnisotropy;

  const bumpMap = new THREE.CanvasTexture(bumpCanvas);
  bumpMap.wrapS = bumpMap.wrapT = THREE.RepeatWrapping;
  bumpMap.anisotropy = maxAnisotropy;

  const roughnessMap = new THREE.CanvasTexture(roughCanvas);
  roughnessMap.wrapS = roughnessMap.wrapT = THREE.RepeatWrapping;
  roughnessMap.anisotropy = maxAnisotropy;

  return {map, bumpMap, roughnessMap};
}

export function createBrushedMetalBumpTexture(maxAnisotropy = 4): THREE.CanvasTexture {
  const size = 256;
  const rand = seededRand(1337);
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#808080';
  ctx.fillRect(0, 0, size, size);
  for (let y = 0; y < size; y++) {
    const shade = 108 + Math.floor(rand() * 44);
    ctx.fillStyle = `rgb(${shade},${shade},${shade})`;
    ctx.fillRect(0, y, size, 1);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

export function createFabricBumpTexture(kind: FabricTextureId, maxAnisotropy = 4): THREE.CanvasTexture {
  const size = 256;
  const rand = seededRand(kind === 'wol' ? 11 : kind === 'sutra' ? 23 : 37);
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#808080';
  ctx.fillRect(0, 0, size, size);

  if (kind === 'wol') {
    // Diagonal luxury wool twill weave
    ctx.strokeStyle = '#a0a0a0';
    ctx.lineWidth = 1.4;
    for (let i = -size; i < size * 2; i += 4) {
      ctx.beginPath();
      ctx.moveTo(i, 0);
      ctx.lineTo(i + size, size);
      ctx.stroke();
    }
    ctx.strokeStyle = '#606060';
    ctx.globalAlpha = 0.45;
    for (let i = -size; i < size * 2; i += 6) {
      ctx.beginPath();
      ctx.moveTo(i + 2, 0);
      ctx.lineTo(i - size + 2, size);
      ctx.stroke();
    }
  } else if (kind === 'sutra') {
    // Ultra-fine satin horizontal sheen threads
    for (let y = 0; y < size; y += 2) {
      const shade = 118 + Math.floor(Math.sin(y * 0.45) * 14 + rand() * 8);
      ctx.fillStyle = `rgb(${shade},${shade},${shade})`;
      ctx.fillRect(0, y, size, 1);
    }
  } else {
    // Pebbled matte leather grain
    for (let i = 0; i < 1600; i++) {
      const x = rand() * size;
      const y = rand() * size;
      const r = 1.5 + rand() * 3.0;
      const shade = 92 + Math.floor(rand() * 75);
      ctx.fillStyle = `rgb(${shade},${shade},${shade})`;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(kind === 'kulit' ? 3 : 5, kind === 'kulit' ? 3 : 5);
  tex.anisotropy = maxAnisotropy;
  return tex;
}

export function createHairStrandTexture(maxAnisotropy = 4): THREE.CanvasTexture {
  const size = 256;
  const rand = seededRand(8821);
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#8a8a8a';
  ctx.fillRect(0, 0, size, size);

  for (let x = 0; x < size; x += 2) {
    const shade = 80 + Math.floor(rand() * 110);
    ctx.fillStyle = `rgb(${shade},${shade},${shade})`;
    ctx.fillRect(x, 0, 1 + rand() * 1.2, size);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(2, 1);
  tex.anisotropy = maxAnisotropy;
  return tex;
}

export function createIrisTexture(hexColor: string, maxAnisotropy = 4): THREE.CanvasTexture {
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const c = size / 2;

  ctx.fillStyle = '#0e0e0e';
  ctx.beginPath();
  ctx.arc(c, c, c, 0, Math.PI * 2);
  ctx.fill();

  const grad = ctx.createRadialGradient(c, c, size * 0.14, c, c, size * 0.47);
  grad.addColorStop(0, '#100c0a');
  grad.addColorStop(0.28, '#100c0a');
  grad.addColorStop(0.32, hexColor);
  grad.addColorStop(0.82, hexColor);
  grad.addColorStop(0.96, '#1a1a1c');
  grad.addColorStop(1, '#09090a');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(c, c, size * 0.48, 0, Math.PI * 2);
  ctx.fill();

  // Radial iris fibers
  ctx.save();
  ctx.translate(c, c);
  for (let i = 0; i < 48; i++) {
    const ang = (i / 48) * Math.PI * 2;
    ctx.rotate((Math.PI * 2) / 48);
    ctx.strokeStyle = i % 3 === 0 ? 'rgba(255,235,190,0.28)' : 'rgba(0,0,0,0.2)';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(size * 0.16, 0);
    ctx.lineTo(size * 0.42, 0);
    ctx.stroke();
  }
  ctx.restore();

  // Crisp studio catchlights inside iris
  ctx.fillStyle = 'rgba(255,255,255,0.88)';
  ctx.beginPath();
  ctx.arc(c - 10, c - 12, 6.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.5)';
  ctx.beginPath();
  ctx.arc(c + 11, c + 10, 3.2, 0, Math.PI * 2);
  ctx.fill();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

export function createWatchDialTexture(trimHex: string, maxAnisotropy = 4): THREE.CanvasTexture {
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const c = size / 2;
  ctx.fillStyle = '#11151d';
  ctx.fillRect(0, 0, size, size);

  ctx.strokeStyle = trimHex;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(c, c, size * 0.44, 0, Math.PI * 2);
  ctx.stroke();

  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    ctx.beginPath();
    ctx.moveTo(c + Math.cos(a) * size * 0.34, c + Math.sin(a) * size * 0.34);
    ctx.lineTo(c + Math.cos(a) * size * 0.41, c + Math.sin(a) * size * 0.41);
    ctx.lineWidth = i % 3 === 0 ? 3 : 1.5;
    ctx.stroke();
  }

  // Watch hands (classic 10:10 gallery framing)
  ctx.strokeStyle = '#f2ede2';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(c, c);
  ctx.lineTo(c - 18, c - 14);
  ctx.stroke();
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(c, c);
  ctx.lineTo(c + 22, c - 18);
  ctx.stroke();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

export function createFloorGridTexture(bgHex: string, maxAnisotropy = 4): THREE.CanvasTexture {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = bgHex;
  ctx.fillRect(0, 0, size, size);

  ctx.strokeStyle = 'rgba(212, 175, 99, 0.08)';
  ctx.lineWidth = 1.5;
  ctx.strokeRect(0, 0, size, size);
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.03)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(size / 2, 0);
  ctx.lineTo(size / 2, size);
  ctx.moveTo(0, size / 2);
  ctx.lineTo(size, size / 2);
  ctx.stroke();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(32, 32);
  tex.anisotropy = maxAnisotropy;
  return tex;
}
