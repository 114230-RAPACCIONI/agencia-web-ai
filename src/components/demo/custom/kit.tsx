/** Aviso obligatorio en páginas con imágenes generadas o de banco: no son fotos del negocio. */
export function IllustrativeNote({ className = "" }: { className?: string }) {
  return (
    <p className={className}>
      Imágenes ilustrativas: se reemplazan por fotos del negocio antes de publicar el sitio.
    </p>
  );
}
