const FILLER_PATTERNS = [
  /\b(um+|uh+|ah+|er+|like,|you know,|basically,|actually,|sort of|kind of)\b/gi,
  /\b(can you hear me|hello\??|test(?:ing)? 1 2 3)\b/gi,
];

const CATEGORY_KEYWORDS = {
  OOP: [
    'encapsulation', 'inheritance', 'polymorphism', 'abstraction', 'virtual',
    'override', 'overload', 'class', 'object', 'interface', 'abstract class',
    'access modifier', 'constructor', 'destructor', 'oop', 'solid', 'vtable',
  ],
  'Coding & DSA': [
    'array', 'linked list', 'tree', 'binary tree', 'bst', 'graph', 'dfs', 'bfs',
    'dynamic programming', 'dp', 'recursion', 'backtracking', 'heap', 'stack',
    'queue', 'hash', 'trie', 'sort', 'binary search', 'sliding window', 'two pointer',
    'time complexity', 'space complexity', 'leetcode', 'return the', 'given an array',
    'given a string', 'constraints:', 'input:', 'output:', 'example 1:',
  ],
  'DBMS & SQL': [
    'sql', 'dbms', 'acid', 'normalization', '1nf', '2nf', '3nf', 'bcnf', 'join',
    'inner join', 'left join', 'index', 'b-tree', 'transaction', 'deadlock', 'lock',
    'primary key', 'foreign key', 'nosql', 'mongodb', 'sharding', 'query',
  ],
  'OS & Networks': [
    'operating system', 'process', 'thread', 'mutex', 'semaphore', 'deadlock',
    'paging', 'virtual memory', 'cpu scheduling', 'tcp', 'udp', 'http', 'https',
    'dns', 'osi', 'ip address', 'subnet', 'socket', 'tls', 'ssl', 'cache',
  ],
  'Full-Stack & Web': [
    'react', 'node', 'express', 'javascript', 'typescript', 'html', 'css',
    'rest api', 'graphql', 'dom', 'closure', 'promise', 'async', 'await',
    'jwt', 'cors', 'middleware', 'state management', 'hooks', 'vite',
  ],
  'Behavioral & HR': [
    'tell me about yourself', 'strength', 'weakness', 'conflict', 'challenge',
    'team', 'leadership', 'deadline', 'mistake', 'project you built', 'why should we hire',
    'proud of', 'disagreement', 'pressure',
  ],
};

export function cleanTranscript(text) {
  let cleaned = String(text || '').replace(/\s+/g, ' ').trim();
  for (const pattern of FILLER_PATTERNS) {
    cleaned = cleaned.replace(pattern, '');
  }
  cleaned = cleaned.replace(/\s+([?.!,])/g, '$1').replace(/\s{2,}/g, ' ').trim();
  return cleaned;
}

export function extractKeywords(text) {
  const lowered = text.toLowerCase();
  const found = [];
  for (const list of Object.values(CATEGORY_KEYWORDS)) {
    for (const kw of list) {
      if (lowered.includes(kw) && !found.includes(kw)) {
        found.push(kw);
      }
    }
  }
  return found.slice(0, 10);
}

export function classifyQuestion(text) {
  const cleaned = cleanTranscript(text);
  const lowered = cleaned.toLowerCase();
  const scores = {};

  for (const [cat, keywords] of Object.entries(CATEGORY_KEYWORDS)) {
    let score = 0;
    for (const kw of keywords) {
      if (lowered.includes(kw)) {
        score += kw.length > 4 ? 2 : 1;
      }
    }
    scores[cat] = score;
  }

  let bestCategory = 'Technical General';
  let bestScore = 0;
  for (const [cat, sc] of Object.entries(scores)) {
    if (sc > bestScore) {
      bestScore = sc;
      bestCategory = cat;
    }
  }

  const isCoding =
    bestCategory === 'Coding & DSA' ||
    ['write a function', 'write a program', 'implement', 'complexity', 'constraints', 'example 1'].some(
      (m) => lowered.includes(m)
    );
  const isProject = ['your project', 'your resume', 'you built', 'experience with'].some((m) =>
    lowered.includes(m)
  );

  return {
    cleaned_question: cleaned,
    category: bestCategory,
    recommended_mode: isCoding ? 'coding' : isProject ? 'project' : 'detailed',
    keywords: extractKeywords(cleaned),
    confidence: Math.min(0.98, 0.55 + 0.1 * bestScore),
  };
}

export function parseOcrContent(rawText) {
  const text = String(rawText || '').replace(/\r\n/g, '\n').trim();
  const lines = text
    .split('\n')
    .map((l) => l.trim())
    .filter(Boolean);
  const title = lines[0]?.slice(0, 120) || 'Extracted Screen Question';

  const detectedLanguages = ['C++', 'Python', 'JavaScript', 'TypeScript', 'Java', 'SQL', 'C'].filter((lang) => {
    const escaped = lang.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    return new RegExp(`\\b${escaped}\\b`, 'i').test(text);
  });

  const constraints = [];
  const constraintsMatch = text.match(
    /Constraints\s*:?\s*([\s\S]+?)(?=\n(?:Example|Input|Output|Follow-up|Note)|$)/i
  );
  if (constraintsMatch) {
    constraintsMatch[1]
      .split('\n')
      .map((l) => l.replace(/^[\s\-•*]+/, '').trim())
      .filter(Boolean)
      .slice(0, 6)
      .forEach((c) => constraints.push(c));
  }

  const examples = [];
  const ioRegex = /Input\s*:?\s*([\s\S]+?)\s*Output\s*:?\s*([\s\S]+?)(?=(?:\n\s*(?:Explanation|Input|Example|Constraints)|$))/gi;
  let match;
  while ((match = ioRegex.exec(text)) !== null && examples.length < 4) {
    examples.push({ input: match[1].trim(), output: match[2].trim() });
  }

  const classification = classifyQuestion(text);
  return {
    title,
    raw_text: text,
    detected_languages: detectedLanguages,
    constraints,
    examples,
    classification,
    structured_prompt: text ? `Problem: ${title}\n\n${text}` : 'No readable text detected in the selected region.',
  };
}
