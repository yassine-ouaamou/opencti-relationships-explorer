# 0004: Static site on GitHub Pages, three CI workflows

Decision: no backend. Check on every PR, weekly Sync, Deploy on merge to `main`. Branch protection on `main`.
Why: "does not break" comes from gates that block bad merges and bad deploys.
