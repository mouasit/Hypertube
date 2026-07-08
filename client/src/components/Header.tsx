import { Link } from 'react-router-dom';
import { ChevDownIcon, GlobeIcon } from './Icons';

export default function Header() {
  return (
    <div className="bg-blackPrimary flex justify-between items-center">
      <Link to="/">
        <img src="/logo.svg" alt="logo" />
      </Link>
      <div className="flex items-center gap-3">
        <button
          type="button"
          className="cursor-pointer h-11 px-3 bg-blackLight rounded-full flex items-center justify-between w-24 border border-grayBorder"
        >
          <div className="flex items-center gap-2">
            <GlobeIcon className="size-5" />
            <span className="uppercase text-whiteText text-sm">en</span>
          </div>
          <ChevDownIcon className="size-4" />
        </button>
        <button
          type="button"
          className="bg-whitePrimary rounded-full h-11 px-3 w-25 md:w-31 cursor-pointer font-semibold text-sm"
        >
          Sign in
        </button>
      </div>
    </div>
  );
}
