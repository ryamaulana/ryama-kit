// Cetak lokasi folder referensi kit (di luar skills, jadi dicari dari lokasi asli berkas ini, bukan dari junction ~/.claude/skills).
const fs = require('fs'), path = require('path');
const d = path.join(path.dirname(fs.realpathSync(__filename)), '..', '..', 'referensi');
if (!fs.existsSync(d)) { console.error('Folder referensi kit tidak ditemukan: ' + d); process.exit(1); }
console.log(d);
