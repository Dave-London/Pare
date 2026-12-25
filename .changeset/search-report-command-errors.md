---
"@paretools/search": patch
---

`search`, `count` and `find` now return an error when ripgrep or fd fails, for example on a missing path, an unknown file type or an invalid regex. Before, they reported "no matches found". Partial results are still returned when only some files can't be read.
