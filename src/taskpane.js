/**
 * RefManager Pro - Word Add-in JavaScript
 * Handles UI interactions and Word document export
 */

// State
let refs = [];
let selectedRef = null;
let citationStyle = 'APA';

// DOM Elements
const refsApi = {
  list: async () => {
    try {
      const response = await fetch('https://drahmedlouay.github.io/ref-manager-platform/api/refs');
      return await response.json();
    } catch (e) {
      return [];
    }
  }
};

// DOM Elements
const refsList = document.getElementById('refsList');
const searchInput = document.getElementById('searchInput');
const importWordBtn = document.getElementById('importWordBtn');
const insertCitationBtn = document.getElementById('insertCitationBtn');
const openWebAppBtn = document.getElementById('openWebAppBtn');
const exportDocxBtn = document.getElementById('exportDocxBtn');
const statusText = document.getElementById('statusText');
const refCount = document.getElementById('refCount');

// Initialize
document.addEventListener('DOMContentLoaded', async () => {
  await loadRefs();
  
  searchInput.addEventListener('input', (e) => {
    filterRefs(e.target.value);
  });
  
  refsList.addEventListener('click', (e) => {
    const refItem = e.target.closest('.ref-item');
    if (refItem) {
      const refId = refItem.dataset.id;
      const ref = refs.find(r => r.id === refId);
      if (ref) {
        selectRef(ref);
      }
    }
  });
  
  insertCitationBtn.addEventListener('click', () => {
    if (selectedRef) {
      const citation = formatCitation(selectedRef, citationStyle);
      insertCitationIntoWord(citation);
    }
  });
  
  exportDocxBtn.addEventListener('click', async () => {
    await exportToWord();
  });
  
  openWebAppBtn.addEventListener('click', () => {
    window.open('https://drahmedlouay.github.io/ref-manager-platform/', '_blank');
  });
  
  refreshBtn.addEventListener('click', loadRefs);
});

// Load references from API
async function loadRefs() {
  setLoading(true);
  try {
    refs = await refsApi.list();
    renderRefs(refs);
    updateStats();
  } catch (error) {
    console.error('Error loading refs:', error);
    showToast('فشل تحميل المراجع');
  } finally {
    setLoading(false);
  }
}

// Load references from API
async function loadRefs() {
  setLoading(true);
  try {
    refs = await refsApi.list();
    renderRefs(refs);
    updateStats();
  } catch (error) {
    console.error('Error loading refs:', error);
    showToast('فشل تحميل المراجع');
  } finally {
    setLoading(false);
  }
}

// Render references list
function renderRefs(refsToShow) {
  refsList.innerHTML = '';
  
  if (refsToShow.length === 0) {
    refsList.innerHTML = '<div class="empty-state">لا توجد مراجع</div>';
    return;
  }
  
  refs.forEach(ref => {
    const li = document.createElement('li');
    li.className = `ref-item${selectedRef && ref.id === selectedRef.id ? ' selected' : ''}`;
    refsList.appendChild(li);
    
    const header = document.createElement('div');
    header.className = 'ref-header';
    header.innerHTML = `
      <div class="ref-title">${escapeHtml(ref.title || 'بدون عنوان')}</div>
      <div class="ref-meta">${ref.authors || 'مؤلف غير محدد'} • ${ref.year || 'بدون سنة'}</div>
    </div>`;
    
    li.appendChild(header);
  });
}

// Filter references
function filterRefs(query) {
  const lower = query.toLowerCase();
  const filtered = refs.filter(ref => 
    (ref.title || '').toLowerCase().includes(lower) ||
    (ref.authors || '').toLowerCase().includes(lower) ||
    (ref.year || '').toString().toLowerCase().includes(lower)
  );
  renderRefs(filtered);
}

// Select reference
function selectRef(ref) {
  selectedRef = ref;
  document.querySelectorAll('.ref-item').forEach(li => {
    li.classList.toggle('selected', li.dataset.id === ref.id);
  });
  
  const authorNames = ref.authors?.map(a => a.first ? `${a.first} ${a.last}` : a.last).join(', ') || 'مؤلف غير معروف';
  statusText.innerHTML = `المؤلف: ${ref.authors || 'غير معروف'}`;
  
  insertCitationBtn.disabled = false;
}

