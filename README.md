# Curio Academy updates

Public updates for the Curio Academy Windows edition, starting with version 1.1.0.

## Connect an existing installation

1. Download [source.txt](https://raw.githubusercontent.com/bastion797/curio-academy-updates/main/source.txt). Save it as plain text with that exact filename.
2. In Curio choose **File → Open update folder** and put the file there. Keep a copy of any custom source you want to restore.
3. Choose **File → Updates → Check again**. Leave **Check on startup** enabled for automatic checks.
4. Review the version and notes. Choose **Install** for the update you want, then confirm. Previous versions are available on the same screen.

You can keep studying offline. The updater reads a public release list and downloads changed files when you install. No account is required for these downloads. Your study records, books and conversations stay out of the feed.

## Release layout

[release.json](release.json) lists application and curriculum versions independently. This feed includes cumulative changes against Windows 1.1.0. Only files that differ from that base need to be hosted. Keep all prior changes needed by older clients. Publish files under `files/` before updating the manifest. Verify SHA-256 against the downloaded bytes. The desktop runtime is distributed separately.

Only use update sources you trust. Hash checks detect damaged downloads. They cannot protect against someone who controls the repository.
