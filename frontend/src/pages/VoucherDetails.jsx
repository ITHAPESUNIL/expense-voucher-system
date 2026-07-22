import { useEffect, useState } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import api from '../api/axios';
import StatusBadge from '../components/StatusBadge';
import { useAuth } from '../context/AuthContext';

export default function VoucherDetails() {
  const { id } = useParams();
  const { user } = useAuth();
  const navigate = useNavigate();
  const [voucher, setVoucher] = useState(null);
  const [error, setError] = useState('');
  const [directorSignature, setDirectorSignature] = useState(null);
  const [rejectionReason, setRejectionReason] = useState('');
  const [busy, setBusy] = useState(false);

  const load = () => api.get(`/vouchers/${id}`).then((res) => setVoucher(res.data.voucher));

  useEffect(() => { load(); }, [id]);

  if (!voucher) return <p>Loading...</p>;

  const isOwner = user.role === 'employee' && voucher.employee_id === user.id;
  const canEdit = isOwner && voucher.status === 'draft';

  const backPath = {
    employee: '/employee/vouchers',
    director: '/director/vouchers',
    accounts: '/accounts/vouchers',
  }[user.role];

  const handleSubmit = async () => {
    setBusy(true); setError('');
    try {
      await api.post(`/vouchers/${id}/submit`);
      load();
    } catch (err) { setError(err.response?.data?.message || 'Failed to submit'); }
    finally { setBusy(false); }
  };

  const handleDelete = async () => {
    if (!window.confirm('Delete this draft voucher?')) return;
    setBusy(true); setError('');
    try {
      await api.delete(`/vouchers/${id}`);
      navigate(backPath);
    } catch (err) { setError(err.response?.data?.message || 'Failed to delete'); }
    finally { setBusy(false); }
  };

  const handleApprove = async () => {
    if (!directorSignature) { setError('Director signature is mandatory before approval.'); return; }
    setBusy(true); setError('');
    try {
      const fd = new FormData();
      fd.append('directorSignature', directorSignature);
      await api.post(`/vouchers/${id}/approve`, fd, { headers: { 'Content-Type': 'multipart/form-data' } });
      load();
    } catch (err) { setError(err.response?.data?.message || 'Failed to approve'); }
    finally { setBusy(false); }
  };

  const handleReject = async () => {
    if (!rejectionReason.trim()) { setError('Rejection reason is mandatory.'); return; }
    setBusy(true); setError('');
    try {
      await api.post(`/vouchers/${id}/reject`, { rejectionReason });
      load();
    } catch (err) { setError(err.response?.data?.message || 'Failed to reject'); }
    finally { setBusy(false); }
  };

  return (
    <div className="page">
      <Link to={backPath}>&larr; Back to list</Link>
      <h1>{voucher.voucher_number} <StatusBadge status={voucher.status} /></h1>
      {error && <div className="alert alert-error">{error}</div>}

      <div className="details-grid">
        <section>
          <h3>Basic Information</h3>
          <dl>
            <dt>Voucher Date</dt><dd>{voucher.voucher_date}</dd>
            <dt>Expense Date</dt><dd>{voucher.expense_date}</dd>
            <dt>Department</dt><dd>{voucher.department}</dd>
            <dt>Expense Title</dt><dd>{voucher.expense_title}</dd>
            <dt>Category</dt><dd>{voucher.expense_category}</dd>
            <dt>Description</dt><dd>{voucher.expense_description || '—'}</dd>
            <dt>Amount</dt><dd>₹{Number(voucher.amount).toFixed(2)}</dd>
          </dl>
        </section>

        <section>
          <h3>Employee Information</h3>
          <dl>
            <dt>Name</dt><dd>{voucher.employee_name}</dd>
            <dt>Employee Code</dt><dd>{voucher.employee_code || '—'}</dd>
            <dt>Signature</dt>
            <dd>{voucher.employee_signature_path
              ? <img className="signature-img" src={voucher.employee_signature_path} alt="Employee signature" />
              : '—'}</dd>
          </dl>
        </section>

        <section>
          <h3>Approval Information</h3>
          <dl>
            <dt>Director</dt><dd>{voucher.director_name || '—'}</dd>
            <dt>Director Signature</dt>
            <dd>{voucher.director_signature_path
              ? <img className="signature-img" src={voucher.director_signature_path} alt="Director signature" />
              : '—'}</dd>
            <dt>Approval Date</dt><dd>{voucher.approval_date || '—'}</dd>
            <dt>Rejection Reason</dt><dd>{voucher.rejection_reason || '—'}</dd>
          </dl>
        </section>

        <section>
          <h3>Audit Information</h3>
          <dl>
            <dt>Created</dt><dd>{voucher.created_at}</dd>
            <dt>Last Updated</dt><dd>{voucher.updated_at}</dd>
          </dl>
        </section>
      </div>

      {canEdit && (
        <div className="form-actions">
          <Link className="btn" to={`/employee/vouchers/${id}/edit`}>Edit Draft</Link>
          <button className="btn" disabled={busy} onClick={handleDelete}>Delete</button>
          <button className="btn btn-primary" disabled={busy} onClick={handleSubmit}>Submit for Approval</button>
        </div>
      )}

      {user.role === 'director' && voucher.status === 'pending' && (
        <div className="approval-panel">
          <h3>Take Action</h3>
          <label>Director Signature *
            <input type="file" accept="image/png,image/jpeg,image/webp" onChange={(e) => setDirectorSignature(e.target.files[0])} />
          </label>
          <button className="btn btn-primary" disabled={busy} onClick={handleApprove}>Approve</button>
          <label>Rejection Reason
            <input value={rejectionReason} onChange={(e) => setRejectionReason(e.target.value)} placeholder="Required if rejecting" />
          </label>
          <button className="btn btn-danger" disabled={busy} onClick={handleReject}>Reject</button>
        </div>
      )}
    </div>
  );
}
