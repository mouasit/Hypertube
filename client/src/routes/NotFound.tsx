import { useTranslation } from 'react-i18next';
import notFoundTv from '../assets/not-found-tv.svg';
import { LinkPrimary } from '../components/layouts/Links';

export default function NotFound({ message }: { message?: string }) {
  const { t } = useTranslation();

  return (
    <div className="flex flex-1 items-center justify-center">
      <div className="flex max-w-140 flex-col items-center text-center">
        <img src={notFoundTv} alt="404" className="mb-6 w-62.5" />
        <h1 className="font-bricolageGrotesque mb-3 text-2xl font-medium tracking-tight first-letter:uppercase">
          {t('notFound')}
        </h1>
        <p className="text-grayText mb-9 leading-relaxed">{message ?? t('pageDoesNotExist')}</p>
        <LinkPrimary to="/" title={t('homePage')} className="w-45" />
      </div>
    </div>
  );
}
