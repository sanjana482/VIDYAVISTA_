// Visual No-Code Builder for CMSPageAdmin (Structured Content Sections + FAQs)
// Replaces raw JSON textareas with easy-to-use cards (Title, Photo, Text/HTML, Bullets, Table, FAQs).
(function () {
  function safeParse(str, fallback) {
    try {
      var v = JSON.parse(str || '');
      return Array.isArray(v) ? v : fallback;
    } catch (e) {
      return fallback;
    }
  }

  function escAttr(s) {
    return String(s || '')
      .replace(/&/g, '&amp;')
      .replace(/"/g, '&quot;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;');
  }

  function injectStyles() {
    if (document.getElementById('vv-cms-builder-css')) return;
    var st = document.createElement('style');
    st.id = 'vv-cms-builder-css';
    st.textContent =
      '.vv-cb-wrap{display:flex;flex-direction:column;gap:14px;width:100%;max-width:920px;}' +
      '.vv-cb-card{border:1px solid #cbd5e1;border-radius:12px;background:#f8fafc;padding:16px;position:relative;}' +
      '.vv-cb-head{display:flex;align-items:center;justify-content:space-between;gap:10px;margin-bottom:12px;padding-bottom:8px;border-bottom:1px solid #e2e8f0;}' +
      '.vv-cb-badge{font-size:12px;font-weight:800;color:#0a5c91;background:#e0f2fe;padding:3px 10px;border-radius:99px;}' +
      '.vv-cb-grid{display:grid;grid-template-columns:1fr 1fr;gap:12px;}' +
      '@media(max-width:768px){.vv-cb-grid{grid-template-columns:1fr;}}' +
      '.vv-cb-lbl{display:block;font-size:11.5px;font-weight:700;color:#334155;margin-bottom:4px;margin-top:8px;}' +
      '.vv-cb-inp,.vv-cb-ta{width:100%;border:1px solid #cbd5e1;border-radius:8px;padding:8px 10px;font-size:13px;background:#fff;color:#0f172a;box-sizing:border-box;}' +
      '.vv-cb-btn{border:1px solid #cbd5e1;background:#fff;color:#0b2a47;border-radius:8px;padding:6px 12px;font-size:12px;font-weight:700;cursor:pointer;}' +
      '.vv-cb-btn-add{background:#0a5c91;color:#fff;border-color:#0a5c91;padding:9px 16px;font-size:13px;align-self:flex-start;}' +
      '.vv-cb-btn-del{background:#fff1f2;color:#be123c;border-color:#fecdd3;}' +
      '.vv-cb-thumb{height:38px;width:58px;object-fit:cover;border-radius:6px;border:1px solid #cbd5e1;margin-top:6px;}' +
      '.vv-cb-subbox{margin-top:10px;padding:10px;border-radius:8px;background:#fff;border:1px dashed #94a3b8;}';
    document.head.appendChild(st);
  }

  function initSectionsBuilder() {
    var ta = document.getElementById('id_sections');
    if (!ta || ta.dataset.vvBuilt) return;
    ta.dataset.vvBuilt = '1';
    ta.style.display = 'none';

    var items = safeParse(ta.value, []);
    var wrap = document.createElement('div');
    wrap.className = 'vv-cb-wrap';
    ta.parentNode.insertBefore(wrap, ta.nextSibling);

    function sync() {
      var out = [];
      wrap.querySelectorAll('.vv-cb-card').forEach(function (card) {
        var title = card.querySelector('.vv-sec-title').value.trim();
        var image = card.querySelector('.vv-sec-image').value.trim();
        var isHtml = card.querySelector('.vv-sec-ishtml').checked;
        var body = card.querySelector('.vv-sec-body').value.trim();
        var html = card.querySelector('.vv-sec-html').value.trim();
        var ptsRaw = card.querySelector('.vv-sec-points').value;
        var points = ptsRaw.split('\n').map(function (x) { return x.trim(); }).filter(Boolean);

        var tHeadersRaw = card.querySelector('.vv-sec-theaders').value.trim();
        var tRowsRaw = card.querySelector('.vv-sec-trows').value.trim();
        var tableObj = null;
        if (tHeadersRaw || tRowsRaw) {
          var headers = tHeadersRaw.split(',').map(function (h) { return h.trim(); }).filter(Boolean);
          var rows = tRowsRaw.split('\n').map(function (r) {
            return r.split('|').map(function (c) { return c.trim(); });
          }).filter(function (r) { return r.some(Boolean); });
          if (headers.length || rows.length) {
            tableObj = { headers: headers, rows: rows };
          }
        }

        if (title || body || html || points.length || image || tableObj) {
          var obj = { title: title || 'Section' };
          if (image) obj.image = image;
          if (isHtml && html) {
            obj.html = html;
          } else if (body) {
            obj.body = body;
          }
          if (points.length) obj.points = points;
          if (tableObj) obj.table = tableObj;
          out.push(obj);
        }
      });
      ta.value = JSON.stringify(out);
    }

    function addCard(sec) {
      sec = sec || {};
      var isHtml = Boolean(sec.html && !sec.body);
      var hasTable = Boolean(sec.table && (sec.table.headers?.length || sec.table.rows?.length));
      var tHeaders = hasTable && Array.isArray(sec.table.headers) ? sec.table.headers.join(', ') : '';
      var tRows = hasTable && Array.isArray(sec.table.rows)
        ? sec.table.rows.map(function (r) { return Array.isArray(r) ? r.join(' | ') : ''; }).join('\n')
        : '';

      var card = document.createElement('div');
      card.className = 'vv-cb-card';
      card.innerHTML =
        '<div class="vv-cb-head">' +
          '<span class="vv-cb-badge">Content Box</span>' +
          '<div style="display:flex;gap:8px;align-items:center;">' +
            '<label style="font-size:12px;font-weight:700;cursor:pointer;display:flex;align-items:center;gap:4px;">' +
              '<input type="checkbox" class="vv-sec-ishtml" ' + (isHtml ? 'checked' : '') + ' /> HTML Mode' +
            '</label>' +
            '<button type="button" class="vv-cb-btn vv-cb-btn-del">Remove</button>' +
          '</div>' +
        '</div>' +
        '<div class="vv-cb-grid">' +
          '<div>' +
            '<label class="vv-cb-lbl">Box Heading / Title</label>' +
            '<input type="text" class="vv-cb-inp vv-sec-title" value="' + escAttr(sec.title) + '" placeholder="e.g. Parent & Student Support" />' +
          '</div>' +
          '<div>' +
            '<label class="vv-cb-lbl">Photo URL (optional)</label>' +
            '<input type="url" class="vv-cb-inp vv-sec-image" value="' + escAttr(sec.image) + '" placeholder="https://... (optional photo for this box)" />' +
            '<img class="vv-cb-thumb" src="' + escAttr(sec.image) + '" style="' + (sec.image ? '' : 'display:none;') + '" onerror="this.style.display=\'none\'" />' +
          '</div>' +
        '</div>' +
        '<div class="vv-mode-simple" style="' + (isHtml ? 'display:none;' : '') + '">' +
          '<label class="vv-cb-lbl">Box Content / Paragraph</label>' +
          '<textarea rows="3" class="vv-cb-ta vv-sec-body" placeholder="Write plain text here...">' + escAttr(sec.body) + '</textarea>' +
        '</div>' +
        '<div class="vv-mode-html" style="' + (isHtml ? '' : 'display:none;') + '">' +
          '<label class="vv-cb-lbl">Custom HTML Code (h2, p, colors, links, etc.)</label>' +
          '<textarea rows="4" class="vv-cb-ta vv-sec-html" style="font-family:monospace;" placeholder="<p style=\'color:#0A5C91\'>Your HTML here...</p>">' + escAttr(sec.html) + '</textarea>' +
        '</div>' +
        '<label class="vv-cb-lbl">Bullet Points (optional — write 1 point per line)</label>' +
        '<textarea rows="2" class="vv-cb-ta vv-sec-points" placeholder="Point 1&#10;Point 2">' + escAttr(Array.isArray(sec.points) ? sec.points.join('\n') : '') + '</textarea>' +
        '<div style="margin-top:10px;">' +
          '<button type="button" class="vv-cb-btn vv-toggle-table">' + (hasTable ? 'Hide Table Builder' : '+ Add Table to this Box') + '</button>' +
        '</div>' +
        '<div class="vv-cb-subbox vv-table-box" style="' + (hasTable ? '' : 'display:none;') + '">' +
          '<label class="vv-cb-lbl" style="margin-top:0;">Table Column Headers (comma separated)</label>' +
          '<input type="text" class="vv-cb-inp vv-sec-theaders" value="' + escAttr(tHeaders) + '" placeholder="e.g. Class, Age Criteria, Documents" />' +
          '<label class="vv-cb-lbl">Table Rows (1 row per line, separate columns with | )</label>' +
          '<textarea rows="3" class="vv-cb-ta vv-sec-trows" placeholder="Nursery | 3+ Years | Birth Certificate&#10;Class 1 | 6+ Years | Report Card">' + escAttr(tRows) + '</textarea>' +
        '</div>';

      var imgInput = card.querySelector('.vv-sec-image');
      var imgThumb = card.querySelector('.vv-cb-thumb');
      imgInput.addEventListener('input', function () {
        if (imgInput.value.trim()) {
          imgThumb.src = imgInput.value.trim();
          imgThumb.style.display = 'block';
        } else {
          imgThumb.style.display = 'none';
        }
        sync();
      });

      var htmlChk = card.querySelector('.vv-sec-ishtml');
      htmlChk.addEventListener('change', function () {
        card.querySelector('.vv-mode-simple').style.display = htmlChk.checked ? 'none' : '';
        card.querySelector('.vv-mode-html').style.display = htmlChk.checked ? '' : 'none';
        sync();
      });

      var tblBtn = card.querySelector('.vv-toggle-table');
      var tblBox = card.querySelector('.vv-table-box');
      tblBtn.addEventListener('click', function () {
        var open = tblBox.style.display !== 'none';
        tblBox.style.display = open ? 'none' : '';
        tblBtn.textContent = open ? '+ Add Table to this Box' : 'Hide Table Builder';
      });

      card.querySelector('.vv-cb-btn-del').addEventListener('click', function () {
        card.remove();
        sync();
      });

      card.querySelectorAll('input, textarea').forEach(function (inp) {
        inp.addEventListener('input', sync);
      });

      wrap.insertBefore(card, addBtn);
    }

    var addBtn = document.createElement('button');
    addBtn.type = 'button';
    addBtn.className = 'vv-cb-btn vv-cb-btn-add';
    addBtn.textContent = '+ Add Content Box';
    addBtn.addEventListener('click', function () {
      addCard({});
      sync();
    });
    wrap.appendChild(addBtn);

    items.forEach(addCard);
    if (ta.form) ta.form.addEventListener('submit', sync);
  }

  function initFaqsBuilder() {
    var ta = document.getElementById('id_faqs');
    if (!ta || ta.dataset.vvBuilt) return;
    ta.dataset.vvBuilt = '1';
    ta.style.display = 'none';

    var items = safeParse(ta.value, []);
    var wrap = document.createElement('div');
    wrap.className = 'vv-cb-wrap';
    ta.parentNode.insertBefore(wrap, ta.nextSibling);

    function sync() {
      var out = [];
      wrap.querySelectorAll('.vv-cb-card').forEach(function (card) {
        var q = card.querySelector('.vv-faq-q').value.trim();
        var a = card.querySelector('.vv-faq-a').value.trim();
        if (q && a) out.push({ q: q, a: a });
      });
      ta.value = JSON.stringify(out);
    }

    function addCard(f) {
      f = f || {};
      var card = document.createElement('div');
      card.className = 'vv-cb-card';
      card.innerHTML =
        '<div class="vv-cb-head">' +
          '<span class="vv-cb-badge">FAQ Item</span>' +
          '<button type="button" class="vv-cb-btn vv-cb-btn-del">Remove</button>' +
        '</div>' +
        '<label class="vv-cb-lbl" style="margin-top:0;">Question</label>' +
        '<input type="text" class="vv-cb-inp vv-faq-q" value="' + escAttr(f.q || f.question) + '" placeholder="Enter FAQ question..." />' +
        '<label class="vv-cb-lbl">Answer</label>' +
        '<textarea rows="2" class="vv-cb-ta vv-faq-a" placeholder="Enter FAQ answer...">' + escAttr(f.a || f.answer) + '</textarea>';

      card.querySelector('.vv-cb-btn-del').addEventListener('click', function () {
        card.remove();
        sync();
      });
      card.querySelectorAll('input, textarea').forEach(function (inp) {
        inp.addEventListener('input', sync);
      });
      wrap.insertBefore(card, addBtn);
    }

    var addBtn = document.createElement('button');
    addBtn.type = 'button';
    addBtn.className = 'vv-cb-btn vv-cb-btn-add';
    addBtn.textContent = '+ Add FAQ';
    addBtn.addEventListener('click', function () {
      addCard({});
      sync();
    });
    wrap.appendChild(addBtn);

    items.forEach(addCard);
    if (ta.form) ta.form.addEventListener('submit', sync);
  }

  function boot() {
    injectStyles();
    initSectionsBuilder();
    initFaqsBuilder();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }
})();
