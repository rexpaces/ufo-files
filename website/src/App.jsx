import { useState, useEffect } from 'react';
import ReactMarkdown from 'react-markdown';
import './App.css';

export default function App() {
  const [documents, setDocuments] = useState([]);
  const [sortOrder, setSortOrder] = useState('asc');
  const [darkMode, setDarkMode] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function loadData() {
      try {
        const response = await fetch('/pdfs.json');
        const data = await response.json();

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
      } catch (err) {
        console.error('Error loading data:', err);
      } finally {
        setLoading(false);
      }
    }

    loadData();
  }, []);

  const sortedDocs = [...documents].sort((a, b) => {
    const dateA = a.date ? new Date(a.date) : new Date('9999-12-31');
    const dateB = b.date ? new Date(b.date) : new Date('9999-12-31');

    if (sortOrder === 'asc') {
      return dateA - dateB;
    } else {
      return dateB - dateA;
    }
  });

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
          title={darkMode ? 'Light Mode' : 'Dark Mode'}
        >
          {darkMode ? '☀️' : '🌙'}
        </button>
      </header>

      <div className="controls">
        <button
          className={`sort-btn ${sortOrder === 'asc' ? 'active' : ''}`}
          onClick={() => setSortOrder('asc')}
        >
          Oldest First
        </button>
        <button
          className={`sort-btn ${sortOrder === 'desc' ? 'active' : ''}`}
          onClick={() => setSortOrder('desc')}
        >
          Newest First
        </button>
      </div>

      <main className="content">
        {loading ? (
          <p className="loading">Loading documents...</p>
        ) : documents.length === 0 ? (
          <p className="empty">No documents found. Make sure pdfs.json is in the public folder.</p>
        ) : (
          <div className="documents">
            {sortedDocs.map((doc, idx) => (
              <article key={idx} className="document-card">
                {doc.date && <div className="date-header">{doc.date}</div>}
                <ReactMarkdown>{doc.content}</ReactMarkdown>
                <div className="document-meta">
                  <span className="filename">{doc.filepath}</span>
                </div>
              </article>
            ))}
          </div>
        )}
      </main>

      <footer className="footer"></footer>
    </div>
  );
}
