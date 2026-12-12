import {
  buildReportText,
  buildWhatsAppUrl,
  calcEntryEarnings,
  calcShiftHours,
  calcTotals,
  getMonthGrid,
  getWeekNumber,
  getRangePresets,
  getDefaultReportPeriod,
  getPeriod,
  getPeriodsInRange,
  shiftPeriod,
  normalizePhone,
  parseDecimal,
  parseEuroToCents,
  parseHours,
  shiftMonth,
} from '@/lib/commonUtils';
import { getFormattersFor } from '@/lib/formatters';
import type { CalcEntry } from '@/lib/types';
import { createTranslator } from 'next-intl';
import en from '@/messages/en.json';
import nl from '@/messages/nl.json';

const f = getFormattersFor('en');
const fNl = getFormattersFor('nl');
const fUk = getFormattersFor('uk');
const fPt = getFormattersFor('pt');

describe('Money', () => {
  it.each`
    cents     | expected
    ${0}      | ${'€0.00'}
    ${1250}   | ${'€12.50'}
    ${123456} | ${'€1,234.56'}
  `('f.cents($cents) -> $expected', ({ cents, expected }) => {
    expect(f.cents(cents)).toBe(expected);
  });

  it('formats money in Dutch', () => {
    expect(fNl.cents(123456).replace(/\s/g, ' ')).toBe('€ 1.234,56');
  });

  it('formats money, numbers and hours in Ukrainian and Portuguese', () => {
    expect(fUk.cents(123456).replace(/\s/g, ' ')).toBe('1 234,56 EUR');
    expect(fUk.hours(3.5)).toBe('3,5 год');
    expect(fPt.cents(123456).replace(/\s/g, ' ')).toBe('1234,56 €');
    expect(fPt.hours(3.5)).toBe('3,5 h');
  });

  it.each`
    input         | expected
    ${'12'}       | ${1200}
    ${'12.5'}     | ${1250}
    ${'12,50'}    | ${1250}
    ${'€ 12,50'}  | ${1250}
    ${'1.234,56'} | ${123456}
    ${'1,234.56'} | ${123456}
    ${'0.1'}      | ${10}
    ${'19.99'}    | ${1999}
    ${''}         | ${null}
    ${'abc'}      | ${null}
    ${'12,50,1'}  | ${null}
    ${null}       | ${null}
  `('parseEuroToCents($input) -> $expected', ({ input, expected }) => {
    expect(parseEuroToCents(input)).toBe(expected);
  });

  it.each`
    input                       | expected
    ${'3'}                      | ${3}
    ${'3,5'}                    | ${3.5}
    ${'3.5'}                    | ${3.5}
    ${'3:30'}                   | ${3.5}
    ${'7:45'}                   | ${7.75}
    ${'6 hours and 30 minutes'} | ${6.5}
    ${'1 hour and 1 minute'}    | ${61 / 60}
    ${'2 hours'}                | ${2}
    ${'30 minutes'}             | ${0.5}
    ${'0 minutes'}              | ${0}
    ${'6 hours and 30 seconds'} | ${null}
    ${'x'}                      | ${null}
  `('parseHours($input) -> $expected', ({ input, expected }) => {
    expect(parseHours(input)).toBe(expected);
  });

  it('parseDecimal handles negative numbers', () => {
    expect(parseDecimal('-2,5')).toBe(-2.5);
  });

  it.each`
    start      | end        | breakMinutes | expected
    ${'09:00'} | ${'13:30'} | ${0}         | ${4.5}
    ${'09:00'} | ${'17:00'} | ${30}        | ${7.5}
    ${'22:00'} | ${'02:00'} | ${0}         | ${4}
    ${'08:00'} | ${'08:00'} | ${0}         | ${24}
    ${'09:00'} | ${'10:00'} | ${60}        | ${null}
    ${'09:00'} | ${'10:00'} | ${-5}        | ${null}
    ${'9:00'}  | ${'10:00'} | ${0}         | ${null}
    ${'24:00'} | ${'10:00'} | ${0}         | ${null}
  `('calcShiftHours($start, $end, $breakMinutes) -> $expected', ({ start, end, breakMinutes, expected }) => {
    expect(calcShiftHours(start, end, breakMinutes)).toBe(expected);
  });

  it.each([
    [5.5, '5 h 30 min'],
    [5, '5 h'],
    [1 / 3, '20 min'],
    [121 / 60, '2 h 1 min'],
  ])('formats a shift of %s hours as %s', (hours, expected) => {
    expect(f.shiftDuration(hours)).toBe(expected);
  });

  it.each`
    entry                                                                     | expected
    ${{ hours: 4 }}                                                           | ${'4 h'}
    ${{ hours: 4.5, startTime: '09:00', endTime: '13:30' }}                   | ${'09:00–13:30 (4.5 h)'}
    ${{ hours: 7.5, startTime: '09:00', endTime: '17:00', breakMinutes: 30 }} | ${'09:00–17:00, 30 min break (7.5 h)'}
  `('f.entryHours($entry) -> $expected', ({ entry, expected }) => {
    expect(f.entryHours(entry)).toBe(expected);
  });
});

