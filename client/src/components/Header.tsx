import { Link } from 'react-router-dom';
import { ChevDownIcon, GlobeIcon } from './Icons';
import type { Languages } from '../../../common/types/Languages.types';

const languages: Languages[] = [
  { code: 'en', name: 'English' },
  { code: 'fr', name: 'Français' },
  { code: 'es', name: 'Español' },
  { code: 'ar', name: 'العربية' },
];

export default function Header() {
  return (
    <div className="bg-blackPrimary flex items-center justify-between gap-3">
      <Link to="/" className="shrink-0">
        <img src="/logo.svg" alt="logo" className="w-[9.54rem]" />
      </Link>
      <div className="flex items-center gap-3">
        <div className="relative">
          <button
            type="button"
            className="bg-blackLight border-grayBorder flex h-11 w-18 cursor-pointer items-center justify-between gap-1 rounded-full border px-2 md:w-24 md:px-3"
          >
            <div className="flex items-center gap-1 md:gap-2">
              <GlobeIcon className="size-4 md:size-5" />
              <span className="text-whiteText text-xs uppercase md:text-sm">en</span>
            </div>
            <ChevDownIcon className="size-3 md:size-4" />
          </button>

          <div className="absolute right-0 z-50 mt-2.5 w-36 rounded-xl border border-white/20 bg-white/10 p-1.5 shadow-2xl backdrop-blur-lg">
            {languages.map((language) => (
              <button
                key={language.code}
                type="button"
                className="text-whiteText flex w-full cursor-pointer items-center justify-between gap-3 rounded-lg px-2.5 py-2 text-left text-xs hover:bg-white/10"
              >
                <span>{language.name}</span>
                <span className="text-whiteText/50 uppercase">{language.code}</span>
              </button>
            ))}
          </div>
        </div>
        <button
          type="button"
          className="bg-whitePrimary h-11 w-22 cursor-pointer rounded-full px-3 text-sm font-semibold md:w-31"
        >
          Sign in
        </button>
      </div>
    </div>
  );
}
