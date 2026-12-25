/**
 * Surface finishes. Watch movements are decorated by abrading the metal in
 * patterns, and what you see is mostly how each groove stretches a highlight.
 * So the patterns are evaluated in the shader as groove directions feeding
 * three's anisotropic lighting, which stays sharp at any zoom, rather than
 * painted into textures.
 */

import {
  AdditiveBlending,
  Color,
  MeshPhysicalMaterial,
  ShaderChunk,
  Vector3,
  type IUniform,
  type MeshPhysicalMaterialParameters,
  type Texture,
} from 'three';

/** How a flat face is abraded. `polish` leaves it alone. */
export type Finish =
  'polish' | 'circular' | 'sunburst' | 'straight' | 'geneva' | 'perlage';

const FINISH_ID: Record<Finish, number> = {
  polish: 0,
  circular: 1,
  sunburst: 2,
  straight: 3,
  geneva: 4,
  perlage: 5,
};

interface MetalOptions extends MeshPhysicalMaterialParameters {
  finish?: Finish;

  /** Direction of straight graining or stripes, in radians. */
  angle?: number;

  /** Relief map: red is engraved depth, green is gilt fill. */
  engraving?: Texture;

  /** Width in mm the relief map covers, centred on the origin. */
  engravingSpan?: number;
}

const VERTEX_HEAD = /* glsl */ `
varying vec3 vPart;
varying vec3 vPartNormal;
varying vec3 vAxisX;
varying vec3 vAxisY;
`;

const VERTEX_BODY = /* glsl */ `
vPart = position;
vPartNormal = normal;
vAxisX = normalize( normalMatrix * vec3( 1.0, 0.0, 0.0 ) );
vAxisY = normalize( normalMatrix * vec3( 0.0, 1.0, 0.0 ) );
`;

const FRAGMENT_HEAD = /* glsl */ `
varying vec3 vPart;
varying vec3 vPartNormal;
varying vec3 vAxisX;
varying vec3 vAxisY;
uniform float uAngle;
float gOcclusion = 1.0;

#ifdef ENGRAVED
uniform sampler2D uEngraving;
uniform float uEngravingSpan;
#endif

float grainHash( float n ) { return fract( sin( n * 91.345 ) * 47453.5453 ); }

// One-dimensional noise that fades out before it can alias.
float grain( float coord, float frequency ) {
  float x = coord * frequency;
  float fade = 1.0 - smoothstep( 0.35, 1.1, fwidth( x ) );
  if ( fade <= 0.0 ) return 0.0;
  float cell = floor( x );
  float t = fract( x );
  t = t * t * ( 3.0 - 2.0 * t );
  return ( mix( grainHash( cell ), grainHash( cell + 1.0 ), t ) - 0.5 ) * fade;
}
`;

