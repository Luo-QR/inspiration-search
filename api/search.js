/**
 * Vercel Serverless Function - 花瓣搜索代理
 * POST /api/search { query } → { images[], total, query }
 */
const https = require('https');

const PER_PAGE = 20;
const MAX_PAGES = 5;
const TARGET_COUNT = 100;

// Helper to send JSON responses (works both in Vercel and plain Node.js)
function sendJson(res, status, data) {
  res.statusCode = status;
  res.setHeader('Content-Type', 'application/json');
  res.end(JSON.stringify(data));
}

function httpGetJSON(url) {
  return new Promise((resolve, reject) => {
    const req = https.get(url, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
        'Accept': 'application/json, text/plain, */*',
        'X-Requested-With': 'XMLHttpRequest',
        'X-Request': 'JSON'
      }
    }, (res) => {
      if (res.statusCode >= 300 && res.statusCode < 400 && res.headers.location) {
        httpGetJSON(res.headers.location).then(resolve).catch(reject);
        return;
      }
      let data = '';
      res.on('data', chunk => data += chunk);
      res.on('end', () => {
        try { resolve(JSON.parse(data)); }
        catch (e) { reject(new Error('JSON parse failed')); }
      });
    });
    req.on('error', reject);
    req.setTimeout(10000, () => { req.destroy(); reject(new Error('Timeout')); });
  });
}

async function scrapeHuaban(query) {
  const images = [];

  for (let page = 1; page <= MAX_PAGES; page++) {
    const apiUrl = `https://huaban.com/v3/search/pins?q=${encodeURIComponent(query)}&page=${page}&per_page=${PER_PAGE}&sort=all&type=pins`;

    try {
      const data = await httpGetJSON(apiUrl);
      if (!data || !data.pins || data.pins.length === 0) break;

      for (const pin of data.pins) {
        if (pin.file && (pin.file.url || pin.file.key)) {
          const baseUrl = pin.file.url || `https://${pin.file.farm}.hbimg.cn/${pin.file.bucket}/${pin.file.key}`;
          const thumbUrl = baseUrl.includes('?')
            ? `${baseUrl}&imageView2/1/w/400`
            : `${baseUrl}?imageView2/1/w/400`;

          images.push({
            id: `huaban_${images.length + 1}`,
            platform: 'huaban',
            title: (pin.raw_text || pin.board?.title || `花瓣作品 ${images.length + 1}`).substring(0, 80),
            url: thumbUrl,
            fullUrl: baseUrl,
            sourceUrl: `https://huaban.com/pins/${pin.pin_id}/`,
            width: pin.file.width || 400,
            height: pin.file.height || 400
          });
        }
      }

      if (images.length >= TARGET_COUNT) break;
      await new Promise(r => setTimeout(r, 500));
    } catch (err) {
      if (page === 1) throw err;
      break;
    }
  }

  return images;
}

module.exports = async (req, res) => {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

  if (req.method === 'OPTIONS') {
    res.statusCode = 200;
    return res.end();
  }

  if (req.method !== 'POST') {
    return sendJson(res, 405, { error: '只支持 POST 请求' });
  }

  const body = req.body || {};
  const query = (body.query || '').trim();

  if (!query) {
    return sendJson(res, 400, { error: '请输入搜索关键词' });
  }

  try {
    const images = await scrapeHuaban(query);
    return sendJson(res, 200, { images, total: images.length, query });
  } catch (err) {
    console.error('Search error:', err.message);
    return sendJson(res, 500, { error: `搜索失败: ${err.message}` });
  }
};
