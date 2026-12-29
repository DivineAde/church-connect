import { applyDecorators } from '@nestjs/common';
import { Transform } from 'class-transformer';
import { IsDateString, IsEmail, IsOptional, IsString, MaxLength, MinLength } from 'class-validator';

const clean = ({ value }: { value: unknown }) => (typeof value === 'string' ? value.trim() : value);
/** Empty form fields arrive as "" and mean "no value". */
const blank = ({ value }: { value: unknown }) =>
  typeof value === 'string' ? value.trim() || null : value;

export const Text = (label: string, max = 200) =>
  applyDecorators(
    Transform(clean),
    IsString(),
    MinLength(1, { message: `Enter ${label}` }),
    MaxLength(max),
  );
export const OptionalText = (max = 200) =>
  applyDecorators(Transform(blank), IsOptional(), IsString(), MaxLength(max));
export const OptionalEmail = () =>
  applyDecorators(
    Transform(({ value }: { value: unknown }) =>
      typeof value === 'string' ? value.trim().toLowerCase() || null : value,
    ),
    IsOptional(),
    IsEmail({}, { message: 'Enter a valid email address' }),
  );
export const OptionalDate = () =>
  applyDecorators(Transform(blank), IsOptional(), IsDateString({}, { message: 'Enter a date' }));

export const toDate = (value: string | null | undefined) =>
  value === undefined ? undefined : value === null ? null : new Date(value);
