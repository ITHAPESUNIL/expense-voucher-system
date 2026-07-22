import { useState } from 'react';

const CATEGORIES = ['Travel', 'Food', 'Accommodation', 'Office Supplies', 'Client Entertainment', 'Other'];

export default function VoucherFilterBar({ onApply, showStatus = true }) {
  const [filters, setFilters] = useState({
    voucherNumber: '', employeeName: '', department: '', category: '',
    status: '', dateFrom: '', dateTo: '', amountMin: '', amountMax: '',
    sortBy: 'createdAt', sortDir: 'desc',
  });

  const update = (key, value) => setFilters((f) => ({ ...f, [key]: value }));

  const handleSubmit = (e) => {
    e.preventDefault();
    onApply(filters);
  };

  const handleReset = () => {
    const cleared = {
      voucherNumber: '', employeeName: '', department: '', category: '',
      status: '', dateFrom: '', dateTo: '', amountMin: '', amountMax: '',
      sortBy: 'createdAt', sortDir: 'desc',
    };
    setFilters(cleared);
    onApply(cleared);
  };

  return (
    <form className="filter-bar" onSubmit={handleSubmit}>
      <input
        placeholder="Voucher #"
        value={filters.voucherNumber}
        onChange={(e) => update('voucherNumber', e.target.value)}
      />
      <input
        placeholder="Employee name"
        value={filters.employeeName}
        onChange={(e) => update('employeeName', e.target.value)}
      />
      <input
        placeholder="Department"
        value={filters.department}
        onChange={(e) => update('department', e.target.value)}
      />
      <select value={filters.category} onChange={(e) => update('category', e.target.value)}>
        <option value="">All categories</option>
        {CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
      </select>
      {showStatus && (
        <select value={filters.status} onChange={(e) => update('status', e.target.value)}>
          <option value="">All statuses</option>
          <option value="draft">Draft</option>
          <option value="pending">Pending Approval</option>
          <option value="approved">Approved</option>
          <option value="rejected">Rejected</option>
        </select>
      )}
      <label className="filter-label">
        From
        <input type="date" value={filters.dateFrom} onChange={(e) => update('dateFrom', e.target.value)} />
      </label>
      <label className="filter-label">
        To
        <input type="date" value={filters.dateTo} onChange={(e) => update('dateTo', e.target.value)} />
      </label>
      <input
        type="number" placeholder="Min amount"
        value={filters.amountMin}
        onChange={(e) => update('amountMin', e.target.value)}
      />
      <input
        type="number" placeholder="Max amount"
        value={filters.amountMax}
        onChange={(e) => update('amountMax', e.target.value)}
      />
      <select value={filters.sortBy} onChange={(e) => update('sortBy', e.target.value)}>
        <option value="createdAt">Sort: Created date</option>
        <option value="expenseDate">Sort: Expense date</option>
        <option value="amount">Sort: Amount</option>
        <option value="voucherNumber">Sort: Voucher #</option>
        <option value="status">Sort: Status</option>
        <option value="employeeName">Sort: Employee</option>
      </select>
      <select value={filters.sortDir} onChange={(e) => update('sortDir', e.target.value)}>
        <option value="desc">Descending</option>
        <option value="asc">Ascending</option>
      </select>
      <button type="submit" className="btn btn-primary">Apply</button>
      <button type="button" className="btn" onClick={handleReset}>Reset</button>
    </form>
  );
}
