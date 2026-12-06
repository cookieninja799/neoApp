import * as THREE from "three";

// Round marker and ring textures, drawn once on a canvas. White, so a sprite
// material's color tints them. Client only (the Scene loads with ssr: false).

const SIZE = 128;

let disc: THREE.CanvasTexture | null = null;
let ring: THREE.CanvasTexture | null = null;

function makeTexture(draw: (ctx: CanvasRenderingContext2D) => void) {
  const canvas = document.createElement("canvas");
  canvas.width = SIZE;
  canvas.height = SIZE;
  const ctx = canvas.getContext("2d");
  if (ctx) {
    draw(ctx);
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.generateMipmaps = true;
  texture.minFilter = THREE.LinearMipmapLinearFilter;
  return texture;
}

/** A filled white disc that fills the texture. */
export function getDiscTexture(): THREE.CanvasTexture {
  if (!disc) {
    disc = makeTexture((ctx) => {
      ctx.fillStyle = "#fff";
      ctx.beginPath();
      ctx.arc(SIZE / 2, SIZE / 2, SIZE / 2 - 2, 0, Math.PI * 2);
      ctx.fill();
    });
  }
  return disc;
}

/** A thin white ring that fills the texture (about 1/16 of its width thick). */
export function getRingTexture(): THREE.CanvasTexture {
  if (!ring) {
    ring = makeTexture((ctx) => {
      ctx.strokeStyle = "#fff";
      ctx.lineWidth = SIZE / 12;
      ctx.beginPath();
      ctx.arc(SIZE / 2, SIZE / 2, SIZE / 2 - SIZE / 12, 0, Math.PI * 2);
      ctx.stroke();
    });
  }
  return ring;
}
