/**
 * RefManager Pro Word Add-in - Commands
 * Handles function commands from the ribbon
 */

(function () {
  'use strict';

  // ============================================================
  // SHARED STATE (mirrored from taskpane.js)
  // ============================================================
  let state = {
    references: [],
    selectedRefId: null,
    citationStyle: 'APA',
    db: null
  };

  const DB_NAME = 'RefManagerEndNoteDB';
  const DB_VERSION = 1;

  // ============================================================
  // INDEXEDDB
  // ============================================================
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
        loadAllReferences().then(resolve);
      };
      req.onerror = (e) => reject(e);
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

  // ============================================================
  // CITATION FORMATTING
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

    switch (style) {
      case 'IEEE':
        inText = `[${arguments[2] || 1}]`;
        bib = `[${arguments[2] || 1}] ${authors.join(', ')}, "${ref.title}," ${journal ? journal + ',' : ''} ${vol ? 'vol. ' + vol + ',' : ''} ${ref.pages ? 'pp. ' + ref.pages + ',' : ''} ${year}.${doi}`;
        break;
      case 'HARVARD':
        inText = authors.length > 2 ? `(${authors[0].split(',')[0].trim()} et al., ${ref.year})` :
                 authors.length === 2 ? `(${authors[0].split(',')[0].trim()} and ${authors[1].split(',')[0].trim()}, ${ref.year})` :
                 `(${authors[0].split(',')[0].trim()}, ${ref.year})`;
        bib = `${authors.join(', ')} (${ref.year}) '${ref.title}', ${journal}, ${vol}${issue}${pages}.${doi}`;
        break;
      case 'CHICAGO':
        inText = authors.length > 3 ? `(${authors[0].split(',')[0].trim()} et al. ${ref.year})` : `(${authors[0].split(',')[0].trim()} ${ref.year})`;
        bib = `${authors.join(', ')}. ${ref.year}. "${ref.title}." ${journal} ${vol}${issue}${pages}.${doi}`;
        break;
      case 'VANCOUVER':
        inText = `(${arguments[2] || 1})`;
        bib = `${arguments[2] || 1}. ${authors.join(', ')}. ${title}. ${journal}. ${year};${vol}${issue}:${ref.pages || ''}.${doi}`;
        break;
      case 'APA':
      default:
        inText = authors.length > 2 ? `(${authors[0].split(',')[0].trim()} et al., ${ref.year})` :
                 authors.length === 2 ? `(${authors[0].split(',')[0].trim()} & ${authors[1].split(',')[0].trim()}, ${ref.year})` :
                 `(${authors[0].split(',')[0].trim()}, ${ref.year})`;
        bib = `${authors.join(', ')} (${year}). ${title}. ${journal ? journal + ',' : ''} ${vol}${issue}${pages}.${doi}`;
        break;
    }
    return { inText: inText.replace(/\s+/g, ' ').trim(), bib: bib.replace(/\s+/g, ' ').trim() };
  }

  // ============================================================
  // OFFICE.JS COMMAND HANDLERS
  // ============================================================
  async function insertCitationAtCursor() {
    // Load references first
    await initDB();

    // Get selected reference from localStorage (shared with task pane)
    const selectedId = localStorage.getItem('refmanager_selectedRefId');
    if (!selectedId) {
      showNotification('Select a reference in the task pane first');
      return;
    }

    const style = localStorage.getItem('refmanager_citationStyle') || 'APA';
    const ref = state.references.find(r => r.id === selectedId);
    if (!ref) {
      showNotification('Select a reference in the task pane first');
      return;
    }

    const refIndex = state.references.findIndex(r => r.id === selectedId);
    const formatted = formatCitation(ref, localStorage.getItem('citationStyle') || 'APA', refIndex + 1);

    try {
      await Word.run(async (context) => {
        const body = context.document.body;
        body.insertText(formatted.inText, Word.InsertLocation.end);
        await context.sync();
      });
      showNotification(`Inserted: ${formatted.inText.slice(0, 40)}...`);
    } catch (err) {
      console.error('Insert citation error:', err);
      showNotification('Failed to insert citation');
    }
  }

  async function refreshLibrary() {
    const req = indexedDB.open('RefManagerEndNoteDB', 1);
    req.onsuccess = (e) => {
      const db = e.target.result;
      const tx = db.transaction('references', 'readonly');
      const store = tx.objectStore('references');
      const req2 = store.getAll();
      req2.onsuccess = () => {
        showNotification('Library refreshed');
      };
    };
  }

  async function insertCitationAtCursor() {
    // This is called from the ribbon button
    await Office.onReady();
    await loadAllReferencesFromDB();

    const selectedId = localStorage.getItem('refmanager_selectedRefId');
    if (!selectedId) {
      showNotification('Select a reference in the task pane first');
      return;
    }

    const style = localStorage.getItem('citationStyle') || 'APA';
    const ref = state.references.find(r => r.id === selectedId);
    if (!ref) {
      showNotification('Select a reference in the task pane first');
      return;
    }

    const refIndex = state.references.findIndex(r => r.id === selectedId);
    const formatted = formatCitation(ref, style, state.references.findIndex(r => r.id === selectedId) + 1);

    try {
      await Word.run(async (context) => {
        const body = context.document.body;
        body.insertText(formatted.inText, Word.InsertLocation.end);
        await context.sync();
      });
      showNotification(`Inserted: ${formatted.inText.slice(0, 40)}...`);
    } catch (err) {
      console.error('Insert citation error:', err);
      showNotification('Failed to insert citation. Is document active?');
    }
  }

  function loadAllReferencesFromDB() {
    return new Promise((resolve) => {
      const req = indexedDB.open('RefManagerEndNoteDB', 1);
      req.onsuccess = (e) => {
        const db = e.target.result;
        const tx = db.transaction('references', 'readonly');
        const store = tx.objectStore('references');
        const req2 = store.getAll();
        req2.onsuccess = () => {
          state.references = req2.result || [];
          resolve();
        };
        req2.onerror = () => resolve();
      };
      req.onerror = () => resolve();
    });
  }

  function showNotification(message) {
    if (typeof Office !== 'undefined' && Office.context && Office.context.ui) {
      Office.context.ui.messageParent(message);
    } else {
      console.log('Notification:', message);
    }
  }

  // Register functions with Office
  Office.onReady((info) => {
    if (info.host === Office.HostType.Word) {
      console.log('RefManager Pro commands ready');
    }
  });

  // Expose for Office runtime
  window.insertCitationAtCursor = insertCitationAtCursor;
  window.refreshLibrary = refreshLibrary;
})();