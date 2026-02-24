export default function StockBadge({ current, min }) {
  if (current <= 0) {
    return <span className="badge-red">Agotado</span>;
  }
  if (current <= min) {
    return <span className="badge-yellow">Bajo</span>;
  }
  return <span className="badge-green">OK</span>;
}
