import * as THREE from 'three';

function makeCanvasTexture(
  width: number,
  height: number,
  drawFn: (ctx: CanvasRenderingContext2D, w: number, h: number) => void,
  repeatX = 1,
  repeatY = 1,
  maxAnisotropy = 4,
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d')!;
  drawFn(ctx, width, height);
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = repeatX > 1 ? THREE.RepeatWrapping : THREE.ClampToEdgeWrapping;
  tex.wrapT = repeatY > 1 ? THREE.RepeatWrapping : THREE.ClampToEdgeWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

export function makeSnowTexture(rx = 26, ry = 26, aniso = 4): THREE.CanvasTexture {
  return makeCanvasTexture(
    256,
    256,
    (ctx, s) => {
      ctx.fillStyle = '#edf5ff';
      ctx.fillRect(0, 0, s, s);
      for (let i = 0; i < 160; i++) {
        const x = (i * 73) % s;
        const y = (i * 137) % s;
        const r = 10 + (i % 18);
        const g = ctx.createRadialGradient(x, y, 1, x, y, r);
        g.addColorStop(0, i % 2 === 0 ? 'rgba(255,255,255,0.58)' : 'rgba(205,224,246,0.42)');
        g.addColorStop(1, 'rgba(237,245,255,0)');
        ctx.fillStyle = g;
        ctx.fillRect(x - r, y - r, r * 2, r * 2);
      }
      for (let i = 0; i < 550; i++) {
        ctx.fillStyle = i % 3 === 0 ? 'rgba(255,255,255,0.75)' : 'rgba(190,210,238,0.38)';
        ctx.fillRect((i * 53) % s, (i * 97) % s, 2, 2);
      }
    },
    rx,
    ry,
    aniso,
  );
}

export function makeAsphaltTexture(rx = 10, ry = 1, aniso = 4): THREE.CanvasTexture {
  return makeCanvasTexture(
    256,
    256,
    (ctx, s) => {
      ctx.fillStyle = '#222731';
      ctx.fillRect(0, 0, s, s);
      for (let i = 0; i < 2400; i++) {
        const v = 25 + (i % 34);
        ctx.fillStyle = `rgb(${v},${v + 4},${v + 10})`;
        ctx.fillRect((i * 67) % s, (i * 113) % s, 2, 2);
      }
      ctx.fillStyle = 'rgba(255,255,255,0.035)';
      for (let y = 0; y < s; y += 16) {
        ctx.fillRect(0, y, s, 2);
      }
    },
    rx,
    ry,
    aniso,
  );
}

export function makeCobbleTexture(rx = 6, ry = 6, aniso = 4): THREE.CanvasTexture {
  return makeCanvasTexture(
    256,
    256,
    (ctx, s) => {
      ctx.fillStyle = '#2d333f';
      ctx.fillRect(0, 0, s, s);
      const rows = 8;
      const cols = 8;
      const cw = s / cols;
      const ch = s / rows;
      for (let r = 0; r < rows; r++) {
        const offset = (r % 2) * (cw * 0.5);
        for (let c = -1; c <= cols; c++) {
          const shade = 68 + ((r * 13 + c * 29) % 28);
          ctx.fillStyle = `rgb(${shade},${shade + 6},${shade + 14})`;
          ctx.beginPath();
          ctx.roundRect(c * cw + offset + 2, r * ch + 2, cw - 4, ch - 4, 5);
          ctx.fill();
        }
      }
    },
    rx,
    ry,
    aniso,
  );
}

export function makeWoodTexture(hexBase = '#8b5a34', rx = 2, ry = 2, aniso = 4): THREE.CanvasTexture {
  return makeCanvasTexture(
    128,
    128,
    (ctx, s) => {
      ctx.fillStyle = hexBase;
      ctx.fillRect(0, 0, s, s);
      ctx.fillStyle = 'rgba(0,0,0,0.14)';
      for (let y = 0; y < s; y += 16) {
        ctx.fillRect(0, y, s, 2);
      }
      ctx.fillStyle = 'rgba(255,255,255,0.06)';
      for (let i = 0; i < 42; i++) {
        ctx.fillRect((i * 31) % s, (i * 19) % s, 28, 1);
      }
    },
    rx,
    ry,
    aniso,
  );
}

export function makeStoneTexture(rx = 2, ry = 2, aniso = 4): THREE.CanvasTexture {
  return makeCanvasTexture(
    128,
    128,
    (ctx, s) => {
      ctx.fillStyle = '#5c6678';
      ctx.fillRect(0, 0, s, s);
      for (let r = 0; r < 6; r++) {
        const y = r * (s / 6);
        const off = (r % 2) * 14;
        for (let c = -1; c < 5; c++) {
          const v = 108 + ((r * 17 + c * 23) % 32);
          ctx.fillStyle = `rgb(${v},${v + 6},${v + 15})`;
          ctx.fillRect(c * 28 + off + 1, y + 1, 26, s / 6 - 2);
        }
      }
    },
    rx,
    ry,
    aniso,
  );
}

export function makeHouseSignTexture(houseNumber: number, aniso = 4): THREE.CanvasTexture {
  return makeCanvasTexture(
    160,
    112,
    (ctx, w, h) => {
      ctx.fillStyle = '#4e2f19';
      ctx.fillRect(0, 0, w, h);
      ctx.strokeStyle = '#ffd166';
      ctx.lineWidth = 8;
      ctx.strokeRect(6, 6, w - 12, h - 12);
      ctx.fillStyle = '#fffbeb';
      ctx.font = '900 62px "Outfit", Arial, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(String(houseNumber), w / 2, h / 2 + 2);
    },
    1,
    1,
    aniso,
  );
}

export function makeBusSignTexture(text: string, aniso = 4): THREE.CanvasTexture {
  return makeCanvasTexture(
    256,
    64,
    (ctx, w, h) => {
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(0, 0, w, h);
      ctx.strokeStyle = '#334155';
      ctx.lineWidth = 4;
      ctx.strokeRect(2, 2, w - 4, h - 4);
      ctx.fillStyle = '#ffd166';
      ctx.font = '700 24px "JetBrains Mono", monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(text, w / 2, h / 2 + 1);
    },
    1,
    1,
    aniso,
  );
}

export function makeWishPaperTexture(aniso = 4): THREE.CanvasTexture {
  return makeCanvasTexture(
    128,
    160,
    (ctx, w, h) => {
      ctx.fillStyle = '#f5ebd6';
      ctx.fillRect(0, 0, w, h);
      ctx.strokeStyle = '#c8aa7a';
      ctx.lineWidth = 4;
      ctx.strokeRect(4, 4, w - 8, h - 8);
      ctx.fillStyle = '#7c2d12';
      ctx.fillRect(16, 20, w - 32, 6);
      ctx.fillStyle = '#5c432b';
      for (let y = 40; y < 126; y += 14) {
        ctx.fillRect(16, y, w - 32 - ((y * 7) % 28), 4);
      }
      ctx.fillStyle = '#c92a2a';
      ctx.beginPath();
      ctx.arc(w - 28, h - 24, 12, 0, Math.PI * 2);
      ctx.fill();
    },
    1,
    1,
    aniso,
  );
}

export function makeFootprintTexture(): THREE.CanvasTexture {
  return makeCanvasTexture(64, 128, (ctx, w, h) => {
    ctx.clearRect(0, 0, w, h);
    ctx.fillStyle = 'rgba(110, 138, 175, 0.52)';
    // Boot sole
    ctx.beginPath();
    ctx.ellipse(w / 2, h * 0.36, 17, 30, 0, 0, Math.PI * 2);
    ctx.fill();
    // Heel
    ctx.beginPath();
    ctx.ellipse(w / 2, h * 0.78, 14, 16, 0, 0, Math.PI * 2);
    ctx.fill();
  });
}

export function makeSoftHaloTexture(innerColor = '#fff3b0'): THREE.CanvasTexture {
  return makeCanvasTexture(128, 128, (ctx, s) => {
    const g = ctx.createRadialGradient(s / 2, s / 2, 2, s / 2, s / 2, s / 2);
    g.addColorStop(0, innerColor);
    g.addColorStop(0.35, innerColor + '88');
    g.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, s, s);
  });
}

