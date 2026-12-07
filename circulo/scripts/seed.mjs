// Fills a fresh database with demo creators, circles, courses and posts.
// Usage: npm run seed            (only if the database is empty)
//        npm run seed -- --reset (wipes the database first)
import Database from 'better-sqlite3';
import bcrypt from 'bcryptjs';
import fs from 'node:fs';
import path from 'node:path';

const file = path.resolve(process.env.DATABASE_PATH || './data/circulo.db');
if (process.argv.includes('--reset')) for (const f of [file, `${file}-wal`, `${file}-shm`]) fs.rmSync(f, { force: true });
fs.mkdirSync(path.dirname(file), { recursive: true });
const db = new Database(file);
db.pragma('foreign_keys = ON');
db.exec(fs.readFileSync(path.join(process.cwd(), 'lib', 'schema.sql'), 'utf8'));

if (db.prepare('SELECT COUNT(*) n FROM users').get().n > 0) {
  console.log('Database already has data. Run `npm run seed -- --reset` to start over.');
  process.exit(0);
}

const hash = bcrypt.hashSync('demo1234', 10);
const colors = ['#E2552D', '#127C75', '#5B4BDB', '#C2337A', '#D99A1E', '#2F6FD6', '#3E8E41'];
const first = ['Ana', 'Marco', 'Bea', 'Paolo', 'Kim', 'Rafa', 'Joy', 'Leo', 'Mika', 'Nico', 'Tess', 'Gab', 'Ria', 'Jun', 'Lia', 'Carlo', 'Ella', 'Migs', 'Pia', 'Enzo'];
const last = ['Santos', 'Reyes', 'Cruz', 'Bautista', 'Garcia', 'Mendoza', 'Torres', 'Flores', 'Ramos', 'Aquino'];

const addUser = db.prepare('INSERT INTO users (email, name, password_hash, color) VALUES (?, ?, ?, ?)');
const user = (name, email) => Number(addUser.run(email, name, hash, colors[Math.floor(Math.random() * colors.length)]).lastInsertRowid);

const creators = {
  maya: user('Maya Villanueva', 'maya@demo.circulo'),
  jon: user('Jon Dizon', 'jon@demo.circulo'),
  carla: user('Carla Ocampo', 'carla@demo.circulo'),
  ben: user('Ben Salazar', 'ben@demo.circulo'),
};
const members = [];
for (let i = 0; i < 60; i++) {
  const n = `${first[i % first.length]} ${last[(i * 7) % last.length]}`;
  members.push(user(n, `member${i + 1}@demo.circulo`));
}

