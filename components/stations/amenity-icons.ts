import type { IconType } from 'react-icons';
import {
  IoAccessibilityOutline,
  IoCheckmarkCircleOutline,
  IoTimeOutline,
  IoUmbrellaOutline,
  IoVideocamOutline,
} from 'react-icons/io5';
import type { AmenityIcon } from '@/lib/stations/amenities';

const ICONS: ReadonlyMap<AmenityIcon, IconType> = new Map<AmenityIcon, IconType>([
  ['clock', IoTimeOutline],
  ['accessible', IoAccessibilityOutline],
  ['covered', IoUmbrellaOutline],
  ['cctv', IoVideocamOutline],
  ['generic', IoCheckmarkCircleOutline],
]);

export function amenityIconComponent(icon: AmenityIcon): IconType {
  return ICONS.get(icon) ?? IoCheckmarkCircleOutline;
}
