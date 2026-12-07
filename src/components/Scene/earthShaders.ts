// Drawn, not data: the Earth's and the sky's shaders (ticket 08).
//
// The logarithmic depth buffer is on (ticket 04), so every shader here includes
// three's four log-depth chunks. Without them a custom material writes plain
// depth and z-fights or hides behind objects.

/** Direction of the key light, toward the light (matches SceneCanvas's key light). */
export const SUN_DIRECTION: readonly [number, number, number] = [16, 12, 26];

export const EARTH_VERTEX = /* glsl */ `
  #include <common>
  #include <logdepthbuf_pars_vertex>

  varying vec2 vUv;
  varying vec3 vNormalWorld;
  varying vec3 vPositionWorld;

  void main() {
    vUv = uv;
    vec4 worldPos = modelMatrix * vec4(position, 1.0);
    vPositionWorld = worldPos.xyz;
    vNormalWorld = normalize(mat3(modelMatrix) * normal);
    gl_Position = projectionMatrix * viewMatrix * worldPos;
    #include <logdepthbuf_vertex>
  }
`;

export const EARTH_FRAGMENT = /* glsl */ `
  #include <common>
  #include <logdepthbuf_pars_fragment>

  uniform sampler2D uDayMap;
  uniform vec3 uSunDir;
  uniform vec3 uRimColor;

  varying vec2 vUv;
  varying vec3 vNormalWorld;
  varying vec3 vPositionWorld;

  void main() {
    #include <logdepthbuf_fragment>

    vec3 N = normalize(vNormalWorld);
    vec3 L = normalize(uSunDir);
    vec3 V = normalize(cameraPosition - vPositionWorld);

    vec3 tex = texture2D(uDayMap, vUv).rgb;
    float ndotl = dot(N, L);

    // Soft terminator: lit side fades into the dark side over a band.
    float day = smoothstep(-0.2, 0.3, ndotl);
    float diffuse = max(ndotl, 0.0);

    // Ocean glint on the lit side (oceans read bluer than land).
    float ocean = smoothstep(0.05, 0.22, tex.b - tex.r);
    vec3 H = normalize(L + V);
    float glint = pow(max(dot(N, H), 0.0), 40.0) * ocean * day * 0.4;

    // A faint warm band right along the terminator.
    float twilight = exp(-pow((ndotl + 0.04) * 5.0, 2.0));
    vec3 twilightTint = vec3(0.5, 0.36, 0.3) * twilight * 0.05;

    vec3 dayColor = tex * (0.35 + 1.55 * pow(diffuse, 0.8)) + vec3(0.88, 0.94, 1.0) * glint
      + ocean * vec3(0.02, 0.07, 0.15) * diffuse;
    // Soft cap: the lit surface (snow caps included) stays under the bloom's
    // threshold, so only the limb light glows.
    dayColor = vec3(0.9) * (1.0 - exp(-dayColor * 1.6));
    // The dark side stays readable: a deep blue, never black.
    vec3 nightColor = tex * vec3(0.07, 0.11, 0.2) + vec3(0.012, 0.025, 0.06);

    // Thin rim light on the limb, brighter toward the key light.
    float fresnel = pow(1.0 - max(dot(N, V), 0.0), 3.2);
    vec3 limb = uRimColor * fresnel * (0.1 + 0.9 * day);

    gl_FragColor = vec4(mix(nightColor, dayColor, day) + twilightTint + limb, 1.0);

    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`;

export const ATMOSPHERE_VERTEX = /* glsl */ `
  #include <common>
  #include <logdepthbuf_pars_vertex>

  varying vec3 vNormalWorld;
  varying vec3 vPositionWorld;

  void main() {
    vec4 worldPos = modelMatrix * vec4(position, 1.0);
    vPositionWorld = worldPos.xyz;
    vNormalWorld = normalize(mat3(modelMatrix) * normal);
    gl_Position = projectionMatrix * viewMatrix * worldPos;
    #include <logdepthbuf_vertex>
  }
`;

export const ATMOSPHERE_FRAGMENT = /* glsl */ `
  #include <common>
  #include <logdepthbuf_pars_fragment>

  uniform vec3 uSunDir;
  uniform vec3 uRimColor;

  varying vec3 vNormalWorld;
  varying vec3 vPositionWorld;

  void main() {
    #include <logdepthbuf_fragment>

    vec3 N = normalize(vNormalWorld);
    vec3 V = normalize(cameraPosition - vPositionWorld);
    vec3 L = normalize(uSunDir);

    // Back faces of a slightly larger sphere: strongest at the limb.
    // The shell's own edge (d = 0) is zero and the glow grows toward the Earth's
    // limb (d about 0.3 for a 5 percent shell), so there is no hard outer edge.
    float d = abs(dot(N, V));
    float rim = pow(smoothstep(0.0, 0.3, d), 1.6);
    float sunSide = smoothstep(-0.35, 0.55, dot(N, L));
    float intensity = rim * (0.2 + 0.9 * sunSide);

    vec3 glow = mix(uRimColor * 0.7, mix(uRimColor, vec3(1.0), 0.35), sunSide);
    gl_FragColor = vec4(glow, intensity * 0.85);

    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`;

export const STARS_VERTEX = /* glsl */ `
  #include <common>
  #include <logdepthbuf_pars_vertex>

  attribute vec3 aColor;
  attribute float aSize;
  uniform float uPixelRatio;
  varying vec3 vColor;

  void main() {
    vColor = aColor;
    gl_PointSize = aSize * uPixelRatio;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    #include <logdepthbuf_vertex>
  }
`;

export const STARS_FRAGMENT = /* glsl */ `
  #include <common>
  #include <logdepthbuf_pars_fragment>

  varying vec3 vColor;

  void main() {
    #include <logdepthbuf_fragment>

    // Round, soft-edged point.
    float d = length(gl_PointCoord - vec2(0.5));
    float a = smoothstep(0.5, 0.15, d);
    gl_FragColor = vec4(vColor, a);

    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`;
