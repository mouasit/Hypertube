import { twMerge } from 'tailwind-merge';

export function GlobeIcon({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
      stroke="currentColor"
      className={twMerge('text-grayText size-6 shrink-0', className)}
    >
      <circle cx="12" cy="12" r="10" />
      <line x1="2" y1="12" x2="22" y2="12" />
      <path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z" />
    </svg>
  );
}

export function ChevDownIcon({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      stroke="currentColor"
      className={twMerge('text-grayText size-6 shrink-0', className)}
    >
      <polyline points="6 9 12 15 18 9" />
    </svg>
  );
}

export function SearchIcon({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
      stroke="currentColor"
      className={twMerge('text-grayText size-6 shrink-0', className)}
    >
      <circle cx="11" cy="11" r="7" />
      <line x1="21" y1="21" x2="16.65" y2="16.65" />
    </svg>
  );
}

export function CloseIcon({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      stroke="currentColor"
      className={twMerge('text-grayText size-6 shrink-0', className)}
    >
      <line x1="18" y1="6" x2="6" y2="18" />
      <line x1="6" y1="6" x2="18" y2="18" />
    </svg>
  );
}

export function UserIcon({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
      stroke="currentColor"
      className={twMerge('text-grayText size-6 shrink-0', className)}
    >
      <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
      <circle cx="12" cy="7" r="4" />
    </svg>
  );
}

export function LockIcon({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
      stroke="currentColor"
      className={twMerge('text-grayText size-6 shrink-0', className)}
    >
      <rect x="3" y="11" width="18" height="11" rx="2" />
      <path d="M7 11V7a5 5 0 0 1 10 0v4" />
    </svg>
  );
}

export function EyeIcon({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
      stroke="currentColor"
      className={twMerge('text-grayText size-6 shrink-0', className)}
    >
      <path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7-10-7-10-7z" />
      <circle cx="12" cy="12" r="3" />
    </svg>
  );
}

export function EyeOffIcon({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
      stroke="currentColor"
      className={twMerge('text-grayText size-6 shrink-0', className)}
    >
      <path d="M9.88 9.88a3 3 0 1 0 4.24 4.24" />
      <path d="M10.73 5.08A10.43 10.43 0 0 1 12 5c6.5 0 10 7 10 7a13.16 13.16 0 0 1-1.67 2.68" />
      <path d="M6.61 6.61A13.526 13.526 0 0 0 2 12s3.5 7 10 7a9.74 9.74 0 0 0 5.39-1.61" />
      <line x1="2" y1="2" x2="22" y2="22" />
    </svg>
  );
}

export function ArrowRightIcon({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      stroke="currentColor"
      className={twMerge('text-grayText size-6 shrink-0', className)}
    >
      <line x1="5" y1="12" x2="19" y2="12" />
      <polyline points="12 5 19 12 12 19" />
    </svg>
  );
}

export function FortyTwoIcon({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 896 630"
      xmlns="http://www.w3.org/2000/svg"
      fill="none"
      className={twMerge('size-6 shrink-0 fill-white', className)}
    >
      <path d="M0 463.7H330.1V629.1H494.8V330.2H165.3L494.8 0H330.1L0 330.2V463.7Z" />
      <path d="M565.9 165.3L730.7 0H565.9V165.3Z" />
      <path d="M730.7 165.3L565.9 330.2V495H730.7V330.2L896 165.3V0H730.7V165.3Z" />
      <path d="M896 330.2L730.7 495H896V330.2Z" />
    </svg>
  );
}

export function GoogleIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={twMerge('text-grayText size-6 shrink-0', className)}>
      <path
        fill="#4285F4"
        d="M23.766 12.276c0-.818-.074-1.606-.209-2.361H12.24v4.51h6.482a5.54 5.54 0 0 1-2.402 3.612v3.008h3.877c2.269-2.09 3.579-5.166 3.579-8.769z"
      />
      <path
        fill="#34A853"
        d="M12.24 24c3.24 0 5.956-1.075 7.941-2.908l-3.877-3.008c-1.076.72-2.451 1.144-4.064 1.144-3.127 0-5.772-2.112-6.719-4.952H1.517v3.113C3.492 21.298 7.545 24 12.24 24z"
      />
      <path
        fill="#FBBC05"
        d="M5.521 14.276a7.18 7.18 0 0 1-.373-2.276c0-.79.136-1.559.373-2.276V6.611H1.517A11.988 11.988 0 0 0 .24 12c0 1.936.463 3.768 1.277 5.389l4.004-3.113z"
      />
      <path
        fill="#EA4335"
        d="M12.24 4.771c1.763 0 3.345.606 4.588 1.796l3.441-3.441C18.192 1.186 15.476 0 12.24 0 7.545 0 3.492 2.702 1.517 6.611l4.004 3.113c.947-2.84 3.592-4.953 6.719-4.953z"
      />
    </svg>
  );
}

