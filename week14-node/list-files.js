// Week 14 Fri Exercise 3: print the names and sizes of the files in the current directory
// Run: node list-files.js
const fs = require('fs/promises');
const path = require('path');

async function listFiles() {
  const names = await fs.readdir('.');
  for (const name of names) {
    const stat = await fs.stat(path.join('.', name));
    if (stat.isFile()) {
      console.log(`${name}: ${stat.size} bytes`);
    }
  }
}

listFiles().catch((err) => {
  console.error('Could not list files:', err.message);
  process.exit(1);
});
