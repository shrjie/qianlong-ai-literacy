const express = require('express');
const session = require('express-session');
const path = require('path');
const crypto = require('crypto');
const fs = require('fs');
const { v4: uuidv4 } = require('uuid');

const app = express();
const PORT = process.env.PORT || 3000;
const DB_PATH = path.join(__dirname, 'data.json');
const ADMIN_PASSWORD = '945';

function hashPassword(pwd) {
  return crypto.createHash('sha256').update(pwd + 'qianlong-salt').digest('hex');
}

function loadDB() {
  try {
    if (!fs.existsSync(DB_PATH)) {
      const initial = seedData();
      fs.writeFileSync(DB_PATH, JSON.stringify(initial, null, 2));
      return initial;
    }
    return JSON.parse(fs.readFileSync(DB_PATH, 'utf8'));
  } catch { const d = seedData(); fs.writeFileSync(DB_PATH, JSON.stringify(d, null, 2)); return d; }
}

function saveDB(db) {
  fs.writeFileSync(DB_PATH, JSON.stringify(db, null, 2));
}

function seedData() {
  const qianlongId = 'qianlong-001';
  return {
    users: [{
      id: qianlongId, username: 'qianlong',
      password: hashPassword('admin123'),
      displayName: '乾隆皇帝', bio: '清高宗愛新覺羅·弘曆，在位六十年。致力推廣 AI 素養教育，提倡人機協作。',
      avatar: '#8B1A1A', role: 'teacher', createdAt: Date.now() - 86400000 * 30
    }],
    posts: [{
      id: 'post-001', authorId: qianlongId,
      content: `朕近日潛心研習 AI 素養，深感此乃未來治國之關鍵。昔年朕召集三千學者編纂《四庫全書》，彙天下知識於一爐；今 AI 之能，遠超古人想像。然而，工具愈強，人心愈需清明。

朕以為，AI 素養非僅會用工具，而是：
一、理解 AI 之能與不能
二、懂得提問——好問題勝於好答案
三、保持批判思考，不盲從機器之言
四、善用 AI 擴展視野，而非取代判斷

諸位愛卿與學子，你們如何看待 AI 與學習之關係？`,
      imageLabel: '工欲善其事，必先利其器。AI 乃新世之利器，然器為人所用，非人為器所役。 —— 乾隆皇帝御筆',
      likes: [], comments: [
        { id: 'c1', authorId: qianlongId, authorName: '和珅 · 軍機大臣', authorAvatar: '#2d5a27', content: '皇上聖明！臣以為 AI 如同當年之軍機處，能迅速彙整各方情報。然 AI 之決策需有人審核，正如奏摺須經皇上硃批。', likes: [], createdAt: Date.now() - 3600000 * 23 },
        { id: 'c2', authorId: qianlongId, authorName: '紀曉嵐 · 《四庫全書》總纂官', authorAvatar: '#1a5276', content: '臣奉旨編纂《四庫全書》時，最難者非蒐集書籍，而是分類與取捨。今 AI 亦面臨同樣困境——資料浩瀚，如何辨別真偽優劣？臣以為，AI 素養之首乃培養判斷力。', likes: [], createdAt: Date.now() - 3600000 * 22 },
        { id: 'c3', authorId: qianlongId, authorName: '容妃 · 寵妃', authorAvatar: '#7d3c98', content: '臣妾不懂軍國大事，但學用 AI 作畫、寫詩，的確有趣！皇上常說「知之不如好之，好之不如樂之」，若讓百姓從趣味中認識 AI，豈不美哉？', likes: [], createdAt: Date.now() - 3600000 * 20 },
        { id: 'c4', authorId: qianlongId, authorName: '現代AI學習者 · 高二學生', authorAvatar: '#e67e22', content: '乾隆皇帝也太潮了吧！我覺得 AI 素養最重要的就是「問對問題」——好問題勝過好答案。我現在都用 AI 輔助寫歷史報告，但要自己先想清楚要問什麼。', likes: [], createdAt: Date.now() - 3600000 * 18 }
      ], createdAt: Date.now() - 86400000 * 2
    }, {
      id: 'post-002', authorId: qianlongId,
      content: `接續前文，朕再談 AI 時代的「學」與「思」。

朕一生作詩四萬餘首，有人譏朕量多質平。然朕以為，創作之過程即思考之過程，每一次提筆都是與自己對話。AI 可代筆寫詩，卻無法代你感受春花秋月、體會民間疾苦。

故 AI 素養之核心在於：人機協作，而非人機取代。讓 AI 做它擅長之事——快速運算、資料檢索、規律發現；而人要做人擅長之事——價值判斷、創意思考、情感連結。

朕在紫禁城中設「算法閣」，命欽天監學習 AI 模型之原理。你們的學校，是否也準備好了？`,
      imageLabel: null,
      likes: [], comments: [
        { id: 'c5', authorId: qianlongId, authorName: '和珅 · 軍機大臣', authorAvatar: '#2d5a27', content: '算法閣之名甚好，臣已命工部籌備，預計下月開張！', likes: [], createdAt: Date.now() - 3600000 * 10 },
        { id: 'c6', authorId: qianlongId, authorName: '紀曉嵐 · 《四庫全書》總纂官', authorAvatar: '#1a5276', content: '臣近日以 AI 輔助整理《永樂大典》殘卷，效率倍增。然 AI 屢將明代官制誤認為清代，仍需人工作最終校勘。由此可見，皇上所言「人機協作」實為至理。', likes: [], createdAt: Date.now() - 3600000 * 8 }
      ], createdAt: Date.now() - 86400000
    }],
    sessions: {}, interactions: [], startTime: Date.now()
  };
}

