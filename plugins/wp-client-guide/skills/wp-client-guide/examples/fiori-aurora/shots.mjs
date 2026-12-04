// Guida di esempio: "Fiori Aurora", un negozio di fiori inventato su un WordPress appena installato
// (tema Twenty Twenty-Five, pannello in italiano).
const pulsante = (testo) => `H.all('.block-editor-block-toolbar button, .block-editor-block-toolbar a').find((b) => (b.textContent || b.getAttribute('aria-label') || '').trim() === '${testo}')`;
const salva = "H.t('.editor-post-publish-button__button, .editor-post-publish-button')";

export default {
  baseUrl: "http://127.0.0.1:8890",
  user: "giulia",
  passwordFile: ".guide-password",
  outDir: "img",
  color: "#d72a9a",
  hideCss: "#wpbody-content > .notice, .wrap > .notice, .update-nag { display: none !important; } #wpadminbar li[id*=sqlite] { display: none !important; }",
  shots: [
    { id: "01-pagine", url: "/wp-admin/edit.php?post_type=page", highlights: ["H.t('#menu-pages > a')", "H.text('a.row-title', 'Home')"] },
    {
      id: "02-testo", url: "/wp-admin/post.php?post=15&action=edit", editor: true,
      prepare: "const p = H.text('p[contenteditable=\"true\"]', 'Coltiviamo noi', true); p.scrollIntoView({ block: 'center' }); await H.wait(500); p.focus();",
      highlights: ["H.text('p[contenteditable=\"true\"]', 'Coltiviamo noi', true)", salva],
    },
    {
      id: "03-foto", url: "/wp-admin/post.php?post=15&action=edit", editor: true,
      prepare: "await H.select('core/image', 0);",
      scrollTo: "H.c('.wp-block-image.is-selected, .wp-block-image')",
      highlights: ["H.c('.wp-block-image.is-selected img')", pulsante("Sostituisci"), "H.label('Testo alternativo')"],
    },
    {
      id: "04-galleria", url: "/wp-admin/post.php?post=15&action=edit", editor: true,
      prepare: "await H.select('core/gallery');",
      scrollTo: "H.c('.wp-block-gallery')", scrollBlock: "start",
      highlights: ["H.c('.wp-block-gallery')", pulsante("Aggiungi")],
    },
    { id: "05-articoli", url: "/wp-admin/edit.php", highlights: ["H.t('#menu-posts > a')", "H.t('.page-title-action')", "H.text('a.row-title', 'Sono arrivati')"] },
    {
      id: "06-articolo", url: "/wp-admin/post.php?post=18&action=edit", editor: true,
      prepare: "try { wp.data.dispatch('core/editor').openGeneralSidebar('edit-post/document'); } catch (e) {} await H.wait(800);",
      highlights: ["H.c('.editor-post-title, h1.wp-block-post-title')", "H.t('.editor-post-featured-image')", salva],
    },
    { id: "07-aspetto", url: "/wp-admin/themes.php", highlights: ["H.t('#menu-appearance a[href=\"site-editor.php\"]')"], highlightPad: 2 },
    {
      id: "08-pattern", url: "/wp-admin/site-editor.php?p=%2Fpattern", wait: 4000,
      highlights: ["H.all('a, button, [role=button]').find((e) => e.textContent.trim().startsWith('Footer'))"],
    },
    {
      id: "09-footer", url: "/wp-admin/site-editor.php?postType=wp_template_part&postId=twentytwentyfive%2F%2Ffooter&canvas=edit", editor: true, wait: 4000,
      highlights: ["H.c('.is-root-container')", "H.button('Salva')"],
    },
    {
      id: "10-revisioni", url: "/wp-admin/post.php?post=15&action=edit", editor: true,
      prepare: "try { wp.data.dispatch('core/editor').openGeneralSidebar('edit-post/document'); } catch (e) {} await H.wait(800);",
      highlights: ["H.all('.editor-post-panel__row').find((r) => r.textContent.trim().startsWith('Revisioni'))"],
    },
    {
      id: "11-ripristina", url: "/wp-admin/revision.php?revision=24", wait: 2500,
      highlights: ["H.t('.revisions-controls .wp-slider, .revisions-tickmarks')", "H.t('input.restore-revision')"],
    },
  ],
};