describe('Calculations', () => {
  it.each`
    entry                                                       | expected
    ${{ type: 'hours', hours: 4, hourlyRateCents: 1500 }}       | ${6000}
    ${{ type: 'hours', hours: 3.5, hourlyRateCents: 1525 }}     | ${5338}
    ${{ type: 'hours', hours: 1 / 3, hourlyRateCents: 1500 }}   | ${500}
    ${{ type: 'treatment', amountCents: 6000, cutPercent: 50 }} | ${3000}
    ${{ type: 'treatment', amountCents: 4550, cutPercent: 45 }} | ${2048}
    ${{ type: 'treatment', amountCents: 6000, cutPercent: 0 }}  | ${0}
  `('calcEntryEarnings($entry) -> $expected', ({ entry, expected }) => {
    expect(calcEntryEarnings(entry)).toBe(expected);
  });

  it('calcTotals sums hours and treatments separately', () => {
    const entries: CalcEntry[] = [
      { type: 'hours', hours: 4, hourlyRateCents: 1500 },
      { type: 'hours', hours: 3.5, hourlyRateCents: 1500 },
      { type: 'treatment', amountCents: 6000, cutPercent: 50 },
      { type: 'treatment', amountCents: 4000, cutPercent: 40 },
    ];

    expect(calcTotals(entries)).toEqual({
      totalHours: 7.5,
      hoursPayCents: 11250,
      treatmentCount: 2,
      treatmentGrossCents: 10000,
      treatmentEarningsCents: 4600,
      totalCents: 15850,
    });
  });

  it('calcTotals of no entries is all zeros', () => {
    expect(calcTotals([]).totalCents).toBe(0);
  });
});

