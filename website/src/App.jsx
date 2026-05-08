import { useState, useEffect } from 'react';
import ReactMarkdown from 'react-markdown';
import './App.css';

function FilterModal({ allKeywords, selectedKeywords, onSelectKeyword, onSelectAll, onDeselectAll, onClose }) {
  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-content" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h2>Filter by Keywords</h2>
          <button className="modal-close" onClick={onClose}>✕</button>
        </div>

        <div className="modal-body">
          <div className="modal-controls">
            <button className="modal-btn" onClick={onSelectAll}>Select All</button>
            <button className="modal-btn" onClick={onDeselectAll}>Deselect All</button>
          </div>

          <div className="keywords-grid">
            {allKeywords.map((keyword) => (
              <label key={keyword} className="keyword-checkbox">
                <input
                  type="checkbox"
                  checked={selectedKeywords.includes(keyword)}
                  onChange={() => onSelectKeyword(keyword)}
                />
                <span>{keyword}</span>
              </label>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

export default function App() {
  const [documents, setDocuments] = useState([]);
  const [darkMode, setDarkMode] = useState(true);
  const [loading, setLoading] = useState(true);
  const [allKeywords, setAllKeywords] = useState([]);
  const [selectedKeywords, setSelectedKeywords] = useState([]);
  const [showFilterModal, setShowFilterModal] = useState(false);

  useEffect(() => {
    async function loadData() {
      try {
        const [pdfResponse, keywordsResponse] = await Promise.all([
          fetch('/pdfs.json'),
          fetch('/keywords.json')
        ]);

        const data = await pdfResponse.json();
        const keywordsList = await keywordsResponse.json();

        // Load markdown content for each document
        const docsWithContent = await Promise.all(
          data.map(async (doc) => {
            try {
              const mdResponse = await fetch(`/${doc.summaryPath}`);
              const content = await mdResponse.text();
              return { ...doc, content };
            } catch {
              return { ...doc, content: `# ${doc.filepath}\n\n*Summary not found*` };
            }
          })
        );

        setDocuments(docsWithContent);
        setAllKeywords(keywordsList);
        setSelectedKeywords(keywordsList); // Start with all selected
      } catch (err) {
        console.error('Error loading data:', err);
      } finally {
        setLoading(false);
      }
    }

    loadData();
  }, []);

  // Filter documents based on selected keywords
  const filteredDocs = selectedKeywords.length === 0
    ? documents
    : documents.filter((doc) => {
        if (!doc.keywords || doc.keywords.length === 0) return false;
        return doc.keywords.some((kw) => selectedKeywords.includes(kw));
      });

  const sortedDocs = filteredDocs;

  const handleSelectKeyword = (keyword) => {
    setSelectedKeywords((prev) =>
      prev.includes(keyword)
        ? prev.filter((kw) => kw !== keyword)
        : [...prev, keyword]
    );
  };

  const handleSelectAll = () => {
    setSelectedKeywords([...allKeywords]);
  };

  const handleDeselectAll = () => {
    setSelectedKeywords([]);
  };

  useEffect(() => {
    if (darkMode) {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  }, [darkMode]);

  return (
    <div className="app">
      <header className="header">
        <h1 className="title">UFO FILES — WEBVINISERVICES</h1>
        <button
          className="dark-mode-btn"
          onClick={() => setDarkMode(!darkMode)}
          title={darkMode ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
        >
          {darkMode ? 'LIGHT' : 'DARK'}
        </button>
      </header>

      <main className="content">
        {loading ? (
          <p className="loading">Loading documents...</p>
        ) : documents.length === 0 ? (
          <p className="empty">No documents found. Make sure pdfs.json is in the public folder.</p>
        ) : (
          <div className="documents">
            {sortedDocs.length === 0 ? (
              <p className="empty">No documents match the selected keywords.</p>
            ) : (
              <>
                <p className="results-count">
                  Showing {sortedDocs.length} of {documents.length} document{documents.length !== 1 ? 's' : ''}
                </p>
                {sortedDocs.map((doc, idx) => (
                  <article key={idx} className="document-card">
                    {doc.keywords && doc.keywords.length > 0 && (
                      <div className="keywords-section">
                        {doc.keywords.map((keyword, k) => (
                          <span key={k} className="keyword-tag">{keyword}</span>
                        ))}
                      </div>
                    )}
                    <ReactMarkdown>{doc.content}</ReactMarkdown>
                    <div className="document-meta">
                      {doc.url ? (
                        <a href={doc.url} target="_blank" rel="noopener noreferrer" className="filename">
                          {doc.filepath}
                        </a>
                      ) : (
                        <span className="filename">{doc.filepath}</span>
                      )}
                    </div>
                  </article>
                ))}
              </>
            )}
          </div>
        )}
      </main>

      <footer className="footer"></footer>

      {/* Floating Action Button */}
      <button
        className="fab"
        onClick={() => setShowFilterModal(true)}
        title="Open filter"
      >
        ⚙
      </button>

      {/* Filter Modal */}
      {showFilterModal && (
        <FilterModal
          allKeywords={allKeywords}
          selectedKeywords={selectedKeywords}
          onSelectKeyword={handleSelectKeyword}
          onSelectAll={handleSelectAll}
          onDeselectAll={handleDeselectAll}
          onClose={() => setShowFilterModal(false)}
        />
      )}
    </div>
  );
}
