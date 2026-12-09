type ShowProps = { if: unknown; children: React.ReactNode };

function Show({ if: condition, children }: ShowProps) {
  if (condition) return children;
  return null;
}

export default Show;
