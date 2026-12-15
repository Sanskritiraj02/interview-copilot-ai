"""Built-in structured fallback knowledge base for zero-key / offline practice."""

from __future__ import annotations

from typing import Any

OOP_TOPICS: dict[str, dict[str, Any]] = {
    "encapsulation": {
        "short_definition": (
            "Encapsulation bundles data (attributes) and the methods that operate on that data inside a single class, "
            "while restricting direct external access using access modifiers."
        ),
        "detailed_explanation": (
            "In C++ and OOP, encapsulation achieves data hiding by declaring member variables `private` or `protected` "
            "and exposing controlled `public` getters/setters or domain methods. This prevents invalid state mutations "
            "and allows internal representation to change without breaking callers."
        ),
        "practical_example": (
            "class BankAccount {\n"
            "private:\n"
            "    double balance;\n"
            "public:\n"
            "    BankAccount(double initial) : balance(initial >= 0 ? initial : 0) {}\n"
            "    void deposit(double amount) {\n"
            "        if (amount > 0) balance += amount;\n"
            "    }\n"
            "    double getBalance() const { return balance; }\n"
            "};"
        ),
        "key_points": [
            "Access modifiers in C++: private (class only), protected (class + derived), public (anywhere).",
            "Protects class invariants (e.g., rejecting negative deposits).",
            "Decouples internal implementation from external consumers.",
        ],
        "follow_ups": [
            "How does encapsulation differ from abstraction?",
            "When should a member be protected instead of private?",
            "Why are friend functions sometimes considered a controlled break of encapsulation in C++?",
        ],
    },
    "inheritance": {
        "short_definition": (
            "Inheritance allows a derived (child) class to acquire properties and behaviors from a base (parent) class, "
            "promoting code reuse and hierarchical modeling."
        ),
        "detailed_explanation": (
            "C++ supports five forms of inheritance: Single, Multiple, Multilevel, Hierarchical, and Hybrid. "
            "Derived classes can specialize or override base class methods. In multiple/hybrid inheritance, the diamond "
            "problem is resolved in C++ using `virtual` base classes."
        ),
        "practical_example": (
            "class Vehicle {\n"
            "public:\n"
            "    virtual void start() { /* generic start */ }\n"
            "};\n\n"
            "class ElectricCar : public Vehicle {\n"
            "public:\n"
            "    void start() override { /* silent battery ignition */ }\n"
            "};"
        ),
        "key_points": [
            "Types: Single, Multiple, Multilevel, Hierarchical, Hybrid.",
            "Public inheritance models an 'is-a' relationship; composition models 'has-a'.",
            "Use virtual inheritance in C++ to avoid duplicate base subobjects in the diamond problem.",
        ],
        "follow_ups": [
            "Explain the diamond problem and how virtual inheritance solves it.",
            "Why should base class destructors be virtual?",
            "When is composition preferred over inheritance?",
        ],
    },
    "polymorphism": {
        "short_definition": (
            "Polymorphism means 'many forms'—allowing the same interface or function name to exhibit different "
            "behaviors depending on arguments (compile-time) or runtime object type (runtime)."
        ),
        "detailed_explanation": (
            "Compile-time (static) polymorphism is resolved by the compiler via function overloading, operator overloading, "
            "and templates. Runtime (dynamic) polymorphism is achieved via virtual functions and method overriding through "
            "a base-class pointer or reference using the vtable/vptr mechanism."
        ),
        "practical_example": (
            "class Shape {\n"
            "public:\n"
            "    virtual double area() const = 0;\n"
            "    virtual ~Shape() = default;\n"
            "};\n\n"
            "class Circle : public Shape {\n"
            "    double r;\n"
            "public:\n"
            "    Circle(double radius) : r(radius) {}\n"
            "    double area() const override { return 3.14159 * r * r; }\n"
            "};"
        ),
        "key_points": [
            "Compile-time: function overloading, operator overloading, templates.",
            "Runtime: virtual functions + overriding via base pointer/reference.",
            "Internally powered by vtable (per polymorphic class) and vptr (per object).",
        ],
        "follow_ups": [
            "Can a constructor or static function be virtual in C++?",
            "What is the difference between function overloading and overriding?",
            "How much memory/performance overhead does a vtable introduce?",
        ],
    },
    "abstraction": {
        "short_definition": (
            "Abstraction exposes only essential operations and hides complex implementation details behind a clean contract."
        ),
        "detailed_explanation": (
            "While encapsulation hides data inside a unit, abstraction focuses on *what* an object does rather than *how* "
            "it does it. In C++, abstraction is implemented via abstract classes containing pure virtual functions (`= 0`) "
            "or header/interface separation; in Java/TypeScript it uses `abstract` classes and `interface` keywords."
        ),
        "practical_example": (
            "class PaymentGateway {\n"
            "public:\n"
            "    virtual bool pay(double amount) = 0; // pure virtual interface\n"
            "    virtual ~PaymentGateway() = default;\n"
            "};\n\n"
            "class UpiGateway : public PaymentGateway {\n"
            "public:\n"
            "    bool pay(double amount) override { return amount > 0; }\n"
            "};"
        ),
        "key_points": [
            "Interfaces are language-dependent: explicit `interface` in Java/TS, pure abstract classes in C++.",
            "Separates policy/contract from concrete implementation.",
            "Enables Dependency Inversion and easy unit mocking.",
        ],
        "follow_ups": [
            "Compare abstract classes vs interfaces across C++ and Java.",
            "How do abstraction and encapsulation complement each other?",
            "Can an abstract class have constructors and member variables?",
        ],
    },
}


