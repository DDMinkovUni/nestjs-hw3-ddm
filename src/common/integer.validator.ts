// Schema-level check for Number fields that must be whole numbers.
// The DTOs already reject 2.5 with 400; this is the last line of defence
// for writes that don't come through a DTO (e.g. the seed script).
export const integerValidator = {
  validator: (value: number) => Number.isInteger(value),
  message: '{PATH} must be an integer',
};
