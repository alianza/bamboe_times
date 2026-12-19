// Seeds demo data for a (dev login) user: ~9 weeks of work with weekly reports (paid, sent) and unreported entries.
// Hours entries are mostly start–end times (some with a break or past midnight), the rest plain durations.
// Usage: npm run db:seed [-- email@example.com]. Re-runnable: previous seed data (seed: true) is replaced.
// Uses the app's Mongoose models, so the data goes through the same validation, defaults and hooks as real data.
import mongoose, { type HydratedDocument } from 'mongoose';
import { addDays, startOfWeek } from 'date-fns';
import { nanoid } from 'nanoid';
import dbConnect from '@/lib/dbConnect';
import { calcShiftHours, calcTotals, toDateKey } from '@/lib/commonUtils';
import Entry, { type IEntry } from '@/models/Entry';
import Settings from '@/models/Settings';
import Statement from '@/models/Statement';
import { ENTRY_TYPES } from '@/models/constants/entryTypes';
import { STATEMENT_STATUSES } from '@/models/constants/statementStatuses';

const email = process.argv[2] ?? 'demo@bamboe.local';
const WEEKS = 9;

// A seeded PRNG makes generated demo data repeatable between runs.
let seed = 42;
const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const pick = <T>(list: T[]) => list[Math.floor(rnd() * list.length)];

const TREATMENTS: [string, number][] = [
  ['Full groom', 8000],
  ['Wash & dry', 5500],
  ['Wash & brush', 4000],
  ['Trim', 4500],
  ['Face, feet & tail tidy', 2500],
  ['Puppy introduction', 3000],
  ['Paw stripping', 7000],
  ['De-shedding treatment', 6000],
  ['Dematting', 4000],
  ['Shave down', 5500],
  ['Nail clipping', 1500],
  ['Ear cleaning', 1000],
  ['Teeth brushing', 1000],
  ['Anal gland expression', 1200],
  ['Paw pad trim', 1000],
  ['Flea treatment bath', 4500],
  ['Medicated shampoo bath', 5000],
  ['Senior dog groom', 5500],
  ['Cat groom', 6000],
];
const NOTES = [
  null,
  null,
  null,
  null,
  'Very nervous dog',
  'Regular customer',
  'Matted coat, took longer',
  'Tip included',
];

/** Mark a document as seed data. `seed` is not in the schemas, so it is set outside of strict mode. */
const markSeed = <T extends mongoose.Document>(doc: T) => doc.set('seed', true, undefined, { strict: false });

/** Add minutes to an HH:mm time, wrapping past midnight */
function addMinutesToTime(time: string, minutes: number) {
  const total = (Number(time.slice(0, 2)) * 60 + Number(time.slice(3, 5)) + minutes) % (24 * 60);
  return `${String(Math.floor(total / 60)).padStart(2, '0')}:${String(total % 60).padStart(2, '0')}`;
}

/** Hours worked as a duration, or (mostly) as a start & end time with a break on longer days */
function randomShift(): Pick<IEntry, 'hours' | 'startTime' | 'endTime' | 'breakMinutes'> {
  const worked = pick([4, 5, 5.5, 6, 6.5, 7, 7.5, 8]);
  if (rnd() < 0.3) return { hours: worked };

  // An occasional evening shift that ends after midnight
  const startTime = rnd() < 0.1 ? pick(['20:00', '21:00']) : pick(['08:00', '08:30', '09:00', '09:30', '10:00']);
  const breakMinutes = worked >= 6 ? 30 : 0;
  const endTime = addMinutesToTime(startTime, worked * 60 + breakMinutes);
  return {
    hours: calcShiftHours(startTime, endTime, breakMinutes),
    startTime,
    endTime,
    breakMinutes: breakMinutes || null,
  };
}