def generate_offline_response(
    question: str,
    answer_mode: str,
    category: str,
    preferred_language: str = "Python",
    resume_context: str = "",
) -> dict[str, Any]:
    """Produce a structured interview answer without external API calls."""
    lowered = question.lower()

    for topic, payload in OOP_TOPICS.items():
        if topic in lowered:
            return {
                "provider": "built-in-offline",
                "model": "cs-knowledge-engine-v1",
                "answer_mode": answer_mode,
                "category": "OOP",
                "short_definition": payload["short_definition"],
                "detailed_explanation": payload["detailed_explanation"],
                "practical_example": payload["practical_example"],
                "key_points": payload["key_points"],
                "follow_ups": payload["follow_ups"],
                "coding_solution": None,
                "notice": (
                    "Generated with the built-in offline engine. Add a free Gemini, Groq, or OpenRouter API key "
                    "in Settings for dynamic custom follow-ups and any-topic AI generation."
                ),
            }

    if answer_mode == "coding" or category == "Coding & DSA":
        code_map = {
            "C++": (
                "#include <iostream>\n#include <vector>\n#include <unordered_map>\nusing namespace std;\n\n"
                "vector<int> solve(const vector<int>& nums, int target) {\n"
                "    unordered_map<int, int> seen;\n"
                "    for (int i = 0; i < (int)nums.size(); ++i) {\n"
                "        int need = target - nums[i];\n"
                "        if (seen.count(need)) return {seen[need], i};\n"
                "        seen[nums[i]] = i;\n"
                "    }\n"
                "    return {};\n"
                "}\n"
            ),
            "Python": (
                "def solve(nums: list[int], target: int) -> list[int]:\n"
                "    seen: dict[int, int] = {}\n"
                "    for idx, val in enumerate(nums):\n"
                "        need = target - val\n"
                "        if need in seen:\n"
                "            return [seen[need], idx]\n"
                "        seen[val] = idx\n"
                "    return []\n"
            ),
            "JavaScript": (
                "function solve(nums, target) {\n"
                "  const seen = new Map();\n"
                "  for (let i = 0; i < nums.length; i++) {\n"
                "    const need = target - nums[i];\n"
                "    if (seen.has(need)) return [seen.get(need), i];\n"
                "    seen.set(nums[i], i);\n"
                "  }\n"
                "  return [];\n"
                "}\n"
            ),
            "Java": (
                "import java.util.*;\n\n"
                "class Solution {\n"
                "    public int[] solve(int[] nums, int target) {\n"
                "        Map<Integer, Integer> seen = new HashMap<>();\n"
                "        for (int i = 0; i < nums.length; i++) {\n"
                "            int need = target - nums[i];\n"
                "            if (seen.containsKey(need)) return new int[]{seen.get(need), i};\n"
                "            seen.put(nums[i], i);\n"
                "        }\n"
                "        return new int[]{};\n"
                "    }\n"
                "}\n"
            ),
        }
        selected_code = code_map.get(preferred_language, code_map["Python"])
        return {
            "provider": "built-in-offline",
            "model": "cs-knowledge-engine-v1",
            "answer_mode": "coding",
            "category": "Coding & DSA",
            "short_definition": (
                "Problem breakdown: identify input constraints, establish an O(n^2) brute-force baseline, "
                "then optimize lookup/traversal using hashing, two pointers, or dynamic programming."
            ),
            "detailed_explanation": (
                f"Structured approach for: \"{question[:180]}\".\n"
                "1. Clarify input types, bounds, duplicates, and empty/edge inputs.\n"
                "2. Brute-force approach checks all candidate pairs/subproblems in O(n^2) time and O(1) extra space.\n"
                "3. Optimized approach trades O(n) hash-map/auxiliary space to achieve O(n) single-pass lookup."
            ),
            "practical_example": selected_code,
            "key_points": [
                "Always state brute-force complexity first before optimizing.",
                "Verify integer overflow, empty input, single-element, and negative values.",
                "Add a free Gemini, Groq, or OpenRouter API key in Settings for tailored problem-specific code.",
            ],
            "follow_ups": [
                "How would you handle the problem if the input array is already sorted?",
                "What happens if memory is constrained to O(1) extra space?",
                "How would you write unit tests for boundary cases?",
            ],
            "coding_solution": {
                "language": preferred_language,
                "brute_force": "Nested loops checking every pair in O(n^2) time, O(1) space.",
                "optimized_approach": "Single-pass hash map lookup storing seen indices in O(n) time, O(n) space.",
                "code": selected_code,
                "dry_run": "Example: nums=[2, 7, 11, 15], target=9 -> i=0 (need=7, store 2:0) -> i=1 (need=2 found!) -> return [0, 1].",
                "time_complexity": "O(n)",
                "space_complexity": "O(n)",
                "edge_cases": [
                    "Empty array or fewer than 2 elements",
                    "Duplicate values (e.g. [3, 3] with target 6)",
                    "Negative numbers or zero",
                ],
                "test_cases": [
                    {"input": "nums = [2, 7, 11, 15], target = 9", "expected": "[0, 1]"},
                    {"input": "nums = [3, 3], target = 6", "expected": "[0, 1]"},
                    {"input": "nums = [-1, 4, 2], target = 1", "expected": "[0, 2]"},
                ],
            },
            "notice": (
                "Offline coding template shown. Configure a free Gemini, Groq, or OpenRouter key in Settings "
                "to generate exact solutions for any custom problem."
            ),
        }

    project_note = (
        f" Grounded in your profile context: {resume_context[:240]}"
        if resume_context.strip()
        else " Add your resume/project details in Settings to personalize Project-Based answers."
    )

    return {
        "provider": "built-in-offline",
        "model": "cs-knowledge-engine-v1",
        "answer_mode": answer_mode,
        "category": category,
        "short_definition": (
            f"Structured {answer_mode.title()} framework for \"{question[:120]}\" in the {category} domain."
        ),
        "detailed_explanation": (
            "1. Core Concept: Start with a crisp 1-2 sentence definition.\n"
            "2. Mechanism / Trade-offs: Explain how it works under the hood, key constraints, and alternatives.\n"
            "3. Real-World Example: Connect the idea to a concrete system or code snippet."
            + (f"\n4. Project Connection:{project_note}" if answer_mode == "project" else "")
        ),
        "practical_example": (
            "// Tip: Structure your verbal explanation using Concept -> Example -> Trade-off -> Edge Case.\n"
            "// Connect a free Gemini, Groq, or OpenRouter API key in Settings for full AI answers."
        ),
        "key_points": [
            "Keep the opening answer under 30 seconds before diving into internals.",
            "Mention at least one concrete trade-off (latency vs throughput, space vs time, consistency vs availability).",
            "Configure a free API key (Gemini / Groq / OpenRouter) in Settings for live generative AI answers.",
        ],
        "follow_ups": [
            "What are the main trade-offs of this approach in production?",
            "How would you test or debug this under failure conditions?",
            "Can you relate this concept to a project you worked on?",
        ],
        "coding_solution": None,
        "notice": (
            "Built-in offline framework used (no API key configured yet). Add a free Gemini, Groq, or OpenRouter key "
            "in Settings for full generative AI answers."
        ),
    }
