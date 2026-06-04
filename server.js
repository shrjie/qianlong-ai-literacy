const express = require('express');
const path = require('path');
const fs = require('fs');
const crypto = require('crypto');

const app = express();
const PORT = process.env.PORT || 3000;
const DATA_FILE = path.join(__dirname, 'data.json');

app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

function ensureDataFile() {
  if (!fs.existsSync(DATA_FILE)) {
    fs.writeFileSync(DATA_FILE, JSON.stringify({
      interactions: [],
      sessions: [],
      startTime: Date.now()
    }, null, 2));
  }
}
ensureDataFile();

function readData() {
  try {
    return JSON.parse(fs.readFileSync(DATA_FILE, 'utf8'));
  } catch { return { interactions: [], sessions: [], startTime: Date.now() }; }
}

function writeData(data) {
  fs.writeFileSync(DATA_FILE, JSON.stringify(data, null, 2));
}

function validatePassword(pwd) {
  return pwd === '945';
}

app.post('/api/track', (req, res) => {
  const data = readData();
  const interaction = {
    ...req.body,
    timestamp: Date.now(),
    id: crypto.randomUUID()
  };
  data.interactions.push(interaction);
  writeData(data);
  res.json({ ok: true });
});

app.post('/api/session', (req, res) => {
  const data = readData();
  const session = {
    ...req.body,
    startTime: Date.now(),
    id: crypto.randomUUID()
  };
  data.sessions.push(session);
  writeData(data);
  res.json({ sessionId: session.id });
});

app.get('/api/data', (req, res) => {
  const pwd = req.query.password || req.headers['x-admin-password'];
  if (!validatePassword(pwd)) {
    return res.status(401).json({ error: '密碼錯誤' });
  }
  const data = readData();

  const totalViews = data.interactions.filter(i => i.type === 'view').length;
  const totalClicks = data.interactions.filter(i => i.type === 'click').length;
  const totalLikes = data.interactions.filter(i => i.type === 'like').length;
  const uniqueUsers = [...new Set(data.sessions.map(s => s.fingerprint || s.id))].length;

  const postViews = {};
  data.interactions.filter(i => i.type === 'view' && i.target).forEach(i => {
    postViews[i.target] = (postViews[i.target] || 0) + 1;
  });

  const timeDistribution = {};
  data.sessions.forEach(s => {
    const h = new Date(s.startTime).getHours();
    const key = `${h}:00`;
    timeDistribution[key] = (timeDistribution[key] || 0) + 1;
  });

  const commentEngagement = {};
  data.interactions.filter(i => i.type === 'click' && i.target && i.target.includes('comment')).forEach(i => {
    commentEngagement[i.target] = (commentEngagement[i.target] || 0) + 1;
  });

  const learningTopics = {};
  data.interactions.filter(i => i.interest).forEach(i => {
    learningTopics[i.interest] = (learningTopics[i.interest] || 0) + 1;
  });

  const wordCounts = {};
  data.interactions.filter(i => i.wordCount).forEach(i => {
    const range = i.wordCount <= 10 ? '1-10字' : i.wordCount <= 30 ? '11-30字' : '30+字';
    wordCounts[range] = (wordCounts[range] || 0) + 1;
  });

  res.json({
    totalViews,
    totalClicks,
    totalLikes,
    uniqueUsers,
    totalInteractions: data.interactions.length,
    totalSessions: data.sessions.length,
    postViews,
    timeDistribution,
    commentEngagement,
    learningTopics,
    wordCounts,
    interactions: data.interactions.slice(-100),
    sessions: data.sessions.slice(-50)
  });
});

app.get('/api/analytics/suggestions', (req, res) => {
  const pwd = req.query.password || req.headers['x-admin-password'];
  if (!validatePassword(pwd)) {
    return res.status(401).json({ error: '密碼錯誤' });
  }
  const data = readData();
  const suggestions = [];

  const views = data.interactions.filter(i => i.type === 'view').length;
  const clicks = data.interactions.filter(i => i.type === 'click').length;
  const likes = data.interactions.filter(i => i.type === 'like').length;

  if (views > 0 && clicks / views < 0.2) {
    suggestions.push('互動率偏低，建議加入更多提問環節或互動式元素（如投票、問答）');
  }
  if (views > 0 && likes / views < 0.1) {
    suggestions.push('按讚率偏低，可考慮調整貼文風格，加入更多趣味性或爭議性話題');
  }

  const interests = {};
  data.interactions.filter(i => i.interest).forEach(i => {
    interests[i.interest] = (interests[i.interest] || 0) + 1;
  });
  const sorted = Object.entries(interests).sort((a, b) => b[1] - a[1]);
  if (sorted.length > 0) {
    const top = sorted[0][0];
    suggestions.push(`學生最感興趣的主題為「${top}」，建議後續課程加深此主題內容`);
  }

  const sessions = data.sessions;
  if (sessions.length >= 2) {
    const revisit = sessions.filter(s => s.isReturn).length;
    const revisitRate = revisit / sessions.length;
    if (revisitRate < 0.3) {
      suggestions.push('回訪率偏低，建議設計更吸引人的系列貼文或定期更新內容');
    } else {
      suggestions.push(`回訪率 ${(revisitRate * 100).toFixed(1)}%，內容黏著度良好`);
    }
  }

  const engagementByTime = {};
  data.sessions.forEach(s => {
    const h = new Date(s.startTime).getHours();
    if (h < 12) engagementByTime['上午'] = (engagementByTime['上午'] || 0) + 1;
    else if (h < 18) engagementByTime['下午'] = (engagementByTime['下午'] || 0) + 1;
    else engagementByTime['晚上'] = (engagementByTime['晚上'] || 0) + 1;
  });
  const bestTime = Object.entries(engagementByTime).sort((a, b) => b[1] - a[1])[0];
  if (bestTime) {
    suggestions.push(`學生最活躍時段為「${bestTime[0]}」，建議在此時段發布新內容或舉辦活動`);
  }

  if (suggestions.length === 0) {
    suggestions.push('數據量不足，尚無法產生意見。持續收集數據中...');
  }

  res.json({ suggestions, generatedAt: new Date().toLocaleString('zh-TW') });
});

app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', uptime: process.uptime() });
});

app.get('/admin*', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'admin.html'));
});

app.listen(PORT, () => {
  console.log(`乾隆皇帝 AI 素養平台已啟動`);
  console.log(`主頁: http://localhost:${PORT}`);
  console.log(`教師後台: http://localhost:${PORT}/admin`);
});