describe('Dates', () => {
  it('getMonthGrid starts on Monday and contains full weeks', () => {
    const grid = getMonthGrid('2026-12', 1);
    expect(grid[0][0]).toBe('2026-11-30');
    expect(grid.at(-1)!.at(-1)).toBe('2027-01-03');
    grid.forEach((week) => expect(week).toHaveLength(7));
  });

  it('getMonthGrid can start on Sunday', () => {
    expect(getMonthGrid('2026-12', 0)[0][0]).toBe('2026-11-29');
  });

  it.each`
    month        | amount | expected
    ${'2026-12'} | ${1}   | ${'2027-01'}
    ${'2026-01'} | ${-1}  | ${'2025-12'}
    ${'2026-05'} | ${0}   | ${'2026-05'}
  `('shiftMonth($month, $amount) -> $expected', ({ month, amount, expected }) => {
    expect(shiftMonth(month, amount)).toBe(expected);
  });

  it('getRangePresets returns week and month ranges', () => {
    const presets = getRangePresets(new Date(2026, 11, 8), 1);
    expect(presets.find(({ key }) => key === 'thisWeek')).toMatchObject({ from: '2026-12-07', to: '2026-12-13' });
    expect(presets.find(({ key }) => key === 'lastWeek')).toMatchObject({ from: '2026-11-30', to: '2026-12-06' });
    expect(presets.find(({ key }) => key === 'last2Weeks')).toMatchObject({
      from: '2026-11-23',
      to: '2026-12-06',
    });
    expect(presets.find(({ key }) => key === 'lastMonth')).toMatchObject({ from: '2026-11-01', to: '2026-11-30' });
    expect(presets[0].key).toBe('lastWeek');
  });

  it.each`
    interval      | first
    ${'weekly'}   | ${'lastWeek'}
    ${'biweekly'} | ${'last2WeekPeriod'}
    ${'monthly'}  | ${'lastMonth'}
  `('getRangePresets puts $first first for $interval reports', ({ interval, first }) => {
    const presets = getRangePresets(new Date(2026, 11, 8), 1, interval);
    expect(presets[0].key).toBe(first);
    expect(presets).toHaveLength(5);
  });

  it.each`
    interval      | oldest          | expected
    ${'weekly'}   | ${null}         | ${{ from: '2026-11-30', to: '2026-12-06' }}
    ${'weekly'}   | ${'2026-12-08'} | ${{ from: '2026-11-30', to: '2026-12-06' }}
    ${'weekly'}   | ${'2026-12-02'} | ${{ from: '2026-11-30', to: '2026-12-06' }}
    ${'weekly'}   | ${'2026-11-18'} | ${{ from: '2026-11-16', to: '2026-11-22' }}
    ${'biweekly'} | ${null}         | ${{ from: '2026-11-23', to: '2026-12-06' }}
    ${'biweekly'} | ${'2026-12-02'} | ${{ from: '2026-11-23', to: '2026-12-06' }}
    ${'biweekly'} | ${'2026-11-25'} | ${{ from: '2026-11-23', to: '2026-12-06' }}
    ${'biweekly'} | ${'2026-11-18'} | ${{ from: '2026-11-09', to: '2026-11-22' }}
    ${'monthly'}  | ${null}         | ${{ from: '2026-11-01', to: '2026-11-30' }}
    ${'monthly'}  | ${'2026-12-02'} | ${{ from: '2026-11-01', to: '2026-11-30' }}
    ${'monthly'}  | ${'2026-10-18'} | ${{ from: '2026-10-01', to: '2026-10-31' }}
  `(
    'getDefaultReportPeriod $interval with oldest unreported $oldest -> $expected.from',
    ({ interval, oldest, expected }) => {
      expect(getDefaultReportPeriod(new Date(2026, 11, 8), { interval, weekStartsOn: 1 }, oldest)).toEqual(expected);
    },
  );

  it.each([
    [0, { from: '2026-11-22', to: '2026-12-05' }],
    [1, { from: '2026-11-23', to: '2026-12-06' }],
  ] as const)('keeps biweekly periods aligned with weekStartsOn=%i', (weekStartsOn, lastPeriod) => {
    const options = { interval: 'biweekly', weekStartsOn } as const;
    const today = new Date(2026, 11, 17);
    expect(getPeriod('2026-11-29', options)).toEqual(lastPeriod);
    expect(getDefaultReportPeriod(today, options, '2026-11-29')).toEqual(lastPeriod);
    expect(getDefaultReportPeriod(today, options, '2026-12-08')).toEqual(lastPeriod);
    expect(getDefaultReportPeriod(today, options, null)).toEqual(lastPeriod);
    expect(getRangePresets(today, weekStartsOn, 'biweekly')[0]).toMatchObject(lastPeriod);
  });

  it('getPeriod & shiftPeriod handle weeks and months', () => {
    expect(getPeriod('2026-12-08', { interval: 'weekly', weekStartsOn: 0 })).toEqual({
      from: '2026-12-06',
      to: '2026-12-12',
    });
    const december = getPeriod('2026-12-08', { interval: 'monthly', weekStartsOn: 1 });
    expect(december).toEqual({ from: '2026-12-01', to: '2026-12-31' });
    expect(shiftPeriod(december, -1, 'monthly')).toEqual({ from: '2026-11-01', to: '2026-11-30' });
    expect(shiftPeriod(december, 2, 'monthly')).toEqual({ from: '2027-02-01', to: '2027-02-28' });
  });

  it('getPeriodsInRange returns all overlapping periods', () => {
    const periods = getPeriodsInRange('2026-11-30', '2027-01-03', {
      interval: 'biweekly',
      weekStartsOn: 1,
    });
    expect(periods).toEqual([
      { from: '2026-11-23', to: '2026-12-06' },
      { from: '2026-12-07', to: '2026-12-20' },
      { from: '2026-12-21', to: '2027-01-03' },
    ]);
  });

  it.each`
    from            | to              | expected
    ${'2026-12-01'} | ${'2026-12-07'} | ${'Tue 1 Dec – Mon 7 Dec 2026'}
    ${'2026-12-29'} | ${'2027-01-04'} | ${'Tue 29 Dec 2026 – Mon 4 Jan 2027'}
    ${'2026-12-08'} | ${'2026-12-08'} | ${'Tue 8 Dec 2026'}
  `('f.period($from, $to) -> $expected', ({ from, to, expected }) => {
    expect(f.period(from, to)).toBe(expected);
  });

  it('formats periods in Dutch', () => {
    expect(fNl.period('2026-12-01', '2026-12-07')).toBe('di 1 dec. – ma 7 dec. 2026');
  });

  it('formats dates in Ukrainian and Portuguese', () => {
    expect(fUk.dateKey('2026-12-08')).toBe('вів 8 груд.');
    expect(fPt.dateKey('2026-12-08')).toBe('ter 8 dez');
  });
});

