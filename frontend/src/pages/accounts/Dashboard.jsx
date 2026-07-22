import { useEffect, useState } from 'react';
import api from '../../api/axios';

export default function AccountsDashboard() {
  const [data, setData] = useState(null);

  useEffect(() => {
    api.get('/dashboard/accounts').then((res) => setData(res.data.dashboard));
  }, []);

  if (!data) return <p>Loading...</p>;

  const cards = [
    { label: 'Total Vouchers', value: data.totalVouchers },
    { label: 'Pending Approval', value: data.pendingApproval },
    { label: 'Approved', value: data.approvedVouchers },
    { label: 'Rejected', value: data.rejectedVouchers },
    { label: 'Total Approved Expense', value: `₹${Number(data.totalApprovedExpenseAmount).toFixed(2)}` },
  ];

  return (
    <div className="page">
      <h1>Accounts Dashboard</h1>
      <div className="card-grid">
        {cards.map((c) => (
          <div className="stat-card" key={c.label}>
            <div className="stat-value">{c.value ?? 0}</div>
            <div className="stat-label">{c.label}</div>
          </div>
        ))}
      </div>
      <h2>Recent Approved Vouchers</h2>
      <table className="voucher-table">
        <thead><tr><th>Voucher #</th><th>Employee</th><th>Amount</th><th>Approved On</th></tr></thead>
        <tbody>
          {data.recentApprovedVouchers.map((v) => (
            <tr key={v.id}>
              <td>{v.voucher_number}</td><td>{v.employee_name}</td>
              <td>₹{Number(v.amount).toFixed(2)}</td><td>{v.approval_date}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
