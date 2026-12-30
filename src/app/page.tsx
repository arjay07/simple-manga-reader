'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useProfile } from '@/components/ProfileProvider';
import ProfileForm from '@/components/Profile/ProfileForm';
import ProfileEditModal from '@/components/Profile/ProfileEditModal';
import { ProfileAvatar } from '@/components/ProfileAvatar';
import { buttonStyles } from '@/components/ui/button-styles';
import { PencilIcon, PlusIcon } from '@/components/ui/icons';
import { apiUrl } from '@/lib/basePath';
import type { Profile } from '@/types';

const TILE =
  'relative flex h-28 w-28 items-center justify-center rounded-3xl text-5xl transition group-hover:ring-2 group-hover:ring-accent group-active:scale-95 md:h-32 md:w-32 md:text-6xl';

export default function ProfileSelector() {
  const router = useRouter();
  const { setActiveProfile } = useProfile();
  const [profiles, setProfiles] = useState<Profile[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [manageMode, setManageMode] = useState(false);
  const [editingProfile, setEditingProfile] = useState<Profile | null>(null);

  useEffect(() => {
    fetch(apiUrl('/api/profiles'))
      .then((res) => {
        if (!res.ok) throw new Error('Failed to fetch profiles');
        return res.json();
      })
      .then((data: Profile[]) => {
        setProfiles(data);
      })
      .catch(() => {
        setProfiles([]);
      })
      .finally(() => {
        setLoading(false);
      });
  }, []);

  const handleProfileTap = (profile: Profile) => {
    if (manageMode) {
      setEditingProfile(profile);
    } else {
      setActiveProfile(profile);
      router.push('/library');
    }
  };

  const handleProfileCreated = (profile: Profile) => {
    setProfiles((prev) => [...prev, profile]);
    setShowForm(false);
  };

  const handleProfileUpdated = (updated: Profile) => {
    setProfiles((prev) => prev.map((p) => (p.id === updated.id ? updated : p)));
    setEditingProfile(null);
  };

  const handleProfileDeleted = (id: number) => {
    setProfiles((prev) => {
      const next = prev.filter((p) => p.id !== id);
      if (next.length === 0) setManageMode(false);
      return next;
    });
    setEditingProfile(null);
  };

  if (loading) return <div className="min-h-dvh bg-background" />;

  const hasProfiles = profiles.length > 0;
  const showFormDirectly = !hasProfiles && !showForm;

  return (
    <div className="flex min-h-dvh flex-col items-center justify-center bg-background px-4 py-10">
      {showForm || showFormDirectly ? (
        <div className="flex flex-col items-center gap-6">
          {!hasProfiles && (
            <div className="text-center space-y-2 mb-2">
              <h1 className="text-3xl font-bold text-foreground">Welcome!</h1>
              <p className="text-muted">Create your first profile to get started.</p>
            </div>
          )}
          {hasProfiles && <h1 className="text-3xl font-bold text-foreground">Add a profile</h1>}
          <ProfileForm
            onCreated={handleProfileCreated}
            onCancel={hasProfiles ? () => setShowForm(false) : undefined}
          />
        </div>
      ) : (
        <div className="flex flex-col items-center gap-10">
          <h1 className="text-3xl font-bold tracking-tight md:text-4xl">
            {manageMode ? 'Manage profiles' : "Who's reading?"}
          </h1>

          <div className="flex flex-wrap items-start justify-center gap-x-4 gap-y-8">
            {profiles.map((profile) => (
              <button
                key={profile.id}
                onClick={() => handleProfileTap(profile)}
                aria-label={manageMode ? `Edit ${profile.name}` : `Read as ${profile.name}`}
                className="group flex w-32 flex-col items-center gap-3 rounded-2xl md:w-36"
              >
                <span className={`${TILE} bg-surface-elevated`}>
                  <ProfileAvatar profile={profile} />
                  {manageMode && (
                    <span className="absolute -bottom-1.5 -right-1.5 flex h-9 w-9 items-center justify-center rounded-full border-4 border-background bg-accent text-accent-foreground">
                      <PencilIcon size={14} />
                    </span>
                  )}
                </span>
                <span className="w-full truncate text-center text-base font-medium">
                  {profile.name}
                </span>
              </button>
            ))}

            {!manageMode && (
              <button
                onClick={() => setShowForm(true)}
                className="group flex w-32 flex-col items-center gap-3 rounded-2xl md:w-36"
              >
                <span className={`${TILE} border-2 border-dashed border-border text-muted`}>
                  <PlusIcon size={32} />
                </span>
                <span className="text-base font-medium text-muted">Add profile</span>
              </button>
            )}
          </div>

          <button onClick={() => setManageMode((m) => !m)} className={buttonStyles.ghost}>
            {manageMode ? 'Done' : 'Manage profiles'}
          </button>
        </div>
      )}

      {editingProfile && (
        <ProfileEditModal
          profile={editingProfile}
          onClose={() => setEditingProfile(null)}
          onUpdated={handleProfileUpdated}
          onDeleted={handleProfileDeleted}
        />
      )}
    </div>
  );
}
