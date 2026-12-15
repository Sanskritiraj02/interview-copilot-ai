export const OOP_PILLARS = [
  {
    id: 'encapsulation',
    title: 'Encapsulation',
    tagline: 'Data hiding & controlled state mutations via access modifiers',
    summary:
      'Bundles state (fields) and behavior (methods) into a class while restricting direct external mutation using private/protected access modifiers.',
    concepts: [
      'Data hiding with private & protected members',
      'Public getters/setters and invariant validation',
      'C++ friend functions vs strict encapsulation',
      'Decoupling internal storage from public API',
    ],
    cppExample: `#include <iostream>
#include <stdexcept>

class BankAccount {
private:
    double balance; // Hidden internal state

public:
    explicit BankAccount(double initial) : balance(initial >= 0 ? initial : 0.0) {}

    void deposit(double amount) {
        if (amount <= 0) throw std::invalid_argument("Amount must be positive");
        balance += amount;
    }

    double getBalance() const { return balance; }
};`,
    interviewQuestions: [
      'What is Encapsulation in OOP, and how do access modifiers enforce data hiding in C++?',
      'How does encapsulation differ from abstraction in object-oriented design?',
      'Why is returning a non-const reference to a private member dangerous for encapsulation?',
    ],
  },
  {
    id: 'inheritance',
    title: 'Inheritance',
    tagline: 'Code reuse across Single, Multiple, Multilevel, Hierarchical & Hybrid models',
    summary:
      'Enables a derived class to inherit attributes and methods from one or more base classes, supporting specialization and method overriding.',
    concepts: [
      'Single, Multiple, Multilevel, Hierarchical & Hybrid inheritance',
      'Public, protected, and private inheritance visibility',
      'Diamond problem and virtual base classes in C++',
      'Method overriding & virtual destructors',
    ],
    cppExample: `#include <iostream>
using namespace std;

class Device {
public:
    virtual void powerOn() { cout << "Device powering on\\n"; }
    virtual ~Device() = default;
};

class Scanner : virtual public Device {};
class Printer : virtual public Device {};

// Hybrid / Multiple inheritance solved cleanly with virtual base class
class AllInOne : public Scanner, public Printer {
public:
    void powerOn() override { cout << "AllInOne ready\\n"; }
};`,
    interviewQuestions: [
      'Explain Single, Multiple, Multilevel, Hierarchical, and Hybrid inheritance with use cases.',
      'What is the Diamond Problem in C++ and how does virtual inheritance solve it?',
      'Why should a polymorphic base class always declare a virtual destructor?',
    ],
  },
  {
    id: 'polymorphism',
    title: 'Polymorphism',
    tagline: 'Compile-time overloading & Runtime virtual dispatch',
    summary:
      'Allows one interface or symbol to represent multiple concrete behaviors at compile time (overloading/templates) or runtime (virtual overriding).',
    concepts: [
      'Compile-time: function overloading, operator overloading, templates',
      'Runtime: virtual functions & dynamic method overriding',
      'How vptr and vtable enable dynamic dispatch in C++',
      'Pure virtual functions and covariant return types',
    ],
    cppExample: `#include <iostream>
using namespace std;

class Logger {
public:
    // Compile-time polymorphism (overloading)
    void log(const string& msg) { cout << "[TEXT] " << msg << "\\n"; }
    void log(int code) { cout << "[CODE] " << code << "\\n"; }

    // Runtime polymorphism (overriding)
    virtual void flush() { cout << "Flushing console logger\\n"; }
    virtual ~Logger() = default;
};

class FileLogger : public Logger {
public:
    void flush() override { cout << "Flushing buffered file logger\\n"; }
};`,
    interviewQuestions: [
      'Differentiate compile-time and runtime polymorphism with C++ examples.',
      'Explain how vtable and vptr work under the hood for virtual functions.',
      'Compare function overloading vs function overriding.',
    ],
  },
  {
    id: 'abstraction',
    title: 'Abstraction',
    tagline: 'Exposing essential contracts via abstract classes & interfaces',
    summary:
      'Hides low-level implementation details behind a clean behavioral contract. Interfaces are language-dependent (pure abstract classes in C++, interface keyword in Java/TS).',
    concepts: [
      'Abstract classes with pure virtual functions (= 0)',
      'Interfaces as a language-dependent concept across C++, Java, TypeScript',
      'Dependency Inversion & plugin architectures',
      'Header/implementation separation in C++',
    ],
    cppExample: `#include <iostream>
#include <memory>
using namespace std;

class PaymentGateway {
public:
    virtual bool process(double amount) = 0; // Pure virtual contract
    virtual ~PaymentGateway() = default;
};

class UpiGateway : public PaymentGateway {
public:
    bool process(double amount) override {
        cout << "Processed INR " << amount << " via UPI\\n";
        return amount > 0;
    }
};`,
    interviewQuestions: [
      'What is Abstraction and how do abstract classes and interfaces differ across C++ and Java?',
      'Can an abstract class in C++ have a constructor and non-pure virtual methods?',
      'How does abstraction support Dependency Inversion in real-world backends?',
    ],
  },
];