describe('Sharing', () => {
  it.each`
    phone                 | expected
    ${'06 1234 5678'}     | ${'31612345678'}
    ${'+31 6 1234 5678'}  | ${'31612345678'}
    ${'0031612345678'}    | ${'31612345678'}
    ${'+32 (470) 123456'} | ${'32470123456'}
  `('normalizePhone($phone) -> $expected', ({ phone, expected }) => {
    expect(normalizePhone(phone)).toBe(expected);
  });

  it('buildWhatsAppUrl encodes the text and phone', () => {
    expect(buildWhatsAppUrl('Hi *there*\n€5', '0612345678')).toBe(
      'https://wa.me/31612345678?text=Hi%20*there*%0A%E2%82%AC5',
    );
    expect(buildWhatsAppUrl('Hi')).toBe('https://wa.me/?text=Hi');
  });

  it('buildReportText lists hours, treatments and the total', () => {
    const entries = [
      { date: '2026-12-02', type: 'treatment' as const, description: 'Poodle trim', amountCents: 6000, cutPercent: 50 },
      { date: '2026-12-01', type: 'hours' as const, hours: 2.5, hourlyRateCents: 1500 },
      {
        date: '2026-12-03',
        type: 'hours' as const,
        hours: 4,
        hourlyRateCents: 1500,
        startTime: '22:00',
        endTime: '02:00',
      },
    ];
    const text = buildReportText({
      settings: { displayName: 'Lisa', employerName: 'Salon' },
      periodStart: '2026-12-01',
      periodEnd: '2026-12-07',
      entries,
      totals: calcTotals(entries),
      t: createTranslator({ locale: 'en', messages: en, namespace: 'ReportText' }),
      f,
    });

    expect(text).toBe(
      [
        '*Work report – Lisa*',
        'Period: Tue 1 Dec – Mon 7 Dec 2026',
        '',
        '*Hours*',
        'Tue 1 Dec: 2.5 h × €15.00 = €37.50',
        'Thu 3 Dec: 22:00–02:00 (4 h) × €15.00 = €60.00',
        'Subtotal: 6.5 h = €97.50',
        '',
        '*Treatments*',
        'Wed 2 Dec: Poodle trim – €60.00 × 50% = €30.00',
        'Subtotal: 1 treatment, €60.00 gross = €30.00',
        '',
        '*Total: €127.50*',
      ].join('\n'),
    );

    const dutch = buildReportText({
      settings: { displayName: 'Lisa', employerName: 'Salon' },
      periodStart: '2026-12-01',
      periodEnd: '2026-12-07',
      entries,
      totals: calcTotals(entries),
      t: createTranslator({ locale: 'nl', messages: nl, namespace: 'ReportText' }),
      f: fNl,
    });
    expect(dutch).toContain('*Werkoverzicht – Lisa*');
    expect(dutch).toContain('Subtotaal: 1 behandeling,');
  });
});

describe('Week labels', () => {
  it('uses ISO week numbers when weeks start on Monday', () => {
    expect(getWeekNumber('2026-12-07', 1)).toBe(50);
    expect(getWeekNumber('2026-12-28', 1)).toBe(53);
    expect(getWeekNumber('2027-01-04', 1)).toBe(1);
  });

  it('uses US week numbers when weeks start on Sunday', () => {
    expect(getWeekNumber('2026-12-06', 0)).toBe(50);
    expect(getWeekNumber('2026-12-27', 0)).toBe(1);
  });

  it('formats short ranges', () => {
    expect(f.shortRange('2026-12-07', '2026-12-13')).toBe('7 – 13 Dec');
    expect(f.shortRange('2026-12-28', '2027-01-03')).toBe('28 Dec – 3 Jan');
  });
});
