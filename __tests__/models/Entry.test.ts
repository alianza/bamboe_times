import { deleteModel, model, models, Schema } from 'mongoose';

test('refreshes the entry model in development so stale validation cannot reject open draft shifts', async () => {
  const env = jest.replaceProperty(process.env, 'NODE_ENV', 'development');
  const oldSchema = new Schema({ hours: Number });
  oldSchema.pre('validate', function () {
    if (this.hours == null) throw new Error('Hours are required');
  });
  const oldModel = model('Entry', oldSchema);

  try {
    const { default: Entry } = await import('@/models/Entry');
    const draft = new Entry({
      userId: 'owner',
      date: '2026-12-10',
      type: 'hours',
      hours: 4,
      hourlyRateCents: 1500,
      isDraft: true,
      startTime: '09:00',
    });

    await expect(draft.validate()).resolves.toBeUndefined();
    expect(Entry).not.toBe(oldModel);
    expect(models.Entry).toBe(Entry);

    draft.hours = 4;
    draft.isDraft = false;
    await expect(draft.validate()).rejects.toThrow('shiftTimesRequired');
  } finally {
    deleteModel('Entry');
    env.restore();
  }
});
