# Engineering Index

Tracks AI progress in physical engineering and manufacturing: benchmarks, launches, funding, new companies, papers, deployments and posts, each with a link to its source.

## Use it

Double-click `Open Engineering Index.command` (or run `python3 serve.py`) and press **Refresh**.

A refresh reads the fixed list of websites, takes only what is new since the last refresh, and runs on your Claude subscription through Claude Code. No API key is used. It needs Python 3.10+, and Claude Code signed in.

| Key | Action |
|---|---|
| 1 2 3 4 | Index, Terminal, Brief, Frontier |
| / | Search |
| j k, arrows | Move through the Terminal list |
| Enter | Open the source |

## Change what it tracks

- `pipeline/sources.py`: the websites. Only these are read, and links to any other site are rejected.
- `pipeline/rules.md`: what counts as in scope, and what is a main or a minor item.

## How a refresh works

1. **Collect.** Plain code reads every website and drops anything seen before. X, LinkedIn and a few company sites have no feed, so Claude searches them, limited to those domains.
2. **Sort.** Claude Haiku reads the headlines and removes what is out of scope.
3. **Merge.** Several articles about one event become one entry with several links.
4. **Write.** Claude Sonnet writes the main entries from the source text. Minor items keep their original title.
5. **Check.** Code removes any sentence with a number that is not in the source.

If a website or a Claude call fails, the rest continues and the missing part is picked up next time.

Run the checks with `python3 pipeline/test_refresh.py`.

## X posts

Without a key, X posts come from web search: public posts only, not all of them, and often a few days late. To read X directly, create a file named `.env` here containing `X_BEARER_TOKEN=your-token`. Each refresh then reads at most 40 posts, which costs up to $0.20 at $0.005 a post. `.env` is ignored by git.

## Publish

The site is the `docs` folder. On GitHub, choose Settings, Pages, Deploy from a branch, `main`, `/docs`. The Refresh button appears only on your own computer. After a refresh, commit and push `docs/data` and `pipeline/state.json`.
