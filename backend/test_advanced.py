import unittest
import ast
import sys
import os

# Append current directory to path to ensure app imports function correctly
sys.path.append(os.path.dirname(os.path.abspath(__file__)))

from app.parsers.python_ast import PythonASTParser
from app.analyzers.engine import analyze_ast
from app.optimizers.suggestions import generate_optimization_suggestions
from app.execution.sandbox import run_in_sandbox
from app.execution.benchmark import run_performance_benchmark

class TestAdvancedComplexityEngine(unittest.TestCase):
    def setUp(self):
        self.parser = PythonASTParser()

    def test_constant_time(self):
        code = "x = 10\ny = 20\nprint(x + y)"
        tree = self.parser.parse(code)
        res = analyze_ast(tree)
        self.assertTrue(res["success"])
        self.assertEqual(res["time_complexity"], "O(1)")
        self.assertEqual(res["space_complexity"], "O(1)")
        self.assertIn("constant_operations", res["detected_patterns"])

    def test_single_loop_linear_time(self):
        code = "for i in range(n):\n    pass"
        tree = self.parser.parse(code)
        res = analyze_ast(tree)
        self.assertTrue(res["success"])
        self.assertEqual(res["time_complexity"], "O(n)")
        self.assertEqual(res["space_complexity"], "O(1)")
        self.assertIn("single_loop", res["detected_patterns"])

    def test_nested_loops_quadratic_time(self):
        code = "for i in range(n):\n    for j in range(n):\n        pass"
        tree = self.parser.parse(code)
        res = analyze_ast(tree)
        self.assertTrue(res["success"])
        self.assertEqual(res["time_complexity"], "O(n²)")
        self.assertEqual(res["space_complexity"], "O(1)")
        self.assertIn("nested_loops", res["detected_patterns"])

    def test_logarithmic_while_loop(self):
        code = "while n > 1:\n    n //= 2"
        tree = self.parser.parse(code)
        res = analyze_ast(tree)
        self.assertTrue(res["success"])
        self.assertEqual(res["time_complexity"], "O(log n)")
        self.assertIn("logarithmic_scaling", res["detected_patterns"])

    def test_n_log_n_loop(self):
        code = "for i in range(n):\n    val = n\n    while val > 1:\n        val = val // 2"
        tree = self.parser.parse(code)
        res = analyze_ast(tree)
        self.assertTrue(res["success"])
        self.assertEqual(res["time_complexity"], "O(n log n)")

    def test_linear_recursion(self):
        # e.g., Factorial
        code = """
def solve(n):
    if n <= 1: return 1
    return n * solve(n - 1)
"""
        tree = self.parser.parse(code)
        res = analyze_ast(tree)
        self.assertTrue(res["success"])
        self.assertEqual(res["time_complexity"], "O(n)")
        self.assertEqual(res["space_complexity"], "O(n)")
        self.assertIn("linear_recursion", res["detected_patterns"])

    def test_branching_recursion(self):
        # e.g., Fibonacci
        code = """
def fib(n):
    if n <= 1: return n
    return fib(n - 1) + fib(n - 2)
"""
        tree = self.parser.parse(code)
        res = analyze_ast(tree)
        self.assertTrue(res["success"])
        self.assertEqual(res["time_complexity"], "O(2^n)")
        self.assertEqual(res["space_complexity"], "O(n)")
        self.assertIn("branching_recursion", res["detected_patterns"])

    def test_binary_search_recursion(self):
        code = """
def search(n):
    if n <= 1: return
    search(n // 2)
"""
        tree = self.parser.parse(code)
        res = analyze_ast(tree)
        self.assertTrue(res["success"])
        self.assertEqual(res["time_complexity"], "O(log n)")
        self.assertEqual(res["space_complexity"], "O(log n)")
        self.assertIn("binary_search_recursion", res["detected_patterns"])

    def test_divide_and_conquer_recursion(self):
        code = """
def split(n):
    if n <= 2: return
    split(n // 2)
    split(n // 2)
"""
        tree = self.parser.parse(code)
        res = analyze_ast(tree)
        self.assertTrue(res["success"])
        self.assertEqual(res["time_complexity"], "O(n log n)")
        self.assertEqual(res["space_complexity"], "O(log n)")
        self.assertIn("divide_and_conquer", res["detected_patterns"])

    def test_linear_space_allocation(self):
        code = "arr = [0] * n"
        tree = self.parser.parse(code)
        res = analyze_ast(tree)
        self.assertTrue(res["success"])
        self.assertEqual(res["space_complexity"], "O(n)")
        self.assertIn("dynamic_allocations", res["detected_patterns"])

    def test_sandbox_success(self):
        code = "def check(n):\n    return n * n\n"
        res = run_in_sandbox(code, n_val=5, timeout_sec=1.0)
        self.assertTrue(res["success"])
        self.assertEqual(res["n"], 5)

    def test_sandbox_timeout(self):
        code = "while True:\n    pass"
        res = run_in_sandbox(code, n_val=5, timeout_sec=0.2)
        self.assertFalse(res["success"])
        self.assertEqual(res["error"], "TimeoutExpired")

    def test_optimizer_suggestions(self):
        # 1. Lookups inside loops suggestion
        code = """
some_list = []
lookup_list = []
for item in some_list:
    if item in lookup_list:
        pass
"""
        tree = self.parser.parse(code)
        suggestions = generate_optimization_suggestions(tree)
        self.assertTrue(len(suggestions) > 0)
    def test_undefined_name_error(self):
        code = "asasdsc"
        with self.assertRaises(Exception) as context:
            self.parser.parse(code)
        self.assertIn("name 'asasdsc' is not defined", str(context.exception))

    def test_memoized_fibonacci_dict(self):
        code = """
memo = {}
def fib(n):
    if n in memo:
        return memo[n]
    if n <= 1:
        return n
    memo[n] = fib(n-1) + fib(n-2)
    return memo[n]
"""
        tree = self.parser.parse(code)
        res = analyze_ast(tree)
        self.assertTrue(res["success"])
        self.assertEqual(res["time_complexity"], "O(n)")
        self.assertEqual(res["space_complexity"], "O(n)")
        self.assertIn("memoized_recursion", res["detected_patterns"])

    def test_memoized_fibonacci_decorator(self):
        code = """
from functools import lru_cache
@lru_cache(maxsize=None)
def fib(n):
    if n <= 1:
        return n
    return fib(n-1) + fib(n-2)
"""
        tree = self.parser.parse(code)
        res = analyze_ast(tree)
        self.assertTrue(res["success"])
        self.assertEqual(res["time_complexity"], "O(n)")
        self.assertEqual(res["space_complexity"], "O(n)")
        self.assertIn("memoized_recursion", res["detected_patterns"])

    def test_naive_fibonacci(self):
        code = """
def fib(n):
    if n <= 1: return n
    return fib(n - 1) + fib(n - 2)
"""
        tree = self.parser.parse(code)
        res = analyze_ast(tree)
        self.assertTrue(res["success"])
        self.assertEqual(res["time_complexity"], "O(2^n)")
        self.assertEqual(res["space_complexity"], "O(n)")
        self.assertIn("branching_recursion", res["detected_patterns"])

    def test_tabulation_fibonacci(self):
        code = """
def fib_tab(n):
    if n <= 1:
        return n
    dp = [0] * (n + 1)
    dp[0] = 0
    dp[1] = 1
    for i in range(2, n + 1):
        dp[i] = dp[i-1] + dp[i-2]
    return dp[n]
"""
        tree = self.parser.parse(code)
        res = analyze_ast(tree)
        self.assertTrue(res["success"])
        self.assertEqual(res["time_complexity"], "O(n)")
        self.assertEqual(res["space_complexity"], "O(n)")
        self.assertIn("tabulation_dp", res["detected_patterns"])

    def test_matrix_exponentiation_fibonacci(self):
        code = """
def multiply(A, B):
    pass

def power(F, n):
    if n == 0 or n == 1:
        return
    M = [[1, 1], [1, 0]]
    power(F, n // 2)
    multiply(F, M)

def fib(n):
    F = [[1, 1], [1, 0]]
    if n == 0: return 0
    power(F, n - 1)
    return F[0][0]
"""
        tree = self.parser.parse(code)
        res = analyze_ast(tree)
        self.assertTrue(res["success"])
        self.assertEqual(res["time_complexity"], "O(log n)")

    def test_subset_sum_2d_dp(self):
        code = """
val = [1, 2, 3]
memo = {}
def subset(index, sum):
    if (index, sum) in memo:
        return memo[(index, sum)]
    if sum == 0: return True
    if index == 0: return False
    res = subset(index - 1, sum) or subset(index - 1, sum - val[index])
    memo[(index, sum)] = res
    return res
"""
        tree = self.parser.parse(code)
        res = analyze_ast(tree)
        self.assertTrue(res["success"])
        self.assertEqual(res["time_complexity"], "O(index * sum)")
        self.assertEqual(res["space_complexity"], "O(index * sum)")
        self.assertIn("memoized_recursion", res["detected_patterns"])

if __name__ == "__main__":
    unittest.main()
