import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import api from '../../api/axios';

const CATEGORIES = ['Travel', 'Food', 'Accommodation', 'Office Supplies', 'Client Entertainment', 'Other'];

export default function EditVoucher() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [form, setForm] = useState(null);
  const [signature, setSignature] = useState(null);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    api.get(`/vouchers/${id}`).then((res) => {
      const v = res.data.voucher;
      setForm({
        voucherDate: v.voucher_date, expenseDate: v.expense_date, department: v.department,
        expenseTitle: v.expense_title, expenseCategory: v.expense_category,
        expenseDescription: v.expense_description || '', amount: v.amount,
      });
    });
  }, [id]);

  if (!form) return <p>Loading...</p>;

  const update = (key, value) => setForm((f) => ({ ...f, [key]: value }));

  const handleSave = async () => {
    if (Number(form.amount) <= 0) { setError('Amount must be greater than zero.'); return; }
    setSaving(true); setError('');
    try {
      const fd = new FormData();
      Object.entries(form).forEach(([k, v]) => fd.append(k, v));
      if (signature) fd.append('employeeSignature', signature);
      await api.put(`/vouchers/${id}`, fd, { headers: { 'Content-Type': 'multipart/form-data' } });
      navigate(`/employee/vouchers/${id}`);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to update voucher');
    } finally { setSaving(false); }
  };

  return (
    <div className="page">
      <h1>Edit Draft Voucher</h1>
      {error && <div className="alert alert-error">{error}</div>}
      <form className="voucher-form" onSubmit={(e) => e.preventDefault()}>
        <label>Voucher Date
          <input type="date" value={form.voucherDate} onChange={(e) => update('voucherDate', e.target.value)} />
        </label>
        <label>Expense Date *
          <input type="date" value={form.expenseDate} onChange={(e) => update('expenseDate', e.target.value)} required />
        </label>
        <label>Department *
          <input value={form.department} onChange={(e) => update('department', e.target.value)} required />
        </label>
        <label>Expense Title *
          <input value={form.expenseTitle} onChange={(e) => update('expenseTitle', e.target.value)} required />
        </label>
        <label>Expense Category
          <select value={form.expenseCategory} onChange={(e) => update('expenseCategory', e.target.value)}>
            {CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
          </select>
        </label>
        <label>Amount *
          <input type="number" min="0.01" step="0.01" value={form.amount} onChange={(e) => update('amount', e.target.value)} required />
        </label>
        <label className="full-width">Description
          <textarea rows={3} value={form.expenseDescription} onChange={(e) => update('expenseDescription', e.target.value)} />
        </label>
        <label className="full-width">Replace Employee Signature (optional)
          <input type="file" accept="image/png,image/jpeg,image/webp" onChange={(e) => setSignature(e.target.files[0])} />
        </label>
        <div className="form-actions">
          <button type="button" className="btn btn-primary" disabled={saving} onClick={handleSave}>Save Changes</button>
        </div>
      </form>
    </div>
  );
}
