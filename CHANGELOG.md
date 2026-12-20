# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog], and this project adheres to [Semantic Versioning].

## [Unreleased]

## [0.9.0] - 2026-12-20

- Fixed Downdetector checks under Bun: run WebView on the main thread, retry
  transient page reads, and fall back to Chrome/CDP if WebView cannot start
  or navigate.
- On Windows, automatic Chrome discovery uses standard installation folders.
  `--chrome` and `CLAUDE_DOWN_CHROME` still accept a custom path.
- If Chrome/CDP stalls and times out, Downdetector reports unavailable and
  the Anthropic status result is still shown.

## [0.8.0] - 2026-12-20

- Query Claude's public status API from the CLI. Run `claude-down api list`
  (or `api ls`) to find endpoints, or `claude-down api incidents/unresolved`
  to get open incidents as JSON. With no endpoint, `api` returns the full
  status summary.
- Incident output now shows links, timestamps, lifecycle state, and impact in
  the terminal. The JSON status output includes each incident's `impact`.
- Bun 1.4.0 or newer is required when running under Bun. It includes the
  Windows Chrome launch [fix](https://github.com/oven-sh/bun/pull/39423) for `Bun.WebView`. The Node minimum is 22.22.2.

[Unreleased]: https://github.com/kjanat/claude-down/compare/v0.9.0...HEAD 
[0.9.0]: https://github.com/kjanat/claude-down/compare/v0.8.0...v0.9.0
[0.8.0]: https://github.com/kjanat/claude-down/compare/v0.7.1...v0.8.0

<!-- TODO: backfill -->

[0.7.1]: https://github.com/kjanat/claude-down/releases/tag/v0.7.1

[Keep a Changelog]: https://keepachangelog.com/en/2.0.0/
[Semantic Versioning]: https://semver.org/spec/v2.0.0.html
