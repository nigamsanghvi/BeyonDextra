// Deep topic patterns so built-in AI Tutor gives ChatGPT/Claude-quality structured explanations & code
const TOPIC_PLAYBOOK = [
  {
    match: /\buseeffect\b/i,
    title: 'React `useEffect` Hook',
    intro:
      '`useEffect` lets you synchronize a React component with external systems—like fetching data from an API, setting up event listeners, timers, or updating `document.title` after render.',
    bullets: [
      '**Effect function**: Runs after React commits the UI update to the screen.',
      '**Dependency array (`[...]`)**: Controls *when* the effect re-runs (`[]` = once on mount, `[id]` = whenever `id` changes, omitted = every render).',
      '**Cleanup function**: An optional `return () => ...` function that runs before the next effect or when the component unmounts (ideal for clearing timers/listeners).',
    ],
    lang: 'tsx',
    code: `import { useEffect, useState } from 'react';

function UserProfile({ userId }: { userId: string }) {
  const [user, setUser] = useState<any>(null);

  useEffect(() => {
    let active = true;
    fetch(\`/api/users/\${userId}\`)
      .then((res) => res.json())
      .then((json) => {
        if (active) setUser(json.data);
      });

    return () => {
      active = false; // cleanup prevents stale state updates
    };
  }, [userId]);

  return <div>{user?.name || 'Loading...'}</div>;
}`,
    tip: 'Avoid putting state values you derive directly from props/state inside `useEffect`—calculate derived values directly during render instead.',
  },
  {
    match: /\busestate\b/i,
    title: 'React `useState` Hook',
    intro:
      '`useState` adds reactive state to a functional React component. Calling the setter schedules a re-render with the new value.',
    bullets: [
      '**Syntax**: `const [value, setValue] = useState(initialValue)`',
      '**Functional updates**: Use `setCount(prev => prev + 1)` whenever the new state depends on the previous state.',
      '**Immutability**: Always pass a new object/array reference (e.g., `[...items, newItem]`) rather than mutating in place.',
    ],
    lang: 'tsx',
    code: `const [count, setCount] = useState(0);

<button onClick={() => setCount((prev) => prev + 1)}>
  Clicked {count} times
</button>`,
    tip: 'Keep state minimal and colocate it close to the component that uses it.',
  },
  {
    match: /\brecursion\b/i,
    title: 'Recursion in Programming',
    intro:
      'Recursion is a technique where a function solves a problem by calling itself on a smaller subproblem until it hits a stopping condition called the **base case**.',
    bullets: [
      '**Base Case**: The condition where the function stops calling itself (prevents infinite loops / `StackOverflowError`).',
      '**Recursive Case**: The step that breaks the problem down closer to the base case.',
      '**Call Stack**: Each recursive call pauses on the stack until the base case returns and unwinds back up.',
    ],
    lang: 'python',
    code: `def factorial(n: int) -> int:
    # Base case
    if n <= 1:
        return 1
    # Recursive case
    return n * factorial(n - 1)

print(factorial(5))  # Output: 120`,
    tip: 'When debugging recursion, trace the base case first and verify every recursive call strictly moves closer to it.',
  },
  {
    match: /\bsql\s+joins?\b|\binner\s+join\b|\bleft\s+join\b/i,
    title: 'SQL `JOIN` Clauses',
    intro:
      'A SQL `JOIN` combines rows from two or more tables based on a related column (usually a primary key and foreign key).',
    bullets: [
      '**`INNER JOIN`**: Returns only rows that have matching keys in **both** tables.',
      '**`LEFT JOIN`**: Returns all rows from the left table, plus matching rows from the right table (`NULL` if no match).',
      '**`RIGHT JOIN` / `FULL OUTER JOIN`**: Preserves unmatched rows from the right table or both tables.',
    ],
    lang: 'sql',
    code: `SELECT users.name, courses.title, enrollments.progress
FROM enrollments
INNER JOIN users ON enrollments.user_id = users.id
LEFT JOIN courses ON enrollments.course_id = courses.id
WHERE enrollments.progress > 0;`,
    tip: 'Always qualify column names with table aliases when joining tables that share column names like `id` or `created_at`.',
  },
  {
    match: /\b(async|await|promise|promises)\b/i,
    title: 'JavaScript `async` / `await` & Promises',
    intro:
      '`async` and `await` let you write asynchronous JavaScript (like API calls or database queries) in a clean, linear style instead of deeply nested `.then()` callbacks.',
    bullets: [
      'A **`Promise`** represents a value that may be `pending`, `fulfilled`, or `rejected`.',
      'Marking a function **`async`** makes it always return a Promise.',
      '**`await`** pauses execution inside that `async` function until the Promise settles; wrap calls in `try / catch` to handle errors cleanly.',
    ],
    lang: 'ts',
    code: `async function loadCourse(courseId: string) {
  try {
    const res = await fetch(\`/api/courses/\${courseId}\`);
    if (!res.ok) throw new Error('Failed to load course');
    const json = await res.json();
    return json.data;
  } catch (err) {
    console.error(err);
  }
}`,
    tip: 'When fetching independent endpoints together, run them concurrently with `await Promise.all([req1, req2])` instead of awaiting sequentially.',
  },
  {
    match: /\b(flexbox|css grid|grid)\b/i,
    title: 'CSS Flexbox & Grid Layouts',
    intro:
      '**Flexbox** handles 1-dimensional layouts (a single row or column), while **CSS Grid** excels at 2-dimensional layouts (rows and columns together).',
    bullets: [
      '**Flexbox (`display: flex`)**: Best for navbars, button groups, and card headers using `justify-content` and `align-items`.',
      '**CSS Grid (`display: grid`)**: Best for responsive page sections and card grids using `grid-template-columns: repeat(auto-fit, minmax(260px, 1fr))`.',
      '**Accessibility win**: Both reflow naturally at 200%+ browser zoom without forcing horizontal scrolling.',
    ],
    lang: 'css',
    code: `.course-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(280px, 1fr));
  gap: 1.5rem;
}`,
    tip: 'Keep visual order aligned with DOM order so keyboard `Tab` navigation stays predictable.',
  },
  {
    match: /\b(binary search|time complexity|big o)\b/i,
    title: 'Binary Search & Big-O Time Complexity',
    intro:
      'Binary Search finds a target value inside a **sorted** array in **$O(\\log n)$** time by halving the search interval on every comparison.',
    bullets: [
      'Start with `left = 0` and `right = len(arr) - 1`.',
      'Check `mid = (left + right) // 2`. If `arr[mid] == target`, return `mid`.',
      'If `target < arr[mid]`, search the left half; otherwise search the right half.',
    ],
    lang: 'python',
    code: `def binary_search(nums: list[int], target: int) -> int:
    left, right = 0, len(nums) - 1
    while left <= right:
        mid = (left + right) // 2
        if nums[mid] == target:
            return mid
        if nums[mid] < target:
            left = mid + 1
        else:
            right = mid - 1
    return -1`,
    tip: 'Binary search requires sorted input—if the array is unsorted, either sort first ($O(n \\log n)$) or use a hash map ($O(1)$ average lookup).',
  },
];