export const TECHNICAL_MODULES = [
  {
    id: 'cpp-prog',
    title: 'C & C++ Programming',
    badge: 'Core',
    topics: [
      'Pointers, References & Smart Pointers (unique_ptr, shared_ptr, weak_ptr)',
      'Memory layout: Stack vs Heap, RAII, Move semantics & Rule of 5',
      'STL containers (vector, unordered_map, map, set) & time complexities',
      'malloc/free vs new/delete, const correctness & inline functions',
    ],
    sampleQuestion: 'Explain RAII and smart pointers (unique_ptr vs shared_ptr) in modern C++.',
  },
  {
    id: 'dsa',
    title: 'Data Structures & Algorithms',
    badge: 'High Priority',
    topics: [
      'Arrays, Strings, Sliding Window & Two Pointers',
      'Linked Lists, Stacks, Queues, Monotonic Stack & Heaps',
      'Trees, BSTs, Tries, Graphs (BFS, DFS, Dijkstra, Topological Sort)',
      'Dynamic Programming, Greedy, Backtracking & Complexity Analysis',
    ],
    sampleQuestion: 'Compare BFS and DFS in terms of data structures, space complexity, and shortest-path guarantees.',
  },
  {
    id: 'dbms-sql',
    title: 'DBMS & SQL',
    badge: 'Database',
    topics: [
      'ACID properties, Transactions, Isolation Levels & Concurrency Control',
      'Normalization (1NF, 2NF, 3NF, BCNF) vs Denormalization',
      'SQL Joins (INNER, LEFT, RIGHT, FULL), Window Functions & CTEs',
      'Indexing internals: B-Tree vs B+ Tree vs Hash Indexes',
    ],
    sampleQuestion: 'Explain ACID properties and how B+ Tree indexing speeds up range queries in SQL databases.',
  },
  {
    id: 'os-cn',
    title: 'Operating Systems & Computer Networks',
    badge: 'Systems',
    topics: [
      'Process vs Thread, Context Switching, CPU Scheduling & Deadlocks',
      'Mutex vs Semaphore, Virtual Memory, Paging & Page Replacement (LRU)',
      'TCP vs UDP, 3-Way Handshake, Flow & Congestion Control',
      'HTTP/HTTPS, TLS handshake, DNS resolution & OSI 7-Layer Model',
    ],
    sampleQuestion: 'What is the difference between a process and a thread, and how do mutexes prevent race conditions?',
  },
  {
    id: 'fullstack',
    title: 'Software Engineering & Full-Stack Web',
    badge: 'Full-Stack',
    topics: [
      'HTML5 semantics, CSS Flexbox/Grid & Responsive Accessibility',
      'JavaScript Event Loop, Closures, Promises, async/await & Prototypes',
      'React.js Hooks (useState, useEffect, useMemo), Virtual DOM & State',
      'Node.js, Express.js Middleware, MongoDB, REST APIs & JWT Auth',
    ],
    sampleQuestion: 'Explain the JavaScript Event Loop, microtask queue, and how React reconciles state updates.',
  },
];

