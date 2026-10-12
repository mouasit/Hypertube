import { useTranslation } from 'react-i18next';

export default function Footer() {
  const { t } = useTranslation();
  return (
    <footer className="border-grayBorder text-grayText font-geistMono mt-12 flex items-center justify-center gap-2.5 border-t p-4 text-[0.7rem] tracking-widest uppercase md:p-6">
      <span>© {new Date().getFullYear()}</span>
      <img src="/logo.svg" alt="logo" className="w-18" />
      <span>· {t('allRightsReserved')}</span>
    </footer>
  );
}
