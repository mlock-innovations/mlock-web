import { describe, expect, it } from 'vitest';
import i18n from '@/lib/i18n';
import { ApiError } from '@/lib/api-error';
import { bookingFailedNotice } from '@/lib/booking-flow/payment/booking-failed-notice';
import { describeBookingFailure } from '@/lib/money-flow/booking-errors';

const noticeFor = (error: unknown) => bookingFailedNotice(describeBookingFailure(error));

const CLOSING_WORDS = 'This booking must end by 21:30 because the station closes at 22:00.';

describe('bookingFailedNotice, when the server clearly refused the booking', () => {
  it('says the booking was not made, shows the server words, and says nothing was charged', () => {
    const notice = noticeFor(new ApiError(409, CLOSING_WORDS, null, { code: 'TOO_CLOSE_TO_CLOSING' }));
    expect(notice).toEqual({
      titleKey: 'payment.bookingNotMadeTitle',
      messageKey: null,
      messageText: CLOSING_WORDS,
      noteKey: 'payment.notChargedNote',
    });
  });

  it('treats outstanding dues the same way', () => {
    const notice = noticeFor(new ApiError(422, 'Please clear your dues first.', null, { code: 'OUTSTANDING_DUES' }));
    expect(notice.titleKey).toBe('payment.bookingNotMadeTitle');
    expect(notice.messageText).toBe('Please clear your dues first.');
    expect(notice.noteKey).toBe('payment.notChargedNote');
  });

  it('falls back to the standard booking-failed wording when the server gave no words', () => {
    const notice = noticeFor(new ApiError(400, '', null, { code: 'BAD_REQUEST' }));
    expect(notice).toEqual({
      titleKey: 'payment.bookingNotMadeTitle',
      messageKey: 'payment.bookingFailed',
      messageText: null,
      noteKey: 'payment.notChargedNote',
    });
  });
});

describe('bookingFailedNotice, when we cannot tell whether the booking was made', () => {
  it('a dropped connection is "not confirmed" and never promises "not charged"', () => {
    const notice = noticeFor(new ApiError(0, 'Network request failed', null, { isNetwork: true }));
    expect(notice).toEqual({
      titleKey: 'payment.bookingNotConfirmedTitle',
      messageKey: 'payment.connectionDropped',
      messageText: null,
      noteKey: null,
    });
  });

  it('a server error (500) is "not confirmed", with our wording rather than the raw server text', () => {
    const notice = noticeFor(new ApiError(500, 'Internal error at db layer', null, { code: 'INTERNAL' }));
    expect(notice).toEqual({
      titleKey: 'payment.bookingNotConfirmedTitle',
      messageKey: 'payment.bookingUnconfirmedMsg',
      messageText: null,
      noteKey: null,
    });
  });

  it('an unreadable answer (502) is "not confirmed", because the booking may exist', () => {
    const notice = noticeFor(new ApiError(502, 'The server sent an answer we could not read.', null, { code: 'INVALID_RESPONSE' }));
    expect(notice.titleKey).toBe('payment.bookingNotConfirmedTitle');
    expect(notice.noteKey).toBeNull();
  });

  it('"request still in progress" is "not confirmed"', () => {
    const notice = noticeFor(new ApiError(409, 'Still working on it', null, { code: 'REQUEST_IN_PROGRESS' }));
    expect(notice.titleKey).toBe('payment.bookingNotConfirmedTitle');
    expect(notice.noteKey).toBeNull();
  });

  it('an error that is not an ApiError at all is "not confirmed"', () => {
    const notice = noticeFor(new Error('something unexpected'));
    expect(notice).toEqual({
      titleKey: 'payment.bookingNotConfirmedTitle',
      messageKey: 'payment.bookingUnconfirmedMsg',
      messageText: null,
      noteKey: null,
    });
  });
});

describe('the dictionary has the new texts in English and Hindi', () => {
  const keys = [
    'payment.bookingNotMadeTitle',
    'payment.bookingNotConfirmedTitle',
    'payment.bookingUnconfirmedMsg',
    'payment.notChargedNote',
  ];

  for (const lng of ['en', 'hi']) {
    for (const key of keys) {
      it(`${lng}: ${key}`, () => {
        const text = i18n.t(key, { lng });
        expect(text).not.toBe(key);
        expect(text.trim()).not.toBe('');
      });
    }
  }

  it('the new title is not the old misleading one', () => {
    expect(i18n.t('payment.bookingNotMadeTitle', { lng: 'en' })).not.toBe(i18n.t('payment.failed', { lng: 'en' }));
  });
});
