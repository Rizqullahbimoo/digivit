/** Aturan kata sandi klien (aman dipakai di browser maupun server). */
export const PASSWORD_MIN = 8;
export const PASSWORD_MAX = 72;

export function passwordProblem(password: string): string | null {
  if (password.length < PASSWORD_MIN) return `Kata sandi minimal ${PASSWORD_MIN} karakter.`;
  if (password.length > PASSWORD_MAX) return `Kata sandi maksimal ${PASSWORD_MAX} karakter.`;
  if (!/[A-Za-z]/.test(password) || !/\d/.test(password)) return "Kata sandi harus berisi huruf dan angka.";
  return null;
}
