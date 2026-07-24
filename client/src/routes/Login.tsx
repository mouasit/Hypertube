import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRightIcon, FortyTwoIcon, GoogleIcon, LockIcon, UserIcon } from '../components/Icons';
import { isValidPassword, isValidUsername } from '../Helpers';
import { ButtonWithIconPrimary } from '../layouts/Buttons';
import { InputPasswordWithIcon, InputWithIcon } from '../layouts/Inputs';
import { LinkWithIconSecondary } from '../layouts/Links';

export default function Login() {
  const [username, setUsername] = useState<string>('');
  const [password, setPassword] = useState<string>('');
  const [formTrail, setFormTrail] = useState<boolean>(false);

  const errorUsernameMessage: string | null = isValidUsername(username);
  const errorPasswordMessage: string | null = isValidPassword(password);

  function handleClickSignIn() {
    setFormTrail(true);
    if (!errorUsernameMessage && !errorPasswordMessage) {
      console.info('username:', username);
      console.info('password:', password);
    }
  }
  return (
    <form className="mx-auto flex w-full flex-1 flex-col justify-center gap-8 sm:w-100">
      <div className="flex flex-col gap-4">
        <h1 className="font-bricolageGrotesque text-4xl">Sign in</h1>
        <h2 className="flex items-center gap-1.5 text-sm">
          <span className="text-grayText">New here?</span>
          <Link to={'/register'} className="hover:text-orangePrimary underline underline-offset-4">
            Create an account
          </Link>
        </h2>
      </div>
      <div className="flex flex-col gap-5">
        <InputWithIcon
          label="Username"
          placeholder="Enter your username"
          icon={<UserIcon className="size-[1.2rem]" />}
          setValue={setUsername}
          errorMessage={errorUsernameMessage}
          formTrail={formTrail}
        />
        <InputPasswordWithIcon
          label="Password"
          placeholder="Enter your password"
          icon={<LockIcon className="size-4" />}
          setValue={setPassword}
          errorMessage={errorPasswordMessage}
          formTrail={formTrail}
          forgetPassword={true}
        />
        <ButtonWithIconPrimary
          type="submit"
          title="Sign in"
          icon={<ArrowRightIcon className="text-blackText size-4" />}
          onClick={handleClickSignIn}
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
        <LinkWithIconSecondary
          title="Continue with Google"
          to=""
          icon={<GoogleIcon className="size-5" />}
        />
      </div>
    </form>
  );
}
