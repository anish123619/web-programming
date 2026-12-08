// Week 14 Fri Practice Challenge: Student Grade Calculator CLI
// Run: node grades.js
const fs = require('fs');
const path = require('path');

function gradeFor(avg) {
  if (avg >= 90) return 'A';
  if (avg >= 80) return 'B';
  if (avg >= 70) return 'C';
  if (avg >= 60) return 'D';
  return 'F';
}

function main() {
  const inFile = path.join(__dirname, 'students.json');
  const outFile = path.join(__dirname, 'grades.json');

  let students;
  try {
    students = JSON.parse(fs.readFileSync(inFile, 'utf8'));
  } catch (err) {
    console.error('Could not read students.json:', err.message);
    process.exit(1);
  }

  const results = students.map((s) => {
    const average = s.scores.reduce((sum, n) => sum + n, 0) / s.scores.length;
    return { name: s.name, scores: s.scores, average: Math.round(average * 100) / 100, grade: gradeFor(average) };
  });

  fs.writeFileSync(outFile, JSON.stringify(results, null, 2), 'utf8');

  console.log('Name'.padEnd(10) + 'Scores'.padEnd(16) + 'Average'.padEnd(10) + 'Grade');
  console.log('-'.repeat(42));
  for (const r of results) {
    console.log(r.name.padEnd(10) + r.scores.join(', ').padEnd(16) + r.average.toFixed(2).padEnd(10) + r.grade);
  }
  console.log(`\nSaved ${results.length} results to grades.json`);
}

main();
