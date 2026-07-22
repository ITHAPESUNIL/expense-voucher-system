import { useEffect, useState } from 'react';
import api from '../../api/axios';

export default function EmployeeDashboard() {
  const [data, setData] = useState(null);

  useEffect(() => {
    api.get('/dashboard/employee').then((res) => setData(res.data.dashboard));
  }, []);

  if (!data) return <p>Loading...</p>;

  const cards = [
    { label: 'Total Vouchers', value: data.totalVouchers },
    { label: 'Draft', value: data.draftVouchers },
    { label: 'Pending Approval', value: data.pendingApproval },
    { label: 'Approved', value: data.approvedVouchers },
    { label: 'Rejected', value: data.rejectedVouchers },
    { label: 'Total Amount Claimed', value: `₹${Number(data.totalAmountClaimed).toFixed(2)}` },
  ];

  return (
    <div className="page">
      <h1>My Dashboard</h1>
      <div className="card-grid">
        {cards.map((c) => (
          <div className="stat-card" key={c.label}>
            <div className="stat-value">{c.value ?? 0}</div>
            <div className="stat-label">{c.label}</div>
          </div>
        ))}
      </div>
    </div>
  );
}
