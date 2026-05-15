const { app, BrowserWindow, ipcMain, dialog, shell } = require('electron');
const path = require('path');
const fs = require('fs');

const userDataPath = path.join(app.getPath('appData'), 'corte-de-peso');
const dbPath = path.join(userDataPath, 'database.json');
const photosPath = path.join(userDataPath, 'photos');

let db = { athletes: [], weights: [], calls: [], settings: [] };

function loadDB() {
  fs.mkdirSync(userDataPath, { recursive: true });
  fs.mkdirSync(photosPath, { recursive: true });
  if (fs.existsSync(dbPath)) {
    try {
      const data = JSON.parse(fs.readFileSync(dbPath, 'utf8'));
      db.athletes = data.athletes || [];
      db.weights  = data.weights  || [];
      db.calls    = data.calls    || [];
      db.settings = data.settings || [];
    } catch(e) {
      console.error('Erro ao carregar database.json:', e);
    }
  }
}

function saveDB() {
  fs.mkdirSync(userDataPath, { recursive: true });
  fs.writeFileSync(dbPath, JSON.stringify(db, null, 2), 'utf8');
}

// ── Athletes ──────────────────────────────────────────────────────────────────
ipcMain.handle('athletes:getAll', () =>
  [...db.athletes].sort((a, b) => a.name.localeCompare(b.name))
);

ipcMain.handle('athletes:create', (_, a) => {
  db.athletes.push({
    id: a.id, name: a.name, category: a.category,
    start_weight: a.startWeight, target: a.target,
    start_date: a.startDate, fight_date: a.fightDate, sport: a.sport,
    whatsapp: a.whatsapp || '', whatsapp_local: a.whatsappLocal || '',
    country_dial: a.countryDial || '55', email: a.email || '',
    photo_path: a.photoPath || '', notes: a.notes || '',
    event_name: a.eventName || '',
    created_at: new Date().toISOString().replace('T', ' ').slice(0, 19)
  });
  saveDB();
  return { ok: true };
});

ipcMain.handle('athletes:update', (_, a) => {
  const idx = db.athletes.findIndex(x => x.id === a.id);
  if (idx !== -1) {
    db.athletes[idx] = {
      ...db.athletes[idx],
      name: a.name, category: a.category,
      start_weight: a.startWeight, target: a.target,
      start_date: a.startDate, fight_date: a.fightDate, sport: a.sport,
      whatsapp: a.whatsapp || '', whatsapp_local: a.whatsappLocal || '',
      country_dial: a.countryDial || '55', email: a.email || '',
      photo_path: a.photoPath || '', notes: a.notes || '',
      event_name: a.eventName || ''
    };
    saveDB();
  }
  return { ok: true };
});

ipcMain.handle('athletes:delete', (_, id) => {
  const athlete = db.athletes.find(x => x.id === id);
  if (athlete?.photo_path && fs.existsSync(athlete.photo_path)) {
    try { fs.unlinkSync(athlete.photo_path); } catch(e) {}
  }
  db.athletes = db.athletes.filter(x => x.id !== id);
  db.weights  = db.weights.filter(x => x.athlete_id !== id);
  db.calls    = db.calls.filter(x => x.athlete_id !== id);
  saveDB();
  return { ok: true };
});

// ── Photo ─────────────────────────────────────────────────────────────────────
ipcMain.handle('photo:pick', async (_, athleteId) => {
  const { filePaths } = await dialog.showOpenDialog({
    title: 'Selecionar foto do atleta',
    filters: [{ name: 'Imagens', extensions: ['jpg','jpeg','png','webp'] }],
    properties: ['openFile']
  });
  if (!filePaths || !filePaths[0]) return { ok: false };
  const src = filePaths[0];
  const ext = path.extname(src);
  const dest = path.join(photosPath, athleteId + ext);
  fs.copyFileSync(src, dest);
  return { ok: true, photoPath: dest };
});

ipcMain.handle('photo:load', (_, photoPath) => {
  if (!photoPath || !fs.existsSync(photoPath)) return null;
  const ext = path.extname(photoPath).toLowerCase().replace('.', '');
  const mime = ext === 'png' ? 'image/png' : ext === 'webp' ? 'image/webp' : 'image/jpeg';
  const data = fs.readFileSync(photoPath);
  return `data:${mime};base64,${data.toString('base64')}`;
});

ipcMain.handle('photo:delete', (_, photoPath) => {
  if (photoPath && fs.existsSync(photoPath)) {
    try { fs.unlinkSync(photoPath); } catch(e) {}
  }
  return { ok: true };
});

// ── Weights ───────────────────────────────────────────────────────────────────
ipcMain.handle('weights:getAll', () =>
  [...db.weights].sort((a, b) => b.date.localeCompare(a.date))
);

ipcMain.handle('weights:getByAthlete', (_, aid) =>
  db.weights.filter(x => x.athlete_id === aid).sort((a, b) => a.date.localeCompare(b.date))
);

