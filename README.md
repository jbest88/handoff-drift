# Handoff Drift

Did the code change while your coding assistant was away? Save one token with a task note and check it before resuming. Even if Git still says "modified" for the same file, a second edit can invalidate yesterday's debugging notes.

**Node.js 22+ and modern Git.** One file, no npm install. The script prints a fingerprint, never a list of your paths or a diff.

## Try it

Download [drift.mjs](https://github.com/jbest88/handoff-drift/releases/latest/download/drift.mjs) outside your project. Open a terminal in the Git workspace you want to check. Adjust the path below to the downloaded file.

~~~sh
node ../drift.mjs
~~~

Copy the whole hd1- token into a note **outside that workspace**. Saving it inside the repo can itself change the result. Next session, replace TOKEN with the saved value.

~~~sh
node ../drift.mjs TOKEN
~~~

| Exit | Meaning | Next step |
| --- | --- | --- |
| 0 | Token created or matched | Reproduce the last observation |
| 1 | Workspace changed | Inspect git status, git diff and git diff --cached, then refresh the note |
| 2 | Check failed | Verify the token, Git installation and working directory |

In PowerShell, read the exit code with `$LASTEXITCODE`. In Bash, use `$?`.

## A useful handoff

> Search sometimes displays an older result. Both requests returned 200. The failing case is the older response arriving last. Run the reversed-order test before touching the debounce timer. Leave the unrelated theme edits alone.
>
> Workspace token goes here.

For a structured note, try [Handoff Note](https://handoff-note.joshrbest.chatgpt.site). I also sell the [AI Coding Agent Handoff Kit](https://7354287995694.gumroad.com/l/iwinxjs?utm_source=github&utm_medium=readme&utm_campaign=handoff_drift) for US$9 with six prompts, a Git snapshot helper and a worked debugging example. This checker works independently.

## What it measures

The SHA-256 digest covers Git branch and status data, staged entries and the contents of modified and non-ignored untracked files. It reads symlink targets as link text. Ignored untracked files and empty directories do not count. Staging a change can alter the token even when the file contents stay the same.

Use it in a trusted, idle local checkout. The script makes no network requests itself. Your Git configuration can invoke external helpers. Large untracked files take time to read. File names must be UTF-8. Each Git listing is capped at 64 MiB. Nested repositories, submodule contents, sparse checkouts and files hidden by Git flags are outside the guarantee. Git configuration, line endings or upstream tracking changes may affect comparisons across machines.

Keep tokens private. A match cannot verify authorship, test results, environment variables or dependencies. This tool does not save or restore files.

Run the integration test with `node --test drift.test.mjs`. It creates its own temporary repository.

MIT licensed. Developed with OpenAI Codex.
