import { describe, expect, it } from 'vitest';
import { isTechnicianAvailable } from './scheduling';

interface Slot {
  start: Date;
  end: Date;
}

function check(
  timezone: string,
  start: number,
  end: number,
  fromUtc: string,
  toUtc: string,
  bookedSlots: Slot[] = []
): boolean {
  const schedule = { techId: 't', timezone, workingHours: { start, end }, bookedSlots };
  return isTechnicianAvailable(schedule, new Date(fromUtc), new Date(toUtc));
}

const NY = 'America/New_York';

describe('day shift 8-17, America/New_York (UTC-5)', () => {
  it('accepts 09:00-12:00', () => {
    expect(check(NY, 8, 17, '2026-12-28T14:00Z', '2026-12-28T17:00Z')).toBe(true);
  });
  it('rejects 23:00-01:00 across midnight', () => {
    expect(check(NY, 8, 17, '2026-12-29T04:00Z', '2026-12-29T06:00Z')).toBe(false);
  });
  it('rejects 06:00 -> 02:00 next day', () => {
    expect(check(NY, 8, 17, '2026-12-28T11:00Z', '2026-12-29T07:00Z')).toBe(false);
  });
  it('rejects 16:30-17:30 (ends after closing)', () => {
    expect(check(NY, 8, 17, '2026-12-28T21:30Z', '2026-12-28T22:30Z')).toBe(false);
  });
  it('rejects 09:00 day 1 -> 10:00 day 2', () => {
    expect(check(NY, 8, 17, '2026-12-28T14:00Z', '2026-12-29T15:00Z')).toBe(false);
  });
  it('accepts 16:00-17:00 (ending at closing time)', () => {
    expect(check(NY, 8, 17, '2026-12-28T21:00Z', '2026-12-28T22:00Z')).toBe(true);
  });
  it('accepts 08:00-09:00 (starting at opening time)', () => {
    expect(check(NY, 8, 17, '2026-12-28T13:00Z', '2026-12-28T14:00Z')).toBe(true);
  });
  it('rejects 17:00-18:00', () => {
    expect(check(NY, 8, 17, '2026-12-28T22:00Z', '2026-12-28T23:00Z')).toBe(false);
  });
  it('rejects 16:00:00-17:00:59 (seconds count)', () => {
    expect(check(NY, 8, 17, '2026-12-28T21:00:00Z', '2026-12-28T22:00:59Z')).toBe(false);
  });
  it('accepts 16:00-17:00 next to a booked 17:00-18:00 slot', () => {
    const booked = [{ start: new Date('2026-12-28T22:00Z'), end: new Date('2026-12-28T23:00Z') }];
    expect(check(NY, 8, 17, '2026-12-28T21:00Z', '2026-12-28T22:00Z', booked)).toBe(true);
  });
  it('rejects 16:00-17:00 overlapping a booked 16:30-17:30 slot', () => {
    const booked = [{ start: new Date('2026-12-28T21:30Z'), end: new Date('2026-12-28T22:30Z') }];
    expect(check(NY, 8, 17, '2026-12-28T21:00Z', '2026-12-28T22:00Z', booked)).toBe(false);
  });
});

describe('invalid windows, Asia/Tokyo (UTC+9), hours 8-17', () => {
  it('rejects reversed window 12:00 -> 09:00', () => {
    expect(check('Asia/Tokyo', 8, 17, '2026-12-28T03:00Z', '2026-12-28T00:00Z')).toBe(false);
  });
  it('rejects zero-length window at 17:00', () => {
    expect(check('Asia/Tokyo', 8, 17, '2026-12-28T08:00Z', '2026-12-28T08:00Z')).toBe(false);
  });
});

describe('night shift 22-6, Europe/Berlin (UTC+1)', () => {
  const BER = 'Europe/Berlin';
  it('accepts 23:00 -> 01:00 across midnight', () => {
    expect(check(BER, 22, 6, '2026-12-28T22:00Z', '2026-12-29T00:00Z')).toBe(true);
  });
  it('accepts 22:00-23:00', () => {
    expect(check(BER, 22, 6, '2026-12-28T21:00Z', '2026-12-28T22:00Z')).toBe(true);
  });
  it('accepts 03:00-05:00 (shift started the day before)', () => {
    expect(check(BER, 22, 6, '2026-12-29T02:00Z', '2026-12-29T04:00Z')).toBe(true);
  });
  it('rejects 21:00-23:00 (starts before the shift)', () => {
    expect(check(BER, 22, 6, '2026-12-28T20:00Z', '2026-12-28T22:00Z')).toBe(false);
  });
  it('rejects 05:00-07:00 (ends after the shift)', () => {
    expect(check(BER, 22, 6, '2026-12-29T04:00Z', '2026-12-29T06:00Z')).toBe(false);
  });
  it('rejects 23:00 day 1 -> 23:00 day 2', () => {
    expect(check(BER, 22, 6, '2026-12-28T22:00Z', '2026-12-29T22:00Z')).toBe(false);
  });
  it('rejects reversed 23:00 -> 05:00 on the same date', () => {
    expect(check(BER, 22, 6, '2026-12-28T22:00Z', '2026-12-28T04:00Z')).toBe(false);
  });
});

describe('hour bounds, America/New_York', () => {
  it('hours 8-24: accepts 23:00 -> 00:00', () => {
    expect(check(NY, 8, 24, '2026-12-29T04:00Z', '2026-12-29T05:00Z')).toBe(true);
  });
  it('hours 0-24: accepts 00:00 -> 23:59', () => {
    expect(check(NY, 0, 24, '2026-12-28T05:00Z', '2026-12-29T04:59Z')).toBe(true);
  });
  it('hours 8-8: never available (09:00-10:00)', () => {
    expect(check(NY, 8, 8, '2026-12-28T14:00Z', '2026-12-28T15:00Z')).toBe(false);
  });
});

describe('DST, America/New_York', () => {
  it('spring forward day: 08:00-17:00 on 2026-03-08 with hours 8-17', () => {
    expect(check(NY, 8, 17, '2026-03-08T12:00Z', '2026-03-08T21:00Z')).toBe(true);
  });
  it('fall back day: 08:00-17:00 on 2026-11-01 with hours 8-17', () => {
    expect(check(NY, 8, 17, '2026-11-01T13:00Z', '2026-11-01T22:00Z')).toBe(true);
  });
  it('hours 0-2: rejects 01:30 -> 03:00 EDT across the spring-forward gap', () => {
    expect(check(NY, 0, 2, '2026-03-08T06:30Z', '2026-03-08T07:00Z')).toBe(false);
  });
  it('hours 1-4: accepts 01:30 EDT -> 01:15 EST (45 real minutes, clock goes back)', () => {
    expect(check(NY, 1, 4, '2026-11-01T05:30Z', '2026-11-01T06:15Z')).toBe(true);
  });
  it('hours 22-6: accepts 23:00 EDT 10-31 -> 05:00 EST 11-01', () => {
    expect(check(NY, 22, 6, '2026-11-01T03:00Z', '2026-11-01T10:00Z')).toBe(true);
  });
});

describe('DST at midnight, America/Santiago', () => {
  it('hours 8-17: accepts 08:00-12:00 on 2026-09-06', () => {
    expect(check('America/Santiago', 8, 17, '2026-09-06T11:00Z', '2026-09-06T15:00Z')).toBe(true);
  });
});
