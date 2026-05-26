from app.ai_explainer.templates import EXPLAINER_TEMPLATES

def generate_explanation(time_comp: str, detected_patterns: list) -> dict:
    """
    Assembles comprehensive complexity explanations based on static code parsing results.
    Works entirely offline with detailed local diagnostic cards.
    """
    patterns_str = ", ".join(detected_patterns).replace("_", " ")
    diagnostics = f"Parser successfully mapped static nodes. Patterns caught: [{patterns_str}]."

    # If memoization/DP is detected, override templates with intelligent DP explanations
    if "memoized_recursion" in detected_patterns:
        return {
            "reasoning": "Memoization detected. Each subproblem is computed once and cached for reuse in a lookup container (dictionary, array, or standard lru_cache), reducing exponential recursive branching to polynomial dynamic programming complexity.",
            "insights": "This approach guarantees that each state is visited at most once, which is highly optimal for overlapping subproblems. Ensure that the memory overhead of the cache is acceptable for your target environment.",
            "beginner_description": "Instead of recalculating the same values over and over, your code saves the results of its calculations in a helper cache. When it needs the value again, it just reads it instantly from memory.",
            "diagnostics": diagnostics
        }
    elif "tabulation_dp" in detected_patterns:
        return {
            "reasoning": "Tabulation dynamic programming detected. The algorithm iteratively builds a table (bottom-up approach) to resolve states in dependency order, eliminating recursion stack overhead entirely.",
            "insights": "Tabulation is generally faster than memoization in Python because it avoids the overhead of function calls and call stack frames. It also prevents RecursionError on large inputs.",
            "beginner_description": "Your code solves the problem by starting from the smallest base cases and building up a table of answers step-by-step. It uses these stored answers to calculate the final result efficiently.",
            "diagnostics": diagnostics
        }

    # Normalize complexity keys to match templates
    key = time_comp
    if "O(n^" in time_comp:
        key = "O(n²)"
    elif "O(n" in time_comp and "log" in time_comp:
        key = "O(n log n)"
        
    # Default template mapping
    template = EXPLAINER_TEMPLATES.get(key, EXPLAINER_TEMPLATES["O(n)"])
    
    return {
        "reasoning": template["reasoning"],
        "insights": template["insights"],
        "beginner_description": template["beginner"],
        "diagnostics": diagnostics
    }
