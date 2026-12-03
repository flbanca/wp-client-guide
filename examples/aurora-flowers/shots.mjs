// Demo guide: "Aurora Flowers", a fictional flower shop on a stock WordPress install (Twenty Twenty-Five).
const sidebarBtn = (label) => `H.all('.block-editor-block-toolbar button, .block-editor-block-toolbar a').find((b) => (b.textContent || b.getAttribute('aria-label') || '').trim() === '${label}')`;

export default {
  baseUrl: "http://127.0.0.1:8890",
  user: "giulia",
  passwordFile: ".guide-password",
  outDir: "img",
  color: "#d72a9a",
  hideCss: "#wpbody-content > .notice, .wrap > .notice, .update-nag, #wp-admin-bar-sqlite-db-integration-display { display: none !important; } #wpadminbar li[id*=sqlite] { display: none !important; }",
  shots: [
    { id: "01-pages", url: "/wp-admin/edit.php?post_type=page", highlights: ["H.t('#menu-pages > a')", "H.text('a.row-title', 'Home')"] },
    {
      id: "02-text", url: "/wp-admin/post.php?post=16&action=edit", editor: true,
      prepare: "const p = H.text('p[contenteditable=\"true\"]', 'We grow most', true); p.scrollIntoView({ block: 'center' }); await H.wait(500); p.focus();",
      highlights: ["H.text('p[contenteditable=\"true\"]', 'We grow most', true)", "H.t('.editor-post-publish-button__button, .editor-post-publish-button')"],
    },
    {
      id: "03-photo", url: "/wp-admin/post.php?post=16&action=edit", editor: true,
      prepare: "await H.select('core/image', 0);",
      scrollTo: "H.c('.wp-block-image.is-selected, .wp-block-image')",
      highlights: ["H.c('.wp-block-image.is-selected img')", sidebarBtn("Replace"), "H.label('Alternative text')"],
    },
    {
      id: "04-gallery", url: "/wp-admin/post.php?post=16&action=edit", editor: true,
      prepare: "await H.select('core/gallery');",
      scrollTo: "H.c('.wp-block-gallery')",
      scrollBlock: "start",
      highlights: ["H.c('.wp-block-gallery')", sidebarBtn("Add")],
    },
    { id: "05-posts", url: "/wp-admin/edit.php", highlights: ["H.t('#menu-posts > a')", "H.t('.page-title-action')", "H.text('a.row-title', 'Spring bouquets')"] },
    {
      id: "06-post", url: "/wp-admin/post.php?post=24&action=edit", editor: true,
      prepare: "try { wp.data.dispatch('core/editor').openGeneralSidebar('edit-post/document'); } catch (e) {} await H.wait(800);",
      highlights: ["H.c('.editor-post-title, h1.wp-block-post-title')", "H.t('.editor-post-featured-image')", "H.t('.editor-post-publish-button__button, .editor-post-publish-button')"],
    },
    { id: "07-appearance", url: "/wp-admin/themes.php", highlights: ["H.t('#menu-appearance a[href=\"site-editor.php\"]')"], highlightPad: 2 },
    { id: "08-patterns", url: "/wp-admin/site-editor.php?p=%2Fpattern", wait: 4000,
      highlights: ["H.all('a, button, [role=button]').find((e) => e.textContent.trim().startsWith('Footer'))"] },
    {
      id: "09-footer", url: "/wp-admin/site-editor.php?postType=wp_template_part&postId=twentytwentyfive%2F%2Ffooter&canvas=edit", editor: true, wait: 4000,
      prepare: "const p = H.all('p[contenteditable=\"true\"], .wp-block-site-tagline, .wp-block-site-title a', true)[0]; if (p) { p.scrollIntoView({ block: 'center' }); }",
      highlights: ["H.c('.is-root-container')", "H.t('.editor-post-publish-button__button, .editor-post-publish-button, .editor-save-button, .edit-site-save-button__button')"],
    },
  ],
};