const circles = [
  { owner: creators.maya, slug: 'ai-video-lab', name: 'AI Video Lab', emoji: '🎬', color: '#5B4BDB', category: 'Tech', price: 249700, billing: 'one_time', ref: 20, featured: 1, members: 52,
    tagline: 'Make scroll-stopping AI videos for clients and your own brand — from zero.',
    description: 'A hands-on lab for creators who want to sell AI video services.\n\nInside:\n• Weekly prompt drops\n• Client-ready editing workflows\n• Portfolio reviews every Friday\n\nFor beginners and freelancers.' },
  { owner: creators.jon, slug: 'digital-product-builders', name: 'Digital Product Builders', emoji: '📦', color: '#E2552D', category: 'Business', price: 199900, billing: 'year', ref: 25, featured: 1, members: 41,
    tagline: 'Create, price and launch your first digital product in 30 days.',
    description: 'Ebooks, templates, mini-courses — we build them together.\n\nYou get the full launch playbook, live hot-seats and a circle of builders who ship.' },
  { owner: creators.carla, slug: 'freelance-designers-ph', name: 'Freelance Designers PH', emoji: '🎨', color: '#C2337A', category: 'Design', price: 0, billing: 'one_time', ref: 0, featured: 1, members: 38,
    tagline: 'Portfolio feedback, client leads and pricing help for Filipino designers.',
    description: 'A free circle for designers going freelance. Share work, get honest critique, swap leads.' },
  { owner: creators.ben, slug: 'money-basics', name: 'Money Basics', emoji: '💸', color: '#127C75', category: 'Finance', price: 49900, billing: 'month', ref: 10, featured: 0, members: 23,
    tagline: 'Budget, save and start investing — one small step a week.',
    description: 'Plain-language personal finance for young professionals. No hype, no get-rich-quick.' },
  { owner: creators.maya, slug: 'healthy-desk-life', name: 'Healthy Desk Life', emoji: '🧘', color: '#3E8E41', category: 'Health', price: 0, billing: 'one_time', ref: 0, featured: 0, members: 17,
    tagline: 'Stretch, move and eat better while working online.',
    description: 'Short daily routines for people who sit all day.' },
  { owner: creators.carla, slug: 'teach-online-academy', name: 'Teach Online Academy', emoji: '🎓', color: '#D99A1E', category: 'Education', price: 99900, billing: 'one_time', ref: 15, featured: 0, members: 12,
    tagline: 'Turn your expertise into a course people finish.',
    description: 'Curriculum design, recording on a budget and keeping students engaged.' },
  { owner: creators.jon, slug: 'ecom-starters-ph', name: 'Ecom Starters PH', emoji: '🛒', color: '#2F6FD6', category: 'Business', price: 149900, billing: 'one_time', ref: 15, featured: 0, members: 29,
    tagline: 'Launch your first online store and get your first 100 orders.',
    description: 'Product research, suppliers, shop setup and ads that actually convert — built for the PH market.' },
  { owner: creators.ben, slug: 'code-your-first-app', name: 'Code Your First App', emoji: '👩‍💻', color: '#1B1A22', category: 'Tech', price: 0, billing: 'one_time', ref: 0, featured: 0, members: 33,
    tagline: 'Zero to a working web app, one small project at a time.',
    description: 'Beginner-friendly coding circle. HTML, CSS, JavaScript, then your own app with AI tools.' },
  { owner: creators.carla, slug: 'brand-photography', name: 'Brand Photography Club', emoji: '📸', color: '#B5651D', category: 'Design', price: 79900, billing: 'year', ref: 10, featured: 0, members: 14,
    tagline: 'Shoot product and brand photos with just your phone.',
    description: 'Lighting, styling and editing for small businesses and creators.' },
];

const addCircle = db.prepare(`INSERT INTO communities (slug, owner_id, name, tagline, description, category, emoji, color, price_cents, billing, referral_pct, featured, created_at)
  VALUES (@slug, @owner, @name, @tagline, @description, @category, @emoji, @color, @price, @billing, @ref, @featured, datetime('now', @age))`);
const addMember = db.prepare(`INSERT INTO memberships (community_id, user_id, role, referred_by, created_at) VALUES (?, ?, ?, ?, datetime('now', ?))`);
const addPayment = db.prepare(`INSERT INTO payments (community_id, user_id, amount_cents, platform_fee_cents, referrer_id, referral_cents, stripe_ref, kind, created_at)
  VALUES (?, ?, ?, 0, ?, ?, ?, 'demo', datetime('now', ?))`);
const addCourse = db.prepare('INSERT INTO courses (community_id, title, description, position) VALUES (?, ?, ?, ?)');
const addLesson = db.prepare('INSERT INTO lessons (course_id, title, body, video_url, position) VALUES (?, ?, ?, ?, ?)');
const addPost = db.prepare(`INSERT INTO posts (community_id, user_id, title, body, pinned, category, created_at) VALUES (?, ?, ?, ?, ?, ?, datetime('now', ?))`);
const addComment = db.prepare(`INSERT INTO comments (post_id, user_id, body, created_at) VALUES (?, ?, ?, datetime('now', ?))`);
const addLike = db.prepare(`INSERT OR IGNORE INTO likes (post_id, user_id, created_at) VALUES (?, ?, datetime('now', ?))`);
const addEvent = db.prepare('INSERT INTO events (community_id, title, description, starts_at, duration_min, link) VALUES (?, ?, ?, ?, ?, ?)');

