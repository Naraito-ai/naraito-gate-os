#!/usr/bin/env node
/**
 * NARAITO GATE OS — Resource Generator
 * Built by Naraito
 * Usage: node generateResources.js [count]   (default: 300)
 * Output: frontend/data/resources.json
 *
 * The 185-entry curated dataset (from Naraito's planner with real URLs) is loaded
 * from the existing resources.json. This script appends synthetic entries to reach
 * the requested total — useful for stress-testing the Resource Hub UI.
 *
 * To fully reset to curated data only, delete resources.json and use the backup.
 */
'use strict';

const fs   = require('fs');
const path = require('path');

const TARGET  = parseInt(process.argv[2]) || 300;
const outPath = path.resolve(__dirname, '../../frontend/data/resources.json');

// ── Load existing curated resources ──────────────────────────────────────────
let existing = [];
try {
  existing = JSON.parse(fs.readFileSync(outPath, 'utf8'));
  console.log(`📂 Loaded ${existing.length} curated resources from existing file.`);
} catch {
  console.log(`⚠️  Could not load existing resources.json — starting fresh.`);
}

if (existing.length >= TARGET) {
  console.log(`✅ Already have ${existing.length} resources (≥ ${TARGET}). No generation needed.`);
  console.log(`   To force-generate more, run: node generateResources.js ${existing.length + 100}`);
  process.exit(0);
}

const needed = TARGET - existing.length;
console.log(`🔧 Generating ${needed} additional synthetic entries to reach ${TARGET} total...`);

// ── Template data ─────────────────────────────────────────────────────────────
const SUBJECTS = [
  'Programming in C','Data Structures','Algorithms','Operating Systems',
  'Computer Networks','DBMS','Theory of Computation','Compiler Design',
  'Digital Logic','Discrete Mathematics','Linear Algebra','Probability','Calculus',
  'General Aptitude','Computer Organization',
];

const CATEGORIES = [
  'YouTube Lectures','NPTEL Lectures','Revision Videos',
  'Topicwise PYQs','Practice Tests','Textbooks','Notes',
];

const CHANNELS = [
  'GO Classes','Neso Academy','Gate Smashers','Abdul Bari','Jenny Lectures',
  'Ravindra Babu Ravula','Sanchit Jain','Unacademy GATE','NPTEL IIT Madras',
  'NPTEL IIT Bombay','NPTEL IIT Kharagpur','Knowledge Gate','Easy Engineering',
];

const TEXTBOOKS = {
  'Operating Systems':    'Operating Systems — Silberschatz, Galvin, Gagne',
  'Data Structures':      'Data Structures — Narasimha Karumanchi',
  'Algorithms':           'Introduction to Algorithms — CLRS',
  'Computer Networks':    'Computer Networks — Tanenbaum',
  'DBMS':                 'Database System Concepts — Silberschatz',
  'Theory of Computation':'Introduction to Automata Theory — Sipser',
  'Compiler Design':      'Compilers: Principles, Techniques & Tools — Aho et al.',
  'Digital Logic':        'Digital Design — Morris Mano',
  'Discrete Mathematics': 'Discrete Mathematics — Kenneth Rosen',
  'Linear Algebra':       'Linear Algebra — Gilbert Strang',
  'Probability':          'Introduction to Probability — Bertsekas & Tsitsiklis',
  'Calculus':             'Calculus — James Stewart',
  'Programming in C':     'The C Programming Language — Kernighan & Ritchie',
  'General Aptitude':     'Quantitative Aptitude — R.S. Aggarwal',
  'Computer Organization':'Computer Organisation — Carl Hamacher',
};