/** Runs before lighting: tilts the normal and picks the stretch direction. */
const FRAGMENT_NORMAL = /* glsl */ `
vec2 stretch = vec2( 1.0, 0.0 );
float stretchAmount = 0.0;
{
  float face = smoothstep( 0.85, 0.97, abs( vPartNormal.z ) );
  vec2 p = vPart.xy;
  vec2 tilt = vec2( 0.0 );
  float amount = 0.0;
  vec2 lay = vec2( cos( uAngle ), sin( uAngle ) );
  vec2 across = vec2( -lay.y, lay.x );

  #if FINISH == 1
    float r = max( length( p ), 1e-3 );
    stretch = p / r;
    amount = 0.72;
    tilt = stretch * ( grain( r, 38.0 ) * 0.10 + grain( r, 9.0 ) * 0.05 );
  #elif FINISH == 2
    float r = max( length( p ), 1e-3 );
    stretch = vec2( -p.y, p.x ) / r;
    amount = 0.74;
    float a = atan( p.y, p.x );
    tilt = stretch * ( grain( a, 220.0 ) * 0.12 + grain( a, 60.0 ) * 0.05 );
  #elif FINISH == 3
    stretch = across;
    amount = 0.7;
    float c = dot( p, across );
    tilt = across * ( grain( c, 34.0 ) * 0.12 + grain( c, 9.0 ) * 0.05 );
  #elif FINISH == 4
    const float WIDTH = 2.3;
    float c = dot( p, across ) / WIDTH;
    float s = fract( c ) - 0.5;
    float l = dot( p, lay );
    // Each stripe is a shallow scallop scored by a turning abrasive wheel.
    float arc = l + sqrt( max( 0.0, 1.0 - s * s ) ) * 1.6;
    float seam = 1.0 - smoothstep( 0.0, max( 0.03, fwidth( c ) * 1.5 ), 0.5 - abs( s ) );
    tilt = across * s * 0.13 * ( 1.0 - seam );
    tilt += lay * grain( arc, 26.0 ) * 0.05;
    stretch = normalize( lay + across * s * 0.9 );
    amount = 0.62;
  #elif FINISH == 5
    const float PITCH = 1.3;
    const float RADIUS = 0.86;
    float row = floor( p.y / ( PITCH * 0.82 ) );
    vec2 v = vec2( 0.0 );
    // Spots overlap like scales. Later rows were struck last, so sit on top.
    for ( int j = 1; j >= -1; j -- ) {
      float rowJ = row + float( j );
      float shift = mod( rowJ, 2.0 ) * 0.5;
      float col = floor( p.x / PITCH - shift );
      bool found = false;
      for ( int i = 1; i >= -1; i -- ) {
        vec2 centre = vec2( ( col + float( i ) + 0.5 + shift ) * PITCH, ( rowJ + 0.5 ) * PITCH * 0.82 );
        vec2 d = p - centre;
        if ( dot( d, d ) < RADIUS * RADIUS ) { v = d; found = true; break; }
      }
      if ( found ) break;
    }
    float r = max( length( v ), 1e-3 );
    stretch = v / r;
    amount = 0.52;
    tilt = v * 0.05 + stretch * grain( r, 24.0 ) * 0.09;
    // Too small to resolve, spots average out to a plain matte face.
    float resolved = 1.0 - smoothstep( 0.14, 0.42, length( fwidth( p ) ) / PITCH );
    tilt *= resolved;
    amount *= resolved;
    roughnessFactor = mix( 0.46, roughnessFactor, resolved );
  #endif

  tilt *= face;
  stretchAmount = amount * face;

  #ifdef ENGRAVED
    vec2 e = vPart.xy / uEngravingSpan + 0.5;
    vec2 texel = 1.0 / vec2( textureSize( uEngraving, 0 ) );
    vec4 cut = texture2D( uEngraving, e );
    float dx = texture2D( uEngraving, e + vec2( texel.x, 0.0 ) ).r - texture2D( uEngraving, e - vec2( texel.x, 0.0 ) ).r;
    float dy = texture2D( uEngraving, e + vec2( 0.0, texel.y ) ).r - texture2D( uEngraving, e - vec2( 0.0, texel.y ) ).r;
    float top = face * step( 0.0, vPartNormal.z );
    tilt -= vec2( dx, dy ) * 1.2 * top;
    float gilt = cut.g * top;
    diffuseColor.rgb = mix( diffuseColor.rgb, vec3( 0.83, 0.52, 0.16 ), gilt );
    diffuseColor.rgb *= 1.0 - 0.45 * cut.r * top * ( 1.0 - cut.g );
    roughnessFactor = mix( roughnessFactor, 0.42, max( gilt, cut.r * top * 0.6 ) );
    stretchAmount *= 1.0 - max( gilt, cut.r * top );
  #endif

  normal = normalize( normal + vAxisX * tilt.x + vAxisY * tilt.y );
}
`;

const FRAGMENT_STRETCH = /* glsl */ `
#ifdef USE_ANISOTROPY
  {
    vec3 along = vAxisX * stretch.x + vAxisY * stretch.y;
    along = normalize( along - normal * dot( along, normal ) );
    material.anisotropy = stretchAmount;
    material.alphaT = mix( pow2( material.roughness ), 1.0, pow2( stretchAmount ) );
    material.anisotropyT = along;
    material.anisotropyB = cross( normal, along );
  }
#endif
`;

/**
 * Remember the key light's shadow so the surroundings can be dimmed by it
 * too. Metal is lit almost entirely by reflections, so a shadow that only
 * blocked the lamp would barely show.
 */
const LIGHTS_BEGIN = ShaderChunk.lights_fragment_begin.replace(
  'directLight.color *= ( directLight.visible && receiveShadow ) ? getShadow( directionalShadowMap[ i ], directionalLightShadow.shadowMapSize, directionalLightShadow.shadowIntensity, directionalLightShadow.shadowBias, directionalLightShadow.shadowRadius, vDirectionalShadowCoord[ i ] ) : 1.0;',
  `gOcclusion = receiveShadow ? getShadow( directionalShadowMap[ i ], directionalLightShadow.shadowMapSize, directionalLightShadow.shadowIntensity, directionalLightShadow.shadowBias, directionalLightShadow.shadowRadius, vDirectionalShadowCoord[ i ] ) : 1.0;
   directLight.color *= gOcclusion;`,
);

const LIGHTS_END = /* glsl */ `
#include <lights_fragment_end>
{
  float open = mix( 0.42, 1.0, gOcclusion );
  reflectedLight.indirectDiffuse *= open;
  reflectedLight.indirectSpecular *= open;
}
`;

