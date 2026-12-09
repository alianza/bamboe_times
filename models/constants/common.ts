export const AUTH_ERROR_MESSAGE = 'Authentication error. Please log in and try again.';

export const DATE_KEY_REGEX = /^\d{4}-\d{2}-\d{2}$/;

/** Time of day in 24h HH:mm format */
export const TIME_REGEX = /^([01]\d|2[0-3]):[0-5]\d$/;

export const integerValidator = {
  validator: Number.isInteger,
  message: '{PATH} must be a whole number of cents',
};
