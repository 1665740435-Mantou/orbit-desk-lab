# Version and roadmap

This work is unreleased. The manifest version is unchanged. Use the commit ID when reporting a result. For a future release, use semantic versioning. Reserve major changes for incompatible behavior, minor changes for compatible features and patches for compatible fixes. Record migrations and verification steps before tagging.

## Current behavior

The package manifest retains its pre-existing version 1.9.0. The independent command uses exit codes 0, 1 and 2. Keep that contract stable and document any change to browser storage or worker packet formats before migration.

## Next work

1. Record revision, owner, source terms and replacements for every legacy module and visual asset. Use the bundle input list to check progress.
2. Let users see exactly which source lines filled each requested item. Add tests for duplicate labels and pasted timecodes.
3. Separate the browser demo from legacy adapters. Prove the standalone checker still works with no installed packages and no vendor imports.