export function CameraIcon({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
      stroke="currentColor"
      className={twMerge('text-grayText size-6 shrink-0', className)}
    >
      <path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z" />
      <circle cx="12" cy="13" r="4" />
    </svg>
  );
}

export function PlusIcon({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
      stroke="currentColor"
      className={twMerge('text-grayText size-6 shrink-0', className)}
    >
      <line x1="12" y1="5" x2="12" y2="19" />
      <line x1="5" y1="12" x2="19" y2="12" />
    </svg>
  );
}

export function MailIcon({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
      stroke="currentColor"
      className={twMerge('text-grayText size-6 shrink-0', className)}
    >
      <rect x="2" y="4" width="20" height="16" rx="2" />
      <path d="m22 7-10 6L2 7" />
    </svg>
  );
}

export function MenuIcon({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      stroke="currentColor"
      className={twMerge('text-grayText size-6 shrink-0', className)}
    >
      <line x1="3" y1="6" x2="21" y2="6" />
      <line x1="3" y1="12" x2="21" y2="12" />
      <line x1="3" y1="18" x2="21" y2="18" />
    </svg>
  );
}

export function LogoutIcon({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
      stroke="currentColor"
      className={twMerge('text-grayText size-6 shrink-0', className)}
    >
      <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
      <polyline points="16 17 21 12 16 7" />
      <line x1="21" y1="12" x2="9" y2="12" />
    </svg>
  );
}

export function SettingsIcon({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
      stroke="currentColor"
      className={twMerge('text-grayText size-6 shrink-0', className)}
    >
      <circle cx="12" cy="12" r="3" />
      <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z" />
    </svg>
  );
}

export function StarIcon({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="currentColor"
      className={twMerge('text-grayText size-6 shrink-0', className)}
    >
      <path d="M12 2.6l2.9 5.88 6.49.95-4.7 4.58 1.11 6.46L12 17.42l-5.8 3.05 1.11-6.46-4.7-4.58 6.49-.95L12 2.6z" />
    </svg>
  );
}

export function PlayIcon({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="currentColor"
      className={twMerge('text-grayText size-6 shrink-0', className)}
    >
      <path d="M8 5v14l11-7z" />
    </svg>
  );
}

export function ClockIcon({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
      stroke="currentColor"
      className={twMerge('text-grayText size-6 shrink-0', className)}
    >
      <circle cx="12" cy="12" r="10" />
      <polyline points="12 6 12 12 16 14" />
    </svg>
  );
}

export function WatchedIcon({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="currentColor"
      className={twMerge('text-grayText size-6 shrink-0', className)}
    >
      <path
        fillRule="evenodd"
        d="M12 4.5c-4.7 0-8.6 3-10.2 7.1a1.1 1.1 0 0 0 0 .8C3.4 16.5 7.3 19.5 12 19.5s8.6-3 10.2-7.1a1.1 1.1 0 0 0 0-.8C20.6 7.5 16.7 4.5 12 4.5Zm0 12a4.5 4.5 0 1 1 0-9 4.5 4.5 0 0 1 0 9Z"
      />
      <circle cx="12" cy="12" r="2.25" />
    </svg>
  );
}

export function CopyIcon({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
      stroke="currentColor"
      className={twMerge('size-4 shrink-0', className)}
    >
      <rect x="9" y="9" width="12" height="12" rx="2.5" />
      <path d="M5 15H4.5A1.5 1.5 0 0 1 3 13.5v-9A1.5 1.5 0 0 1 4.5 3h9A1.5 1.5 0 0 1 15 4.5V5" />
    </svg>
  );
}

