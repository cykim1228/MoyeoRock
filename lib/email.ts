// 이메일 정규화 + 마스킹 — 서버는 정규화된 값만 저장, 응답은 마스킹된 값만 노출

export function normalizeEmail(email: string): string {
  return email.trim().toLowerCase();
}

// 마스킹: 첫 1~2자만 남기고 *로 가림. 도메인은 그대로 노출.
//   "abcdef@gmail.com" -> "ab***@gmail.com"
//   "ab@x.com" -> "a***@x.com"
//   "a@x.com" -> "*@x.com"
export function maskEmail(email: string): string {
  const at = email.indexOf('@');
  if (at <= 0) return '***';
  const local = email.slice(0, at);
  const domain = email.slice(at);
  if (local.length <= 1) return `*${domain}`;
  if (local.length <= 2) return `${local[0]}***${domain}`;
  return `${local.slice(0, 2)}***${domain}`;
}
