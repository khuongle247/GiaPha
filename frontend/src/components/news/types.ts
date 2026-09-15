export type ReactionType =
  | 'LIKE'
  | 'HEART'
  | 'CARE'
  | 'HAHA'
  | 'WOW'
  | 'SAD'
  | 'ANGRY';

export interface ReactionMeta {
  type: ReactionType;
  emoji: string;
  label: string;
  textColor: string;
  bgColor: string;
}

export const REACTION_CONFIG: Record<ReactionType, ReactionMeta> = {
  LIKE: {
    type: 'LIKE',
    emoji: '👍',
    label: 'Thích',
    textColor: 'text-blue-600 dark:text-blue-400',
    bgColor: 'bg-blue-500/10 hover:bg-blue-500/20',
  },
  HEART: {
    type: 'HEART',
    emoji: '❤️',
    label: 'Yêu thích',
    textColor: 'text-rose-600 dark:text-rose-400',
    bgColor: 'bg-rose-500/10 hover:bg-rose-500/20',
  },
  CARE: {
    type: 'CARE',
    emoji: '🥰',
    label: 'Thương thương',
    textColor: 'text-amber-600 dark:text-amber-400',
    bgColor: 'bg-amber-500/10 hover:bg-amber-500/20',
  },
  HAHA: {
    type: 'HAHA',
    emoji: '😆',
    label: 'Haha',
    textColor: 'text-yellow-600 dark:text-yellow-400',
    bgColor: 'bg-yellow-500/10 hover:bg-yellow-500/20',
  },
  WOW: {
    type: 'WOW',
    emoji: '😮',
    label: 'Wow',
    textColor: 'text-amber-500 dark:text-amber-300',
    bgColor: 'bg-amber-500/10 hover:bg-amber-500/20',
  },
  SAD: {
    type: 'SAD',
    emoji: '😢',
    label: 'Buồn',
    textColor: 'text-amber-600 dark:text-amber-400',
    bgColor: 'bg-amber-500/10 hover:bg-amber-500/20',
  },
  ANGRY: {
    type: 'ANGRY',
    emoji: '😡',
    label: 'Phẫn nộ',
    textColor: 'text-orange-600 dark:text-orange-400',
    bgColor: 'bg-orange-500/10 hover:bg-orange-500/20',
  },
};

export interface NewsAuthor {
  userId: string;
  displayName: string;
  avatar?: string | null;
  role?: string | null;
  personId?: string | null;
  generation?: number | null;
}

export interface NewsCommentItem {
  id: string;
  newsItemId: string;
  parentId?: string | null;
  content: string;
  createdAt: string;
  updatedAt?: string;
  author: NewsAuthor;
  replies?: NewsCommentItem[];
}

export interface NewsPostItem {
  id: string;
  familyTreeId: string;
  title: string;
  content: string;
  coverImage?: string | null;
  published: boolean;
  publishedAt: string | null;
  createdAt: string;
  updatedAt: string;
  authorId: string;
  author: NewsAuthor;
  likeCount: number;
  commentCount: number;
  likedByMe: boolean;
  myReaction?: ReactionType | null;
  reactionCounts?: Record<string, number>;
  topReactions?: ReactionType[];
  comments: NewsCommentItem[];
}

export interface LikerItem {
  userId: string;
  displayName: string;
  avatar?: string | null;
  role?: string | null;
  generation?: number | null;
  reaction?: ReactionType;
  likedAt: string;
}

export function formatRelativeTime(dateStr: string): string {
  if (!dateStr) return '';
  const date = new Date(dateStr);
  const now = new Date();
  const diffMs = now.getTime() - date.getTime();
  const diffSec = Math.floor(diffMs / 1000);
  if (diffSec < 60) return 'Vừa xong';
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${diffMin} phút trước`;
  const diffHours = Math.floor(diffMin / 60);
  if (diffHours < 24) return `${diffHours} giờ trước`;
  const diffDays = Math.floor(diffHours / 24);
  if (diffDays < 7) return `${diffDays} ngày trước`;
  return date.toLocaleDateString('vi-VN', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  });
}

export function getRoleBadge(role?: string | null): { text: string; bg: string; color: string } {
  if (role === 'OWNER') {
    return {
      text: 'Người tạo cây',
      bg: 'bg-amber-500/10 dark:bg-amber-500/20 border-amber-500/30',
      color: 'text-amber-700 dark:text-amber-400',
    };
  }
  if (role === 'ADMIN') {
    return {
      text: 'Quản trị',
      bg: 'bg-indigo-500/10 dark:bg-indigo-500/20 border-indigo-500/30',
      color: 'text-indigo-700 dark:text-indigo-400',
    };
  }
  return {
    text: 'Thành viên',
    bg: 'bg-zinc-500/10 dark:bg-zinc-500/20 border-zinc-500/30',
    color: 'text-zinc-600 dark:text-zinc-400',
  };
}

export function getGenerationBadge(gen?: number | null): string | null {
  if (gen === null || gen === undefined || typeof gen !== 'number' || gen <= 0) {
    return null;
  }
  return `Đời ${gen}`;
}
