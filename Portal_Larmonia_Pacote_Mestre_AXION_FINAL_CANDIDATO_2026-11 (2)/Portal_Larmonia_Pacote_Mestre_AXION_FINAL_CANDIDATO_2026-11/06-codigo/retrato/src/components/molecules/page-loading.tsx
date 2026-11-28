/** Estado de carregamento no padrão Stitch (S01): texto anunciado + esqueleto. */
export function PageLoading({ label = "Carregando portal…" }: { label?: string }) {
  return (
    <div className="page-loading" aria-busy="true">
      <p role="status" className="page-loading-label">
        <span className="page-loading-spinner" aria-hidden />
        {label}
      </p>
      <div className="skeleton" aria-hidden>
        <span className="sk sk-title" />
        <span className="sk sk-line" />
        <div className="sk-grid">
          <span className="sk sk-card" />
          <span className="sk sk-card" />
          <span className="sk sk-card" />
        </div>
        <span className="sk sk-block" />
      </div>
    </div>
  );
}
