type GitHubIconProps = {
  className?: string;
};

export function GitHubIcon({ className }: GitHubIconProps) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={className}
    >
      <path d="M15 22v-4a4.8 4.8 0 0 0-1-3.5c3 0 6-2 6-5.5.08-1.25-.27-2.48-1-3.5.28-.08.56-.2.81-.4-.04.24-.04.48-.01.72 0 .32.04.64.12.94.08.3.2.58.36.84.16.26.36.5.6.7.24.2.52.36.84.48.32.12.66.18 1 .18-.68 1.02-1.68 1.5-2.68 1.5a4.8 4.8 0 0 0-1 3.5V22" />
      <path d="M9 18c-4.51 2-5-2-7-2" />
    </svg>
  );
}
