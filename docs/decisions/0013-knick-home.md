# 0013 · A separate Knick homepage

The homepage introduces Bloom with a selection of editable drawings, working interface examples and a link to the full gallery. Glass has a smaller preview on its dark stage. Each gallery keeps its search, customization, downloads and guidance.

The homepage sends only the sample artwork to the client. Choosing a palette passes the style to the Bloom editor through the same URL format as a shared link. A preview alone leaves the visitor’s saved settings intact.

Both galleries now use `?icon=` on their own routes. Existing `/ember` links still open Bloom. Requests for `/?bloom=` or `/?style=` go to Bloom and older `/?icon=` or `/?q=` links go to Glass. The homepage preserves the old installation and history anchors.
