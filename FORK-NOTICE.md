# Fork provenance and attribution

This is an **unofficial** compatibility fork of [PDF++ by Ryota Ushio](https://github.com/RyotaUshio/obsidian-pdf-plus).
It is not an upstream release or endorsed by the upstream maintainers.

- Base: upstream tag `0.40.31`, commit `6a3218b9c506076b405438489e614bc9e22b833b`.
- Settings / Page preview compatibility: [PR #572](https://github.com/RyotaUshio/obsidian-pdf-plus/pull/572), submitted by GitHub user **mintmilk**, commit `8216784acf269788d51bb0aa29b3e9ac030aa34b`. Applied with `git cherry-pick -x`, preserving its original author and commit attribution. The PR was open and unmerged when incorporated; this is not an official upstream fix.
- Fork-local changes: direct Hover Editor spawn API with visibility/loading wait and bounded failure; opt-in floating target preference; regression tests and BRAT packaging. These are separate from PR #572.

The upstream MIT license in `LICENSE` is retained unchanged, including Ryota Ushio's copyright notice. Third-party notices remain in `THIRD_PARTY_LICENSES`. The MIT text is also embedded in `main.js`, since BRAT installs only plugin assets.

The manifest retains upstream authorship and donation links as attribution; they do not imply endorsement or maintenance of this fork. The name and version clearly identify the unofficial fork.
