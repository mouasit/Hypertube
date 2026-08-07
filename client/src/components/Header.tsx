import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, useMatch } from 'react-router-dom';
import { twMerge } from 'tailwind-merge';
import { ButtonLanguageSwitch, ButtonNav } from '../layouts/Buttons';
import { LinkMobileNav, LinkPrimary } from '../layouts/Links';
import {
  ChevDownIcon,
  CloseIcon,
  GlobeIcon,
  LogoutIcon,
  MenuIcon,
  SearchIcon,
  SettingsIcon,
  UserIcon,
} from './Icons';
import type { Language } from '../../../common/types/Languages.types';
import type { PathMatch } from 'react-router-dom';

const languages: Language[] = [
  { code: 'en', name: 'English' },
  { code: 'fr', name: 'Français' },
  { code: 'es', name: 'Español' },
];

export default function Header() {
  const [showMobileSearchBar, setShowMobileSearchBar] = useState<boolean>(false);
  const isUserAuthenticated: boolean = true;
  return (
    <div className="bg-blackDark fixed top-0 left-0 z-10 flex h-20 w-full items-center justify-between gap-3 px-4 md:px-6">
      {showMobileSearchBar ? (
        <SearchBar setShowMobileSearchBar={setShowMobileSearchBar} className="lg:hidden" />
      ) : (
        <>
          <Link to="/" className="shrink-0">
            <img src="/logo.svg" alt="logo" className="w-[9.54rem]" />
          </Link>
          {isUserAuthenticated ? (
            <AuthenticatedUserHeaderLayouts setShowMobileSearchBar={setShowMobileSearchBar} />
          ) : (
            <GuestUserHeaderLayouts />
          )}
        </>
      )}
    </div>
  );
}

function GuestUserHeaderLayouts() {
  const showSigInButton: PathMatch<string> | null = useMatch('/');
  const { t } = useTranslation();

  return (
    <div className="flex items-center gap-3">
      <LanguagesSwitch />
      {showSigInButton ? (
        <LinkPrimary to="/login" title={t('sign in')} className="w-22 md:w-32" />
      ) : null}
    </div>
  );
}

function AuthenticatedUserHeaderLayouts({
  setShowMobileSearchBar,
}: {
  setShowMobileSearchBar: React.Dispatch<React.SetStateAction<boolean>>;
}) {
  const [showMobileNav, setShowMobileNave] = useState<boolean>(false);
  function handleClickSearch() {
    setShowMobileSearchBar(true);
  }
  function handleClickMenu() {
    setShowMobileNave(true);
  }
  function handleClickCloseMenu() {
    setShowMobileNave(false);
  }
  return (
    <>
      <SearchBar className="hidden" />
      <div className="hidden items-center gap-3 lg:flex">
        <LanguagesSwitch />
        <button type="button" className="rounded-full">
          <UserImage shortName="mo" className="size-13" />
        </button>
        <ButtonNav icon={<LogoutIcon className="size-5" />} className="size-13" />
      </div>
      {showMobileNav ? (
        <ButtonNav
          icon={<CloseIcon className="size-5" />}
          onClick={handleClickCloseMenu}
          className="lg:hidden"
        />
      ) : (
        <div className="flex items-center gap-3 lg:hidden">
          <ButtonNav icon={<SearchIcon className="size-5" />} onClick={handleClickSearch} />
          <ButtonNav icon={<MenuIcon className="size-5" />} onClick={handleClickMenu} />
          <ButtonNav icon={<LogoutIcon className="size-5" />} />
        </div>
      )}
      {showMobileNav ? <MobileMenu /> : null}
    </>
  );
}

function SearchBar({
  className,
  setShowMobileSearchBar,
}: {
  className?: string;
  setShowMobileSearchBar?: React.Dispatch<React.SetStateAction<boolean>>;
}) {
  const { t } = useTranslation();
  const [showClearSearchTextButton, setShowClearSearchTextButton] = useState<boolean>(false);
  const [searchValue, setSearchValue] = useState<string>('');

  function handleChangeSearchText(event: React.ChangeEvent<HTMLInputElement>) {
    const searchText: string = event.target.value;
    setSearchValue(searchText);
    if (searchText.length > 0) setShowClearSearchTextButton(true);
    else setShowClearSearchTextButton(false);
  }

  function handleClickClearSearchText() {
    if (setShowMobileSearchBar) {
      setShowMobileSearchBar(false);
    } else {
      setSearchValue('');
      setShowClearSearchTextButton(false);
    }
  }
  return (
    <div
      className={twMerge(
        'bg-blackLight border-grayBorder flex h-13 flex-1 items-center gap-2.5 rounded-xl border px-4 backdrop-blur-lg lg:max-w-md',
        className,
      )}
    >
      <SearchIcon className="size-4" />
      <input
        type="text"
        placeholder={t('searchPlaceHolder')}
        value={searchValue}
        onChange={handleChangeSearchText}
        className="text-whiteText w-full bg-transparent text-sm placeholder:first-letter:uppercase"
        {...(setShowMobileSearchBar ? { autoFocus: true } : {})}
      />
      {showClearSearchTextButton || setShowMobileSearchBar ? (
        <button
          type="button"
          aria-label="Clear search"
          className="text-grayText hover:text-whiteText flex size-5 shrink-0 items-center justify-center rounded-full bg-white/10 hover:bg-white/20"
          onClick={handleClickClearSearchText}
        >
          <CloseIcon className="size-3.5" />
        </button>
      ) : null}
    </div>
  );
}

