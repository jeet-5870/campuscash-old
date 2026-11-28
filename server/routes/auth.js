const router = require('express').Router();
const bcrypt = require('bcryptjs');
const db = require('../db');
const { signToken, authenticate } = require('../middleware/auth');
const v = require('../middleware/validate');

// Rule order must match the column order of each INSERT.
const PROFILES = {
  student: {
    rules: {
      city: v.text(60),
      state: v.optional(v.text(60), 'Uttar Pradesh'),
      education_level: v.optional(v.text(60)),
      instagram_handle: v.optional(v.text(60)),
      youtube_channel: v.optional(v.text(100)),
      followers_count: v.optional(v.int(0, 100_000_000), 0),
    },
    insert: `INSERT INTO student_profiles
      (user_id, city, state, education_level, instagram_handle, youtube_channel, followers_count)
      VALUES (?, ?, ?, ?, ?, ?, ?)`,
    select: 'SELECT * FROM student_profiles WHERE user_id = ?',
  },
  college: {
    rules: {
      college_name: v.text(150),
      city: v.text(60),
      state: v.optional(v.text(60), 'Uttar Pradesh'),
      address: v.optional(v.text(250)),
      website: v.optional(v.url()),
    },
    insert: `INSERT INTO college_profiles (user_id, college_name, city, state, address, website)
      VALUES (?, ?, ?, ?, ?, ?)`,
    select: 'SELECT * FROM college_profiles WHERE user_id = ?',
  },
  brand: {
    rules: {
      company_name: v.text(150),
      industry: v.text(80),
      city: v.optional(v.text(60)),
      website: v.optional(v.url()),
    },
    insert: 'INSERT INTO brand_profiles (user_id, company_name, industry, city, website) VALUES (?, ?, ?, ?, ?)',
    select: 'SELECT * FROM brand_profiles WHERE user_id = ?',
  },
};

// Compared when the email is unknown, so response time does not reveal which accounts exist.
const DUMMY_HASH = bcrypt.hashSync('unused-password', 10);

async function session(userId) {
  const user = await db.get('SELECT id, name, email, phone, role, created_at FROM users WHERE id = ?', [userId]);
  const profile = await db.get(PROFILES[user.role].select, [userId]);
  return { user, profile };
}

router.post('/register', async (req, res) => {
  const { role } = v.validate(req.body, { role: v.oneOf(Object.keys(PROFILES)) });
  const { rules, insert } = PROFILES[role];
  const data = v.validate(req.body, {
    name: v.text(100, 2),
    email: v.email,
    password: v.password(8),
    phone: v.optional(v.phone),
    ...rules,
  });
  const hash = await bcrypt.hash(data.password, 10);

  const userId = await db.transaction(async (tx) => {
    const { lastID } = await tx.run(
      'INSERT INTO users (name, email, phone, password_hash, role) VALUES (?, ?, ?, ?, ?)',
      [data.name, data.email, data.phone, hash, role],
    );
    await tx.run(insert, [lastID, ...Object.keys(rules).map((key) => data[key])]);
    return lastID;
  });

  res.status(201).json({ token: signToken(userId), ...(await session(userId)) });
});

router.post('/login', async (req, res) => {
  const { email, password } = v.validate(req.body, { email: v.email, password: v.password() });
  const account = await db.get('SELECT id, password_hash FROM users WHERE email = ?', [email]);
  const matches = await bcrypt.compare(password, account?.password_hash || DUMMY_HASH);
  if (!account || !matches) throw new v.HttpError(401, 'Incorrect email or password');
  res.json({ token: signToken(account.id), ...(await session(account.id)) });
});

router.get('/me', authenticate, async (req, res) => {
  res.json(await session(req.user.id));
});

module.exports = router;
