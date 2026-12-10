import { SearchContext } from '@/context/SearchContextProvider';
import { useContext, useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { twMerge } from 'tailwind-merge';
import { logoutUser, toProfilePictureUrl } from '../api/auth';
import { AuthContext } from '../context/AuthContextProvider';
import { controlBorderRadius, controlHeight, glassShape, headerMaxWidth } from '../ui.constants';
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
import { ButtonNav, LanguageSwitchButton } from './layouts/Buttons';
import { LinkPrimary, UserMenuItem } from './layouts/Links';
import type { PublicUser } from '../../../common/types/Auth.types';
import type { Language } from '../../../common/types/Languages.types';

const languages: Language[] = [
  { code: 'en', name: 'English' },
  { code: 'fr', name: 'Français' },
  { code: 'es', name: 'Español' },
];

export default function Header() {
  const { searchValue, setSearchValue } = useContext(SearchContext);
  const { user } = useContext(AuthContext);
  const [showMobileSearchBar, setShowMobileSearchBar] = useState<boolean>(false);
  const [showMobileNav, setShowMobileNav] = useState<boolean>(false);
  const [isScrolled, setIsScrolled] = useState<boolean>(false);

  const isSearchViewOpen: boolean = searchValue.length > 0;
  const isUserAuthenticated: boolean = user !== null;

  function handleClickLogoCloseSearchView() {
    setSearchValue('');
  }

  useEffect(() => {
    function handleScrollUpdateHeaderBackground(event: Event) {
      if (event.target === document) setIsScrolled(window.scrollY > 0);
      else if (
        event.target instanceof HTMLElement &&
        event.target.hasAttribute('data-scroll-container')
      )
        setIsScrolled(event.target.scrollTop > 0);
    }
    window.addEventListener('scroll', handleScrollUpdateHeaderBackground, true);
    return () => window.removeEventListener('scroll', handleScrollUpdateHeaderBackground, true);
  }, []);

  useEffect(() => {
    setIsScrolled(!isSearchViewOpen && window.scrollY > 0);
  }, [isSearchViewOpen]);

  return (
    <div
      className={`fixed inset-x-0 top-0 z-20 h-20 w-full ${showMobileNav ? 'bg-blackDark' : ''}`}
    >
      {isScrolled && !showMobileNav ? (
        <div className="absolute inset-0 -z-10 bg-white/1 shadow-2xl backdrop-blur-lg" />
      ) : null}
      <div
        className={`mx-auto flex h-full w-full ${headerMaxWidth} items-center justify-between gap-3 px-4 md:px-6`}
      >
        <Link
          to="/"
          className={`shrink-0 ${showMobileSearchBar ? 'hidden' : ''} lg:block`}
          onClick={handleClickLogoCloseSearchView}
        >
          <img src="/logo.svg" alt="logo" className="w-[9.54rem]" />
        </Link>
        {isUserAuthenticated ? (
          <AuthenticatedUserHeaderLayouts
            showMobileSearchBar={showMobileSearchBar}
            setShowMobileSearchBar={setShowMobileSearchBar}
            showMobileNav={showMobileNav}
            setShowMobileNav={setShowMobileNav}
          />
        ) : (
          <GuestUserHeaderLayouts />
        )}
      </div>
    </div>
  );
}

function GuestUserHeaderLayouts() {
  const { t } = useTranslation();
  const { pathname } = useLocation();

  const showSignInLink: boolean = ['/', '/home'].includes(pathname.toLowerCase());

  return (
    <div className="flex items-center gap-3">
      <LanguageSwitchDropdown />
      {showSignInLink ? (
        <LinkPrimary to="/login" title={t('sign in')} className="w-22 md:w-32" />
      ) : null}
    </div>
  );
}

function AuthenticatedUserHeaderLayouts({
  showMobileNav,
  setShowMobileNav,
  showMobileSearchBar,
  setShowMobileSearchBar,
}: {
  setShowMobileSearchBar: React.Dispatch<React.SetStateAction<boolean>>;
  showMobileNav: boolean;
  showMobileSearchBar: boolean;
  setShowMobileNav: React.Dispatch<React.SetStateAction<boolean>>;
}) {
  const { setUser } = useContext(AuthContext);
  const { pathname } = useLocation();
  const navigate = useNavigate();

  const showSearchBar: boolean = ['/', '/home'].includes(pathname.toLowerCase());

  function handleClickSearch() {
    setShowMobileSearchBar(true);
  }
  function handleClickMenu() {
    setShowMobileNav(true);
  }
  function handleClickCloseMenu() {
    setShowMobileNav(false);
  }
  async function handleClickLogout() {
    setShowMobileNav(false);
    await logoutUser();
    setUser(null);
    navigate('/');
  }
  return (
    <>
      {showSearchBar ? (
        <SearchBar
          className={`hidden ${showMobileSearchBar ? 'flex' : ''} lg:flex`}
          setShowMobileSearchBar={setShowMobileSearchBar}
          showMobileSearchBar={showMobileSearchBar}
        />
      ) : null}
      <div className="hidden items-center gap-3 lg:flex">
        <LanguageSwitchDropdown />
        <UserDropdown />
        <ButtonNav
          icon={<LogoutIcon className="size-5" />}
          className="size-13"
          onClick={handleClickLogout}
        />
      </div>
      {showMobileNav ? (
        <ButtonNav
          icon={<CloseIcon className="size-5" />}
          onClick={handleClickCloseMenu}
          className="lg:hidden"
        />
      ) : (
        <div className={`flex items-center ${showMobileSearchBar ? 'hidden' : ''} gap-3 lg:hidden`}>
          {showSearchBar ? (
            <ButtonNav icon={<SearchIcon className="size-5" />} onClick={handleClickSearch} />
          ) : null}
          <ButtonNav icon={<MenuIcon className="size-5" />} onClick={handleClickMenu} />
          <ButtonNav icon={<LogoutIcon className="size-5" />} onClick={handleClickLogout} />
        </div>
      )}
      {showMobileNav ? <MobileMenu setShowMobileNav={setShowMobileNav} /> : null}
    </>
  );
}

function SearchBar({
  className,
  showMobileSearchBar,
  setShowMobileSearchBar,
}: {
  setShowMobileSearchBar: React.Dispatch<React.SetStateAction<boolean>>;
  showMobileSearchBar: boolean;
  className?: string;
}) {
  const { searchValue, setSearchValue } = useContext(SearchContext);
  const { t } = useTranslation();
  const inputRef = useRef<HTMLInputElement | null>(null);

  const showClearSearchTextButton: boolean = searchValue.length > 0 || showMobileSearchBar;

  function handleChangeSearchText(event: React.ChangeEvent<HTMLInputElement>) {
    setSearchValue(event.target.value);
  }

  function handleClickClearSearchText() {
    setSearchValue('');
    setShowMobileSearchBar(false);
  }

  return (
    <div
      className={twMerge(
        `flex ${controlHeight} flex-1 items-center gap-2.5 ${controlBorderRadius} ${glassShape} px-4 lg:max-w-md`,
        className,
      )}
    >
      <SearchIcon className="size-4" />
      <input
        ref={inputRef}
        type="text"
        placeholder={t('searchPlaceHolder')}
        value={searchValue}
        onChange={handleChangeSearchText}
        className="text-whiteText w-full bg-transparent text-sm placeholder:first-letter:uppercase"
      />
      {showClearSearchTextButton ? (
        <button
          type="button"
          aria-label="Clear search"
          className={`text-grayText hover:text-whiteText flex size-5 shrink-0 items-center justify-center rounded-full bg-white/10 hover:bg-white/20 ${!searchValue.length && showMobileSearchBar ? 'lg:hidden' : ''}`}
          onClick={handleClickClearSearchText}
        >
          <CloseIcon className="size-3.5" />
        </button>
      ) : null}
    </div>
  );
}

function LanguageSwitchDropdown() {
  const { i18n } = useTranslation();
  const dropdownRef = useRef<HTMLDivElement | null>(null);
  const [showDropdown, setShowDropdown] = useState<boolean>(false);

  const currentLanguageCode: string = i18n.resolvedLanguage ?? 'en';

  function handleClickShowDropdown() {
    setShowDropdown(!showDropdown);
  }

  function handleClickSwitchLanguage(event: React.MouseEvent<HTMLButtonElement>) {
    const languageCode: string = event.currentTarget.value;
    i18n.changeLanguage(languageCode);
    setShowDropdown(false);
  }

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (dropdownRef.current && !event.composedPath().includes(dropdownRef.current)) {
        setShowDropdown(false);
      }
    }
    document.addEventListener('click', handleClickOutside);
    return () => document.removeEventListener('click', handleClickOutside);
  }, []);
  return (
    <div className="relative" ref={dropdownRef}>
      <button
        type="button"
        className={`flex ${controlHeight} w-18 items-center justify-between gap-1 ${controlBorderRadius} ${glassShape} px-2 md:w-24 md:px-3`}
        onClick={handleClickShowDropdown}
      >
        <div className="flex items-center gap-1 md:gap-2">
          <GlobeIcon className="size-4 md:size-5" />
          <span className="text-whiteText text-xs uppercase md:text-sm">{currentLanguageCode}</span>
        </div>
        <ChevDownIcon className={`size-3 md:size-4 ${showDropdown ? 'rotate-180' : 'rotate-0'}`} />
      </button>
      {showDropdown ? (
        <div
          className={`absolute right-0 z-50 mt-2.5 w-36 ${controlBorderRadius} ${glassShape} p-1.5`}
        >
          {languages.map((language) => (
            <button
              key={language.code}
              type="button"
              value={language.code}
              className="text-grayText flex w-full items-center justify-between gap-3 rounded-lg px-2.5 py-2 text-left text-sm hover:bg-white/10"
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

function MobileMenu({
  setShowMobileNav,
}: {
  setShowMobileNav: React.Dispatch<React.SetStateAction<boolean>>;
}) {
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
        <UserMenuItem
          to="/EditProfile"
          title={t('editProfile')}
          icon={<UserIcon className="size-5" />}
          setShowMenu={setShowMobileNav}
        />
      </div>
      <div className="border-grayBorder border-t py-4">
        <UserMenuItem
          to="/Settings"
          title={t('settings')}
          icon={<SettingsIcon className="size-5" />}
          setShowMenu={setShowMobileNav}
        />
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
  const { user } = useContext(AuthContext);
  if (!user) return null;
  return (
    <div className="flex items-center gap-4">
      <UserImage user={user} />
      <div className="flex flex-col">
        <span className="capitalize">
          {user.firstName} {user.lastName}
        </span>
        <span className="text-grayText font-geistMono text-sm">@{user.username}</span>
      </div>
    </div>
  );
}

function LanguagesMobileSwitch() {
  const { i18n } = useTranslation();
  const currentLanguageCode: string = i18n.resolvedLanguage ?? 'en';

  function handleClickSwitchLanguage(event: React.MouseEvent<HTMLButtonElement>) {
    const languageCode: string = event.currentTarget.value;
    i18n.changeLanguage(languageCode);
  }
  return (
    <div className="flex items-center gap-2">
      {languages.map((language) => (
        <LanguageSwitchButton
          language={language}
          onClick={handleClickSwitchLanguage}
          isActive={currentLanguageCode === language.code}
        />
      ))}
    </div>
  );
}

function UserImage({ user, className }: { user: PublicUser; className?: string }) {
  const pictureUrl: string | null = toProfilePictureUrl(user.profilePicture);
  const shortName: string = `${user.firstName.charAt(0)}${user.lastName.charAt(0)}`;
  return (
    <div className="border-grayBorder rounded-full border-2">
      {pictureUrl ? (
        <img
          src={pictureUrl}
          alt={user.username}
          className={twMerge('size-14 rounded-full object-cover', className)}
        />
      ) : (
        <div
          className={twMerge(
            'font-geistMono text-blackDark flex size-14 items-center justify-center rounded-full bg-[linear-gradient(140deg,#F6B16B,#D23E57)] text-lg font-bold uppercase',
            className,
          )}
        >
          {shortName}
        </div>
      )}
    </div>
  );
}

function UserDropdown() {
  const { user } = useContext(AuthContext);
  const { t } = useTranslation();
  const [showDropdown, setShowDropdown] = useState<boolean>(false);
  const dropdownRef = useRef<HTMLDivElement | null>(null);

  function handleClickDropdown() {
    setShowDropdown(!showDropdown);
  }

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (dropdownRef.current && !event.composedPath().includes(dropdownRef.current)) {
        setShowDropdown(false);
      }
    }
    document.addEventListener('click', handleClickOutside);
    return () => document.removeEventListener('click', handleClickOutside);
  }, []);

  return (
    <div className="relative" ref={dropdownRef}>
      <button type="button" className="rounded-full" onClick={handleClickDropdown}>
        {user ? <UserImage user={user} className="size-13" /> : null}
      </button>
      {showDropdown ? (
        <div
          className={`absolute right-0 z-50 mt-2.5 w-80 ${controlBorderRadius} ${glassShape} py-4`}
        >
          <div className="px-4">
            <UserCard />
          </div>
          <div className="mt-4 px-4">
            <div className="bg-grayBorder h-[0.063rem] w-full" />
          </div>
          <div className="mt-4 flex flex-col px-1.5">
            <UserMenuItem
              to="/EditProfile"
              title={t('editProfile')}
              icon={<UserIcon className="size-5" />}
              className="rounded-md px-4 py-2.5 hover:bg-white/10"
              setShowMenu={setShowDropdown}
            />
            <UserMenuItem
              to="/Settings"
              title={t('settings')}
              icon={<SettingsIcon className="size-5" />}
              className="rounded-md px-4 py-2.5 hover:bg-white/10"
              setShowMenu={setShowDropdown}
            />
          </div>
        </div>
      ) : null}
    </div>
  );
}