const finished = ({
  finish = 'polish',
  angle = 0,
  engraving,
  engravingSpan = 44,
  ...params
}: MetalOptions): MeshPhysicalMaterial => {
  const material = new MeshPhysicalMaterial({
    anisotropy: finish === 'polish' ? 0 : 0.7,
    envMapIntensity: 1,
    ...params,
  });
  const uniforms: Record<string, IUniform> = {
    uAngle: { value: angle },
    uEngraving: { value: engraving },
    uEngravingSpan: { value: engravingSpan },
  };
  const defines = [
    `#define FINISH ${FINISH_ID[finish]}`,
    engraving ? '#define ENGRAVED' : '',
  ].join('\n');

  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms);
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', `#include <common>\n${VERTEX_HEAD}`)
      .replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>\n${VERTEX_BODY}`,
      );
    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        `${defines}\n#include <common>\n${FRAGMENT_HEAD}`,
      )
      .replace(
        '#include <normal_fragment_maps>',
        `#include <normal_fragment_maps>\n${FRAGMENT_NORMAL}`,
      )
      .replace(
        '#include <lights_physical_fragment>',
        `#include <lights_physical_fragment>\n${FRAGMENT_STRETCH}`,
      )
      .replace('#include <lights_fragment_begin>', LIGHTS_BEGIN)
      .replace('#include <lights_fragment_end>', LIGHTS_END);
  };
  material.customProgramCacheKey = () =>
    `pocket-watch:${finish}:${engraving ? 'engraved' : 'plain'}`;
  return material;
};

const metal = (color: Color, roughness: number, options: MetalOptions = {}) =>
  finished({ color, metalness: 1, roughness, ...options });

/** Metals, as linear reflectance. */
const NICKEL = new Color().setRGB(0.76, 0.73, 0.68);
const FROSTED = new Color().setRGB(0.6, 0.56, 0.5);
const STEEL = new Color().setRGB(0.68, 0.69, 0.71);
const BRASS = new Color().setRGB(0.9, 0.62, 0.27);
const GOLD = new Color().setRGB(1.0, 0.66, 0.31);
const BLUED = new Color().setRGB(0.035, 0.1, 0.5);

export type Materials = ReturnType<typeof createMaterials>;

/** Every material in the watch. Pass the shared relief map for the bridges. */
export const createMaterials = (engraving: Texture, dial: Texture) => ({
  nickelGeneva: metal(NICKEL, 0.27, {
    finish: 'geneva',
    angle: 1.05,
    engraving,
  }),
  nickelStraight: metal(FROSTED, 0.36, {
    finish: 'straight',
    angle: 0.71,
    engraving,
  }),
  nickelPerlage: metal(NICKEL, 0.3, { finish: 'perlage' }),
  nickelPolish: metal(NICKEL, 0.11),
  steelPolish: metal(STEEL, 0.09),
  steelCircular: metal(STEEL, 0.25, { finish: 'circular' }),
  steelSunburst: metal(STEEL, 0.24, { finish: 'sunburst' }),
  steelStraight: metal(STEEL, 0.25, { finish: 'straight' }),
  brassCircular: metal(BRASS, 0.27, { finish: 'circular' }),
  brassSunburst: metal(BRASS, 0.27, { finish: 'sunburst' }),
  brassPolish: metal(BRASS, 0.16),
  goldPolish: metal(GOLD, 0.07),
  goldSatin: metal(GOLD, 0.26),
  bluedPolish: metal(BLUED, 0.14),
  bluedCircular: metal(BLUED, 0.24, { finish: 'circular' }),
  spring: metal(new Color().setRGB(0.09, 0.17, 0.52), 0.24),
  mainspring: metal(new Color().setRGB(0.42, 0.45, 0.52), 0.24),
  ruby: finished({
    color: new Color().setRGB(0.5, 0.006, 0.045),
    emissive: new Color().setRGB(0.055, 0.0, 0.006),
    roughness: 0.06,
    ior: 1.77,
    clearcoat: 1,
    clearcoatRoughness: 0.03,
  }),
  enamel: finished({
    map: dial,
    roughness: 0.32,
    clearcoat: 1,
    clearcoatRoughness: 0.04,
  }),
  enamelEdge: finished({ color: 0xe9e4d6, roughness: 0.3, clearcoat: 1 }),

  // Only the reflection is drawn, added over whatever is behind the glass.
  crystal: new MeshPhysicalMaterial({
    color: 0x000000,
    roughness: 0.02,
    ior: 1.5,
    transparent: true,
    blending: AdditiveBlending,
    depthWrite: false,
    envMapIntensity: 0.55,
  }),
});

/** A brighter twin of a material, for the part under the pointer. */
export const highlighted = (
  material: MeshPhysicalMaterial,
): MeshPhysicalMaterial => {
  const twin = material.clone();

  // `clone` drops shader hooks, which carry the finish.
  twin.onBeforeCompile = (shader, renderer) =>
    material.onBeforeCompile(shader, renderer);
  twin.customProgramCacheKey = () => material.customProgramCacheKey();
  const { r, g, b } = material.color;
  const lift = new Vector3(r, g, b).multiplyScalar(0.13);
  twin.emissive.setRGB(
    material.emissive.r + lift.x + 0.02,
    material.emissive.g + lift.y + 0.02,
    material.emissive.b + lift.z + 0.02,
  );
  return twin;
};
