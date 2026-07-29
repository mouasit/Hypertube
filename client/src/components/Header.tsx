import { Link } from 'react-router-dom';
import { ChevDownIcon, GlobeIcon } from './Icons';

export default function Header() {
  return (
    <div className="bg-blackPrimary flex items-center justify-between gap-3">
      <Link to="/" className="shrink-0">
        <img src="/logo.svg" alt="logo" className="w-[9.54rem]" />
      </Link>
      <div className="flex items-center gap-3">
        <button
          type="button"
          className="bg-blackLight border-grayBorder flex h-11 w-18 cursor-pointer items-center justify-between gap-1 rounded-full border px-2 md:px-3 md:w-24"
        >
          <div className="flex items-center gap-1 md:gap-2">
            <GlobeIcon className="size-4 md:size-5" />
            <span className="text-whiteText text-xs uppercase md:text-sm">en</span>
          </div>
          <ChevDownIcon className="size-3 md:size-4" />
        </button>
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