const posts = [
  ['First win this week! 🎉', 'Landed my first paid client using the workflow from module 2. ₱6,000 for three short videos. Thank you everyone!', 'Wins'],
  ['What tools are you using for captions?', 'Trying to speed up my edits. What do you all use?', 'Questions'],
  ['Portfolio check please', 'Here is my updated portfolio — be brutal, I can take it.', 'General'],
  ['Accountability thread — week 3', 'Post your goal for this week and check back Friday.', 'General'],
  ['Hi from Cebu 👋', 'New here! I run a small online shop and want to learn how to make my own content.', 'Introductions'],
  ['Got my first 10 sales', 'Small but it counts. The pricing lesson changed how I set up my offer.', 'Wins'],
  ['How do you handle clients who ghost?', 'Sent the draft a week ago and no reply. Follow up or move on?', 'Questions'],
];
const rand = (n) => Math.floor(Math.random() * n);

db.transaction(() => {
  circles.forEach((c, ci) => {
    const id = Number(addCircle.run({ ...c, age: `-${(ci + 1) * 9} days` }).lastInsertRowid);
    addMember.run(id, c.owner, 'owner', null, `-${(ci + 1) * 9} days`);
    const joined = members.slice(ci * 5, ci * 5 + c.members).concat(members.slice(0, Math.max(0, ci * 5 + c.members - members.length)));
    joined.forEach((uid, i) => {
      const referrer = i > 3 && c.ref && i % 4 === 0 ? joined[i - 2] : null;
      const age = `-${Math.max(0, (ci + 1) * 9 - Math.floor(i / 3))} days`;
      addMember.run(id, uid, 'member', referrer, age);
      if (c.price) addPayment.run(id, uid, c.price, referrer, referrer ? Math.round((c.price * c.ref) / 100) : 0, `seed_${id}_${uid}`, age);
    });

    const courseTitles = [['Start here', 'Orientation and quick wins'], ['Core skills', 'The step-by-step system'], ['Get paid', 'Pricing, offers and clients']];
    courseTitles.slice(0, ci < 3 ? 3 : 2).forEach(([t, d], k) => {
      const co = Number(addCourse.run(id, t, d, k + 1).lastInsertRowid);
      ['Welcome & how this works', 'Set up your tools', 'Your first project', 'Review and next steps'].forEach((lt, j) => {
        addLesson.run(co, lt, `Notes for "${lt}".\n\n1. Watch the video\n2. Do the exercise\n3. Post your result in the community`, j === 0 ? 'https://www.youtube.com/watch?v=aqz-KE-bpKQ' : '', j + 1);
      });
    });

    addPost.run(id, c.owner, `Welcome to ${c.name}! 👋`, 'Start with the Classroom → "Start here". Then introduce yourself below: who are you and what are you working on?', 1, 'General', `-${(ci + 1) * 9} days`);
    posts.forEach(([t, b, cat], k) => {
      const author = joined[(k * 3 + ci) % joined.length];
      const pid = Number(addPost.run(id, author, t, b, 0, cat, `-${k * 2 + 1} days`).lastInsertRowid);
      joined.slice(0, 2 + ((k * 5 + ci * 3) % joined.length)).forEach((u) => addLike.run(pid, u, `-${rand(45)} days`));
      addComment.run(pid, c.owner, 'Love this — keep going! 🙌', `-${k * 2} days`);
      if (joined[k + 1]) addComment.run(pid, joined[k + 1], 'Same here, thanks for sharing.', `-${k * 2} days`);
    });
    // a few events this month and next (Manila time)
    const now = new Date(Date.now() + 8 * 3600e3);
    [[3, 'Weekly live Q&A', '19:00'], [10, 'Hot seat: member reviews', '20:00'], [17, 'Weekly live Q&A', '19:00'], [31, 'Monthly kickoff', '10:00']].forEach(([d, t, time]) => {
      const day = new Date(now.getTime() + (d - (ci % 3)) * 86400e3).toISOString().slice(0, 10);
      addEvent.run(id, t, 'Bring your questions.', `${day} ${time}`, 60, 'https://meet.google.com/');
    });
  });
})();

console.log(`Seeded ${circles.length} circles, ${members.length + 4} users at ${file}`);
console.log('Log in as a creator: maya@demo.circulo / demo1234');
