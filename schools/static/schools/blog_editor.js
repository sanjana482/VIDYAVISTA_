// Visual + HTML Source Editor (Jodit) for Blog Articles & CMS Editorial Body.
// Supports H1-H4, Paragraph, Text & Background Colors, Tables, Images, Links, and </> HTML Source toggle.
(function () {
  function initEditors() {
    if (typeof Jodit === 'undefined') {
      setTimeout(initEditors, 100);
      return;
    }
    var areas = document.querySelectorAll('textarea.vv-blog-editor, textarea.vv-rich-editor');
    areas.forEach(function (el) {
      if (el.dataset.vvJoditDone) return;
      el.dataset.vvJoditDone = '1';
      Jodit.make(el, {
        height: 440,
        toolbarAdaptive: false,
        buttons: [
          'source', '|',
          'bold', 'italic', 'underline', 'strikethrough', '|',
          'paragraph', 'fontsize', 'brush', '|',
          'ul', 'ol', 'align', '|',
          'table', 'image', 'link', 'hr', '|',
          'undo', 'redo', 'fullsize'
        ],
        controls: {
          paragraph: {
            list: {
              p: 'Paragraph',
              h1: 'Heading 1 (H1)',
              h2: 'Heading 2 (H2)',
              h3: 'Heading 3 (H3)',
              h4: 'Heading 4 (H4)',
              blockquote: 'Quote'
            }
          }
        },
        uploader: { insertImageAsBase64URI: true },
        askBeforePasteHTML: false,
        askBeforePasteFromWord: false,
        defaultActionOnPaste: 'insert_clear_html'
      });
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initEditors);
  } else {
    initEditors();
  }
})();
