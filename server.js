const http = require('http');
const fs = require('fs');
const path = require('path');
const Stripe = require('stripe');

const stripe = Stripe(process.env.STRIPE_SECRET_KEY);
const DOMAIN = process.env.DOMAIN || 'http://localhost:3000';
const PORT = process.env.PORT || 3000;

const MIME = {
  '.html': 'text/html',
  '.css': 'text/css',
  '.js': 'application/javascript',
  '.json': 'application/json',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon',
  '.woff2': 'font/woff2',
  '.pdf': 'application/pdf',
};

function serveFile(res, filePath, contentType) {
  fs.readFile(filePath, (err, data) => {
    if (err) {
      res.writeHead(404, { 'Content-Type': 'text/plain' });
      res.end('Not found');
      return;
    }
    res.writeHead(200, { 'Content-Type': contentType });
    res.end(data);
  });
}

function successPage() {
  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>Thanks! Your Scripts Are Ready</title>
<link href="https://fonts.googleapis.com/css2?family=IBM+Plex+Mono:wght@500;700&family=Instrument+Sans:wght@400;500;600&display=swap" rel="stylesheet">
<style>
*{margin:0;padding:0;box-sizing:border-box}
body{background:#0a0a0f;color:#e4e4e7;font-family:'Instrument Sans',sans-serif;min-height:100vh;display:flex;align-items:center;justify-content:center;padding:2rem}
.container{text-align:center;max-width:520px}
h1{font-family:'IBM Plex Mono',monospace;font-size:2rem;margin-bottom:1rem;color:#fff}
p{font-size:1.1rem;color:#a1a1aa;margin-bottom:2rem;line-height:1.6}
.download-btn{display:inline-block;background:#22c55e;color:#0a0a0f;font-weight:600;font-size:1.1rem;padding:1rem 2.5rem;border-radius:8px;text-decoration:none;transition:background .2s}
.download-btn:hover{background:#16a34a}
.note{margin-top:2rem;font-size:.85rem;color:#71717a}
</style>
</head>
<body>
<div class="container">
<h1>Thanks! Your scripts are ready 🎉</h1>
<p>Your payment was successful. Click below to download your 25 Difficult Conversation Scripts.</p>
<a href="/download/difficult-conversation-scripts.pdf" class="download-btn">Download Your Scripts (PDF)</a>
<p class="note">You'll also receive a copy via email from Stripe. If you have any issues, reply to that email.</p>
</div>
</body>
</html>`;
}

const server = http.createServer(async (req, res) => {
  // POST /create-checkout-session
  if (req.method === 'POST' && req.url === '/create-checkout-session') {
    try {
      const session = await stripe.checkout.sessions.create({
        mode: 'payment',
        payment_method_types: ['card'],
        line_items: [{
          price_data: {
            currency: 'gbp',
            product_data: {
              name: 'Difficult Conversation Scripts',
              description: '25 word-for-word scripts for life\'s most awkward conversations (PDF)',
            },
            unit_amount: 1100,
          },
          quantity: 1,
        }],
        success_url: `${DOMAIN}/success?session_id={CHECKOUT_SESSION_ID}`,
        cancel_url: DOMAIN,
        payment_intent_data: {
          statement_descriptor: 'SCRIPTS',
        },
      });
      res.writeHead(303, { Location: session.url });
      res.end();
    } catch (err) {
      console.error('Stripe error:', err.message);
      res.writeHead(500, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ error: err.message }));
    }
    return;
  }

  // GET /success
  if (req.method === 'GET' && req.url.startsWith('/success')) {
    res.writeHead(200, { 'Content-Type': 'text/html' });
    res.end(successPage());
    return;
  }

  // GET /download/:file
  if (req.method === 'GET' && req.url.startsWith('/download/')) {
    const fileName = path.basename(req.url.split('?')[0]);
    const filePath = path.join(__dirname, 'downloads', fileName);
    serveFile(res, filePath, MIME[path.extname(fileName)] || 'application/octet-stream');
    return;
  }

  // Static files
  let urlPath = req.url.split('?')[0];
  if (urlPath === '/') urlPath = '/index.html';
  const filePath = path.join(__dirname, 'public', urlPath);
  const ext = path.extname(filePath);
  serveFile(res, filePath, MIME[ext] || 'application/octet-stream');
});

server.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});