export const CODING_PRESETS = [
  {
    id: 'two-sum',
    title: 'Two Sum',
    difficulty: 'Easy',
    tags: ['Array', 'Hash Map'],
    statement:
      'Given an array of integers nums and an integer target, return indices of the two numbers such that they add up to target.\n\nConstraints:\n- 2 <= nums.length <= 10^4\n- -10^9 <= nums[i] <= 10^9\n\nInput: nums = [2,7,11,15], target = 9\nOutput: [0,1]',
    starterCode: {
      Python: `def two_sum(nums: list[int], target: int) -> list[int]:
    seen = {}
    for i, num in enumerate(nums):
        diff = target - num
        if diff in seen:
            return [seen[diff], i]
        seen[num] = i
    return []

print(two_sum([2, 7, 11, 15], 9))`,
      JavaScript: `function twoSum(nums, target) {
  const seen = new Map();
  for (let i = 0; i < nums.length; i++) {
    const diff = target - nums[i];
    if (seen.has(diff)) return [seen.get(diff), i];
    seen.set(nums[i], i);
  }
  return [];
}

console.log(JSON.stringify(twoSum([2, 7, 11, 15], 9)));`,
      'C++': `#include <iostream>
#include <vector>
#include <unordered_map>
using namespace std;

vector<int> twoSum(vector<int>& nums, int target) {
    unordered_map<int, int> seen;
    for (int i = 0; i < (int)nums.size(); ++i) {
        int diff = target - nums[i];
        if (seen.count(diff)) return {seen[diff], i};
        seen[nums[i]] = i;
    }
    return {};
}`,
      Java: `import java.util.*;

class Solution {
    public int[] twoSum(int[] nums, int target) {
        Map<Integer, Integer> seen = new HashMap<>();
        for (int i = 0; i < nums.length; i++) {
            int diff = target - nums[i];
            if (seen.containsKey(diff)) return new int[]{seen.get(diff), i};
            seen.put(nums[i], i);
        }
        return new int[]{};
    }
}`,
    },
  },
  {
    id: 'valid-parentheses',
    title: 'Valid Parentheses',
    difficulty: 'Easy',
    tags: ['Stack', 'String'],
    statement:
      'Given a string s containing just the characters (, ), {, }, [ and ], determine if the input string is valid.\n\nConstraints:\n- 1 <= s.length <= 10^4\n\nInput: s = "({[]})"\nOutput: true',
    starterCode: {
      Python: `def is_valid(s: str) -> bool:
    pairs = {')': '(', '}': '{', ']': '['}
    stack = []
    for ch in s:
        if ch in pairs:
            if not stack or stack.pop() != pairs[ch]:
                return False
        else:
            stack.append(ch)
    return len(stack) == 0

print(is_valid("({[]})"))`,
      JavaScript: `function isValid(s) {
  const pairs = { ')': '(', '}': '{', ']': '[' };
  const stack = [];
  for (const ch of s) {
    if (pairs[ch]) {
      if (stack.pop() !== pairs[ch]) return false;
    } else {
      stack.push(ch);
    }
  }
  return stack.length === 0;
}

console.log(isValid("({[]})"));`,
      'C++': `#include <stack>
#include <string>
#include <unordered_map>
using namespace std;

bool isValid(string s) {
    unordered_map<char, char> pairs{{')','('}, {'}','{'}, {']','['}};
    stack<char> st;
    for (char ch : s) {
        if (pairs.count(ch)) {
            if (st.empty() || st.top() != pairs[ch]) return false;
            st.pop();
        } else {
            st.push(ch);
        }
    }
    return st.empty();
}`,
      Java: `import java.util.*;

class Solution {
    public boolean isValid(String s) {
        Deque<Character> stack = new ArrayDeque<>();
        for (char ch : s.toCharArray()) {
            if (ch == '(') stack.push(')');
            else if (ch == '{') stack.push('}');
            else if (ch == '[') stack.push(']');
            else if (stack.isEmpty() || stack.pop() != ch) return false;
        }
        return stack.isEmpty();
    }
}`,
    },
  },
  {
    id: 'lru-cache',
    title: 'LRU Cache Design',
    difficulty: 'Medium',
    tags: ['Hash Map', 'Doubly Linked List', 'Design'],
    statement:
      'Design a data structure that follows Least Recently Used (LRU) cache constraints with O(1) average time complexity for get(key) and put(key, value).\n\nConstraints:\n- 1 <= capacity <= 3000\n\nInput: capacity = 2, put(1,1), put(2,2), get(1), put(3,3), get(2)\nOutput: 1, -1',
    starterCode: {
      Python: `from collections import OrderedDict

class LRUCache:
    def __init__(self, capacity: int):
        self.cap = capacity
        self.cache = OrderedDict()

    def get(self, key: int) -> int:
        if key not in self.cache:
            return -1
        self.cache.move_to_end(key)
        return self.cache[key]

    def put(self, key: int, value: int) -> None:
        if key in self.cache:
            self.cache.move_to_end(key)
        self.cache[key] = value
        if len(self.cache) > self.cap:
            self.cache.popitem(last=False)

c = LRUCache(2)
c.put(1, 1); c.put(2, 2)
print(c.get(1))`,
      JavaScript: `class LRUCache {
  constructor(capacity) {
    this.cap = capacity;
    this.map = new Map();
  }
  get(key) {
    if (!this.map.has(key)) return -1;
    const val = this.map.get(key);
    this.map.delete(key);
    this.map.set(key, val);
    return val;
  }
  put(key, value) {
    if (this.map.has(key)) this.map.delete(key);
    this.map.set(key, value);
    if (this.map.size > this.cap) {
      const oldestKey = this.map.keys().next().value;
      this.map.delete(oldestKey);
    }
  }
}

const c = new LRUCache(2);
c.put(1, 1); c.put(2, 2);
console.log(c.get(1));`,
      'C++': `#include <list>
#include <unordered_map>
using namespace std;

class LRUCache {
    int cap;
    list<pair<int, int>> dq;
    unordered_map<int, list<pair<int, int>>::iterator> mp;
public:
    LRUCache(int capacity) : cap(capacity) {}
    int get(int key) {
        if (!mp.count(key)) return -1;
        dq.splice(dq.begin(), dq, mp[key]);
        return mp[key]->second;
    }
    void put(int key, int value) {
        if (mp.count(key)) {
            mp[key]->second = value;
            dq.splice(dq.begin(), dq, mp[key]);
            return;
        }
        if ((int)dq.size() == cap) {
            mp.erase(dq.back().first);
            dq.pop_back();
        }
        dq.emplace_front(key, value);
        mp[key] = dq.begin();
    }
};`,
      Java: `import java.util.*;

class LRUCache extends LinkedHashMap<Integer, Integer> {
    private final int cap;
    public LRUCache(int capacity) {
        super(capacity, 0.75f, true);
        this.cap = capacity;
    }
    public int get(int key) { return super.getOrDefault(key, -1); }
    @Override
    protected boolean removeEldestEntry(Map.Entry<Integer, Integer> eldest) {
        return size() > cap;
    }
}`,
    },
  },
];

