/** Tampilan sementara saat undangan dimuat (ringan, tanpa JS). */
export function InvitationLoading() {
  return (
    <div className="flex min-h-dvh flex-col items-center justify-center gap-3 bg-ivory text-navy-900" role="status">
      <span className="size-10 animate-spin rounded-full border-2 border-gold-500 border-t-transparent" aria-hidden />
      <p className="text-body-sm">Membuka undangan…</p>
    </div>
  );
}
