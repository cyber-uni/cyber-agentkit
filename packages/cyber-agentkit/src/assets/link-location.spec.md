---
implements:
  asset: ../../.agents/spec/asset/README.md
tests:
  - link-location.test.ts
metadata:
  ail: "1.0"
---

# Where a path leads through its links

## Intent

Says where a read or a write of a path lands once every link is followed, so a caller can refuse a place outside the folder it may write in.

## Criteria

- **E1** (induced) chains of links, relative targets, and linked parent folders are followed, to a path that need not exist.
  <!-- ail sdd.from: asset#R2, src/assets/link-location.ts -->
- **E2** (induced) a dangling link gives its target, with the parents that do not exist, and the link is named as dangling.
  <!-- ail sdd.from: asset#R2, src/assets/link-location.ts -->
- **E3** (induced) links that loop give no location.
  <!-- ail sdd.from: asset#R2, src/assets/link-location.ts -->
- **E4** (induced) the location names each link followed, where the links before it lead.
  <!-- ail sdd.from: asset#R2, src/assets/link-location.ts -->

## Decision graph

```mermaid
flowchart TD
  A[a call reaches this piece] --> D{what holds}
  D -->|"E1: chains of links, relative targets, and linked parent folders are followed"| O1([a location])
  D -->|"E2: a dangling link gives its target and is reported as dangling"| O2([a dangling location])
  D -->|"E3: links that loop give no location"| O3([no location])
  D -->|"E4: the location names each link followed, where the links before it lead"| PE4([the part is named])
```