export const BEHAVIORAL_QUESTIONS = [
  'Tell me about yourself and a technical project you are most proud of.',
  'Describe a difficult bug you debugged under tight deadline pressure.',
  'Tell me about a time you disagreed with a teammate on an architectural choice.',
  'What is a technical mistake you made, and what did you change afterward?',
  'Why are you interested in this software engineering role?',
];

export const FREE_PROVIDERS = [
  {
    id: 'gemini',
    name: 'Google Gemini (Free Tier)',
    defaultModel: 'gemini-2.5-flash',
    models: ['gemini-2.5-flash', 'gemini-2.0-flash'],
    signupUrl: 'https://aistudio.google.com/apikey',
    badge: 'Free Forever Tier',
    notes: 'No credit card required in Google AI Studio. Generous free RPM & daily tokens.',
  },
  {
    id: 'groq',
    name: 'Groq Cloud (Free Tier + Whisper STT)',
    defaultModel: 'llama-3.3-70b-versatile',
    models: ['llama-3.3-70b-versatile', 'llama-3.1-8b-instant', 'qwen/qwen3-32b'],
    signupUrl: 'https://console.groq.com/keys',
    badge: 'Ultra-Fast + Free Whisper',
    notes: 'Includes free Llama 3.3 70B inference plus free Whisper Large v3 Turbo speech-to-text.',
  },
  {
    id: 'openrouter',
    name: 'OpenRouter (Free Models)',
    defaultModel: 'meta-llama/llama-3.3-70b-instruct:free',
    models: [
      'meta-llama/llama-3.3-70b-instruct:free',
      'qwen/qwen-2.5-coder-32b-instruct:free',
      'google/gemma-3-27b-it:free',
    ],
    signupUrl: 'https://openrouter.ai/keys',
    badge: ':free Models',
    notes: 'Access multiple open-weights coding & reasoning models at zero cost.',
  },
];