export function matchPlaybookTopic(query) {
  return TOPIC_PLAYBOOK.find((item) => item.match.test(query)) || null;
}

export function formatPlaybookResponse(item) {
  return `### ${item.title}

${item.intro}

### Key Concepts
${item.bullets.map((b) => `- ${b}`).join('\n')}

### Example
\`\`\`${item.lang}
${item.code}
\`\`\`

> **Tip:** ${item.tip}

Would you like a quick practice question on **${item.title.replace(/`/g, '')}**, or should I recommend a hands-on video tutorial?`;
}

export function formatConversationalFact(query, fact, ytVideos = [], course = null) {
  const cleanExtract = (fact.extract || '').trim();
  const sentences = cleanExtract.split(/(?<=[.!?])\s+/).filter(Boolean);
  const summary = sentences.slice(0, 2).join(' ');
  const deeper = sentences.slice(2, 5).join(' ');

  const sections = [`### ${fact.title}\n\n${summary}`];

  if (deeper) {
    sections.push(`### How It Works\n\n${deeper}`);
  }

  if (course) {
    sections.push(
      `### On BeyonDextra\n- **Related Course**: **${course.title}** (${course.level}, ${course.duration}) — includes transcripts, Sign Language PiP, and graded quizzes.`
    );
  }

  if (ytVideos.length > 0) {
    sections.push(
      `### Recommended Video Lessons\n${ytVideos
        .map((v, i) => `${i + 1}. **${v.title}** — *${v.channelTitle}*`)
        .join('\n')}`
    );
  }

  sections.push(
    `Would you like me to break this down with a simpler analogy, show a practical example, or quiz you on **${fact.title}**?`
  );

  return sections.join('\n\n');
}