const db = loadDB();

function save() { saveDB(db); }

// Auth middleware
function requireAuth(req, res, next) {
  if (!req.session.userId) return res.status(401).json({ error: '請先登入' });
  req.currentUser = db.users.find(u => u.id === req.session.userId);
  if (!req.currentUser) {
    req.session.destroy();
    return res.status(401).json({ error: '用戶不存在' });
  }
  next();
}

app.use(express.json());
app.use(session({
  secret: 'qianlong-session-secret-2024',
  resave: false, saveUninitialized: false,
  cookie: { maxAge: 7 * 24 * 60 * 60 * 1000 }
}));
app.use(express.static(path.join(__dirname, 'public')));

// ─── Auth Routes ───

app.post('/api/register', (req, res) => {
  const { username, password, displayName, bio } = req.body;
  if (!username || !password || !displayName) return res.status(400).json({ error: '請填寫必填欄位' });
  if (username.length < 2) return res.status(400).json({ error: '用戶名至少2個字' });
  if (password.length < 4) return res.status(400).json({ error: '密碼至少4碼' });
  if (db.users.find(u => u.username === username)) return res.status(400).json({ error: '用戶名已被使用' });

  const user = {
    id: uuidv4(), username, password: hashPassword(password),
    displayName, bio: bio || '', avatar: ['#8B1A1A','#2d5a27','#1a5276','#7d3c98','#e67e22','#c0392b','#16a085','#2c3e50'][Math.floor(Math.random()*8)],
    role: 'student', createdAt: Date.now()
  };
  db.users.push(user);
  save();
  req.session.userId = user.id;
  res.json({ ok: true, user: { id: user.id, username: user.username, displayName: user.displayName, avatar: user.avatar, role: user.role } });
});

app.post('/api/login', (req, res) => {
  const { username, password } = req.body;
  const user = db.users.find(u => u.username === username && u.password === hashPassword(password));
  if (!user) return res.status(401).json({ error: '帳號或密碼錯誤' });
  req.session.userId = user.id;
  save();
  res.json({ ok: true, user: { id: user.id, username: user.username, displayName: user.displayName, avatar: user.avatar, role: user.role, bio: user.bio } });
});

app.post('/api/logout', (req, res) => {
  req.session.destroy();
  res.json({ ok: true });
});

app.get('/api/me', requireAuth, (req, res) => {
  const u = req.currentUser;
  res.json({ user: { id: u.id, username: u.username, displayName: u.displayName, avatar: u.avatar, role: u.role, bio: u.bio } });
});

// ─── Post Routes ───

app.get('/api/posts', requireAuth, (req, res) => {
  const posts = db.posts.map(p => {
    const author = db.users.find(u => u.id === p.authorId);
    return {
      ...p,
      authorName: author ? author.displayName : '未知用戶',
      authorAvatar: author ? author.avatar : '#999',
      isLiked: p.likes.includes(req.session.userId),
      likesCount: p.likes.length,
      commentsCount: p.comments.length,
      comments: p.comments.map(c => ({
        ...c,
        isLiked: c.likes.includes(req.session.userId),
        likesCount: c.likes.length
      }))
    };
  }).sort((a, b) => b.createdAt - a.createdAt);
  res.json({ posts });
});

app.post('/api/posts', requireAuth, (req, res) => {
  const { content } = req.body;
  if (!content || !content.trim()) return res.status(400).json({ error: '請輸入內容' });
  const post = {
    id: uuidv4(), authorId: req.session.userId,
    content: content.trim(), imageLabel: null,
    likes: [], comments: [], createdAt: Date.now()
  };
  db.posts.push(post);
  save();
  db.interactions.push({ type: 'create_post', userId: req.session.userId, timestamp: Date.now() });
  res.json({ ok: true, post });
});

app.post('/api/posts/:id/like', requireAuth, (req, res) => {
  const post = db.posts.find(p => p.id === req.params.id);
  if (!post) return res.status(404).json({ error: '貼文不存在' });
  const idx = post.likes.indexOf(req.session.userId);
  if (idx > -1) { post.likes.splice(idx, 1); } else { post.likes.push(req.session.userId); }
  save();
  db.interactions.push({ type: 'like', target: post.id, userId: req.session.userId, timestamp: Date.now() });
  res.json({ ok: true, likesCount: post.likes.length, isLiked: post.likes.includes(req.session.userId) });
});

