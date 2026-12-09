import { applyDecorators } from '@nestjs/common';
import { ApiBadRequestResponse, ApiParam } from '@nestjs/swagger';
import {
  OBJECT_ID_EXAMPLE,
  OBJECT_ID_PATTERN,
} from './parse-object-id.pipe.js';

// Swagger for an ObjectId path parameter: documents its format and the 400
// a malformed value produces. Swagger keeps ONE description per status code,
// so other reasons for 400 on the same route are passed in and merged here
// instead of adding a second @ApiBadRequestResponse that would overwrite it.
export function ApiObjectIdParam(
  what: string,
  otherBadRequestReasons: string[] = [],
  name = 'id',
) {
  return applyDecorators(
    ApiParam({
      name,
      description: `ObjectId of the ${what}: 24 hexadecimal characters`,
      schema: {
        type: 'string',
        pattern: OBJECT_ID_PATTERN.source,
        example: OBJECT_ID_EXAMPLE,
      },
    }),
    ApiBadRequestResponse({
      description: [
        `${name} is not a valid ObjectId (must be 24 hex characters)`,
        ...otherBadRequestReasons,
      ].join('; '),
    }),
  );
}
