import { useEffect, useState } from 'react';
import JSZip from 'jszip';
import { Check, Copy, Download, FileCode2, FolderArchive } from 'lucide-react';
import { api } from '../lib/api';
import { formatBytes } from '../lib/format';
import { JavaProjectFileMeta } from '../shared/types';

interface JavaSourceViewProps {
  onNotify: (type: 'success' | 'error', text: string) => void;
}

export function JavaSourceView({ onNotify }: JavaSourceViewProps) {
  const [files, setFiles] = useState<JavaProjectFileMeta[]>([]);
  const [selectedCategory, setSelectedCategory] = useState<string>('ALL');
  const [selectedPath, setSelectedPath] = useState<string>('');
  const [content, setContent] = useState<string>('');
  const [loadingList, setLoadingList] = useState(true);
  const [loadingFile, setLoadingFile] = useState(false);
  const [copied, setCopied] = useState(false);
  const [downloadingZip, setDownloadingZip] = useState(false);

  useEffect(() => {
    setLoadingList(true);
    api
      .getJavaFiles()
      .then((res) => {
        setFiles(res.files);
        const preferred =
          res.files.find((f) => f.path.endsWith('LoanPredictionService.java')) ||
          res.files.find((f) => f.path.endsWith('README.md')) ||
          res.files[0];
        if (preferred) setSelectedPath(preferred.path);
      })
      .catch((err) => {
        onNotify('error', err instanceof Error ? err.message : 'Unable to load project files.');
      })
      .finally(() => setLoadingList(false));
  }, [onNotify]);

  useEffect(() => {
    if (!selectedPath) return;
    setLoadingFile(true);
    api
      .getJavaFileContent(selectedPath)
      .then((res) => setContent(res.content))
      .catch(() => setContent('Unable to read selected file.'))
      .finally(() => setLoadingFile(false));
  }, [selectedPath]);

  const categories = ['ALL', ...Array.from(new Set(files.map((f) => f.category)))];
  const visibleFiles =
    selectedCategory === 'ALL'
      ? files
      : files.filter((f) => f.category === selectedCategory);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(content);
      setCopied(true);
      onNotify('success', 'Copied file contents to clipboard.');
      setTimeout(() => setCopied(false), 1800);
    } catch {
      onNotify('error', 'Clipboard copy not available.');
    }
  };

  const handleDownloadZip = async () => {
    setDownloadingZip(true);
    try {
      const bundle = await api.getJavaBundle();
      const zip = new JSZip();
      for (const file of bundle.files) {
        zip.file(`ai-loan-approval-java-springboot/${file.path}`, file.content);
      }
      const blob = await zip.generateAsync({ type: 'blob' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'ai-loan-approval-java-springboot.zip';
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      onNotify('success', 'Downloaded complete Java Spring Boot & MySQL project ZIP.');
    } catch {
      onNotify('error', 'Failed to bundle ZIP archive.');
    } finally {
      setDownloadingZip(false);
    }
  };

  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-10 lg:py-12">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-8">
        <div>
          <p className="text-xs font-semibold text-brand-blue mb-2">
            Academic Project Deliverable
          </p>
          <h1 className="font-display text-2xl sm:text-4xl font-bold tracking-tight text-navy-900">
            Java Spring Boot &amp; MySQL Source Code
          </h1>
          <p className="mt-2 text-sm text-slate-600 max-w-2xl">
            Browse every entity, JDBC repository, explainable prediction service, Spring Security
            filter, MySQL schema script, and Bootstrap 5 static template. Download the complete ZIP
            to open directly in IntelliJ IDEA or VS Code.
          </p>
        </div>

        <button
          type="button"
          onClick={handleDownloadZip}
          disabled={downloadingZip || files.length === 0}
          className="inline-flex items-center gap-2 px-5 py-3 rounded-lg bg-brand-blue hover:bg-brand-blue-hover disabled:opacity-60 text-xs font-semibold text-white whitespace-nowrap shrink-0 cursor-pointer"
        >
          <FolderArchive className="h-4 w-4" />
          {downloadingZip ? 'Bundling ZIP...' : 'Download Complete ZIP'}
        </button>
      </div>

      {/* Category Filter Tabs */}
      <div className="mb-5 flex flex-wrap items-center gap-1.5 rounded-lg bg-slate-100 p-1.5">
        {categories.map((cat) => (
          <button
            key={cat}
            type="button"
            onClick={() => setSelectedCategory(cat)}
            className={`px-3 py-1.5 rounded-md text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              selectedCategory === cat
                ? 'bg-white text-navy-900 shadow-sm'
                : 'text-slate-600 hover:text-navy-900'
            }`}
          >
            {cat === 'ALL' ? `All Files (${files.length})` : cat}
          </button>
        ))}
      </div>

      {/* Explorer Split */}
      <div className="grid grid-cols-1 lg:grid-cols-12 rounded-xl border border-slate-200 bg-white overflow-hidden min-h-[580px]">
        {/* File List Sidebar */}
        <aside className="lg:col-span-4 border-b lg:border-b-0 lg:border-r border-slate-200 bg-slate-50/70 max-h-[320px] lg:max-h-[700px] overflow-y-auto">
          {loadingList ? (
            <div className="p-4 space-y-2">
              {[1, 2, 3, 4, 5].map((n) => (
                <div key={n} className="h-10 rounded bg-slate-200/70 animate-pulse" />
              ))}
            </div>
          ) : (
            <ul className="divide-y divide-slate-200/70">
              {visibleFiles.map((file) => {
                const isSelected = file.path === selectedPath;
                return (
                  <li key={file.path}>
                    <button
                      type="button"
                      onClick={() => setSelectedPath(file.path)}
                      className={`w-full text-left px-4 py-3 transition-colors cursor-pointer ${
                        isSelected
                          ? 'bg-ice-50 text-navy-900'
                          : 'hover:bg-white text-slate-700'
                      }`}
                    >
                      <div className="flex items-center gap-2">
                        <FileCode2
                          className={`h-4 w-4 shrink-0 ${
                            isSelected ? 'text-brand-blue' : 'text-slate-400'
                          }`}
                        />
                        <span className={`text-xs truncate ${isSelected ? 'font-bold' : 'font-medium'}`}>
                          {file.name}
                        </span>
                      </div>
                      <p className="mt-0.5 pl-6 text-[11px] text-slate-500 truncate">
                        {file.category} · {formatBytes(file.sizeBytes)}
                      </p>
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </aside>

        {/* Code Viewer */}
        <section className="lg:col-span-8 flex flex-col bg-navy-950 text-slate-100">
          <div className="flex items-center justify-between gap-4 border-b border-white/10 px-5 py-3 bg-navy-900">
            <p className="font-mono text-xs text-ice-100 truncate">
              {selectedPath || 'Select a file'}
            </p>
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={handleCopy}
                disabled={!content}
                className="inline-flex items-center gap-1.5 rounded-md border border-white/15 bg-white/10 hover:bg-white/15 px-3 py-1.5 text-xs font-medium text-white cursor-pointer"
              >
                {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                {copied ? 'Copied' : 'Copy'}
              </button>
              <button
                type="button"
                onClick={() => {
                  const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
                  const url = URL.createObjectURL(blob);
                  const a = document.createElement('a');
                  a.href = url;
                  a.download = selectedPath.split('/').pop() || 'source.txt';
                  document.body.appendChild(a);
                  a.click();
                  a.remove();
                  URL.revokeObjectURL(url);
                }}
                disabled={!content}
                className="inline-flex items-center gap-1.5 rounded-md border border-white/15 bg-white/10 hover:bg-white/15 px-3 py-1.5 text-xs font-medium text-white cursor-pointer"
              >
                <Download className="h-3.5 w-3.5" />
                Save
              </button>
            </div>
          </div>

          <div className="flex-1 overflow-auto p-5 max-h-[640px]">
            {loadingFile ? (
              <p className="font-mono text-xs text-slate-400">Loading source file...</p>
            ) : (
              <pre className="font-mono text-xs leading-relaxed text-slate-200 whitespace-pre">
                <code>{content}</code>
              </pre>
            )}
          </div>
        </section>
      </div>
    </div>
  );
}
