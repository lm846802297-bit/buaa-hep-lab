import { describe, expect, it } from 'vitest';
import {
  parseNonNegativeInt,
  parsePositiveIntId,
  safeDecodeURIComponent,
} from './params';

describe('API route parameter validation helpers', () => {
  it('parsePositiveIntId accepts strictly positive integers and rejects NaN, zero, negative, decimal, or trailing junk', () => {
    expect(parsePositiveIntId('1')).toBe(1);
    expect(parsePositiveIntId('42')).toBe(42);
    expect(parsePositiveIntId(' 108 ')).toBe(108);
    expect(parsePositiveIntId(7)).toBe(7);

    expect(parsePositiveIntId('0')).toBeNull();
    expect(parsePositiveIntId('-3')).toBeNull();
    expect(parsePositiveIntId('abc')).toBeNull();
    expect(parsePositiveIntId('12abc')).toBeNull();
    expect(parsePositiveIntId('3.14')).toBeNull();
    expect(parsePositiveIntId('')).toBeNull();
    expect(parsePositiveIntId(null)).toBeNull();
    expect(parsePositiveIntId(undefined)).toBeNull();
    expect(parsePositiveIntId(Number.NaN)).toBeNull();
    expect(parsePositiveIntId(Number.POSITIVE_INFINITY)).toBeNull();
  });

  it('parseNonNegativeInt accepts zero and positive integers and falls back cleanly on invalid input', () => {
    expect(parseNonNegativeInt('0')).toBe(0);
    expect(parseNonNegativeInt('25')).toBe(25);
    expect(parseNonNegativeInt('abc', 0)).toBe(0);
    expect(parseNonNegativeInt('-5', 10)).toBe(10);
    expect(parseNonNegativeInt('12px', 0)).toBe(0);
    expect(parseNonNegativeInt(undefined, 5)).toBe(5);
  });

  it('safeDecodeURIComponent decodes valid strings and returns null instead of throwing URIError on malformed percent-encoding', () => {
    expect(safeDecodeURIComponent('%E9%87%8F%E5%AD%90%E5%9C%BA%E8%AE%BA')).toBe('量子场论');
    expect(safeDecodeURIComponent('2401.12345')).toBe('2401.12345');
    expect(safeDecodeURIComponent('%E0%A4%A')).toBeNull();
    expect(safeDecodeURIComponent('%ZZ')).toBeNull();
  });
});
