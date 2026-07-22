import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../../api/axios';

const CATEGORIES = ['Travel', 'Food', 'Accommodation', 'Office Supplies', 'Client Entertainment', 'Other'];

export default function CreateVoucher() {
  const navigate = useNavigate();
  const [form, setForm] = useState({
    voucherDate: new Date().toISOString().slice(0, 10),
    expenseDate: '', department: '', expenseTitle: '',
    expenseCategory: CATEGORIES[0], expenseDescription: '', amount: '',
  });
  const [signature, setSignature] = useState(null);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  const update = (key, value) => setForm((f) => ({ ...f, [key]: value }));

  const buildFormData = () => {
    const fd = new FormData();
    Object.entries(form).forEach(([k, v]) => fd.append(k, v));
    if (signature) fd.append('employeeSignature', signature);
    return fd;
  };

  const validate = (submitting) => {
    if (!form.department || !form.expenseTitle || !form.expenseDate || !form.amount) {
      return 'Department, expense title, expense date, and amount are required.';
    }
    if (Number(form.amount) <= 0) return 'Amount must be greater than zero.';
    if (submitting && !signature) return 'Employee signature is mandatory before submission.';
    return '';
  };

  const handleSave = async (submitNow) => {
    const validationError = validate(submitNow);
    if (validationError) { setError(validationError); return; }
    setError('');
    setSaving(true);
    try {
      const fd = buildFormData();
      const url = submitNow ? '/vouchers?action=submit' : '/vouchers';
      await api.post(url, fd, { headers: { 'Content-Type': 'multipart/form-data' } });
      navigate('/employee/vouchers');
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to save voucher');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="page">
      <h1>Create Voucher</h1>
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
        <label className="full-width">Employee Signature (image) {signature ? '' : '*'}
          <input type="file" accept="image/png,image/jpeg,image/webp" onChange={(e) => setSignature(e.target.files[0])} />
        </label>
        <div className="form-actions">
          <button type="button" className="btn" disabled={saving} onClick={() => handleSave(false)}>Save as Draft</button>
          <button type="button" className="btn btn-primary" disabled={saving} onClick={() => handleSave(true)}>Submit for Approval</button>
        </div>
      </form>
    </div>
  );
}