ipcMain.handle('weights:upsert', (_, w) => {
  const idx = db.weights.findIndex(x => x.athlete_id === w.aid && x.date === w.date);
  if (idx !== -1) {
    db.weights[idx].weight = w.weight;
    db.weights[idx].notes  = w.notes || '';
  } else {
    db.weights.push({
      id: w.id, athlete_id: w.aid, date: w.date,
      weight: w.weight, notes: w.notes || '',
      created_at: new Date().toISOString().replace('T', ' ').slice(0, 19)
    });
  }
  saveDB();
  return { ok: true };
});

ipcMain.handle('weights:delete', (_, id) => {
  db.weights = db.weights.filter(x => x.id !== id);
  saveDB();
  return { ok: true };
});

ipcMain.handle('weights:deleteAll', (_, aid) => {
  db.weights = db.weights.filter(x => x.athlete_id !== aid);
  saveDB();
  return { ok: true };
});

// ── Calls ─────────────────────────────────────────────────────────────────────
ipcMain.handle('calls:getAll', () =>
  [...db.calls].sort((a, b) => a.datetime.localeCompare(b.datetime))
);

ipcMain.handle('calls:create', (_, c) => {
  db.calls.push({
    id: c.id, athlete_id: c.aid, datetime: c.datetime,
    objective: c.objective || '', done: 0,
    created_at: new Date().toISOString().replace('T', ' ').slice(0, 19)
  });
  saveDB();
  return { ok: true };
});

ipcMain.handle('calls:toggleDone', (_, id) => {
  const call = db.calls.find(x => x.id === id);
  if (call) { call.done = call.done === 1 ? 0 : 1; saveDB(); }
  return { ok: true };
});

ipcMain.handle('calls:delete', (_, id) => {
  db.calls = db.calls.filter(x => x.id !== id);
  saveDB();
  return { ok: true };
});

ipcMain.handle('calls:deleteAll', (_, aid) => {
  db.calls = db.calls.filter(x => x.athlete_id !== aid);
  saveDB();
  return { ok: true };
});

// ── Settings ──────────────────────────────────────────────────────────────────
ipcMain.handle('settings:getAll', () => {
  const obj = {};
  db.settings.forEach(r => { obj[r.key] = r.value; });
  return obj;
});

ipcMain.handle('settings:set', (_, key, value) => {
  const idx = db.settings.findIndex(x => x.key === key);
  if (idx !== -1) { db.settings[idx].value = value; }
  else { db.settings.push({ key, value }); }
  saveDB();
  return { ok: true };
});

// ── Logo ──────────────────────────────────────────────────────────────────────
ipcMain.handle('logo:save', (_, dataUrl) => { fs.writeFileSync(path.join(userDataPath, 'logo.dat'), dataUrl, 'utf8'); return { ok: true }; });
ipcMain.handle('logo:load', () => { const p = path.join(userDataPath, 'logo.dat'); return fs.existsSync(p) ? fs.readFileSync(p, 'utf8') : null; });
ipcMain.handle('logo:delete', () => { const p = path.join(userDataPath, 'logo.dat'); if (fs.existsSync(p)) fs.unlinkSync(p); return { ok: true }; });

// ── Shell / Imagem ────────────────────────────────────────────────────────────
ipcMain.handle('shell:openExternal', (_, url) => { shell.openExternal(url); return { ok: true }; });

ipcMain.handle('image:save', async (_, dataUrl, defaultName) => {
  const { filePath } = await dialog.showSaveDialog({
    title: 'Salvar relatório',
    defaultPath: defaultName || 'relatorio.png',
    filters: [{ name: 'Imagem PNG', extensions: ['png'] }]
  });
  if (!filePath) return { ok: false };
  const base64 = dataUrl.replace(/^data:image\/png;base64,/, '');
  fs.writeFileSync(filePath, Buffer.from(base64, 'base64'));
  shell.showItemInFolder(filePath);
  return { ok: true, filePath };
});

ipcMain.handle('db:getPath', () => dbPath);

// ── Exclusão total de dados ───────────────────────────────────────────────────
ipcMain.handle('db:deleteAll', () => {
  db.athletes = [];
  db.weights  = [];
  db.calls    = [];
  db.settings = [];
  saveDB();
  try {
    const files = fs.readdirSync(photosPath);
    files.forEach(f => fs.unlinkSync(path.join(photosPath, f)));
  } catch(e) {}
  const logoPath = path.join(userDataPath, 'logo.dat');
  if (fs.existsSync(logoPath)) fs.unlinkSync(logoPath);
  return { ok: true };
});

// ── Janela ────────────────────────────────────────────────────────────────────
function createWindow() {
  const win = new BrowserWindow({
    width: 1200, height: 800, minWidth: 900, minHeight: 600,
    title: 'Corte de Peso',
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
    },
    show: false,
  });
  win.once('ready-to-show', () => win.show());
  win.loadFile(path.join(__dirname, 'index.html'));
}

app.whenReady().then(() => {
  loadDB();
  createWindow();
  app.on('activate', () => { if (BrowserWindow.getAllWindows().length === 0) createWindow(); });
});

app.on('window-all-closed', () => { if (process.platform !== 'darwin') app.quit(); });
