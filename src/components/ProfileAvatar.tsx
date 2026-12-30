import type { Profile } from '@/types';

/** A profile's emoji, or its initials when none was picked. Sizing comes from the parent. */
export function ProfileAvatar({ profile }: { profile: Pick<Profile, 'name' | 'avatar'> | null }) {
  if (profile?.avatar) return <span aria-hidden="true">{profile.avatar}</span>;
  const initials = (profile?.name ?? '?')
    .split(' ')
    .map((word) => word[0])
    .join('')
    .toUpperCase()
    .slice(0, 2);
  return (
    <span aria-hidden="true" className="font-semibold text-accent">
      {initials}
    </span>
  );
}