app.post('/api/posts/:id/comments', requireAuth, (req, res) => {
  const post = db.posts.find(p => p.id === req.params.id);
  if (!post) return res.status(404).json({ error: '貼文不存在' });
  const { content } = req.body;
  if (!content || !content.trim()) return res.status(400).json({ error: '請輸入留言內容' });
  const u = req.currentUser;
  const comment = {
    id: uuidv4(), authorId: req.session.userId,
    authorName: u.displayName, authorAvatar: u.avatar,
    content: content.trim(), likes: [], createdAt: Date.now()
  };
  post.comments.push(comment);
  save();
  db.interactions.push({ type: 'comment', target: post.id, userId: req.session.userId, timestamp: Date.now() });
  res.json({ ok: true, comment: { ...comment, isLiked: false, likesCount: 0 } });
});

app.post('/api/comments/:id/like', requireAuth, (req, res) => {
  for (const post of db.posts) {
    const c = post.comments.find(cc => cc.id === req.params.id);
    if (c) {
      const idx = c.likes.indexOf(req.session.userId);
      if (idx > -1) { c.likes.splice(idx, 1); } else { c.likes.push(req.session.userId); }
      save();
      return res.json({ ok: true, likesCount: c.likes.length, isLiked: c.likes.includes(req.session.userId) });
    }
  }
  res.status(404).json({ error: '留言不存在' });
});

// ─── Interaction Tracking ───

app.post('/api/track', (req, res) => {
  db.interactions.push({ ...req.body, timestamp: Date.now() });
  save();
  res.json({ ok: true });
});

// ─── Admin Routes ───

app.get('/api/admin/data', (req, res) => {
  if (req.query.password !== ADMIN_PASSWORD) return res.status(401).json({ error: '密碼錯誤' });
  const totalPosts = db.posts.length;
  const totalUsers = db.users.length;
  const totalLikes = db.posts.reduce((s, p) => s + p.likes.length + p.comments.reduce((ss, cc) => ss + cc.likes.length, 0), 0);
  const totalComments = db.posts.reduce((s, p) => s + p.comments.length, 0);
  const totalInteractions = db.interactions.length;
  const uniqueUsers = [...new Set(db.interactions.map(i => i.userId).filter(Boolean))].length;

  const postViews = {};
  db.interactions.filter(i => i.type === 'view' && i.target).forEach(i => {
    postViews[i.target] = (postViews[i.target] || 0) + 1;
  });

  const timeDistribution = {};
  db.interactions.forEach(i => {
    const h = new Date(i.timestamp || Date.now()).getHours();
    timeDistribution[h] = (timeDistribution[h] || 0) + 1;
  });

  const userActivity = db.users.map(u => ({
    name: u.displayName, username: u.username, role: u.role,
    posts: db.posts.filter(p => p.authorId === u.id).length,
    likes: db.posts.reduce((s, p) => s + p.likes.filter(l => l === u.id).length, 0),
    comments: db.posts.reduce((s, p) => s + p.comments.filter(c => c.authorId === u.id).length, 0),
    createdAt: u.createdAt
  }));

  const suggestions = [];
  const viewCount = db.interactions.filter(i => i.type === 'view').length;
  const likeCount = db.interactions.filter(i => i.type === 'like').length;
  if (viewCount > 0 && likeCount / viewCount < 0.1) suggestions.push('按讚率偏低，可考慮調整貼文風格或加入更多互動元素');
  if (db.users.filter(u => u.role === 'student').length < 3) suggestions.push('註冊人數較少，建議推廣平台以收集更多學習數據');
  const activeHours = Object.entries(timeDistribution).sort((a, b) => b[1] - a[1]);
  if (activeHours.length > 0) {
    const h = parseInt(activeHours[0][0]);
    const period = h < 12 ? '上午' : h < 18 ? '下午' : '晚上';
    suggestions.push(`學生最活躍時段為 ${period}（${h}:00），建議此時發布新內容`);
  }
  if (totalComments > 0 && totalPosts > 0) {
    const avgComments = (totalComments / totalPosts).toFixed(1);
    suggestions.push(`平均每篇貼文有 ${avgComments} 則留言，討論風氣${avgComments > 2 ? '良好' : '尚可，可鼓勵更多回應'}`);
  }
  if (suggestions.length === 0) suggestions.push('數據量不足，持續收集中...');

  res.json({
    stats: { totalPosts, totalUsers, totalLikes, totalComments, totalInteractions, uniqueUsers },
    postViews, timeDistribution, userActivity, suggestions,
    recentInteractions: db.interactions.slice(-50).reverse(),
    generatedAt: new Date().toLocaleString('zh-TW')
  });
});

// ─── Serve Admin Page ───

app.get('/', (req, res) => {
  res.redirect('/login.html');
});

app.get('/admin', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'admin.html'));
});

// ─── Start Server ───

app.listen(PORT, () => {
  console.log(`史境社群平台已啟動`);
  console.log(`主頁: http://localhost:${PORT}`);
  console.log(`教師後台: http://localhost:${PORT}/admin （密碼: ${ADMIN_PASSWORD}）`);
  console.log(`預設教師帳號: qianlong / admin123`);
});
