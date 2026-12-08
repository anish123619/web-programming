# Week 14 Friday: Node.js (K0126_002)

## Practice Challenge: Student Grade Calculator CLI
`node grades.js` reads `students.json`, computes each average, assigns A/B/C/D/F, writes `grades.json` and prints a table.

## Lab: simple HTTP server
```
npm install
copy .env.example .env     (then edit PORT if you like)
npm start
```
Routes: `GET /` Welcome, `GET /time` current time as JSON, `GET /data` (bonus) reads `data.json` with fs, anything else 404.

Node servers cannot run on GitHub Pages, so run them locally.
