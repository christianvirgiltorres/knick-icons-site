# 0010 · Ember collection and portable color controls

Accepted on 15 December 2026.

The library owns the standalone SVGs and family order in `ember/`. Sync validates their layer markup, copies the originals and produces a shared catalog for the editor. The Glass count and variant generator still describe Glass alone.

The SVGs keep the masters’ contours, opacity, stroke weights and separate ink and bloom layers. Progressive Figma blur is approximated with a per-path Gaussian blur for browser portability. The front flap of Folder Open uses primary ink to distinguish it in Duo mode. Shapes without a secondary layer stay in a single ink.

On `/ember`, the same function produces the preview, clipboard contents, download and ZIP entries. The inspector updates immediately. The grid waits briefly for input to settle, which keeps expensive filter redraws off the drag path. The dark preview surface is excluded from exports.
