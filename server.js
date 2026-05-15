const express = require('express');
const path = require('path');

const app = express();
const PORT = 3000;

// Serve bundled libraries locally (no CDN dependency)
app.get('/lib/supabase.js', (_req, res) =>
  res.sendFile(path.join(__dirname, 'node_modules/@supabase/supabase-js/dist/umd/supabase.js'))
);
app.get('/lib/chart.js', (_req, res) =>
  res.sendFile(path.join(__dirname, 'node_modules/chart.js/dist/chart.umd.min.js'))
);

app.use(express.static(path.join(__dirname)));

app.get('*', (_req, res) => {
  res.sendFile(path.join(__dirname, 'index.html'));
});

app.listen(PORT, () => {
  console.log(`Corte de Peso rodando em http://localhost:${PORT}`);
});
