import { Link } from 'react-router-dom';
import {
  ArrowRightIcon,
  EyeIcon,
  FortyTwoIcon,
  GoogleIcon,
  LockIcon,
  UserIcon,
} from '../components/Icons';
import { ButtonWithIconPrimary } from '../layouts/Buttons';
import { LinkWithIconSecondary } from '../layouts/Links';

export default function Login() {
  return (
    <div className="mx-auto flex w-100 flex-1 flex-col justify-center gap-8">
      <div className="flex flex-col gap-4">
        <h1 className="font-bricolageGrotesque text-4xl">Sign in</h1>
        <h2 className="flex items-center gap-1 text-sm">
          <span className="text-grayText">New here?</span>
          <Link to={'/register'} className="hover:text-orangePrimary underline underline-offset-4">
            Create an account
          </Link>
        </h2>
      </div>
      <div className="flex flex-col gap-5">
        <div className="flex flex-col gap-3">
          <div className="flex flex-col gap-2">
            <label className="text-whiteText/80 text-xs">Username</label>
            <div className="bg-blackLight border-grayBorder flex h-13 items-center gap-3 rounded-xl border px-4">
              <UserIcon className="size-[1.2rem]" />
              <input
                type="text"
                className="placeholder:text-grayDark w-full outline-none placeholder:text-sm"
                placeholder="Enter your username"
              />
            </div>
          </div>
        </div>
        <div className="flex flex-col gap-3">
          <div className="flex flex-col gap-2">
            <div className="flex items-center justify-between text-xs">
              <label className="text-whiteText/80">Password</label>
              <Link to={'/forgetPassword'} className="text-grayText hover:text-orangePrimary">
                Forgot password?
              </Link>
            </div>
            <div className="bg-blackLight border-grayBorder flex h-13 items-center justify-between gap-3 rounded-xl border px-4">
              <LockIcon className="size-4" />
              <input
                type="text"
                className="placeholder:text-grayDark w-full outline-none placeholder:text-sm"
                placeholder="Enter your password"
              />
              <button className="cursor-pointer">
                <EyeIcon className="size-4" />
              </button>
            </div>
          </div>
        </div>
        <ButtonWithIconPrimary
          title="Sign in"
          icon={<ArrowRightIcon className="text-blackText size-4" />}
        />
      </div>
      <div className="flex items-center justify-between gap-3">
        <div className="bg-grayBorder h-[0.1rem] w-full" />
        <span className="font-geistMono text-grayText shrink-0 text-[0.7rem] tracking-widest uppercase">
          or continue with
        </span>
        <div className="bg-grayBorder h-[0.1rem] w-full" />
      </div>
      <div className="flex flex-col gap-5">
        <LinkWithIconSecondary title="Continue with 42" to="" icon={<FortyTwoIcon />} />
        <LinkWithIconSecondary title="Continue with Google" to="" icon={<GoogleIcon />} />
      </div>
    </div>
  );
}