// Format citation
function formatCitation(ref, style = 'APA') {
  const authors = ref.authors || [];
  const firstAuthor = authors[0]?.last || 'مؤلف غير محدد';
  const year = ref.year || 'بدون سنة';
  const title = ref.title || 'بدون عنوان';
  const journal = ref.journal || '';
  
  let citation = '';
  
  switch (style) {
    case 'APA':
      const authorList = authors.map(a => `${a.last || ''}, ${a.first?.charAt(0) || ''}.`).join(', ');
      citation = `${authorList} (${year}). ${title}. ${journal || ''}.`;
      break;
    case 'MLA':
      citation = `${authors[0]?.last || 'مؤلف غير محدد'}, ${authors[0]?.first || ''}. "${title}". ${journal}, ${year}.`;
      break;
    case 'Chicago':
      citation = `${authors[0]?.last || 'مؤلف غير محدد'}, ${authors[0]?.first || ''}. "${title}". ${journal}, ${year}.`;
      break;
    case 'IEEE':
      citation = `[${authors[0]?.last || 'مؤلف غير محدد'}, ${year}] ${title}. ${journal}.`;
      break;
    case 'Vancouver':
      citation = `${authors[0]?.last || 'مؤلف غير محدد'}, ${authors[0]?.first || ''}. ${title}. ${journal}. ${year};${vol ? ` ${vol}` : ''}${pages ? `:${pages}` : ''}.`;
      break;
    default:
      citation = `${authors[0]?.last || 'مؤلف غير محدد'}, ${year}. ${title}. ${journal}.`;
  }
  
  return citation;
}

// Insert citation into Word
async function insertCitationAtCursor(citationText) {
  try {
    await Word.run(async (context) => {
      context.document.body.insertText(citationText, Word.InsertLocation.end);
      await context.sync();
    });
    showToast('تم إدراج الاقتباس');
  } catch (err) {
    console.error('Insert citation error:', err);
    showToast('فشل إدراج الاقتباس');
  }
}

// Export to Word (.docx)
async function exportToWord() {
  if (!refs || refs.length === 0) {
    showToast('لا توجد مراجع للتصدير');
    return;
  }

  const style = document.getElementById('styleSelector')?.value || 'APA';
  
  const btn = document.getElementById('exportDocxBtn');
  const originalText = btn.innerHTML;
  btn.innerHTML = '<span class="loading"></span> تصدير...';
  btn.disabled = true;

  try {
    const { Document, Packer, Paragraph, TextRun, HeadingLevel, AlignmentType } = docx;
    
    const doc = new Document({
      sections: [{
        properties: {},
        children: [
          // Title
          new Paragraph({
            children: [new TextRun({ text: 'قائمة المراجع', bold: true, size: 32, color: '1F3864' })],
            alignment: AlignmentType.CENTER,
            spacing: { after: 200 }
          }),
          
          // Style info
          new Paragraph({
            children: [new TextRun({ text: `النمط: ${style}`, italics: true, size: 20, color: '666666' })],
            spacing: { after: 300 }
          }),
          
          // References
          ...refs.flatMap((ref, index) => {
            const formatted = formatCitation(ref, style, index + 1);
            return [
              new Paragraph({
                children: [
                  new TextRun({ text: `${index + 1}. `, bold: true, size: 22 }),
                  new TextRun({ text: formatted.bib, size: 22 })
                ],
                spacing: { after: 150, line: 276 }
              })
            ];
          })
        ]
      }]
    });

    const blob = await Packer.toBlob(doc);
    saveAs(blob, `مراجع_مرجع_برو_${new Date().toISOString().split('T')[0]}.docx`);
    showToast('تم تصدير 문서 بنجاح');
    
  } catch (err) {
    console.error('Export error:', err);
    showToast('فشل التصدير: ' + err.message);
  } finally {
    const btn = document.getElementById('exportDocxBtn');
    if (btn) {
      btn.innerHTML = originalText;
      btn.disabled = false;
    }
  }
}

// Toggle loading state
function setLoading(loading) {
  const btn = document.getElementById('exportDocxBtn');
  if (btn) {
    btn.disabled = loading;
    if (loading) {
      btn.innerHTML = '<span class="loading"></span> جاري التحميل...';
    } else {
      btn.innerHTML = originalText || 'Export Word';
    }
  }
}

// Show toast notification
function showToast(message) {
  const toast = document.createElement('div');
  toast.className = 'toast';
  toast.textContent = message;
  document.body.appendChild(toast);
  
  setTimeout(() => {
    toast.classList.add('show');
  }, 100);
  
  setTimeout(() => {
    toast.classList.remove('show');
    setTimeout(() => toast.remove(), 300);
  }, 3000);
}

// Utility: Escape HTML
function escapeHtml(text) {
  if (!text) return '';
  const div = document.createElement('div');
  div.textContent = text;
  return div.innerHTML;
}
