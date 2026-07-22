import { useEffect, useState } from 'react';
import api from '../../api/axios';
import VoucherTable from '../../components/VoucherTable';
import VoucherFilterBar from '../../components/VoucherFilterBar';

export default function DirectorAllVouchers() {
  const [vouchers, setVouchers] = useState([]);

  const load = (filters = {}) => {
    const params = Object.fromEntries(Object.entries(filters).filter(([, v]) => v !== ''));
    api.get('/vouchers', { params }).then((res) => setVouchers(res.data.vouchers));
  };

  useEffect(() => { load(); }, []);

  return (
    <div className="page">
      <h1>All Vouchers</h1>
      <VoucherFilterBar onApply={load} />
      <VoucherTable vouchers={vouchers} basePath="/director/vouchers" />
    </div>
  );
}
