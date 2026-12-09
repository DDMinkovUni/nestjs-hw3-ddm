import { plainToInstance, Type } from 'class-transformer';
import {
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  Matches,
  Max,
  Min,
  validateSync,
} from 'class-validator';

// Describes every environment variable the app needs, with the same
// class-validator decorators we use in DTOs. If something is missing or
// wrong, validateEnv() throws and the app refuses to start.
export class EnvironmentVariables {
  @IsOptional()
  @Type(() => Number) // "3000" (string from .env) -> 3000
  @IsInt()
  @Min(1)
  @Max(65535)
  PORT: number = 3000;

  // e.g. mongodb://localhost:27017/cinema
  @IsString()
  @IsNotEmpty({ message: 'MONGODB_URI is required' })
  @Matches(/^mongodb(\+srv)?:\/\/\S+$/, {
    message:
      'MONGODB_URI must be a MongoDB connection string, e.g. mongodb://localhost:27017/cinema',
  })
  MONGODB_URI: string;
}

// Used by ConfigModule (app) and by seed.ts.
export function validateEnv(
  config: Record<string, unknown>,
): EnvironmentVariables {
  const env = plainToInstance(EnvironmentVariables, config);
  const errors = validateSync(env, { skipMissingProperties: false });
  if (errors.length > 0) {
    const details = errors
      .map((e) => `  - ${Object.values(e.constraints ?? {}).join(', ')}`)
      .join('\n');
    throw new Error(`Invalid environment configuration:\n${details}`);
  }
  return env;
}