async function main() {
  const connection = await dbConnect();

  // Reuse the requested account when it exists; otherwise create a minimal demo user (users are owned by Auth.js)
  const users = connection.connection.db!.collection('users');
  const existingUser = await users.findOne({ email });
  const userId = (
    existingUser?._id ??
    (await users.insertOne({ email, name: email.split('@')[0], emailVerified: new Date() })).insertedId
  ).toString();

  const settings =
    (await Settings.findOne({ userId })) ??
    (await Settings.create({
      userId,
      displayName: 'Demo Groomer',
      hourlyRateCents: 1500,
      defaultCutPercent: 50,
      employers: [{ id: nanoid(), name: 'Glamour Pets', phone: '' }],
    }));
  const rate = settings.hourlyRateCents || 1500;
  const cut = settings.defaultCutPercent || 50;

  // Remove only data created by this script so rerunning it leaves unrelated records untouched
  await Entry.deleteMany({ userId, seed: true }, { strict: false });
  await Statement.deleteMany({ userId, seed: true }, { strict: false });

  // Keep dates at noon so adding days does not cross a daylight-saving boundary at midnight
  const today = new Date();
  today.setHours(12, 0, 0, 0);
  const thisWeekStart = startOfWeek(today, { weekStartsOn: settings.weekStartsOn });
  thisWeekStart.setHours(12);

  // Generate workdays from WEEKS weeks ago through yesterday
  const entries: HydratedDocument<IEntry>[] = [];
  for (let day = addDays(thisWeekStart, -7 * WEEKS); day < today; day = addDays(day, 1)) {
    if (day.getDay() === 0 || day.getDay() === 1 || rnd() < 0.15) continue; // Works Tue–Sat, with an occasional day off
    const base = { userId, date: toDateKey(day), createdAt: day, updatedAt: day };
    const dayEntries: Partial<IEntry>[] = [];
    if (rnd() < 0.55) {
      dayEntries.push({
        ...base,
        type: ENTRY_TYPES.hours,
        ...randomShift(),
        hourlyRateCents: rate,
        note: pick(NOTES.slice(0, 6)),
      });
    }
    for (let i = Math.floor(rnd() * 4); i > 0; i--) {
      const [description, amountCents] = pick(TREATMENTS);
      const cutPercent = rnd() < 0.15 ? cut + 10 : cut;
      dayEntries.push({
        ...base,
        type: ENTRY_TYPES.treatment,
        description,
        amountCents,
        cutPercent,
        note: pick(NOTES),
      });
    }
    if (!dayEntries.length) dayEntries.push({ ...base, type: ENTRY_TYPES.hours, hours: 6, hourlyRateCents: rate });
    entries.push(...dayEntries.map((data) => markSeed(new Entry(data))));
  }
  const todayBase = { userId, date: toDateKey(today), createdAt: today, updatedAt: today, isDraft: true };
  const todayDrafts: Partial<IEntry>[] = [
    {
      ...todayBase,
      type: ENTRY_TYPES.hours,
      startTime: '09:00',
      hourlyRateCents: rate,
    },
    {
      ...todayBase,
      type: ENTRY_TYPES.treatment,
      description: 'Full groom',
      amountCents: 8000,
      cutPercent: cut,
    },
  ];
  entries.push(...todayDrafts.map((data) => markSeed(new Entry(data))));

  // Validates every entry (including the pre-validate hooks); timestamps are disabled to keep the backdated ones
  await Entry.insertMany(entries, { timestamps: false });

  // Weekly reports: sent on the first day of the next week and paid later that week. The week before last
  // is sent but not paid yet; last week and this week are not reported yet.
  for (let week = WEEKS; week >= 2; week--) {
    const from = addDays(thisWeekStart, -7 * week);
    const [periodStart, periodEnd] = [toDateKey(from), toDateKey(addDays(from, 6))];
    const list = entries.filter(({ date }) => date >= periodStart && date <= periodEnd);
    if (!list.length) continue;

    const sentAt = addDays(from, 7);
    const paidAt = week === 2 ? null : addDays(sentAt, 4);
    const statement = markSeed(
      new Statement({
        userId,
        periodStart,
        periodEnd,
        totals: calcTotals(list.map((entry) => entry.toObject())),
        status: paidAt ? STATEMENT_STATUSES.paid : STATEMENT_STATUSES.sent,
        sentAt,
        paidAt,
        createdAt: sentAt,
        updatedAt: paidAt ?? sentAt,
      }),
    );
    await connection.connection.transaction(async (session) => {
      await statement.save({ timestamps: false, session });
      await Entry.updateMany(
        { userId, _id: { $in: list.map(({ _id }) => _id) } },
        { statementId: statement._id },
        { session },
      );
    });

    const total = (statement.totals.totalCents / 100).toFixed(2);
    console.log(`${statement.status.padEnd(5)} ${periodStart} – ${periodEnd}: ${list.length} entries, €${total}`);
  }

  console.log(`Seeded ${entries.length} entries for ${email}.`);
}

main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(() => mongoose.disconnect());
