/**
 * Vercel Serverless Function - 图片下载代理
 * GET /api/download?url=... → 返回图片，绕过 CDN 防盗链
 */
const https = require('https');
const http = require('http');

function sendJson(res, status, data) {
  res.statusCode = status;
  res.setHeader('Content-Type', 'application/json');
  res.end(JSON.stringify(data));
}

module.exports = (req, res) => {
  const url = req.query?.url;
  if (!url) return sendJson(res, 400, { error: 'Missing url parameter' });

  // Validate domain
  const allowedHosts = ['hbimg.cn', 'qhimg.com', 'pinimg.com', 'behance.net', 'dribbble.com', 'zcool.cn', 'huaban.com'];
  let urlObj;
  try { urlObj = new URL(url); } catch { return sendJson(res, 400, { error: 'Invalid URL' }); }
  if (!allowedHosts.some(h => urlObj.hostname.endsWith(h))) {
    return sendJson(res, 403, { error: 'Domain not allowed' });
  }

  const get = url.startsWith('https') ? https.get : http.get;

  get(url, {
    headers: {
      'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
      'Referer': 'https://huaban.com/',
      'Accept': 'image/avif,image/webp,image/apng,image/*,*/*;q=0.8'
    }
  }, (proxyRes) => {
    if (proxyRes.statusCode >= 300 && proxyRes.statusCode < 400 && proxyRes.headers.location) {
      res.statusCode = 302;
      res.setHeader('Location', proxyRes.headers.location);
      return res.end();
    }
    res.statusCode = proxyRes.statusCode;
    res.setHeader('Content-Type', proxyRes.headers['content-type'] || 'image/jpeg');
    if (proxyRes.headers['content-length']) res.setHeader('Content-Length', proxyRes.headers['content-length']);
    res.setHeader('Cache-Control', 'public, max-age=86400');
    res.setHeader('Content-Disposition', 'attachment; filename="inspiration.jpg"');
    proxyRes.pipe(res);
  }).on('error', (e) => {
    console.error('Download proxy error:', e.message);
    if (!res.headersSent) sendJson(res, 502, { error: 'Download failed' });
  });
};
