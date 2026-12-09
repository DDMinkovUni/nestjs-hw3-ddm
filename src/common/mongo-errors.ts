// MongoDB server error code for "duplicate key" (a unique index refused the
// write). Checked by duck typing on .code, so the services don't import the
// low-level driver.
export const MONGO_DUPLICATE_KEY = 11000;

export function isDuplicateKeyError(error: unknown): boolean {
  return (
    typeof error === 'object' &&
    error !== null &&
    (error as { code?: unknown }).code === MONGO_DUPLICATE_KEY
  );
}
