import { describe, expect, it } from 'vitest';
import { getInsoleForSize, recommendSize } from '../shared/sizeChart.js';

describe('Woopy Papi size recommendation', () => {
  it('adds seasonal orthopedic allowance and picks the right EU size', () => {
    const summer = recommendSize(14.5, 'summer');
    expect(summer.allowanceCm).toBe(0.6);
    expect(summer.targetInsoleCm).toBe(15.1);
    expect(summer.euSize).toBe(24);
    expect(summer.insoleCm).toBe(15.5);
    expect(summer.outOfRange).toBeNull();

    const winter = recommendSize(14.5, 'winter');
    expect(winter.allowanceCm).toBe(1.0);
    expect(winter.targetInsoleCm).toBe(15.5);
    expect(winter.euSize).toBe(24);
    expect(winter.outOfRange).toBeNull();

    const demi = recommendSize(15.0, 'demi');
    expect(demi.targetInsoleCm).toBe(15.8);
    expect(demi.euSize).toBe(25);
  });

  it('flags out-of-range measurements cleanly and supports sizes up to 39 EU', () => {
    const tooSmall = recommendSize(9.5, 'summer');
    expect(tooSmall.outOfRange).toBe('too_small');
    expect(tooSmall.euSize).toBe(18);

    const teen39 = recommendSize(24.5, 'summer');
    expect(teen39.outOfRange).toBeNull();
    expect(teen39.euSize).toBe(39);
    expect(teen39.insoleCm).toBe(25.3);

    const tooLarge = recommendSize(25.5, 'winter');
    expect(tooLarge.outOfRange).toBe('too_large');
    expect(tooLarge.euSize).toBe(39);
  });

  it('returns exact insole length for standard EU sizes up to 39', () => {
    expect(getInsoleForSize(21)).toBe(13.5);
    expect(getInsoleForSize(28)).toBe(18.2);
    expect(getInsoleForSize(37)).toBe(24.0);
    expect(getInsoleForSize(38)).toBe(24.7);
    expect(getInsoleForSize(39)).toBe(25.3);
  });
});