function LanguagesSwitch() {
  const { i18n } = useTranslation();
  const dropdownRef = useRef<HTMLDivElement | null>(null);
  const [showDropdown, setShowDropdown] = useState<boolean>(false);
  const currentLanguageCode: string = i18n.language;
  function handleClickShowDropdown() {
    setShowDropdown(!showDropdown);
  }

  function handleClickSwitchLanguage(event: React.MouseEvent<HTMLButtonElement>) {
    const languageCode: string = event.currentTarget.value;
    i18n.changeLanguage(languageCode);
    setShowDropdown(false);
  }

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !event.composedPath().includes(dropdownRef.current)) {
        setShowDropdown(false);
      }
    };
    document.addEventListener('click', handleClickOutside);
    return () => document.removeEventListener('click', handleClickOutside);
  }, []);
  return (
    <div className="relative" ref={dropdownRef}>
      <button
        type="button"
        className="bg-blackLight border-grayBorder flex h-13 w-18 items-center justify-between gap-1 rounded-xl border px-2 md:w-24 md:px-3"
        onClick={handleClickShowDropdown}
      >
        <div className="flex items-center gap-1 md:gap-2">
          <GlobeIcon className="size-4 md:size-5" />
          <span className="text-whiteText text-xs uppercase md:text-sm">{currentLanguageCode}</span>
        </div>
        <ChevDownIcon className={`size-3 md:size-4 ${showDropdown ? 'rotate-180' : 'rotate-0'}`} />
      </button>
      {showDropdown ? (
        <div className="absolute right-0 z-50 mt-2.5 w-36 rounded-xl border border-white/20 bg-white/10 p-1.5 shadow-2xl backdrop-blur-lg">
          {languages.map((language) => (
            <button
              key={language.code}
              type="button"
              value={language.code}
              className="text-grayText flex w-full items-center justify-between gap-3 rounded-lg px-2.5 py-2 text-left text-xs hover:bg-white/10"
              onClick={handleClickSwitchLanguage}
            >
              <span
                className={`${currentLanguageCode === language.code ? 'text-whiteText' : 'text-grayText'} `}
              >
                {language.name}
              </span>
              <span
                className={`uppercase ${currentLanguageCode === language.code ? 'text-orangePrimary' : 'text-grayText'}`}
              >
                {language.code}
              </span>
            </button>
          ))}
        </div>
      ) : null}
    </div>
  );
}

function MobileMenu() {
  const { t } = useTranslation();
  useEffect(() => {
    document.body.style.overflow = 'hidden';

    return () => {
      document.body.style.overflow = '';
    };
  }, []);
  return (
    <div className="bg-blackDark fixed inset-0 top-16 h-screen w-full px-4 pt-3 lg:hidden">
      <div className="border-grayBorder border-t py-4">
        <UserCard />
      </div>
      <div className="border-grayBorder border-t py-4">
        <LinkMobileNav to="/" title={t('editProfile')} icon={<UserIcon className="size-5" />} />
      </div>
      <div className="border-grayBorder border-t py-4">
        <LinkMobileNav to="/" title={t('settings')} icon={<SettingsIcon className="size-5" />} />
      </div>
      <div className="border-grayBorder border-t pt-4">
        <div className="mb-3 flex items-center gap-2.5">
          <GlobeIcon className="size-4" />
          <span className="text-grayText font-geistMono text-xs tracking-[.15rem] uppercase">
            {t('language')}
          </span>
        </div>
        <LanguagesMobileSwitch />
      </div>
    </div>
  );
}

function UserCard() {
  return (
    <div className="flex items-center gap-4">
      <UserImage shortName="mo" />
      <div className="flex flex-col">
        <span className="capitalize">mustapha ouassit</span>
        <span className="text-grayText font-geistMono text-sm">@mouassit</span>
      </div>
    </div>
  );
}

function LanguagesMobileSwitch() {
  const { i18n } = useTranslation();
  const currentLanguageCode: string = i18n.language;

  function handleClickSwitchLanguage(event: React.MouseEvent<HTMLButtonElement>) {
    const languageCode: string = event.currentTarget.value;
    i18n.changeLanguage(languageCode);
  }
  return (
    <div className="flex items-center gap-2">
      {languages.map((language) => (
        <ButtonLanguageSwitch
          language={language}
          onClick={handleClickSwitchLanguage}
          isActive={currentLanguageCode === language.code}
        />
      ))}
    </div>
  );
}

function UserImage({ shortName, className }: { shortName: string; className?: string }) {
  return (
    <div className="border-grayBorder rounded-full border-2">
      <div
        className={twMerge(
          'font-geistMono text-blackDark flex size-14 items-center justify-center rounded-full bg-[linear-gradient(140deg,#F6B16B,#D23E57)] text-lg font-bold uppercase',
          className,
        )}
      >
        {shortName}
      </div>
    </div>
  );
}
