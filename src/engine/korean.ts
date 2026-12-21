/** 받침 유무에 따라 조사 선택: josa('슬라임', '이', '가') → '이' */
export function josa(word: string, withBatchim: string, without: string): string {
  const code = word.charCodeAt(word.length - 1) - 0xac00
  if (code < 0 || code > 11171) return without
  return code % 28 !== 0 ? withBatchim : without
}
