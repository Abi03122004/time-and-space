EXPLAINER_TEMPLATES = {
    "O(1)": {
        "reasoning": "Operations are executed in constant time. The CPU cycle cost is independent of the input size 'n'. No loops or recursive cascades are active.",
        "insights": "This code operates in-place with instant execution times. Excellent algorithm choice.",
        "beginner": "Your code executes in a single step (or a small, fixed number of steps). Input size doesn't slow it down."
    },
    "O(log n)": {
        "reasoning": "Logarithmic progression detected. The control variable is divided, multiplied, or bit-shifted, reducing the problem scope by half on each iteration.",
        "insights": "A highly scalable approach, typical of binary subdivisions or heap queries.",
        "beginner": "Each loop step splits the remaining items in half. Highly efficient for large datasets."
    },
    "O(n)": {
        "reasoning": "Linear progression. A single loop traverses through the dataset of size 'n', executing operations in direct proportion to input scale.",
        "insights": "Good complexity for general iterations. If search queries are repeated, try caching items to achieve O(1) lookups.",
        "beginner": "The code goes through the list once. If the list is 10 times longer, it will take exactly 10 times longer to finish."
    },
    "O(n log n)": {
        "reasoning": "Divide and conquer scaling. The problem splits logarithmically, while linear iterations are performed across each division layer.",
        "insights": "Optimal time for comparisons-based sorting. Common in QuickSort, MergeSort, or heap-sorting operations.",
        "beginner": "The code splits lists recursively in half and then merges or sorts them. Much faster than checking items individually in nested loops."
    },
    "O(n²)": {
        "reasoning": "Quadratic growth. Nested loops iterate over the input size 'n'. This results in n * n steps, causing fast processor limits as size grows.",
        "insights": "Exponential cycles. Try refactoring nested loops to independent iterations, or indexing keys inside sets/dictionaries first.",
        "beginner": "For every item in the list, the code checks the list again. If you have 1,000 items, it runs 1,000,000 times."
    },
    "O(2^n)": {
        "reasoning": "Exponential branching recursion. Dual call branches split execution recursively, creating a tree depth of 'n'.",
        "insights": "Extremely slow. Processing inputs larger than 30 will freeze the application. Caching is immediately required.",
        "beginner": "Each function call creates two new calls. The computation tree grows incredibly fast. Immediate memoization or caching needed."
    }
}
