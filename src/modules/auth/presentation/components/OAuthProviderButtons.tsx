import { env } from '@/shared/infrastructure/config/env';

export function GoogleLogoSvg() {
  return (
    <svg
      width="20"
      height="20"
      viewBox="0 0 24 24"
      aria-hidden="true"
      focusable="false"
      className="shrink-0"
    >
      <path
        fill="#4285F4"
        d="M23.49 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.47a5.54 5.54 0 0 1-2.4 3.63v3.01h3.88c2.27-2.09 3.54-5.17 3.54-8.88Z"
      />
      <path
        fill="#34A853"
        d="M12 24c3.24 0 5.95-1.07 7.94-2.91l-3.88-3.01c-1.07.72-2.44 1.15-4.06 1.15-3.12 0-5.77-2.11-6.72-4.95H1.27v3.11A12 12 0 0 0 12 24Z"
      />
      <path
        fill="#FBBC05"
        d="M5.28 14.28A7.2 7.2 0 0 1 4.9 12c0-.79.14-1.56.38-2.28V6.61H1.27A12 12 0 0 0 0 12c0 1.94.46 3.77 1.27 5.39l4.01-3.11Z"
      />
      <path
        fill="#EA4335"
        d="M12 4.77c1.76 0 3.34.61 4.58 1.79l3.44-3.44C17.95 1.19 15.24 0 12 0A12 12 0 0 0 1.27 6.61l4.01 3.11C6.23 6.88 8.88 4.77 12 4.77Z"
      />
    </svg>
  );
}

export function FacebookLogoSvg() {
  return (
    <svg
      width="20"
      height="20"
      viewBox="0 0 24 24"
      aria-hidden="true"
      focusable="false"
      className="shrink-0"
    >
      <circle cx="12" cy="12" r="12" fill="#1877F2" />
      <path
        fill="#FFFFFF"
        d="M16.67 15.47 17.2 12h-3.33V9.75c0-.95.46-1.88 1.96-1.88h1.52V4.91S15.97 4.67 14.66 4.67c-2.75 0-4.55 1.67-4.55 4.69V12H7.06v3.47h3.05V23.87a12.1 12.1 0 0 0 3.76 0v-8.4h2.8Z"
      />
    </svg>
  );
}

interface OAuthProviderButtonsProps {
  mode: 'login' | 'register' | 'link';
  onSelectProvider?: (provider: 'google' | 'facebook') => void;
}

const providerItemClasses =
  'inline-flex min-h-11 items-center justify-center gap-2.5 rounded-lg border border-[var(--border-strong)] bg-[var(--bg-surface)] px-4 py-2 text-sm font-semibold text-[var(--text-primary)] transition-colors hover:bg-[var(--bg-subtle)]';

export function OAuthProviderButtons({ mode, onSelectProvider }: OAuthProviderButtonsProps) {
  const googleLabel = mode === 'link' ? 'Vincular con Google' : 'Google';
  const facebookLabel = mode === 'link' ? 'Vincular con Facebook' : 'Facebook';

  if (onSelectProvider) {
    return (
      <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
        <button
          type="button"
          onClick={() => onSelectProvider('google')}
          className={providerItemClasses}
        >
          <GoogleLogoSvg />
          <span>{googleLabel}</span>
        </button>
        <button
          type="button"
          onClick={() => onSelectProvider('facebook')}
          className={providerItemClasses}
        >
          <FacebookLogoSvg />
          <span>{facebookLabel}</span>
        </button>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
      <a href={`${env.apiBaseUrl}/oauth2/authorization/google`} className={providerItemClasses}>
        <GoogleLogoSvg />
        <span>{googleLabel}</span>
      </a>
      <a href={`${env.apiBaseUrl}/oauth2/authorization/facebook`} className={providerItemClasses}>
        <FacebookLogoSvg />
        <span>{facebookLabel}</span>
      </a>
    </div>
  );
}
