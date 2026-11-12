import type { IconType } from 'react-icons';
import {
  IoDiamondOutline,
  IoFishOutline,
  IoFlameOutline,
  IoFlowerOutline,
  IoHeartOutline,
  IoLeafOutline,
  IoPawOutline,
  IoPlanetOutline,
  IoRocketOutline,
  IoStarOutline,
} from 'react-icons/io5';
import type { AvatarIconKey, AvatarPreset } from '@/lib/avatar/presets';

/** The drawn icon for each avatar name; the same Ionicons the phone app uses. */
const ICONS: Readonly<Record<AvatarIconKey, IconType>> = {
  rocket: IoRocketOutline,
  leaf: IoLeafOutline,
  planet: IoPlanetOutline,
  flame: IoFlameOutline,
  diamond: IoDiamondOutline,
  star: IoStarOutline,
  heart: IoHeartOutline,
  fish: IoFishOutline,
  paw: IoPawOutline,
  flower: IoFlowerOutline,
};

interface AvatarIconProps {
  readonly preset: AvatarPreset;
  /** Width and height of the round picture, in pixels. */
  readonly size: number;
  /** Size of the icon inside it, in pixels. */
  readonly iconSize: number;
}

/** A round coloured picture with an icon in it. It carries no information, so screen readers skip it. */
export function AvatarIcon({ preset, size, iconSize }: AvatarIconProps) {
  const Icon = ICONS[preset.key];
  return (
    <div
      data-testid="avatar"
      aria-hidden="true"
      style={{ width: size, height: size, borderRadius: size / 2, background: preset.bg, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}
    >
      <Icon size={iconSize} color={preset.color} />
    </div>
  );
}