export function CheckIcon({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      stroke="currentColor"
      className={twMerge('size-4 shrink-0', className)}
    >
      <path d="M5 12.5l4.5 4.5L19 7.5" />
    </svg>
  );
}

function PlayerSvg({
  className,
  isFilled,
  children,
}: {
  className?: string;
  isFilled?: boolean;
  children: React.ReactNode;
}) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill={isFilled ? 'currentColor' : 'none'}
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      stroke={isFilled ? 'none' : 'currentColor'}
      className={twMerge('text-whiteText size-6 shrink-0', className)}
    >
      {children}
    </svg>
  );
}

export function PlayerPlayIcon({ className }: { className?: string }) {
  return (
    <PlayerSvg className={className} isFilled>
      <path d="M7 5.1v13.8a1.2 1.2 0 0 0 1.84 1.02l10.9-6.9a1.2 1.2 0 0 0 0-2.04L8.84 4.08A1.2 1.2 0 0 0 7 5.1z" />
    </PlayerSvg>
  );
}

export function PlayerPauseIcon({ className }: { className?: string }) {
  return (
    <PlayerSvg className={className} isFilled>
      <rect x="6" y="4.5" width="4.2" height="15" rx="1.4" />
      <rect x="13.8" y="4.5" width="4.2" height="15" rx="1.4" />
    </PlayerSvg>
  );
}

export function PlayerVolumeHighIcon({ className }: { className?: string }) {
  return (
    <PlayerSvg className={className}>
      <path d="M11 5.5 6.5 9H4a1 1 0 0 0-1 1v4a1 1 0 0 0 1 1h2.5l4.5 3.5z" />
      <path d="M15.5 9a4.5 4.5 0 0 1 0 6" />
      <path d="M18.5 6a8.5 8.5 0 0 1 0 12" />
    </PlayerSvg>
  );
}

export function PlayerVolumeLowIcon({ className }: { className?: string }) {
  return (
    <PlayerSvg className={className}>
      <path d="M11 5.5 6.5 9H4a1 1 0 0 0-1 1v4a1 1 0 0 0 1 1h2.5l4.5 3.5z" />
      <path d="M15.5 9a4.5 4.5 0 0 1 0 6" />
    </PlayerSvg>
  );
}

export function PlayerVolumeOffIcon({ className }: { className?: string }) {
  return (
    <PlayerSvg className={className}>
      <path d="M11 5.5 6.5 9H4a1 1 0 0 0-1 1v4a1 1 0 0 0 1 1h2.5l4.5 3.5z" />
      <path d="m16 9.5 5 5" />
      <path d="m21 9.5-5 5" />
    </PlayerSvg>
  );
}

export function PlayerSubtitlesIcon({ className }: { className?: string }) {
  return (
    <PlayerSvg className={className}>
      <rect x="2" y="4" width="20" height="16" rx="4" />
      <path d="M6.5 11h3" />
      <path d="M12 11h5.5" />
      <path d="M6.5 15h6.5" />
      <path d="M15.5 15h2" />
    </PlayerSvg>
  );
}

export function PlayerEnterFullscreenIcon({ className }: { className?: string }) {
  return (
    <PlayerSvg className={className}>
      <path d="M4 9V5.5A1.5 1.5 0 0 1 5.5 4H9" />
      <path d="M15 4h3.5A1.5 1.5 0 0 1 20 5.5V9" />
      <path d="M20 15v3.5a1.5 1.5 0 0 1-1.5 1.5H15" />
      <path d="M9 20H5.5A1.5 1.5 0 0 1 4 18.5V15" />
    </PlayerSvg>
  );
}

export function PlayerExitFullscreenIcon({ className }: { className?: string }) {
  return (
    <PlayerSvg className={className}>
      <path d="M9 4v3.5A1.5 1.5 0 0 1 7.5 9H4" />
      <path d="M20 9h-3.5A1.5 1.5 0 0 1 15 7.5V4" />
      <path d="M15 20v-3.5a1.5 1.5 0 0 1 1.5-1.5H20" />
      <path d="M4 15h3.5A1.5 1.5 0 0 1 9 16.5V20" />
    </PlayerSvg>
  );
}
