import { create } from 'zustand';

interface User {
  id: string;
  email: string;
  role: 'GUEST' | 'MEMBER' | 'ADMIN' | 'SUPER_ADMIN';
  member?: any;
}

interface AuthState {
  user: User | null;
  token: string | null;
  isAuthenticated: boolean;
  login: (user: User, token: string) => void;
  logout: () => void;
  updateUserMember: (member: any) => void;
}

export const useAuthStore = create<AuthState>((set) => {
  // Try to load initial state from localStorage
  const savedToken = localStorage.getItem('giapha_token');
  let savedUser: User | null = null;
  try {
    const userStr = localStorage.getItem('giapha_user');
    if (userStr) {
      savedUser = JSON.parse(userStr);
    }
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
    updateUserMember: (member) => {
      set((state) => {
        if (!state.user) return {};
        const updatedUser = { ...state.user, member };
        localStorage.setItem('giapha_user', JSON.stringify(updatedUser));
        return { user: updatedUser };
      });
    },
  };
});
