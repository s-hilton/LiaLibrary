// A nazar (evil eye) charm: rings of deep cobalt, white and sky blue around a dark pupil,
// with a glint of glass, drawn so it stays crisp at any size.
import { useId } from 'react';
import Svg, { Circle, Defs, Ellipse, RadialGradient, Stop } from 'react-native-svg';

export function EvilEye({ size = 24 }: { size?: number }) {
  const uid = useId().replace(/[^a-zA-Z0-9]/g, '');
  const id = (n: string) => `${n}${uid}`;
  return (
    <Svg width={size} height={size} viewBox="0 0 48 48">
      <Defs>
        <RadialGradient id={id('glass')} cx="40%" cy="35%" r="70%">
          <Stop offset="0" stopColor="#3f6fd8" />
          <Stop offset="0.7" stopColor="#1c3f9e" />
          <Stop offset="1" stopColor="#0f2566" />
        </RadialGradient>
        <RadialGradient id={id('iris')} cx="45%" cy="40%" r="65%">
          <Stop offset="0" stopColor="#c9ecff" />
          <Stop offset="1" stopColor="#5fb6ea" />
        </RadialGradient>
      </Defs>
      {/* the bead's rim and its cobalt glass */}
      <Circle cx={24} cy={24} r={23} fill="#0b1b4d" />
      <Circle cx={24} cy={24} r={21.5} fill={`url(#${id('glass')})`} />
      {/* white, then sky blue, then the pupil */}
      <Circle cx={24} cy={24} r={14} fill="#f7f9ff" />
      <Circle cx={24} cy={24} r={10} fill={`url(#${id('iris')})`} />
      <Circle cx={24} cy={24} r={5.4} fill="#0c1430" />
      {/* light caught in the glass */}
      <Ellipse cx={16} cy={12} rx={5} ry={2.6} fill="#fff" opacity={0.45} transform="rotate(-35 16 12)" />
      <Circle cx={22} cy={22} r={1.6} fill="#fff" opacity={0.85} />
    </Svg>
  );
}
