const router = require('express').Router();
const db = require('../db');
const { requireRole } = require('../middleware/auth');

router.get('/', requireRole('student'), async (req, res) => {
  const ledger = await db.get(
    `SELECT COALESCE(SUM(CASE WHEN type = 'credit' THEN amount END), 0) AS total_earned,
            COALESCE(SUM(CASE WHEN type = 'debit' THEN amount END), 0) AS total_debited
     FROM wallet_transactions WHERE student_id = ?`,
    [req.user.id],
  );
  const pending = await db.get(
    `SELECT COALESCE(SUM(CASE WHEN a.status = 'Submitted' THEN c.payout END), 0) AS awaiting_approval,
            COALESCE(SUM(CASE WHEN a.status = 'Selected' THEN c.payout END), 0) AS in_progress
     FROM campaign_applications a JOIN campaigns c ON c.id = a.campaign_id
     WHERE a.student_id = ?`,
    [req.user.id],
  );
  res.json({
    summary: { currency: 'INR', balance: ledger.total_earned - ledger.total_debited, ...ledger, ...pending },
  });
});

router.get('/transactions', requireRole('student'), async (req, res) => {
  const transactions = await db.all(
    `SELECT t.*, c.title AS campaign_title, b.company_name
     FROM wallet_transactions t
     LEFT JOIN campaign_applications a ON a.id = t.campaign_application_id
     LEFT JOIN campaigns c ON c.id = a.campaign_id
     LEFT JOIN brand_profiles b ON b.user_id = c.brand_id
     WHERE t.student_id = ?
     ORDER BY t.created_at DESC, t.id DESC`,
    [req.user.id],
  );
  res.json({ transactions });
});

module.exports = router;
