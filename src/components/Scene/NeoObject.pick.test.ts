import * as THREE from "three";
import { describe, expect, it } from "vitest";
import type { Neo } from "@/lib/neo/types";
import { FAR_DAY } from "@/lib/scene/space.fixtures";
import { neoHitClickHandler, neoHitProps, neoUnderPointer } from "@/components/Scene/NeoObject";

/**
 * Two NEOs whose tap areas overlap, as fx-far-3 and fx-far-4 do on a phone: a tap goes to the one
 * drawn nearest the finger, whichever the ray hits first. The hit sprites are built with the same
 * props the Scene gives them (`neoHitProps`), and the click through the Scene's handler.
 */
const SIZE = { width: 400, height: 400 };
const [a, b] = FAR_DAY;

function camera(): THREE.PerspectiveCamera {
  const c = new THREE.PerspectiveCamera(45, SIZE.width / SIZE.height, 0.1, 100);
  c.position.set(0, 0, 10);
  c.lookAt(0, 0, 0);
  c.updateMatrixWorld();
  return c;
}

function hitSprite(neo: Neo, x: number, y: number, z = 0): THREE.Sprite {
  const sprite = new THREE.Sprite();
  const props = neoHitProps(neo);
  sprite.name = props.name;
  sprite.userData = props.userData;
  sprite.position.set(x, y, z);
  sprite.updateMatrixWorld();
  return sprite;
}

/** The pointer (normalised device coordinates, as R3F gives it) over a sprite's drawn centre. */
function pointerOver(cam: THREE.Camera, sprite: THREE.Sprite): THREE.Vector2 {
  const ndc = sprite.getWorldPosition(new THREE.Vector3()).project(cam);
  return new THREE.Vector2(ndc.x, ndc.y);
}

function clickEvent(cam: THREE.Camera, hits: THREE.Object3D[], pointer: THREE.Vector2) {
  return {
    intersections: hits.map((object) => ({ object })),
    pointer,
    camera: cam,
    stopPropagation() {},
    nativeEvent: { pointerType: "touch" } as unknown as MouseEvent,
  } as unknown as Parameters<ReturnType<typeof neoHitClickHandler>>[0];
}

describe("neoUnderPointer: of overlapping NEO tap areas, the NEO drawn nearest the pointer", () => {
  // `upper` is nearer the camera, so the ray lists it first.
  const cam = camera();
  const upper = hitSprite(a, 0, 0.05, 1);
  const lower = hitSprite(b, 0, -0.05, 0);

  it("a tap over the lower NEO picks it, though the ray hits the upper one first", () => {
    const event = clickEvent(cam, [upper, lower], pointerOver(cam, lower));
    expect(neoUnderPointer(event, SIZE)?.id).toBe(b.id);
  });

  it("a tap over the upper NEO picks it, though the ray lists the lower one first", () => {
    const event = clickEvent(cam, [lower, upper], pointerOver(cam, upper));
    expect(neoUnderPointer(event, SIZE)?.id).toBe(a.id);
  });

  it("skips hit objects that carry no NEO, even one right under the pointer", () => {
    const other = new THREE.Sprite();
    other.name = "earth";
    other.position.set(0, 0.3, 0);
    other.updateMatrixWorld();
    const event = clickEvent(cam, [other, upper], pointerOver(cam, other));
    expect(neoUnderPointer(event, SIZE)?.id).toBe(a.id);
  });
});

describe("neoHitProps: the hit sprite carries its NEO", () => {
  it("names the sprite after the NEO and keeps the NEO in userData", () => {
    const props = neoHitProps(a);
    expect(props.name).toBe(`neo-hit-${a.id}`);
    expect(props.userData.neo).toBe(a);
  });
});

describe("neoHitClickHandler: the Scene's click on a hit sprite", () => {
  it("selects the NEO drawn under the pointer, not the sprite the click landed on", () => {
    const cam = camera();
    const upper = hitSprite(a, 0, 0.05, 1);
    const lower = hitSprite(b, 0, -0.05, 0);
    const selected: string[] = [];
    // The click lands on `upper` (a's handler), with the pointer over `lower`.
    neoHitClickHandler(a, (neo) => selected.push(neo.id), SIZE)(
      clickEvent(cam, [upper, lower], pointerOver(cam, lower)),
    );
    expect(selected).toEqual([b.id]);
  });
});
