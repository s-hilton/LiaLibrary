import Svg, { Path } from 'react-native-svg';

/** The Lore mark: a dagger silhouette, point down. Same shape as the app icon. */
export const LOGO_PATH =
  'M50 4.5a5.5 5.5 0 1 1 0 11a5.5 5.5 0 1 1 0-11Z M46 15H54L53 24L54.5 33H45.5L47 24Z M24 34.5Q34 31 46 32.5H54Q66 31 76 34.5Q66 39 54 38.5H46Q34 39 24 34.5Z M43 38H57L56 70L50 95L44 70Z';

export function Logo({ size = 48, color }: { size?: number; color: string }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 100 100" accessibilityLabel="Lore">
      <Path d={LOGO_PATH} fill={color} />
    </Svg>
  );
}
