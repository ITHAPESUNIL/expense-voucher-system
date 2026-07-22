const pool = require('../config/db');

// GET /api/dashboard/employee
async function employeeDashboard(req, res) {
  try {
    const [[totals]] = await pool.query(
      `SELECT
        COUNT(*) AS totalVouchers,
        SUM(status = 'draft') AS draftVouchers,
        SUM(status = 'pending') AS pendingApproval,
        SUM(status = 'approved') AS approvedVouchers,
        SUM(status = 'rejected') AS rejectedVouchers,
        COALESCE(SUM(CASE WHEN status = 'approved' THEN amount ELSE 0 END), 0) AS totalAmountClaimed
      FROM vouchers WHERE employee_id = ?`,
      [req.user.id],
    );
    return res.json({ dashboard: totals });
  } catch (err) {
    console.error('Employee dashboard error:', err);
    return res.status(500).json({ message: 'Server error while loading dashboard' });
  }
}

// GET /api/dashboard/director
async function directorDashboard(req, res) {
  try {
    const [[stats]] = await pool.query(
      `SELECT
        SUM(status = 'pending') AS pendingApprovalCount,
        SUM(status = 'approved' AND DATE(approval_date) = CURDATE()) AS approvedToday,
        SUM(status = 'rejected' AND DATE(approval_date) = CURDATE()) AS rejectedToday,
        COALESCE(SUM(CASE WHEN status = 'pending' THEN amount ELSE 0 END), 0) AS totalPendingAmount
      FROM vouchers`,
    );

    const [recentActivity] = await pool.query(
      `SELECT v.id, v.voucher_number, v.status, v.amount, v.updated_at, u.name AS employee_name
       FROM vouchers v JOIN users u ON u.id = v.employee_id
       ORDER BY v.updated_at DESC LIMIT 10`,
    );

    return res.json({ dashboard: { ...stats, recentActivity } });
  } catch (err) {
    console.error('Director dashboard error:', err);
    return res.status(500).json({ message: 'Server error while loading dashboard' });
  }
}

// GET /api/dashboard/accounts
async function accountsDashboard(req, res) {
  try {
    const [[stats]] = await pool.query(
      `SELECT
        COUNT(*) AS totalVouchers,
        SUM(status = 'pending') AS pendingApproval,
        SUM(status = 'approved') AS approvedVouchers,
        SUM(status = 'rejected') AS rejectedVouchers,
        COALESCE(SUM(CASE WHEN status = 'approved' THEN amount ELSE 0 END), 0) AS totalApprovedExpenseAmount
      FROM vouchers`,
    );

    const [recentApproved] = await pool.query(
      `SELECT v.id, v.voucher_number, v.amount, v.approval_date, u.name AS employee_name
       FROM vouchers v JOIN users u ON u.id = v.employee_id
       WHERE v.status = 'approved'
       ORDER BY v.approval_date DESC LIMIT 10`,
    );

    return res.json({ dashboard: { ...stats, recentApprovedVouchers: recentApproved } });
  } catch (err) {
    console.error('Accounts dashboard error:', err);
    return res.status(500).json({ message: 'Server error while loading dashboard' });
  }
}

module.exports = { employeeDashboard, directorDashboard, accountsDashboard };
