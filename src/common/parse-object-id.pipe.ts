import {
  ArgumentMetadata,
  BadRequestException,
  Injectable,
  PipeTransform,
} from '@nestjs/common';

// A MongoDB ObjectId written as text: exactly 24 hex characters.
// (Types.ObjectId.isValid() is NOT used: it also accepts any 12-character
// string such as "aaaaaaaaaaaa", which is not what a client would send.)
export const OBJECT_ID_PATTERN = /^[0-9a-fA-F]{24}$/;
export const OBJECT_ID_EXAMPLE = '665f1c2e8b3a4d0012345678';
export const OBJECT_ID_FORMAT_HINT = `a MongoDB ObjectId: 24 hexadecimal characters, e.g. ${OBJECT_ID_EXAMPLE}`;

export function isObjectIdString(value: unknown): value is string {
  return typeof value === 'string' && OBJECT_ID_PATTERN.test(value);
}

// Replaces ParseUUIDPipe from HW2. Runs BEFORE the controller method, so a
// malformed id gets 400 and the database is never asked.
@Injectable()
export class ParseObjectIdPipe implements PipeTransform<unknown, string> {
  transform(value: unknown, metadata: ArgumentMetadata): string {
    if (!isObjectIdString(value)) {
      const name = metadata.data ?? 'id';
      throw new BadRequestException(`${name} must be ${OBJECT_ID_FORMAT_HINT}`);
    }
    return value;
  }
}
