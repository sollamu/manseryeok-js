/**
 * 사주 계산 - 진태양시 시간 보정 테스트
 */

import { calculateSaju } from '../core/saju';

describe('calculateSaju 시간 보정', () => {
  test('서울(127°) 14:30 → 13:58', () => {
    const saju = calculateSaju(1990, 5, 15, 14, 30, { longitude: 127 });
    expect(saju.correctedTime).toEqual({ hour: 13, minute: 58 });
  });

  test('보정 폭이 60분을 넘어도 분이 0~59로 정규화된다 (경도 80°, 10:37 → 06:57)', () => {
    const saju = calculateSaju(1973, 5, 11, 10, 37, { longitude: 80 });
    expect(saju.correctedTime).toEqual({ hour: 6, minute: 57 });
    expect(saju.hourPillar).toBe('계묘');
  });

  test('시간이 앞으로 가는 보정도 정규화된다 (경도 180°, 10:37 → 13:37)', () => {
    const saju = calculateSaju(1973, 5, 11, 10, 37, { longitude: 180 });
    expect(saju.correctedTime).toEqual({ hour: 13, minute: 37 });
  });

  test('자정을 넘어 거꾸로 가면 23시대가 된다 (127°, 00:10 → 23:38)', () => {
    const saju = calculateSaju(1990, 5, 15, 0, 10, { longitude: 127 });
    expect(saju.correctedTime).toEqual({ hour: 23, minute: 38 });
    expect(saju.hourPillar?.charAt(1)).toBe('자');
  });

  test.each([300, 600, -181, NaN])('범위 밖 경도 %p 는 오류를 던진다', (lon) => {
    expect(() => calculateSaju(1973, 5, 11, 10, 37, { longitude: lon })).toThrow('경도');
  });
});
