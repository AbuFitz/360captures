/** Team photo, or the person's initial. Customers never get one. */
export function Avatar({ id, name, has, size = 40 }: { id: string; name: string; has?: boolean; size?: number }) {
  const style = { width: size, height: size, fontSize: Math.round(size * 0.42) };
  return has
    // eslint-disable-next-line @next/next/no-img-element
    ? <img className="avatar" src={`/api/avatar/${id}`} alt="" width={size} height={size} style={style} />
    : <span className="avatar" aria-hidden="true" style={style}>{name.trim().charAt(0).toUpperCase()}</span>;
}
