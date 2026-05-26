from abc import ABC, abstractmethod
from typing import Any

class BaseParser(ABC):
    @abstractmethod
    def parse(self, code_str: str) -> Any:
        """
        Parses code string and compiles the AST/concrete tree.
        """
        pass

    @abstractmethod
    def get_root(self) -> Any:
        """
        Returns the root node of the parsed tree structure.
        """
        pass
