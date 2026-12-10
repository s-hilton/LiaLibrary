// A framed photo for the podium room wall, holding a picture of your own (see lib/roomPhotos.ts).
// Until you choose one it shows a soft placeholder scene. Six frames: gilded, wooden, black with a
// mat, white with a mat, silver, and a gold oval.
import { useId } from 'react';
import Svg, { Circle, ClipPath, Defs, Ellipse, G, Image, LinearGradient, Path, Rect, Stop } from 'react-native-svg';

import { shade, type PhotoFrameId, type Wood } from '@/lib/design';
import { useRoomPhotoUrl } from '@/lib/roomPhotos';

export const PHOTO_SIZE = { w: 72, h: 90 };

/** A framed photo's box: taller than wide, or turned on its side. */
export const photoSize = (landscape?: boolean) => (landscape ? { w: PHOTO_SIZE.h, h: PHOTO_SIZE.w } : PHOTO_SIZE);

type Look = { band: number; mat: number; fill: string; light: string; dark: string; matColor?: string; oval?: boolean };

function look(frame: PhotoFrameId, wood: Wood): Look {
  switch (frame) {
    case 'gilded':
      return { band: 9, mat: 0, fill: '#d1a23e', light: '#f6dc8a', dark: '#8a6416' };
    case 'wood':
      return { band: 7, mat: 0, fill: wood.base, light: wood.light, dark: wood.dark };
    case 'black':
      return { band: 4, mat: 8, fill: '#1e1c1b', light: '#4a4644', dark: '#000000', matColor: '#f7f4ee' };
    case 'white':
      return { band: 5, mat: 7, fill: '#f4f1ea', light: '#ffffff', dark: '#c9c2b5', matColor: '#e9e4da' };
    case 'silver':
      return { band: 6, mat: 0, fill: '#b9bec4', light: '#eef1f4', dark: '#6e747a' };
    case 'oval':
      return { band: 8, mat: 0, fill: '#d1a23e', light: '#f6dc8a', dark: '#8a6416', oval: true };
  }
}

export function FramedPhoto({ frame = 'gilded', photo, landscape, wood, scale }: { frame?: PhotoFrameId; photo?: string; landscape?: boolean; wood: Wood; scale: number }) {
  const uid = useId().replace(/[^a-zA-Z0-9]/g, '');
  const id = (n: string) => `${n}${uid}`;
  const url = useRoomPhotoUrl(photo);
  const { w, h } = photoSize(landscape);
  const L = look(frame, wood);
  const inset = L.band + L.mat;
  const pic = { x: inset, y: inset, w: w - inset * 2, h: h - inset * 2 };
  const ring = (x: number, y: number, ww: number, hh: number) => (L.oval ? <Ellipse cx={x + ww / 2} cy={y + hh / 2} rx={ww / 2} ry={hh / 2} /> : <Rect x={x} y={y} width={ww} height={hh} />);

  return (
    <Svg width={w * scale} height={h * scale} viewBox={`0 0 ${w} ${h}`} style={{ position: 'absolute', left: 0, top: 0 }}>
      <Defs>
        <LinearGradient id={id('band')} x1="0" y1="0" x2="1" y2="1">
          <Stop offset="0" stopColor={L.light} />
          <Stop offset="0.45" stopColor={L.fill} />
          <Stop offset="1" stopColor={L.dark} />
        </LinearGradient>
        <LinearGradient id={id('blank')} x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor="#c9dcea" />
          <Stop offset="0.6" stopColor="#efe4d0" />
          <Stop offset="1" stopColor="#d9c7a8" />
        </LinearGradient>
        <ClipPath id={id('pic')}>{ring(pic.x, pic.y, pic.w, pic.h)}</ClipPath>
      </Defs>
      {/* a shadow on the wall, then the frame */}
      {L.oval ? (
        <>
          <Ellipse cx={w / 2 + 2} cy={h / 2 + 3} rx={w / 2 - 1} ry={h / 2 - 1} fill="#000" opacity={0.22} />
          <Ellipse cx={w / 2} cy={h / 2} rx={w / 2 - 1} ry={h / 2 - 1} fill={`url(#${id('band')})`} stroke={L.dark} strokeWidth={1} />
          <Ellipse cx={w / 2} cy={h / 2} rx={w / 2 - 4} ry={h / 2 - 4} fill="none" stroke={L.light} strokeWidth={1} opacity={0.8} />
        </>
      ) : (
        <>
          <Rect x={2} y={3} width={w - 2} height={h - 3} rx={1.5} fill="#000" opacity={0.22} />
          <Rect x={0.5} y={0.5} width={w - 2} height={h - 2} rx={1.5} fill={`url(#${id('band')})`} stroke={L.dark} strokeWidth={1} />
          {frame === 'gilded' && <Rect x={3} y={3} width={w - 7} height={h - 7} rx={1} fill="none" stroke={L.light} strokeWidth={1} opacity={0.8} />}
          {L.matColor && <Rect x={L.band} y={L.band} width={w - 1 - L.band * 2} height={h - 1 - L.band * 2} fill={L.matColor} />}
        </>
      )}
      {/* the picture, or a placeholder scene until one is chosen */}
      <G clipPath={`url(#${id('pic')})`}>
        {url ? (
          <Image href={{ uri: url }} x={pic.x} y={pic.y} width={pic.w} height={pic.h} preserveAspectRatio="xMidYMid slice" />
        ) : (
          <>
            <Rect x={pic.x} y={pic.y} width={pic.w} height={pic.h} fill={`url(#${id('blank')})`} />
            <Circle cx={pic.x + pic.w * 0.7} cy={pic.y + pic.h * 0.3} r={Math.min(pic.w, pic.h) * 0.1} fill="#f6d27a" />
            <Path d={`M${pic.x} ${pic.y + pic.h * 0.8} L${pic.x + pic.w * 0.35} ${pic.y + pic.h * 0.48} L${pic.x + pic.w * 0.6} ${pic.y + pic.h * 0.7} L${pic.x + pic.w * 0.78} ${pic.y + pic.h * 0.56} L${pic.x + pic.w} ${pic.y + pic.h * 0.78} V${pic.y + pic.h} H${pic.x} Z`} fill={shade('#8aa37a', -0.05)} />
          </>
        )}
      </G>
      {/* the inner edge of the frame casts a little shadow onto the picture */}
      <G fill="none" stroke="#000" strokeOpacity={0.3} strokeWidth={1.2}>
        {ring(pic.x, pic.y, pic.w, pic.h)}
      </G>
    </Svg>
  );
}
