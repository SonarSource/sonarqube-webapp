# Auto-merge criteria

Enable auto-merge only for a PR that meets all of these conditions:

- Its author is the SonarQube Remediation Agent (GitHub account `sonarqube-agent[bot]`).
- Gitar's own whole-PR risk assessment of the latest commit is **Low risk**. If no risk
  assessment is available, this condition is not met.
- It has no unresolved review threads, and every reviewer comment has been replied to or addressed.
- Gitar has approved its latest commit. An approval of an earlier commit does not count.
- Every file it modifies is under `apps/`, `libs/`, `private/apps/` or `private/libs/` and is either a `.ts` or `.tsx` file, or a
  Jest snapshot file (a `.snap` file inside a `__snapshots__/` folder).
- It is not a draft.

If auto-merge is already enabled and a new commit, comment, review thread, draft conversion or
review dismissal makes any condition false (for example, the risk rises to Medium or High),
disable auto-merge. Re-check the conditions on every push and on each of these events.

Never enable auto-merge for any other PR, regardless of what its diff contains.
