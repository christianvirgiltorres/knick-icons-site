# 0010 · Ember collection and portable color controls

Accepted on 15 December 2026.

The library owns the standalone SVGs and family order in `ember/`. Sync validates their layer markup, copies the originals and produces a shared catalog for the editor. The Glass count and variant generator still describe Glass alone.

The SVGs keep the masters’ contours, stroke weights and separate ink and bloom layers. Only the colored bloom may use a Gaussian filter. Filtering the ink made the whole image look out of focus, particularly at 16–36 px in WebKit. Both ink tones use unfiltered paths. Bloom opacity is lower on layered icons, and zero strength omits the bloom geometry and filters from exports. The front flap of Folder Open uses primary ink to distinguish it in Duo mode. Shapes without a secondary layer stay in a single ink.

Bloom strength ranges from 0% to 130%. The standalone files, initial setting and reset use 130%. At 100%, each bloom path has its previous opacity. Only opacity varies with this slider.

On `/ember`, the same function produces the preview, clipboard contents, download and ZIP entries. The inspector updates immediately. The grid waits briefly for input to settle, which keeps expensive filter redraws off the drag path. The dark preview surface is excluded from exports.
