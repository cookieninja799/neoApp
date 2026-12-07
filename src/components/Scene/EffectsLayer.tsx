"use client";

import { useEffect, useMemo } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import { EffectComposer } from "three/examples/jsm/postprocessing/EffectComposer.js";
import { RenderPass } from "three/examples/jsm/postprocessing/RenderPass.js";
import { UnrealBloomPass } from "three/examples/jsm/postprocessing/UnrealBloomPass.js";
import { OutputPass } from "three/examples/jsm/postprocessing/OutputPass.js";
import { compensateForAces } from "@/lib/scene/toneCompensation";
import { useSceneTier } from "@/lib/scene/useSceneTier";
import { BLOOM_RADIUS, BLOOM_STRENGTH, BLOOM_THRESHOLD } from "./artConstants";

/**
 * The effects layer: a soft glow on bright things (the lit Earth edge), on
 * desktop only. Never on the phone tier and never under reduced motion's still
 * tier. The threshold sits above the gold halo, so the hazardous halo stays a
 * ring. Draws nothing and renders nothing extra when off.
 */
export function EffectsLayer() {
  const { phone, reducedMotion } = useSceneTier();
  if (phone || reducedMotion) return null;
  return <Bloom />;
}

function Bloom() {
  const gl = useThree((state) => state.gl);
  const scene = useThree((state) => state.scene);
  const camera = useThree((state) => state.camera);
  const size = useThree((state) => state.size);
  const dpr = useThree((state) => state.viewport.dpr);

  const composer = useMemo(() => {
    const target = new THREE.WebGLRenderTarget(1, 1, {
      type: THREE.HalfFloatType,
      samples: 4,
    });
    const next = new EffectComposer(gl, target);
    next.addPass(new RenderPass(scene, camera));
    next.addPass(
      new UnrealBloomPass(
        new THREE.Vector2(1, 1),
        BLOOM_STRENGTH,
        BLOOM_RADIUS,
        BLOOM_THRESHOLD
      )
    );
    next.addPass(new OutputPass());
    return next;
  }, [gl, scene, camera]);

  useEffect(() => {
    composer.setPixelRatio(dpr);
    composer.setSize(size.width, size.height);
  }, [composer, dpr, size.height, size.width]);

  useEffect(() => {
    return () => {
      composer.dispose();
    };
  }, [composer]);

  // The output pass tone-maps the clear color too, which the plain render never
  // does. Draw a background the curve maps back to the sky's own color.
  const compensated = useMemo(() => new THREE.Color(), []);

  // A positive priority takes over the frame's render from the default one.
  useFrame((state, delta) => {
    const target = state.scene;
    const background = target.background;
    if (background instanceof THREE.Color) {
      const [r, g, b] = compensateForAces([
        background.r,
        background.g,
        background.b,
      ]);
      compensated.setRGB(r, g, b, THREE.LinearSRGBColorSpace);
      target.background = compensated;
    }
    composer.render(delta);
    target.background = background;
  }, 1);

  return null;
}
