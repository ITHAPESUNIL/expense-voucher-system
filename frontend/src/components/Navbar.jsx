import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const ROLE_LINKS = {
  employee: [
    { to: '/employee/dashboard', label: 'Dashboard' },
    { to: '/employee/create', label: 'Create Voucher' },
    { to: '/employee/vouchers', label: 'My Vouchers' },
  ],
  director: [
    { to: '/director/dashboard', label: 'Dashboard' },
    { to: '/director/pending', label: 'Pending Approvals' },
    { to: '/director/vouchers', label: 'All Vouchers' },
  ],
  accounts: [
    { to: '/accounts/dashboard', label: 'Dashboard' },
    { to: '/accounts/vouchers', label: 'All Vouchers' },
  ],
};

export default function Navbar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  if (!user) return null;

  const links = ROLE_LINKS[user.role] || [];

  return (
    <nav className="navbar">
      <div className="navbar-brand">Expense Voucher System</div>
      <div className="navbar-links">
        {links.map((link) => (
          <Link key={link.to} to={link.to}>{link.label}</Link>
        ))}
      </div>
      <div className="navbar-user">
        <span>{user.name} <em>({user.role})</em></span>
        <button
          className="btn-link"
          onClick={() => { logout(); navigate('/login'); }}
        >
          Logout
        </button>
      </div>
    </nav>
  );
}
