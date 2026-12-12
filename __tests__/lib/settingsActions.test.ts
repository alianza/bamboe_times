import { updateSettings } from '@/lib/actions/settings';

jest.mock('@/lib/dbConnect', () => ({
  __esModule: true,
  default: async () => ({ connection: { transaction: (callback: (session: object) => unknown) => callback({}) } }),
}));
jest.mock('@/lib/serverUtils', () => ({
  AppError: class AppError extends Error {
    constructor(key: string) {
      super(key);
    }
  },
  requireAuth: async () => ({ authQuery: { userId: 'owner' } }),
  getErrorMessage: async (error: Error) => error.message,
  getActionTranslations: async () => (key: string) => key,
  updateUserData: jest.fn(),
}));
jest.mock('@/models/Settings', () => ({
  __esModule: true,
  default: { findOne: jest.fn(), findOneAndUpdate: jest.fn() },
}));
jest.mock('@/models/Entry', () => ({
  __esModule: true,
  default: { exists: jest.fn() },
}));

const mockSettings = jest.requireMock<{
  default: { findOne: jest.Mock; findOneAndUpdate: jest.Mock };
}>('@/models/Settings').default;
const mockEntry = jest.requireMock<{ default: { exists: jest.Mock } }>('@/models/Entry').default;

beforeEach(() => {
  jest.resetAllMocks();
  const query = { session: jest.fn(), lean: jest.fn().mockResolvedValue({ employers: [{ id: 'employer-a' }] }) };
  query.session.mockReturnValue(query);
  mockSettings.findOne.mockReturnValue(query);
  mockEntry.exists.mockReturnValue({ session: jest.fn().mockResolvedValue(null) });
  mockSettings.findOneAndUpdate.mockResolvedValue({});
});

test('checks removed employers and updates settings in the same transaction', async () => {
  const form = new FormData();
  form.set('themeColor', 'teal');

  expect(await updateSettings(null, form)).toMatchObject({ success: true });

  const settingsSession = mockSettings.findOne.mock.results[0].value.session.mock.calls[0][0];
  const entrySession = mockEntry.exists.mock.results[0].value.session.mock.calls[0][0];
  const updateSession = mockSettings.findOneAndUpdate.mock.calls[0][2].session;
  expect(mockEntry.exists).toHaveBeenCalledWith({
    userId: 'owner',
    $or: [{ employerId: 'employer-a' }, { employerId: null }, { employerId: { $exists: false } }],
  });
  expect(mockSettings.findOneAndUpdate).toHaveBeenCalledWith(
    { userId: 'owner' },
    expect.objectContaining({
      $set: expect.objectContaining({ employers: [] }),
      $inc: { __v: 1 },
    }),
    expect.objectContaining({ session: settingsSession }),
  );
  expect(entrySession).toBe(settingsSession);
  expect(updateSession).toBe(settingsSession);
});
