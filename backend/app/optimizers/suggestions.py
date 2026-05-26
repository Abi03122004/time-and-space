from app.optimizers.rules import run_optimizer_rules
import ast

def generate_optimization_suggestions(tree: ast.AST) -> list:
    """
    Evaluates AST violations and yields structured advice cards.
    """
    violations = run_optimizer_rules(tree)
    suggestions = []
    
    for v in violations:
        if v["type"] == "linear_lookup_in_loop":
            suggestions.append({
                "title": "Convert List to Set for O(1) Lookups",
                "original_complexity": "O(n²)",
                "improved_complexity": "O(n)",
                "impact": "HIGH",
                "message": v["message"],
                "refactored_code": (
                    f"# Original lookup inside loops takes O(n) time\n"
                    f"# Fix: Convert the container to set first\n"
                    f"{v['variable']}_set = set({v['variable']})\n"
                    f"# Then perform set queries in loop\n"
                    f"if item in {v['variable']}_set:\n"
                    f"    pass"
                )
            })
        elif v["type"] == "non_memoized_recursion":
            suggestions.append({
                "title": "Enable Memoization (Caching)",
                "original_complexity": "O(2^n)",
                "improved_complexity": "O(n)",
                "impact": "CRITICAL",
                "message": v["message"],
                "refactored_code": (
                    f"from functools import cache\n\n"
                    f"@cache\n"
                    f"def {v['function']}(n):\n"
                    f"    # Recursive computations are cached, preventing double call splits\n"
                    f"    pass"
                )
            })
            
    # Default tips if no critical anti-patterns were located
    if not suggestions:
        suggestions.append({
            "title": "In-place Operations",
            "original_complexity": "N/A",
            "improved_complexity": "O(1) Auxiliary Space",
            "impact": "LOW",
            "message": "Verify list allocations are minimized. Try modifying variables in-place to ensure auxiliary memory stays at O(1).",
            "refactored_code": None
        })
        
    return suggestions
