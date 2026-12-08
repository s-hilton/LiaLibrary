import { Image, Pattern } from 'react-native-svg';

/**
 * Tileable, colour-neutral texture overlays (see scripts/make-textures.py). Laid over a
 * shaded surface they add real grain while the surface keeps its own colour.
 */
export const TEXTURES = {
  wood: { src: require('../../assets/textures/wood.png'), w: 256, h: 512 },
  leather: { src: require('../../assets/textures/leather.png'), w: 256, h: 256 },
  cloth: { src: require('../../assets/textures/cloth.png'), w: 128, h: 128 },
  paper: { src: require('../../assets/textures/paper.png'), w: 256, h: 256 },
  plaster: { src: require('../../assets/textures/plaster.png'), w: 512, h: 512 },
} as const;

export type TextureKind = keyof typeof TEXTURES;

/** An SVG <Pattern> tiling a texture; reference it with fill={`url(#${id})`}. */
export function TexturePattern({ id, kind, scale = 0.5, x = 0, y = 0 }: { id: string; kind: TextureKind; scale?: number; x?: number; y?: number }) {
  const t = TEXTURES[kind];
  const w = t.w * scale;
  const h = t.h * scale;
  return (
    <Pattern id={id} patternUnits="userSpaceOnUse" x={x} y={y} width={w} height={h}>
      <Image href={t.src} x={0} y={0} width={w} height={h} preserveAspectRatio="none" />
    </Pattern>
  );
}
