import { HttpErrorResponse } from '@angular/common/http';
import { apiError } from './api-error';

describe('apiError', () => {
  const failure = (body: unknown) => new HttpErrorResponse({ status: 400, error: body });

  it('uses a string detail', () => {
    expect(apiError(failure({ detail: 'Email already exists' }), 'x')).toBe('Email already exists');
  });

  it('names the field of a validation error', () => {
    const body = { detail: [{ loc: ['body', 'password'], msg: 'too short' }] };
    expect(apiError(failure(body), 'x')).toBe('password: too short');
  });

  it('falls back otherwise', () => {
    expect(apiError(failure(null), 'fallback')).toBe('fallback');
    expect(apiError(new Error('boom'), 'fallback')).toBe('fallback');
  });
});
