SHARED SITE NAVIGATION

The homepage, iOS, server setup, updates, support, contact, and privacy pages
share the same header and footer. All homepage destinations are included.

To change links, labels, the tagline, or page routes:
1. Edit shared/navigation.json.
2. Run: node scripts/build-navigation.cjs
3. Upload the regenerated HTML pages and assets/site-navigation.css and .js.

The generator writes static HTML. Production hosting needs no Node runtime,
fetch request, or JavaScript to display navigation links. JavaScript adds the
collapsible phone menu, Escape-key handling, and dynamic header offset.
Asset version hashes are updated automatically when CSS or JavaScript changes.

Layout: desktop navigation, wrapped tablet navigation, and a compact phone
menu with persistent iOS and Launch Game buttons. Footer columns adapt to the
available width. Controls have 44px minimum touch targets, visible keyboard
focus, and safe-area padding. Without JavaScript all navigation stays visible.

The fullscreen play/ game has its own interface and remains unchanged.
