const pool = require('../config/db');
const fs = require('fs');
const path = require('path');

const EDITABLE_STATUS = 'draft';

function publicPath(filename) {
  return filename ? `/uploads/${filename}` : null;
}

function removeFile(storedPath) {
  if (!storedPath) return;
  const filename = storedPath.replace(/^\/uploads\//, '');
  const filePath = path.join(__dirname, '..', 'uploads', filename);
  fs.unlink(filePath, () => {}); // best-effort, ignore errors
}

// Builds WHERE clause + params for search/filter across the "all vouchers" views
function buildFilters(query) {
  const clauses = [];
  const params = [];

  if (query.voucherNumber) {
    clauses.push('v.voucher_number LIKE ?');
    params.push(`%${query.voucherNumber}%`);
  }
  if (query.employeeName) {
    clauses.push('u.name LIKE ?');
    params.push(`%${query.employeeName}%`);
  }
  if (query.department) {
    clauses.push('v.department = ?');
    params.push(query.department);
  }
  if (query.category) {
    clauses.push('v.expense_category = ?');
    params.push(query.category);
  }
  if (query.status) {
    clauses.push('v.status = ?');
    params.push(query.status);
  }
  if (query.dateFrom) {
    clauses.push('v.expense_date >= ?');
    params.push(query.dateFrom);
  }
  if (query.dateTo) {
    clauses.push('v.expense_date <= ?');
    params.push(query.dateTo);
  }
  if (query.amountMin) {
    clauses.push('v.amount >= ?');
    params.push(query.amountMin);
  }
  if (query.amountMax) {
    clauses.push('v.amount <= ?');
    params.push(query.amountMax);
  }

  return {
    where: clauses.length ? `WHERE ${clauses.join(' AND ')}` : '',
    params,
  };
}

const SORTABLE_COLUMNS = {
  voucherNumber: 'v.voucher_number',
  expenseDate: 'v.expense_date',
  amount: 'v.amount',
  status: 'v.status',
  createdAt: 'v.created_at',
  employeeName: 'u.name',
};

function buildSort(query) {
  const column = SORTABLE_COLUMNS[query.sortBy] || 'v.created_at';
  const direction = query.sortDir === 'asc' ? 'ASC' : 'DESC';
  return `ORDER BY ${column} ${direction}`;
}

const BASE_SELECT = `
  SELECT v.*, u.name AS employee_name, u.employee_code,
         d.name AS director_name
  FROM vouchers v
  JOIN users u ON u.id = v.employee_id
  LEFT JOIN users d ON d.id = v.director_id
`;

// POST /api/vouchers  (employee) - create as draft, optional immediate submit via ?action=submit
async function createVoucher(req, res) {
  const {
    voucherDate, expenseDate, department, expenseTitle,
    expenseCategory, expenseDescription, amount,
  } = req.body;

  if (!department || !expenseTitle || !expenseDate || !amount) {
    return res.status(400).json({ message: 'Department, expense title, expense date, and amount are required' });
  }
  if (Number(amount) <= 0) {
    return res.status(400).json({ message: 'Amount must be greater than zero' });
  }

  const signatureFile = req.file ? publicPath(req.file.filename) : null;
  const submitNow = req.query.action === 'submit';

  if (submitNow && !signatureFile) {
    return res.status(400).json({ message: 'Employee signature is mandatory before submission' });
  }

  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();

    const [result] = await conn.query(
      `INSERT INTO vouchers
        (voucher_number, voucher_date, expense_date, department, expense_title,
         expense_category, expense_description, amount, employee_id,
         employee_signature_path, status)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        'TEMP', voucherDate || new Date().toISOString().slice(0, 10), expenseDate,
        department, expenseTitle, expenseCategory || 'General', expenseDescription || null,
        amount, req.user.id, signatureFile, submitNow ? 'pending' : 'draft',
      ],
    );

    const voucherNumber = `VCH-${new Date().getFullYear()}-${String(result.insertId).padStart(6, '0')}`;
    await conn.query('UPDATE vouchers SET voucher_number = ? WHERE id = ?', [voucherNumber, result.insertId]);

    await conn.commit();

    const [rows] = await pool.query(`${BASE_SELECT} WHERE v.id = ?`, [result.insertId]);
    return res.status(201).json({ voucher: rows[0] });
  } catch (err) {
    await conn.rollback();
    console.error('Create voucher error:', err);
    return res.status(500).json({ message: 'Server error while creating voucher' });
  } finally {
    conn.release();
  }
}

// PUT /api/vouchers/:id  (employee, owner, draft only)
async function updateVoucher(req, res) {
  const { id } = req.params;

  try {
    const [rows] = await pool.query('SELECT * FROM vouchers WHERE id = ?', [id]);
    const voucher = rows[0];
    if (!voucher) return res.status(404).json({ message: 'Voucher not found' });

    if (voucher.employee_id !== req.user.id) {
      return res.status(403).json({ message: 'You can only edit your own vouchers' });
    }
    if (voucher.status !== EDITABLE_STATUS) {
      return res.status(409).json({ message: 'Only draft vouchers can be edited' });
    }

    const {
      voucherDate, expenseDate, department, expenseTitle,
      expenseCategory, expenseDescription, amount,
    } = req.body;

    if (amount !== undefined && Number(amount) <= 0) {
      return res.status(400).json({ message: 'Amount must be greater than zero' });
    }

    let signatureFile = voucher.employee_signature_path;
    if (req.file) {
      removeFile(voucher.employee_signature_path);
      signatureFile = publicPath(req.file.filename);
    }

    await pool.query(
      `UPDATE vouchers SET
        voucher_date = ?, expense_date = ?, department = ?, expense_title = ?,
        expense_category = ?, expense_description = ?, amount = ?,
        employee_signature_path = ?
       WHERE id = ?`,
      [
        voucherDate || voucher.voucher_date, expenseDate || voucher.expense_date,
        department || voucher.department, expenseTitle || voucher.expense_title,
        expenseCategory || voucher.expense_category,
        expenseDescription !== undefined ? expenseDescription : voucher.expense_description,
        amount || voucher.amount, signatureFile, id,
      ],
    );

    const [updated] = await pool.query(`${BASE_SELECT} WHERE v.id = ?`, [id]);
    return res.json({ voucher: updated[0] });
  } catch (err) {
    console.error('Update voucher error:', err);
    return res.status(500).json({ message: 'Server error while updating voucher' });
  }
}

// DELETE /api/vouchers/:id (employee, owner, draft only)
async function deleteVoucher(req, res) {
  const { id } = req.params;
  try {
    const [rows] = await pool.query('SELECT * FROM vouchers WHERE id = ?', [id]);
    const voucher = rows[0];
    if (!voucher) return res.status(404).json({ message: 'Voucher not found' });

    if (voucher.employee_id !== req.user.id) {
      return res.status(403).json({ message: 'You can only delete your own vouchers' });
    }
    if (voucher.status !== EDITABLE_STATUS) {
      return res.status(409).json({ message: 'Only draft vouchers can be deleted' });
    }

    await pool.query('DELETE FROM vouchers WHERE id = ?', [id]);
    removeFile(voucher.employee_signature_path);

    return res.json({ message: 'Voucher deleted' });
  } catch (err) {
    console.error('Delete voucher error:', err);
    return res.status(500).json({ message: 'Server error while deleting voucher' });
  }
}

// POST /api/vouchers/:id/submit (employee, owner, draft only)
async function submitVoucher(req, res) {
  const { id } = req.params;
  try {
    const [rows] = await pool.query('SELECT * FROM vouchers WHERE id = ?', [id]);
    const voucher = rows[0];
    if (!voucher) return res.status(404).json({ message: 'Voucher not found' });

    if (voucher.employee_id !== req.user.id) {
      return res.status(403).json({ message: 'You can only submit your own vouchers' });
    }
    if (voucher.status !== EDITABLE_STATUS) {
      return res.status(409).json({ message: 'Voucher has already been submitted' });
    }
    if (!voucher.employee_signature_path) {
      return res.status(400).json({ message: 'Employee signature is mandatory before submission' });
    }

    await pool.query("UPDATE vouchers SET status = 'pending' WHERE id = ?", [id]);
    const [updated] = await pool.query(`${BASE_SELECT} WHERE v.id = ?`, [id]);
    return res.json({ voucher: updated[0] });
  } catch (err) {
    console.error('Submit voucher error:', err);
    return res.status(500).json({ message: 'Server error while submitting voucher' });
  }
}

// GET /api/vouchers/mine (employee)
async function getMyVouchers(req, res) {
  try {
    const { where, params } = buildFilters(req.query);
    const employeeClause = where ? `${where} AND v.employee_id = ?` : 'WHERE v.employee_id = ?';
    const sort = buildSort(req.query);

    const [rows] = await pool.query(
      `${BASE_SELECT} ${employeeClause} ${sort}`,
      [...params, req.user.id],
    );
    return res.json({ vouchers: rows });
  } catch (err) {
    console.error('Get my vouchers error:', err);
    return res.status(500).json({ message: 'Server error while fetching vouchers' });
  }
}

// GET /api/vouchers (director, accounts) - all vouchers, with search/filter/sort
async function getAllVouchers(req, res) {
  try {
    const { where, params } = buildFilters(req.query);
    const sort = buildSort(req.query);
    const [rows] = await pool.query(`${BASE_SELECT} ${where} ${sort}`, params);
    return res.json({ vouchers: rows });
  } catch (err) {
    console.error('Get all vouchers error:', err);
    return res.status(500).json({ message: 'Server error while fetching vouchers' });
  }
}

// GET /api/vouchers/pending (director)
async function getPendingVouchers(req, res) {
  try {
    const [rows] = await pool.query(
      `${BASE_SELECT} WHERE v.status = 'pending' ORDER BY v.created_at ASC`,
    );
    return res.json({ vouchers: rows });
  } catch (err) {
    console.error('Get pending vouchers error:', err);
    return res.status(500).json({ message: 'Server error while fetching pending vouchers' });
  }
}

// GET /api/vouchers/:id  (role-based visibility)
async function getVoucherById(req, res) {
  const { id } = req.params;
  try {
    const [rows] = await pool.query(`${BASE_SELECT} WHERE v.id = ?`, [id]);
    const voucher = rows[0];
    if (!voucher) return res.status(404).json({ message: 'Voucher not found' });

    if (req.user.role === 'employee' && voucher.employee_id !== req.user.id) {
      return res.status(403).json({ message: 'You cannot view vouchers created by other employees' });
    }

    return res.json({ voucher });
  } catch (err) {
    console.error('Get voucher error:', err);
    return res.status(500).json({ message: 'Server error while fetching voucher' });
  }
}

// POST /api/vouchers/:id/approve (director)
async function approveVoucher(req, res) {
  const { id } = req.params;
  try {
    const [rows] = await pool.query('SELECT * FROM vouchers WHERE id = ?', [id]);
    const voucher = rows[0];
    if (!voucher) return res.status(404).json({ message: 'Voucher not found' });
    if (voucher.status !== 'pending') {
      return res.status(409).json({ message: 'Only pending vouchers can be approved' });
    }
    if (!req.file) {
      return res.status(400).json({ message: 'Director signature is mandatory before approval' });
    }

    await pool.query(
      `UPDATE vouchers SET status = 'approved', director_id = ?, director_signature_path = ?,
        approval_date = NOW(), rejection_reason = NULL
       WHERE id = ?`,
      [req.user.id, publicPath(req.file.filename), id],
    );

    const [updated] = await pool.query(`${BASE_SELECT} WHERE v.id = ?`, [id]);
    return res.json({ voucher: updated[0] });
  } catch (err) {
    console.error('Approve voucher error:', err);
    return res.status(500).json({ message: 'Server error while approving voucher' });
  }
}

// POST /api/vouchers/:id/reject (director)
async function rejectVoucher(req, res) {
  const { id } = req.params;
  const { rejectionReason } = req.body;

  if (!rejectionReason || !rejectionReason.trim()) {
    return res.status(400).json({ message: 'Rejection reason is mandatory' });
  }

  try {
    const [rows] = await pool.query('SELECT * FROM vouchers WHERE id = ?', [id]);
    const voucher = rows[0];
    if (!voucher) return res.status(404).json({ message: 'Voucher not found' });
    if (voucher.status !== 'pending') {
      return res.status(409).json({ message: 'Only pending vouchers can be rejected' });
    }

    await pool.query(
      `UPDATE vouchers SET status = 'rejected', director_id = ?, rejection_reason = ?,
        approval_date = NOW()
       WHERE id = ?`,
      [req.user.id, rejectionReason.trim(), id],
    );

    const [updated] = await pool.query(`${BASE_SELECT} WHERE v.id = ?`, [id]);
    return res.json({ voucher: updated[0] });
  } catch (err) {
    console.error('Reject voucher error:', err);
    return res.status(500).json({ message: 'Server error while rejecting voucher' });
  }
}

module.exports = {
  createVoucher,
  updateVoucher,
  deleteVoucher,
  submitVoucher,
  getMyVouchers,
  getAllVouchers,
  getPendingVouchers,
  getVoucherById,
  approveVoucher,
  rejectVoucher,
  publicPath,
};
