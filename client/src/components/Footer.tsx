import { useTranslation } from 'react-i18next';

export default function Footer() {
  const { t } = useTranslation();
  return (
    <footer className="border-grayBorder text-grayText font-geistMono flex items-center justify-center gap-2.5 border-t p-6 text-[11px] tracking-widest uppercase">
      <span>© {new Date().getFullYear()}</span>
      <img src="/logo.svg" alt="logo" className="w-18" />
      <span>· {t('allRightsReserved')}</span>
    </footer>
  );
}
