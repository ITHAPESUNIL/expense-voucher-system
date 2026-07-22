import { useEffect, useState } from 'react';
import api from '../../api/axios';

export default function DirectorDashboard() {
  const [data, setData] = useState(null);

  useEffect(() => {
    api.get('/dashboard/director').then((res) => setData(res.data.dashboard));
  }, []);

  if (!data) return <p>Loading...</p>;

  const cards = [
    { label: 'Pending Approval', value: data.pendingApprovalCount },
    { label: 'Approved Today', value: data.approvedToday },
    { label: 'Rejected Today', value: data.rejectedToday },
    { label: 'Total Pending Amount', value: `₹${Number(data.totalPendingAmount).toFixed(2)}` },
  ];

  return (
    <div className="page">
      <h1>Director Dashboard</h1>
      <div className="card-grid">
        {cards.map((c) => (
          <div className="stat-card" key={c.label}>
            <div className="stat-value">{c.value ?? 0}</div>
            <div className="stat-label">{c.label}</div>
          </div>
        ))}
      </div>
      <h2>Recent Voucher Activity</h2>
      <table className="voucher-table">
        <thead><tr><th>Voucher #</th><th>Employee</th><th>Status</th><th>Amount</th><th>Updated</th></tr></thead>
        <tbody>
          {data.recentActivity.map((v) => (
            <tr key={v.id}>
              <td>{v.voucher_number}</td><td>{v.employee_name}</td>
              <td>{v.status}</td><td>₹{Number(v.amount).toFixed(2)}</td><td>{v.updated_at}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
