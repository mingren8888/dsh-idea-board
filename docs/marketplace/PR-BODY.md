# Add plugin: dsh-idea-board

> This is the original marketplace submission snapshot (0.3.1-era); current features and releases are documented in the repository README and CHANGELOG.

## What this adds

`dsh-idea-board` is a lightweight, project-scoped idea inbox and todo board for DeepSeek Harness. It lets you capture a thought in a session's right sidebar without starting another conversation, keeps the **This project** list isolated by workspace, and provides a **Global** view that groups unfinished ideas by project with per-project quick capture.

- npm: https://www.npmjs.com/package/dsh-idea-board
- repository: https://github.com/mingren8888/dsh-idea-board
- entry file: `data/plugins/mingren8888__dsh-idea-board.yml`

The plugin runs entirely locally: it adds one authenticated DSH Host route and stores its JSON data in DSH's state directory. It does not call an LLM, execute shell commands, read project files, or make outbound network requests. UI copy is available in Chinese and English and follows the DSH theme.

## Checklist

> Copy this body into the pull request and tick a box only after actually confirming it.

- [x] The repository is public and has been visible for at least one day.
- [x] The repository has the `dsh-plugin` GitHub topic.
- [x] `package.json` declares `dsh.bundle`, and the published package was installed and smoke-tested with `dsh plugin --profile web add dsh-idea-board@0.3.1` in a clean profile.
- [x] `npm view dsh-idea-board version` and `npm view dsh-idea-board dist-tags.latest` both resolve to 0.3.1, and its `dist.tarball` is downloadable.
- [x] The icon and screenshot raw URLs return valid images.
- [x] This PR adds exactly one new file under `data/plugins/` and does not modify generated indexes or other unrelated files.
- [ ] The listing follows the contributing guide and all automated checks pass.
