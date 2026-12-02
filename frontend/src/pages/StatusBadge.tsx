const LABELS: Record<string, string> = {
  pending: 'En attente', paid: 'Payée', failed: 'Échec', shipped: 'Expédiée', delivered: 'Livrée'
};

const StatusBadge = ({ status }: { status: string }) => (
  <span className={`badge badge--${status}`}>{LABELS[status] || status}</span>
);

export default StatusBadge;
