/**
 * RefManager Pro Word Add-in - Task Pane Logic
 * Connects to IndexedDB and provides citation insertion into Word
 */

(function () {
  'use strict';

  // ============================================================
  // STATE
  // ============================================================
  const state = {
    references: [],
    customGroups: [],
    activeGroup: 'ALL',
    selectedRefId: null,
    citationStyle: 'APA',
    db: null,
    isOfficeInitialized: false
  };

  // ============================================================
  // DOM ELEMENTS
  // ============================================================
  const els = {};

  function cacheElements() {
    els.searchInput = document.getElementById('searchInput');
    els.typeFilter = document.getElementById('typeFilter');
    els.styleSelector = document.getElementById('styleSelector');
    els.refreshBtn = document.getElementById('refreshBtn');
    els.referencesListUl = document.getElementById('referencesListUl');
    els.noSelectionMsg = document.getElementById('noSelectionMsg');
    els.previewContent = document.getElementById('previewContent'); // may not exist in add-in
    els.insertCitationBtn = document.getElementById('insertCitationBtn');
    els.openWebAppBtn = document.getElementById('openWebAppBtn');
    els.refreshBtn2 = document.getElementById('refreshBtn');
    els.statusText = document.getElementById('statusText');
    els.refCount = document.getElementById('refCount');
    els.toast = null; // will create dynamically
  }

  // ============================================================
  // TOAST NOTIFICATIONS
  // ============================================================
  function showToast(message) {
    let toast = document.getElementById('addinToast');
    if (!toast) {
      toast = document.createElement('div');
      toast.id = 'addinToast';
      toast.className = 'toast';
      document.body.appendChild(toast);
    }
    toast.textContent = message;
    toast.classList.add('show');
    clearTimeout(toast._timeout);
    toast._timeout = setTimeout(() => {
      toast.classList.remove('show');
    }, 2500);
  }

  function setStatus(text) {
    const el = document.getElementById('statusText');
    if (el) el.textContent = text;
  }

  function updateRefCount() {
    const el = document.getElementById('refCount');
    if (el) el.textContent = `${state.references.length} reference${state.references.length !== 1 ? 's' : ''}`;
  }

  // ============================================================
  // INDEXEDDB - Connect to same database as web app
  // ============================================================
  const DB_NAME = 'RefManagerEndNoteDB';
  const DB_VERSION = 1;

  function initDB() {
    return new Promise((resolve, reject) => {
      const req = indexedDB.open('RefManagerEndNoteDB', 1);
      req.onupgradeneeded = (e) => {
        const db = e.target.result;
        if (!db.objectStoreNames.contains('references')) {
          db.createObjectStore('references', { keyPath: 'id' });
        }
      };
      req.onsuccess = (e) => {
        state.db = e.target.result;
        loadAllReferences().then(() => {
          state.isOfficeInitialized = true;
          renderList();
          updateRefCount();
          setStatus('Ready');
        });
      };
      req.onerror = (e) => {
        console.error('IndexedDB error:', e);
        setStatus('Database error');
      };
    });
  }

  function loadAllReferences() {
    return new Promise((resolve) => {
      if (!state.db) return resolve();
      const tx = state.db.transaction('references', 'readonly');
      const store = tx.objectStore('references');
      const req = store.getAll();
      req.onsuccess = () => {
        state.references = req.result || [];
        resolve();
      };
      req.onerror = () => resolve();
    });
  }

  function saveReferenceToDB(refObj) {
    return new Promise((resolve) => {
      if (!state.db) return resolve();
      const tx = state.db.transaction('references', 'readwrite');
      tx.objectStore('references').put(refObj);
      tx.oncomplete = () => loadAllReferences().then(resolve);
    });
  }

  function deleteReferenceFromDB(id) {
    return new Promise((resolve) => {
      if (!state.db) return resolve();
      const tx = state.db.transaction('references', 'readwrite');
      tx.objectStore('references').delete(id);
      tx.oncomplete = () => loadAllReferences().then(resolve);
    });
  }

  // ============================================================
  // CITATION FORMATTING (same as web app)
  // ============================================================
  function parseAuthors(authorStr) {
    return (authorStr || 'Unknown').split(';').map(a => a.trim()).filter(Boolean);
  }

  function formatCitation(ref, style, indexNumber = 1) {
    const authors = parseAuthors(ref.authors);
    const firstAuthorSurname = authors[0]?.split(',')[0]?.trim() || 'Unknown';
    const year = ref.year || 'n.d.';
    const title = ref.title || 'Untitled';
    const journal = ref.journal || '';
    const vol = ref.volume || '';
    const issue = ref.issue ? `(${ref.issue})` : '';
    const pages = ref.pages ? `, ${ref.pages}` : '';
    const doi = ref.doi ? ` https://doi.org/${ref.doi.replace(/^https?:\/\/doi\.org\//, '')}` : '';

    let inText = '', bib = '';

    switch (state.citationStyle) {
      case 'IEEE':
        inText = `[${arguments[2] || 1}]`;
        bib = `[${arguments[2] || 1}] ${authors.join(', ')}, "${ref.title}," ${journal ? journal + ',' : ''} ${ref.volume ? 'vol. ' + ref.volume + ',' : ''} ${ref.pages ? 'pp. ' + ref.pages + ',' : ''} ${ref.year}.${ref.doi ? ' https://doi.org/' + ref.doi.replace(/^https?:\/\/doi\.org\//, '') : ''}`;
        break;
      case 'HARVARD':
        inText = authors.length > 2 ? `(${authors[0].split(',')[0].trim()} et al., ${ref.year})` :
                 authors.length === 2 ? `(${authors[0].split(',')[0].trim()} and ${authors[1].split(',')[0].trim()}, ${ref.year})` :
                 `(${authors[0].split(',')[0].trim()}, ${ref.year})`;
        bib = `${authors.join(', ')} (${ref.year}) '${ref.title}', ${ref.journal}, ${ref.volume}${ref.issue ? '(' + ref.issue + ')' : ''}${ref.pages ? ', ' + ref.pages : ''}.${ref.doi ? ' https://doi.org/' + ref.doi.replace(/^https?:\/\/doi\.org\//, '') : ''}`;
        break;
      case 'CHICAGO':
        inText = authors.length > 3 ? `(${authors[0].split(',')[0].trim()} et al. ${ref.year})` : `(${authors[0].split(',')[0].trim()} ${ref.year})`;
        bib = `${authors.join(', ')}. ${ref.year}. "${ref.title}." ${ref.journal} ${ref.volume}${ref.issue ? '(' + ref.issue + ')' : ''}${ref.pages ? ', ' + ref.pages : ''}.${ref.doi ? ' https://doi.org/' + ref.doi.replace(/^https?:\/\/doi\.org\//, '') : ''}`;
        break;
      case 'VANCOUVER':
        inText = `(${arguments[2] || 1})`;
        bib = `${arguments[2] || 1}. ${authors.join(', ')}. ${ref.title}. ${ref.journal}. ${ref.year};${ref.volume}${ref.issue ? '(' + ref.issue + ')' : ''}:${ref.pages || ''}.${ref.doi ? ' https://doi.org/' + ref.doi.replace(/^https?:\/\/doi\.org\//, '') : ''}`;
        break;
      case 'APA':
      default:
        inText = authors.length > 2 ? `(${authors[0].split(',')[0].trim()} et al., ${ref.year})` :
                 authors.length === 2 ? `(${authors[0].split(',')[0].trim()} & ${authors[1].split(',')[0].trim()}, ${ref.year})` :
                 `(${authors[0].split(',')[0].trim()}, ${ref.year})`;
        bib = `${authors.join(', ')} (${ref.year}). ${ref.title}. ${ref.journal ? ref.journal + ',' : ''} ${ref.volume}${ref.issue ? '(' + ref.issue + ')' : ''}${ref.pages ? ', ' + ref.pages : ''}.${ref.doi ? ' https://doi.org/' + ref.doi.replace(/^https?:\/\/doi\.org\//, '') : ''}`;
        break;
    }
    return { inText: inText.replace(/\s+/g, ' ').trim(), bib: bib.replace(/\s+/g, ' ').trim() };
  }

  // ============================================================
  // WORD INTEGRATION
  // ============================================================
  async function insertCitationAtCursor() {
    if (!state.selectedRefId) {
      showToast('Select a reference first');
      return;
    }

    const ref = state.references.find(r => r.id === state.selectedRefId);
    if (!ref) return;

    const style = document.getElementById('styleSelector').value;
    const refIndex = state.references.findIndex(r => r.id === state.selectedRefId);
    const formatted = formatCitation(ref, state.citationStyle, state.references.findIndex(r => r.id === state.selectedRefId) + 1);

    try {
      await Word.run(async (context) => {
        const body = context.document.body;
        body.insertText(formatted.inText, Word.InsertLocation.end);
        await context.sync();
      });
      showToast(`Inserted: ${formatted.inText.slice(0, 40)}...`);
    } catch (err) {
      console.error('Insert citation error:', err);
      showToast('Failed to insert citation. Is Word document active?');
    }
  }

  async function insertFullReference() {
    if (!state.selectedRefId) {
      showToast('Select a reference first');
      return;
    }

    const ref = state.references.find(r => r.id === state.selectedRefId);
    if (!ref) return;

    const style = document.getElementById('styleSelector').value;
    const formatted = formatCitation(ref, state.citationStyle, state.references.findIndex(r => r.id === state.selectedRefId) + 1);

    try {
      await Word.run(async (context) => {
        const body = context.document.body;
        body.insertText(formatted.bib, Word.InsertLocation.end);
        body.insertParagraph('', Word.InsertLocation.end);
        await context.sync();
      });
      showToast('Full reference inserted');
    } catch (err) {
      console.error('Insert bibliography error:', err);
      showToast('Failed to insert bibliography');
    }
  }

  // ============================================================
  // RENDERING
  // ============================================================
  function renderList() {
    const query = document.getElementById('searchInput')?.value.toLowerCase() || '';
    const typeFilter = document.getElementById('typeFilter')?.value || 'ALL';
    const ul = document.getElementById('referencesListUl');
    const noSelectionMsg = document.getElementById('noSelectionMsg');

    if (!ul) return;

    const filtered = state.references.filter(ref => {
      if (state.activeGroup === 'WITH_PDF' && !ref.pdfBlob) return false;
      if (state.activeGroup === 'UNFILED' && ref.group) return false;
      if (!['ALL', 'WITH_PDF', 'UNFILED'].includes(state.activeGroup) && ref.group !== state.activeGroup) return false;
      if (document.getElementById('typeFilter')?.value !== 'ALL' && ref.type !== document.getElementById('typeFilter').value) return false;
      if (document.getElementById('searchInput')?.value) {
        const q = document.getElementById('searchInput').value.toLowerCase();
        const hay = `${ref.authors} ${ref.year} ${ref.title} ${ref.journal} ${ref.abstract || ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    ul.innerHTML = '';

    if (filtered.length === 0) {
      document.getElementById('noSelectionMsg').style.display = 'block';
      return;
    }

    document.getElementById('noSelectionMsg').style.display = 'none';

    filtered.forEach(ref => {
      const li = document.createElement('li');
      li.className = `ref-item ${ref.id === state.selectedRefId ? 'selected' : ''}`;
      li.dataset.id = ref.id;
      li.tabIndex = 0;
      li.setAttribute('role', 'option');
      li.setAttribute('aria-selected', ref.id === state.selectedRefId);

      const typeClass = `badge-${ref.type || 'journal'}`;

      li.innerHTML = `
        <div class="ref-title">${escapeHtml(ref.title || 'Untitled')}</div>
        <div class="ref-meta">
          <span class="ref-badge badge-${ref.type || 'journal'}">${ref.type === 'book' ? 'Book' : ref.type === 'conference' ? 'Conference' : ref.type === 'thesis' ? 'Thesis' : ref.type === 'webpage' ? 'Web' : 'Journal'}</span>
          <span>${ref.authors || 'Unknown'}</span>
          <span>${ref.year || 'n.d.'}</span>
          ${ref.pdfBlob ? '<span class="ref-has-pdf" title="Has PDF attachment">📄</span>' : ''}
        </div>
      `;

      li.addEventListener('click', () => selectReference(ref.id));
      li.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          selectReference(ref.id);
        }
      });

      ul.appendChild(li);
    });
  }

  function escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
  }

  function selectReference(id) {
    state.selectedRefId = id;
    renderList();
    updateInsertButton();
  }

  function updateInsertButton() {
    const btn = document.getElementById('insertCitationBtn');
    if (btn) {
      btn.disabled = !state.selectedRefId;
      btn.textContent = state.selectedRefId ? '❝ Insert Citation' : '❝ Insert Citation';
    }
  }

  // ============================================================
  // EVENT HANDLERS
  // ============================================================
  function bindEvents() {
    // Search
    const searchInput = document.getElementById('searchInput');
    if (searchInput) {
      searchInput.addEventListener('input', debounce(renderList, 150));
    }

    // Type filter
    const typeFilter = document.getElementById('typeFilter');
    if (typeFilter) {
      typeFilter.addEventListener('change', renderList);
    }

    // Style selector
    const styleSelector = document.getElementById('styleSelector');
    if (styleSelector) {
      styleSelector.addEventListener('change', (e) => {
        state.citationStyle = e.target.value;
        // Update style labels in inspector if open
        document.querySelectorAll('.activeStyleLabel').forEach(el => el.textContent = e.target.value);
      });
    }

    // Refresh button
    const refreshBtn = document.getElementById('refreshBtn');
    if (refreshBtn) {
      refreshBtn.addEventListener('click', async () => {
        setStatus('Refreshing...');
        await loadAllReferences();
        renderList();
        updateRefCount();
        setStatus('Library refreshed');
        showToast('Library refreshed');
      });
    }

    // Insert Citation button
    const insertBtn = document.getElementById('insertCitationBtn');
    if (insertBtn) {
      insertBtn.addEventListener('click', insertCitationAtCursor);
    }

    // Open Web App button
    const openWebAppBtn = document.getElementById('openWebAppBtn');
    if (openWebAppBtn) {
      openWebAppBtn.addEventListener('click', () => {
        window.open('https://drahmedlouay.github.io/ref-manager-platform/', '_blank');
      });
    }
  }

  // ============================================================
  // INITIALIZATION
  // ============================================================
  function debounce(fn, delay) {
    let timeoutId;
    return (...args) => {
      clearTimeout(timeoutId);
      timeoutId = setTimeout(() => fn.apply(this, args), delay);
    };
  }

  async function initialize() {
    cacheElements();
    bindEvents();

    // Initialize Office.js
    if (typeof Office !== 'undefined') {
      Office.onReady((info) => {
        if (info.host === Office.HostType.Word) {
          state.isOfficeInitialized = true;
          initDB().then(() => {
            renderList();
            updateRefCount();
            updateInsertButton();
            setStatus('Connected to Word');
          });
        }
      });
    } else {
      // Fallback for testing outside Word
      initDB().then(() => {
        renderList();
        updateRefCount();
        setStatus('Running outside Word (limited functionality)');
      });
    }

    // Expose functions for manifest commands
    window.insertCitationAtCursor = insertCitationAtCursor;
    window.refreshLibrary = async () => {
      await loadAllReferences();
      renderList();
      updateRefCount();
      showToast('Library refreshed');
    };
  }

  // Start when DOM ready
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initialize);
  } else {
    initialize();
  }
})();