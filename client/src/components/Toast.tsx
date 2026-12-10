import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { toastDurationMs } from '../constants';
import { controlBorderRadius, glassShape, headerMaxWidth } from '../ui.constants';
import { CheckIcon, CloseIcon } from './Icons';

export function Toast({ message, onClose }: { message: string; onClose: () => void }) {
  const { t } = useTranslation();
  const [isLeaving, setIsLeaving] = useState<boolean>(false);

  function handleClickClose() {
    onClose();
  }

  function handleAnimationEndToast() {
    if (isLeaving) onClose();
  }

  useEffect(() => {
    const timeoutId = setTimeout(() => setIsLeaving(true), toastDurationMs);
    return () => clearTimeout(timeoutId);
  }, []);

  return (
    <div
      className={`pointer-events-none fixed inset-x-0 top-24 z-15 mx-auto flex w-full justify-end px-6 ${headerMaxWidth}`}
    >
      <div
        role="status"
        onAnimationEnd={handleAnimationEndToast}
        className={`text-whiteText pointer-events-auto flex items-center gap-3 py-3 pr-3 pl-3 text-sm ${controlBorderRadius} ${glassShape} ${isLeaving ? 'animate-toast-out' : 'animate-toast-in'}`}
      >
        <div className="bg-orangePrimary flex size-6 shrink-0 items-center justify-center rounded-full">
          <CheckIcon className="text-blackText size-3.5" />
        </div>
        <span className="first-letter:uppercase">{message}</span>
        <button
          type="button"
          aria-label={t('close')}
          onClick={handleClickClose}
          className="text-grayText hover:text-whitePrimary ml-2 flex size-7 shrink-0 items-center justify-center rounded-lg transition-colors hover:bg-white/10"
        >
          <CloseIcon className="size-4 text-inherit" />
        </button>
      </div>
    </div>
  );
}
