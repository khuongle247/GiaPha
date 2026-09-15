import { create } from 'zustand';

export type PlatformRole = 'USER' | 'SUPER_ADMIN';

export interface MembershipInfo {
  id?: string;
  role: 'OWNER' | 'ADMIN' | 'EDITOR' | 'VIEWER';
  personId?: string | null;
  person?: {
    id: string;
    firstName: string;
    lastName?: string | null;
    generation?: number;
  } | null;
  familyTree: {
    id: string;
    name: string;
    slug: string;
    surname?: string | null;
    coverImage?: string | null;
    privacy: 'PRIVATE' | 'FAMILY_ONLY' | 'PUBLIC';
  };
}

export interface User {
  id: string;
  email: string;
  fullName?: string | null;
  avatar?: string | null;
  role: PlatformRole;
  memberships?: MembershipInfo[];
}

interface AuthState {
  user: User | null;
  token: string | null;
  isAuthenticated: boolean;
  login: (user: User, token: string) => void;
  logout: () => void;
  setUser: (user: User) => void;
  updateUser: (patch: Partial<User>) => void;
  updateTreeCover: (ftId: string, coverImage: string | null) => void;
  updateMemberPerson: (ftId: string, personId: string | null, person?: any) => void;
  setMemberships: (memberships: MembershipInfo[]) => void;
}

export const useAuthStore = create<AuthState>((set) => {
  const savedToken = localStorage.getItem('giapha_token');
  let savedUser: User | null = null;
  try {
    const userStr = localStorage.getItem('giapha_user');
    if (userStr) savedUser = JSON.parse(userStr);
  } catch (e) {
    console.error('Failed to parse user from localStorage', e);
  }

  return {
    user: savedUser,
    token: savedToken,
    isAuthenticated: !!savedToken,
    login: (user, token) => {
      localStorage.setItem('giapha_token', token);
      localStorage.setItem('giapha_user', JSON.stringify(user));
      set({ user, token, isAuthenticated: true });
    },
    logout: () => {
      localStorage.removeItem('giapha_token');
      localStorage.removeItem('giapha_user');
      set({ user: null, token: null, isAuthenticated: false });
    },
    setUser: (user) => {
      localStorage.setItem('giapha_user', JSON.stringify(user));
      set({ user });
    },
    updateUser: (patch) => {
      set((state) => {
        if (!state.user) return {};
        const updated = { ...state.user, ...patch };
        localStorage.setItem('giapha_user', JSON.stringify(updated));
        return { user: updated };
      });
    },
    updateTreeCover: (ftId, coverImage) => {
      set((state) => {
        if (!state.user?.memberships) return {};
        const updatedMemberships = state.user.memberships.map((m) =>
          m.familyTree.id === ftId
            ? { ...m, familyTree: { ...m.familyTree, coverImage } }
            : m
        );
        const updated = { ...state.user, memberships: updatedMemberships };
        localStorage.setItem('giapha_user', JSON.stringify(updated));
        return { user: updated };
      });
    },
    updateMemberPerson: (ftId, personId, person) => {
      set((state) => {
        if (!state.user?.memberships) return {};
        const updatedMemberships = state.user.memberships.map((m) =>
          m.familyTree.id === ftId
            ? { ...m, personId, person: person ?? (personId ? m.person : null) }
            : m
        );
        const updated = { ...state.user, memberships: updatedMemberships };
        localStorage.setItem('giapha_user', JSON.stringify(updated));
        return { user: updated };
      });
    },
    setMemberships: (memberships) => {
      set((state) => {
        if (!state.user) return {};
        const updated = { ...state.user, memberships };
        localStorage.setItem('giapha_user', JSON.stringify(updated));
        return { user: updated };
      });
    },
  };
});

/** Vai trò của user hiện tại trong một gia phả cụ thể */
export function roleIn(user: User | null, ftId: string): string | null {
  const m = user?.memberships?.find((x) => x.familyTree.id === ftId);
  return m?.role ?? null;
}