const TOPICS_BY_SUBJECT = {
  'Operating Systems':    ['Deadlock','CPU Scheduling','Virtual Memory','File Systems','Synchronization'],
  'Data Structures':      ['Trees','Graphs','Hashing','Heaps','Linked Lists'],
  'Algorithms':           ['Dynamic Programming','Greedy','Sorting','Graph Algorithms','Complexity'],
  'Computer Networks':    ['Transport Layer','Network Layer','Data Link Layer','Routing','TCP/IP'],
  'DBMS':                 ['Normalization','Transactions','Indexing','SQL','ER Model'],
  'Theory of Computation':['Regular Languages','CFG','Turing Machines','Decidability','Complexity'],
  'Compiler Design':      ['Parsing','Lexical Analysis','Code Generation','Optimization','FIRST/FOLLOW'],
  'Digital Logic':        ['K-Map','Flip Flops','Combinational Circuits','Sequential','Boolean Algebra'],
  'Discrete Mathematics': ['Graph Theory','Logic','Combinatorics','Set Theory','Relations'],
  'Linear Algebra':       ['Eigenvalues','Matrix Operations','Vector Spaces','Determinants'],
  'Probability':          ['Bayes Theorem','Distributions','Random Variables','Expectation'],
  'Calculus':             ['Derivatives','Integration','Limits','Series','Multivariable'],
  'Programming in C':     ['Pointers','Recursion','Structures','Dynamic Memory','File I/O'],
  'General Aptitude':     ['Quantitative','Verbal','Data Interpretation','Logical Reasoning'],
  'Computer Organization':['Pipelining','Cache','ALU','Instruction Set','Memory Hierarchy'],
};

// ── Generate synthetic entries ────────────────────────────────────────────────
const synthetic = [];
let nextId = existing.length + 1;

for (let i = 0; i < needed; i++) {
  const subject  = SUBJECTS[i % SUBJECTS.length];
  const cat      = CATEGORIES[i % CATEGORIES.length];
  const topics   = TOPICS_BY_SUBJECT[subject] || ['General'];
  const topic    = topics[i % topics.length];
  const channel  = CHANNELS[i % CHANNELS.length];
  const book     = TEXTBOOKS[subject] || `Standard Textbook for ${subject}`;

  let title, url, type;

  switch (cat) {
    case 'YouTube Lectures':
      title = `${subject} — ${topic} | ${channel}`;
      url   = `https://youtube.com/results?search_query=GATE+${encodeURIComponent(subject)}+${encodeURIComponent(topic)}`;
      type  = 'video';
      break;
    case 'NPTEL Lectures':
      title = `NPTEL — ${subject}: ${topic}`;
      url   = `https://nptel.ac.in/courses/search?q=${encodeURIComponent(subject)}`;
      type  = 'video';
      break;
    case 'Revision Videos':
      title = `${subject} ${topic} — Quick Revision (GATE ${2020 + (i % 5)})`;
      url   = `https://youtube.com/results?search_query=GATE+${encodeURIComponent(subject)}+revision`;
      type  = 'video';
      break;
    case 'Topicwise PYQs':
      title = `${subject} — ${topic} PYQ Set ${Math.floor(i / SUBJECTS.length) + 1}`;
      url   = `https://gateoverflow.in/tag/${encodeURIComponent(topic.toLowerCase().replace(/ /g,'-'))}`;
      type  = 'pyq';
      break;
    case 'Practice Tests':
      title = `${subject} Practice Test ${Math.floor(i / SUBJECTS.length) + 1} — ${topic}`;
      url   = `https://gateoverflow.in/exam/${200 + i}/gate-practice-${subject.toLowerCase().replace(/ /g,'-')}`;
      type  = 'test';
      break;
    case 'Textbooks':
      title = `${book} — ${topic} Chapter`;
      url   = '#';
      type  = 'book';
      break;
    case 'Notes':
      title = `${subject}: ${topic} — Study Notes`;
      url   = `https://github.com/search?q=GATE+${encodeURIComponent(subject)}+notes`;
      type  = 'notes';
      break;
    default:
      title = `${subject} — ${topic} Resource`;
      url   = '#';
      type  = 'video';
  }

  synthetic.push({ id: nextId++, subject, category: cat, title, url, type });
}

// ── Write output ──────────────────────────────────────────────────────────────
const combined = [...existing, ...synthetic];
fs.writeFileSync(outPath, JSON.stringify(combined, null, 2));

console.log(`✅ Naraito GATE OS — Resource dataset ready`);
console.log(`   Curated (real URLs): ${existing.length}`);
console.log(`   Synthetic (generated): ${synthetic.length}`);
console.log(`   Total: ${combined.length}`);
console.log(`   Output: ${outPath}`);
