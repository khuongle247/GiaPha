/**
 * Helper chuẩn hóa và bảo vệ đường dẫn chuyển tiếp (Safe Continue URL)
 * Ngăn chặn tuyệt đối lỗ hổng Open Redirect (external URL, protocol-relative, pseudo-protocol, encoded bypasses)
 */
export function getSafeContinueUrl(rawUrl: string | null | undefined): string {
  if (!rawUrl || typeof rawUrl !== 'string') return '/dashboard';
  const trimmed = rawUrl.trim();

  // Bắt buộc phải bắt đầu bằng '/' và không được là '//' hay '/\'
  if (!trimmed.startsWith('/') || trimmed.startsWith('//') || trimmed.startsWith('/\\')) {
    return '/dashboard';
  }

  // Chặn pseudo-protocols
  const lower = trimmed.toLowerCase();
  if (
    lower.includes('javascript:') ||
    lower.includes('data:') ||
    lower.includes('vbscript:') ||
    lower.includes('\0')
  ) {
    return '/dashboard';
  }

  // Chặn các biến thể URL-encoded
  try {
    const decoded = decodeURIComponent(trimmed);
    if (
      decoded.startsWith('//') ||
      decoded.startsWith('/\\') ||
      decoded.toLowerCase().includes('javascript:') ||
      decoded.toLowerCase().includes('data:') ||
      decoded.toLowerCase().includes('vbscript:')
    ) {
      return '/dashboard';
    }
  } catch {
    return '/dashboard';
  }

  return trimmed;
}
