---
title: resizable
nav:
  title: Resizable
  path: /resizable
---

Drag an edge to resize the drawer. `onResizeStart`, `onResize`, and `onResizeEnd` each receive the current size in pixels.

Tab to the resize edge. Use Left and Right on a side drawer or Up and Down on a top or bottom drawer. The edge moves in the direction of the arrow. Each step fires the resize callbacks once, unless the drawer has reached its limit.

<code src="../examples/resizable.tsx"></code>
