import { useEffect, useState } from 'react';
import api from '../../api/axios';
import VoucherTable from '../../components/VoucherTable';

export default function PendingApprovals() {
  const [vouchers, setVouchers] = useState([]);

  useEffect(() => {
    api.get('/vouchers/pending').then((res) => setVouchers(res.data.vouchers));
  }, []);

  return (
    <div className="page">
      <h1>Pending Approvals</h1>
      <VoucherTable vouchers={vouchers} basePath="/director/vouchers" />
    </div>
  );
}
