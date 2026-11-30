'use client';

import { useRouter } from 'next/navigation';
import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { IoCheckmark, IoCloudOfflineOutline, IoMailOutline } from 'react-icons/io5';
import { SubPageHeader } from '@/components/layout/SubPageHeader';
import { CODE_LENGTH } from '@/lib/email-verification/use-email-verification';
import { OtpBoxes } from './OtpBoxes';
import { useVerifyEmailScreen } from './useVerifyEmailScreen';

// Stands in for the email inside a translated sentence, so the email can be set in bold.
const EMAIL_MARK = '\u0001';

const BUTTON =
  'flex w-full cursor-pointer items-center justify-center gap-2 rounded-[14px] bg-slate-900 py-[15px] text-[15px] font-bold text-white disabled:cursor-default disabled:bg-slate-300';

function Spinner({ label, light = false }: { label: string; light?: boolean }) {
  const colours = light ? 'border-white/40 border-t-white size-5 border-2' : 'size-8 border-[3px] border-slate-200 border-t-slate-900';
  return <span role="status" aria-label={label} className={`inline-block animate-spin rounded-full ${colours}`} />;
}

/** Puts the email, in bold, where the sentence has its {{email}} place. */
function withBoldEmail(sentence: string, email: string): ReactNode {
  const parts = sentence.split(EMAIL_MARK);
  if (parts.length < 2) return sentence;
  return (
    <>
      {parts[0]}
      <strong className="font-bold text-slate-900">{email}</strong>
      {parts.slice(1).join('')}
    </>
  );
}

/** Verify a profile email by typing the 6-digit code that was emailed. */
export function VerifyEmailScreen() {
  const { t } = useTranslation();
  const router = useRouter();
  const screen = useVerifyEmailScreen();
  const { view } = screen;
  const email = screen.email ?? '';
  const goToProfile = () => router.push('/profile');
  const loadingLabel = t('common.loading');

  const sentence = (key: string): ReactNode => withBoldEmail(t(key, { email: EMAIL_MARK }), email);
  const problem = screen.problem !== null && (
    <p role="alert" className="mt-4 text-center text-[13px] font-semibold text-red-600">
      {screen.problem.message ?? t('verifyEmail.genericError')}
    </p>
  );
  const heading = (text: string) => <h2 className="mb-2 text-2xl leading-[30px] font-extrabold tracking-tight text-slate-900">{text}</h2>;
  const paragraph = (body: ReactNode) => <p className="mb-6 text-sm leading-[21px] text-slate-500">{body}</p>;

  let content: ReactNode = null;
  let footer: ReactNode = null;

  if (view === 'loading') {
    content = (
      <div className="flex justify-center pt-6">
        <Spinner label={loadingLabel} />
      </div>
    );
  } else if (view === 'load-failed') {
    content = (
      <div className="flex flex-col items-center gap-2 pt-10">
        <IoCloudOfflineOutline size={40} color="#94a3b8" aria-hidden="true" />
        <p className="mt-2 text-sm font-semibold text-slate-400">{t('verifyEmail.loadError')}</p>
        <button type="button" onClick={screen.retry} className="cursor-pointer rounded-xl bg-slate-900 px-6 py-3 text-sm font-bold text-white">
          {t('common.retry')}
        </button>
      </div>
    );
  } else if (view === 'no-email') {
    content = (
      <>
        {heading(t('verifyEmail.noEmailTitle'))}
        {paragraph(t('verifyEmail.noEmailBody'))}
      </>
    );
    footer = (
      <button type="button" onClick={goToProfile} className={BUTTON}>
        {t('verifyEmail.backToProfile')}
      </button>
    );
  } else if (view === 'intro') {
    content = (
      <>
        {heading(t('verifyEmail.titleIntro'))}
        {paragraph(sentence('verifyEmail.introBody'))}
        {problem}
      </>
    );
    footer = (
      <button type="button" disabled={screen.sending} onClick={() => void screen.sendCode()} className={BUTTON}>
        {screen.sending ? <Spinner label={loadingLabel} light /> : t('verifyEmail.sendCode')}
      </button>
    );
  } else if (view === 'code') {
    const waiting = screen.secondsLeft > 0;
    const resendText = screen.sending
      ? t('verifyEmail.sending')
      : waiting
        ? t('verifyEmail.resendIn', { n: screen.secondsLeft })
        : t('verifyEmail.resend');
    content = (
      <>
        {heading(t('verifyEmail.titleCode'))}
        {paragraph(sentence('verifyEmail.codeBody'))}
        <div className="mb-5">
          <OtpBoxes code={screen.code} onChange={(text) => void screen.changeCode(text)} label={t('verifyEmail.codeLabel')} disabled={screen.verifying} />
        </div>
        {screen.note !== null && <p className="mb-3 text-center text-[13px] text-slate-500">{t('verifyEmail.recentlySent')}</p>}
        <div className="flex items-center justify-center gap-1 text-[13px]">
          <span className="text-slate-400">{t('verifyEmail.resendPrompt').trim()}</span>
          <button
            type="button"
            disabled={waiting || screen.sending}
            onClick={() => void screen.sendCode()}
            className="cursor-pointer font-bold text-green-600 disabled:cursor-default disabled:text-slate-300"
          >
            {resendText}
          </button>
        </div>
        {problem}
      </>
    );
    footer = (
      <button
        type="button"
        disabled={screen.code.length !== CODE_LENGTH || screen.verifying}
        onClick={() => void screen.changeCode(screen.code)}
        className={BUTTON}
      >
        {screen.verifying ? <Spinner label={loadingLabel} light /> : t('verifyEmail.verify')}
      </button>
    );
  } else {
    content = (
      <>
        {heading(t('verifyEmail.titleDone'))}
        {paragraph(sentence('verifyEmail.doneBody'))}
      </>
    );
    footer = (
      <button type="button" onClick={goToProfile} className={BUTTON}>
        {t('verifyEmail.done')}
      </button>
    );
  }

  return (
    <div className="flex flex-1 flex-col">
      <SubPageHeader title={t('verifyEmail.title')} onBack={goToProfile} />
      <div className="mx-auto flex w-full max-w-[640px] flex-1 flex-col bg-white">
        <div className="relative flex h-[120px] shrink-0 items-center justify-center overflow-hidden bg-green-50" aria-hidden="true">
          <span className="absolute size-[190px] rounded-full border border-green-500/10" />
          <span className="absolute size-[110px] rounded-full border border-green-500/15" />
          <span className="flex size-16 items-center justify-center rounded-[20px] bg-white">
            {view === 'done' ? <IoCheckmark size={34} color="#16a34a" /> : <IoMailOutline size={30} color="#16a34a" />}
          </span>
        </div>

        <div className="flex-1 px-6 pt-6">{content}</div>

        {footer !== null && <div className="sticky bottom-0 border-t border-slate-100 bg-white px-6 pt-3.5 pb-6">{footer}</div>}
      </div>
    </div>
  );
}
