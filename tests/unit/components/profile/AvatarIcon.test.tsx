import { render } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { AvatarIcon } from '@/components/profile/AvatarIcon';
import { AVATAR_PRESETS } from '@/lib/avatar/presets';

function sameColour(actual: string, expected: string): boolean {
  const probe = document.createElement('div');
  probe.style.background = expected;
  return actual === probe.style.background;
}

describe('AvatarIcon', () => {
  it('draws an icon for every one of the ten avatars, and no two look the same', () => {
    const drawings = AVATAR_PRESETS.map((preset) => {
      const { container, unmount } = render(<AvatarIcon preset={preset} size={58} iconSize={26} />);
      const svg = container.querySelector('svg');
      expect(svg).not.toBeNull();
      const html = svg?.outerHTML ?? '';
      unmount();
      return html;
    });
    expect(new Set(drawings).size).toBe(AVATAR_PRESETS.length);
  });

  it('uses the background colour of the avatar and the size it is given', () => {
    const preset = AVATAR_PRESETS[3];
    if (preset === undefined) throw new Error('missing preset');
    const { getByTestId } = render(<AvatarIcon preset={preset} size={58} iconSize={26} />);
    const circle = getByTestId('avatar');
    expect(sameColour(circle.style.background, preset.bg)).toBe(true);
    expect(circle.style.width).toBe('58px');
    expect(circle.style.height).toBe('58px');
  });

  it('draws the icon in the colour of the avatar and at the size it is given', () => {
    const preset = AVATAR_PRESETS[1];
    if (preset === undefined) throw new Error('missing preset');
    const { container } = render(<AvatarIcon preset={preset} size={44} iconSize={22} />);
    const svg = container.querySelector('svg');
    expect(svg?.getAttribute('width')).toBe('22');
    expect(svg?.getAttribute('height')).toBe('22');
    const probe = document.createElement('div');
    probe.style.color = preset.color;
    expect(svg?.style.color).toBe(probe.style.color);
  });

  it('hides the picture from screen readers, because it carries no information', () => {
    const preset = AVATAR_PRESETS[0];
    if (preset === undefined) throw new Error('missing preset');
    const { getByTestId } = render(<AvatarIcon preset={preset} size={58} iconSize={26} />);
    expect(getByTestId('avatar').getAttribute('aria-hidden')).toBe('true');
  });
});