export function makeClockFaceTexture(aniso = 4): THREE.CanvasTexture {
  return makeCanvasTexture(
    128,
    128,
    (ctx, s) => {
      const c = s / 2;
      ctx.fillStyle = '#fff8e7';
      ctx.beginPath();
      ctx.arc(c, c, c - 4, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#1e293b';
      ctx.lineWidth = 6;
      ctx.stroke();
      for (let i = 0; i < 12; i++) {
        const a = (i / 12) * Math.PI * 2;
        ctx.beginPath();
        ctx.moveTo(c + Math.sin(a) * 44, c - Math.cos(a) * 44);
        ctx.lineTo(c + Math.sin(a) * 53, c - Math.cos(a) * 53);
        ctx.lineWidth = i % 3 === 0 ? 4 : 2;
        ctx.stroke();
      }
      // Hands near midnight (11:55!)
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(c, c);
      ctx.lineTo(c - 8, c - 30);
      ctx.stroke();
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(c, c);
      ctx.lineTo(c - 18, c - 38);
      ctx.stroke();
      ctx.fillStyle = '#c92a2a';
      ctx.beginPath();
      ctx.arc(c, c, 5, 0, Math.PI * 2);
      ctx.fill();
    },
    1,
    1,
    aniso,
  );
}

export function makeExclamationTexture(): THREE.CanvasTexture {
  return makeCanvasTexture(64, 96, (ctx, w, h) => {
    ctx.clearRect(0, 0, w, h);
    ctx.fillStyle = '#dc2626';
    ctx.beginPath();
    ctx.roundRect(10, 6, w - 20, h - 12, 16);
    ctx.fill();
    ctx.strokeStyle = '#fef08a';
    ctx.lineWidth = 5;
    ctx.stroke();
    ctx.fillStyle = '#ffffff';
    ctx.font = '900 58px "Outfit", Arial, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('!', w / 2, h / 2 + 2);
  });
}

function makeBumpTexture(
  size: number,
  drawFn: (ctx: CanvasRenderingContext2D, s: number) => void,
  rx = 1,
  ry = 1,
  aniso = 4,
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  drawFn(ctx, size);
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(rx, ry);
  tex.anisotropy = aniso;
  return tex;
}

export function makeSnowBumpTexture(rx = 26, ry = 26, aniso = 4): THREE.CanvasTexture {
  return makeBumpTexture(
    256,
    (ctx, s) => {
      ctx.fillStyle = '#808080';
      ctx.fillRect(0, 0, s, s);
      // Soft wind-blown snow drifts
      for (let i = 0; i < 120; i++) {
        const x = (i * 89) % s;
        const y = (i * 151) % s;
        const r = 14 + (i % 24);
        const g = ctx.createRadialGradient(x, y, 2, x, y, r);
        const shade = i % 2 === 0 ? 'rgba(235,235,235,0.45)' : 'rgba(55,55,55,0.38)';
        g.addColorStop(0, shade);
        g.addColorStop(1, 'rgba(128,128,128,0)');
        ctx.fillStyle = g;
        ctx.fillRect(x - r, y - r, r * 2, r * 2);
      }
      // Fine icy crystal micro-grain
      for (let i = 0; i < 1200; i++) {
        const v = i % 3 === 0 ? 225 : 100 + (i % 45);
        ctx.fillStyle = `rgb(${v},${v},${v})`;
        ctx.fillRect((i * 47) % s, (i * 103) % s, 2, 2);
      }
    },
    rx,
    ry,
    aniso,
  );
}

export function makeAsphaltBumpTexture(rx = 10, ry = 1, aniso = 4): THREE.CanvasTexture {
  return makeBumpTexture(
    256,
    (ctx, s) => {
      ctx.fillStyle = '#707070';
      ctx.fillRect(0, 0, s, s);
      for (let i = 0; i < 3600; i++) {
        const v = 50 + (i % 150);
        ctx.fillStyle = `rgb(${v},${v},${v})`;
        ctx.fillRect((i * 61) % s, (i * 109) % s, 2, 2);
      }
      ctx.fillStyle = 'rgba(200,200,200,0.08)';
      ctx.fillRect(0, s * 0.25, s, s * 0.14);
      ctx.fillRect(0, s * 0.62, s, s * 0.14);
    },
    rx,
    ry,
    aniso,
  );
}

export function makeWoodBumpTexture(rx = 2, ry = 2, aniso = 4): THREE.CanvasTexture {
  return makeBumpTexture(
    128,
    (ctx, s) => {
      ctx.fillStyle = '#a8a8a8';
      ctx.fillRect(0, 0, s, s);
      ctx.fillStyle = '#202020';
      for (let y = 0; y < s; y += 16) {
        ctx.fillRect(0, y, s, 2);
      }
      ctx.fillStyle = 'rgba(235,235,235,0.22)';
      for (let i = 0; i < 90; i++) {
        ctx.fillRect((i * 29) % s, (i * 17) % s, 26, 1);
      }
    },
    rx,
    ry,
    aniso,
  );
}

export function makeStoneBumpTexture(rx = 2, ry = 2, aniso = 4): THREE.CanvasTexture {
  return makeBumpTexture(
    128,
    (ctx, s) => {
      ctx.fillStyle = '#282828';
      ctx.fillRect(0, 0, s, s);
      for (let r = 0; r < 6; r++) {
        const y = r * (s / 6);
        const off = (r % 2) * 14;
        for (let c = -1; c < 5; c++) {
          const v = 165 + ((r * 19 + c * 31) % 65);
          ctx.fillStyle = `rgb(${v},${v},${v})`;
          ctx.fillRect(c * 28 + off + 2, y + 2, 24, s / 6 - 4);
        }
      }
    },
    rx,
    ry,
    aniso,
  );
}

export function makeSmokePuffTexture(): THREE.CanvasTexture {
  return makeCanvasTexture(128, 128, (ctx, s) => {
    const g = ctx.createRadialGradient(s / 2, s / 2, 4, s / 2, s / 2, s / 2);
    g.addColorStop(0, 'rgba(240,245,255,0.72)');
    g.addColorStop(0.42, 'rgba(215,226,242,0.42)');
    g.addColorStop(0.75, 'rgba(180,198,224,0.14)');
    g.addColorStop(1, 'rgba(180,198,224,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, s, s);
  });
}

export function makeSnowflakeTexture(): THREE.CanvasTexture {
  return makeCanvasTexture(64, 64, (ctx, s) => {
    const g = ctx.createRadialGradient(s / 2, s / 2, 1, s / 2, s / 2, s / 2);
    g.addColorStop(0, 'rgba(255,255,255,1)');
    g.addColorStop(0.35, 'rgba(235,245,255,0.85)');
    g.addColorStop(0.72, 'rgba(200,224,255,0.28)');
    g.addColorStop(1, 'rgba(200,224,255,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, s, s);
  });
}

export function makeWindowGlowTexture(aniso = 4): THREE.CanvasTexture {
  return makeCanvasTexture(
    128,
    128,
    (ctx, s) => {
      const g = ctx.createLinearGradient(0, 0, 0, s);
      g.addColorStop(0, '#ffe8a3');
      g.addColorStop(0.55, '#ffc65c');
      g.addColorStop(1, '#d97706');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, s, s);
      const rg = ctx.createRadialGradient(s / 2, s * 0.62, 6, s / 2, s * 0.62, s * 0.56);
      rg.addColorStop(0, 'rgba(255,251,230,0.88)');
      rg.addColorStop(1, 'rgba(255,180,50,0)');
      ctx.fillStyle = rg;
      ctx.fillRect(0, 0, s, s);
      ctx.fillStyle = 'rgba(92,42,14,0.28)';
      ctx.fillRect(0, 0, s * 0.17, s);
      ctx.fillRect(s * 0.83, 0, s * 0.17, s);
      ctx.fillStyle = 'rgba(50,24,10,0.2)';
      ctx.fillRect(s * 0.48, 0, s * 0.04, s);
      ctx.fillRect(0, s * 0.48, s, s * 0.04);
    },
    1,
    1,
    aniso,
  );
}
