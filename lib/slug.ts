import { customAlphabet } from 'nanoid';
import { SLUG_REGEX } from './validation';

const NANOID_ALPHA = 'abcdefghijklmnopqrstuvwxyz0123456789';
const generateNanoid = customAlphabet(NANOID_ALPHA, 8);

export function isValidSlug(slug: string): boolean {
  return SLUG_REGEX.test(slug);
}

export function generateRandomSlug(): string {
  return generateNanoid();
}
