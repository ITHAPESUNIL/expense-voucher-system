import { useNavigate } from 'react-router-dom';
import StatusBadge from './StatusBadge';

export default function VoucherTable({ vouchers, basePath }) {
  const navigate = useNavigate();

  if (!vouchers.length) {
    return <p className="empty-state">No vouchers found.</p>;
  }

  return (
    <table className="voucher-table">
      <thead>
        <tr>
          <th>Voucher #</th>
          <th>Employee</th>
          <th>Department</th>
          <th>Title</th>
          <th>Category</th>
          <th>Expense Date</th>
          <th>Amount</th>
          <th>Status</th>
        </tr>
      </thead>
      <tbody>
        {vouchers.map((v) => (
          <tr key={v.id} onClick={() => navigate(`${basePath}/${v.id}`)}>
            <td>{v.voucher_number}</td>
            <td>{v.employee_name}</td>
            <td>{v.department}</td>
            <td>{v.expense_title}</td>
            <td>{v.expense_category}</td>
            <td>{v.expense_date}</td>
            <td>₹{Number(v.amount).toFixed(2)}</td>
            <td><StatusBadge status={v.status} /></td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
