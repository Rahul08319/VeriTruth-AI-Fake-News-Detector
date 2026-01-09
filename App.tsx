
import React, { useState, useCallback } from 'react';
import Header from './components/Header';
import { analyzeNews } from './services/geminiService';
import { AnalysisStatus } from './types';
import AnalysisDisplay from './components/AnalysisDisplay';
import { jsPDF } from 'jspdf';

const App: React.FC = () => {
  const [content, setContent] = useState('');
  const [status, setStatus] = useState<AnalysisStatus>('idle');
  const [result, setResult] = useState<{ text: string; sources: any[]; keyClaims?: string[]; logicalFallacies?: string[] } | null>(null);
  const [error, setError] = useState<{ type: string; message: string } | null>(null);
  const [isCopied, setIsCopied] = useState(false);
  const [isExporting, setIsExporting] = useState(false);

  const getErrorMessage = (errorType: string) => {
    switch (errorType) {
      case 'API_KEY_MISSING':
        return {
          title: 'API Key Missing',
          message: 'The Gemini API key is not configured in the environment. Please contact the administrator.',
          hint: 'Ensure process.env.API_KEY is defined.',
          icon: 'fa-key',
          color: 'red'
        };
      case 'API_KEY_INVALID':
        return {
          title: 'Invalid API Key',
          message: 'The provided API key is unauthorized or has expired.',
          hint: 'Verify your Gemini API credentials in the dashboard.',
          icon: 'fa-lock',
          color: 'red'
        };
      case 'RATE_LIMIT_EXCEEDED':
        return {
          title: 'Rate Limit Exceeded',
          message: 'Too many requests. You have reached the maximum quota for this period.',
          hint: 'Wait a minute before attempting another analysis.',
          icon: 'fa-hourglass-half',
          color: 'amber'
        };
      case 'MODEL_OVERLOADED':
        return {
          title: 'Server Overloaded',
          message: 'The AI model is currently receiving an unusual amount of traffic.',
          hint: 'The system is temporary busy. Try again in a few seconds.',
          icon: 'fa-server',
          color: 'amber'
        };
      case 'NETWORK_ERROR':
        return {
          title: 'Network Connection Lost',
          message: 'Unable to communicate with the analysis engine. Please check your internet connection.',
          hint: 'Check your Wi-Fi or data connection and click Retry.',
          icon: 'fa-wifi',
          color: 'blue'
        };
      case 'SAFETY_BLOCK':
        return {
          title: 'Content Blocked',
          message: 'The analysis was terminated because the input triggered safety filters.',
          hint: 'We cannot analyze content that may contain sensitive or prohibited material.',
          icon: 'fa-hand',
          color: 'red'
        };
      case 'EMPTY_RESPONSE':
        return {
          title: 'Empty Analysis',
          message: 'The model failed to generate a meaningful response for this input.',
          hint: 'Try providing a more detailed article or a clearer claim.',
          icon: 'fa-ghost',
          color: 'slate'
        };
      default:
        return {
          title: 'Unexpected Error',
          message: 'An internal error occurred while processing your request.',
          hint: 'If the problem persists, try refreshing the page.',
          icon: 'fa-triangle-exclamation',
          color: 'slate'
        };
    }
  };

  const handleAnalyze = async () => {
    if (!content.trim()) return;
    
    setStatus('analyzing');
    setError(null);
    setResult(null);
    setIsCopied(false);

    try {
      const data = await analyzeNews(content);
      setResult(data);
      setStatus('completed');
    } catch (err: any) {
      console.error("Caught Error in App:", err.message);
      setError({ type: err.message, message: err.message });
      setStatus('error');
    }
  };

  const reset = () => {
    setContent('');
    setStatus('idle');
    setResult(null);
    setError(null);
    setIsCopied(false);
  };

  const getShareData = () => {
    if (!result) return null;

    const verdictMatch = result.text.match(/\*\*Verdict\*\*:\s*(\w+)/i);
    const confidenceMatch = result.text.match(/Confidence Score:\s*(\d+)%/i);
    const biasMatch = result.text.match(/Bias Level:\s*(LOW|MEDIUM|HIGH)/i);
    const rationaleMatch = result.text.match(/Verdict Rationale:\s*([\s\S]*?)(?=\n\s*\*\*|\n\n|$)/i);

    const verdict = verdictMatch ? verdictMatch[1] : 'Unknown';
    const confidence = confidenceMatch ? confidenceMatch[1] : 'Unknown';
    const bias = biasMatch ? biasMatch[1] : 'Unknown';
    const rationale = rationaleMatch ? rationaleMatch[1].trim() : 'No rationale provided.';

    const shareTitle = `VeriTruth AI Analysis: ${verdict}`;
    const shareText = `🔍 VeriTruth AI Fact-Check Report\n` +
      `------------------------------\n` +
      `VERDICT: ${verdict}\n` +
      `CONFIDENCE: ${confidence}%\n` +
      `BIAS INTENSITY: ${bias}\n\n` +
      `Stay informed. Verify before you share.\n` +
      `Analyzed via VeriTruth AI.`;
      
    return { verdict, confidence, bias, rationale, shareTitle, shareText };
  };

  const handleShare = async () => {
    const data = getShareData();
    if (!data) return;

    const fullShareText = `${data.shareText}\n\nRATIONALE: ${data.rationale}`;

    if (navigator.share) {
      try {
        await navigator.share({
          title: data.shareTitle,
          text: fullShareText,
          url: window.location.href,
        });
        return;
      } catch (err) {
        console.debug('Share failed or cancelled', err);
      }
    }

    try {
      await navigator.clipboard.writeText(fullShareText);
      setIsCopied(true);
      setTimeout(() => setIsCopied(false), 2000);
    } catch (err) {
      console.error('Failed to copy text: ', err);
    }
  };

  const handleExportPDF = () => {
    const data = getShareData();
    if (!result || !data) return;
    
    setIsExporting(true);
    
    try {
      const doc = new jsPDF();
      const pageWidth = doc.internal.pageSize.getWidth();
      const margin = 20;
      const contentWidth = pageWidth - 2 * margin;
      let cursorY = 25;

      doc.setFont("helvetica", "bold");
      doc.setFontSize(22);
      doc.setTextColor(30, 41, 59);
      doc.text("VeriTruth AI Analysis Report", margin, cursorY);
      
      cursorY += 10;
      doc.setDrawColor(203, 213, 225);
      doc.line(margin, cursorY, pageWidth - margin, cursorY);
      cursorY += 15;

      doc.setFontSize(16);
      doc.setTextColor(59, 130, 246);
      doc.text(`VERDICT: ${data.verdict}`, margin, cursorY);
      
      cursorY += 10;
      doc.setFont("helvetica", "normal");
      doc.setFontSize(12);
      doc.setTextColor(100, 116, 139);
      doc.text(`Confidence: ${data.confidence}% | Bias Intensity: ${data.bias}`, margin, cursorY);
      cursorY += 15;

      doc.setFont("helvetica", "bold");
      doc.setFontSize(14);
      doc.setTextColor(30, 41, 59);
      doc.text("Verdict Rationale", margin, cursorY);
      cursorY += 8;
      doc.setFont("helvetica", "normal");
      doc.setFontSize(11);
      doc.setTextColor(51, 65, 85);
      const rationaleLines = doc.splitTextToSize(data.rationale, contentWidth);
      doc.text(rationaleLines, margin, cursorY);
      cursorY += (rationaleLines.length * 6) + 15;

      const checkPageBreak = (neededHeight: number) => {
        if (cursorY + neededHeight > doc.internal.pageSize.getHeight() - 20) {
          doc.addPage();
          cursorY = 25;
          return true;
        }
        return false;
      };

      if (result.keyClaims && result.keyClaims.length > 0) {
        checkPageBreak(30);
        doc.setFont("helvetica", "bold");
        doc.setFontSize(14);
        doc.setTextColor(30, 41, 59);
        doc.text("Key Claims Analyzed", margin, cursorY);
        cursorY += 8;
        doc.setFont("helvetica", "normal");
        doc.setFontSize(10);
        result.keyClaims.forEach(claim => {
          const claimLines = doc.splitTextToSize(`• ${claim}`, contentWidth);
          checkPageBreak(claimLines.length * 6);
          doc.text(claimLines, margin, cursorY);
          cursorY += (claimLines.length * 6) + 2;
        });
        cursorY += 10;
      }

      if (result.logicalFallacies && result.logicalFallacies.length > 0) {
        checkPageBreak(30);
        doc.setFont("helvetica", "bold");
        doc.setFontSize(14);
        doc.setTextColor(30, 41, 59);
        doc.text("Logical Fallacies Identified", margin, cursorY);
        cursorY += 8;
        doc.setFont("helvetica", "normal");
        doc.setFontSize(10);
        result.logicalFallacies.forEach(fallacy => {
          const fallacyLines = doc.splitTextToSize(`• ${fallacy}`, contentWidth);
          checkPageBreak(fallacyLines.length * 6);
          doc.text(fallacyLines, margin, cursorY);
          cursorY += (fallacyLines.length * 6) + 2;
        });
        cursorY += 10;
      }

      if (result.sources && result.sources.length > 0) {
        checkPageBreak(40);
        doc.setFont("helvetica", "bold");
        doc.setFontSize(14);
        doc.setTextColor(30, 41, 59);
        doc.text("Verification Sources", margin, cursorY);
        cursorY += 8;
        doc.setFont("helvetica", "normal");
        doc.setFontSize(9);
        doc.setTextColor(37, 99, 235);
        result.sources.forEach(source => {
          const sourceText = `${source.title}: ${source.uri}`;
          const sourceLines = doc.splitTextToSize(sourceText, contentWidth);
          checkPageBreak(sourceLines.length * 5);
          doc.text(sourceLines, margin, cursorY);
          cursorY += (sourceLines.length * 5) + 2;
        });
      }

      const pageCount = (doc as any).internal.pages.length - 1;
      for (let i = 1; i <= pageCount; i++) {
        doc.setPage(i);
        doc.setFontSize(10);
        doc.setTextColor(148, 163, 184);
        doc.text(`Generated by VeriTruth AI - ${new Date().toLocaleDateString()}`, margin, doc.internal.pageSize.getHeight() - 10);
        doc.text(`Page ${i} of ${pageCount}`, pageWidth - margin - 20, doc.internal.pageSize.getHeight() - 10);
      }

      doc.save(`VeriTruth_Report_${data.verdict}_${new Date().getTime()}.pdf`);
    } catch (err) {
      console.error("PDF Export failed:", err);
    } finally {
      setIsExporting(false);
    }
  };

  const shareOnTwitter = () => {
    const data = getShareData();
    if (!data) return;
    const url = `https://twitter.com/intent/tweet?text=${encodeURIComponent(data.shareText)}&url=${encodeURIComponent(window.location.href)}`;
    window.open(url, '_blank');
  };

  const shareOnFacebook = () => {
    const url = `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(window.location.href)}`;
    window.open(url, '_blank');
  };

  const errorDetails = error ? getErrorMessage(error.type) : null;

  return (
    <div className="min-h-screen flex flex-col bg-slate-950 text-slate-50 selection:bg-blue-500/30">
      <Header />

      <main className="flex-grow container mx-auto px-4 py-12 max-w-5xl">
        <div className="text-center mb-12 animate-fadeInUp">
          <h2 className="text-4xl md:text-5xl font-extrabold mb-4 tracking-tight">
            The Truth Behind the <span className="gradient-text">Headlines</span>
          </h2>
          <p className="text-slate-400 text-lg max-w-2xl mx-auto font-light">
            Using next-generation deep learning and real-time grounding to separate fact from fiction.
          </p>
        </div>

        <section className="glass rounded-3xl p-1 md:p-8 mb-12 shadow-2xl relative overflow-hidden">
          {status === 'analyzing' && (
            <div className="absolute top-0 left-0 w-full h-1 overflow-hidden">
              <div className="scanner-line"></div>
            </div>
          )}
          
          <div className="p-4 md:p-0">
            <div className="mb-4 flex items-center justify-between">
              <label className="text-sm font-semibold text-slate-400 uppercase tracking-widest flex items-center">
                <i className="far fa-newspaper mr-2 text-blue-500"></i>
                Paste News Article or Claim
              </label>
              <div className="flex space-x-2">
                <button 
                  onClick={() => setContent('')}
                  className="text-xs text-slate-500 hover:text-slate-300 px-2 py-1 rounded transition-colors"
                >
                  Clear All
                </button>
              </div>
            </div>

            <textarea
              className="w-full h-64 bg-slate-900/50 border border-slate-700 rounded-2xl p-6 text-slate-200 focus:ring-2 focus:ring-blue-500/50 focus:border-blue-500 outline-none transition-all resize-none font-light leading-relaxed scroll-smooth"
              placeholder="E.g., 'Recent studies suggest that drinking three cups of coffee daily can reverse the aging process according to scientists at a major university...'"
              value={content}
              onChange={(e) => setContent(e.target.value)}
              disabled={status === 'analyzing'}
            />

            <div className="mt-6 flex flex-col md:flex-row items-center justify-between gap-4">
              <div className="text-xs text-slate-500 flex items-center">
                <i className="fas fa-info-circle mr-2 text-blue-400"></i>
                For best results, provide at least 2-3 sentences.
              </div>
              <button
                onClick={handleAnalyze}
                disabled={status === 'analyzing' || !content.trim()}
                className={`w-full md:w-auto px-10 py-4 rounded-xl font-bold transition-all flex items-center justify-center space-x-3 shadow-lg ${
                  status === 'analyzing' || !content.trim()
                    ? 'bg-slate-800 text-slate-500 cursor-not-allowed'
                    : 'bg-blue-600 hover:bg-blue-500 text-white shadow-blue-600/20 active:scale-95'
                }`}
              >
                {status === 'analyzing' ? (
                  <>
                    <i className="fas fa-spinner fa-spin"></i>
                    <span>Quantifying Veracity...</span>
                  </>
                ) : (
                  <>
                    <i className="fas fa-microscope text-lg"></i>
                    <span>Detect Misinformation</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </section>

        {status === 'analyzing' && (
          <div className="text-center py-12 animate-pulse">
            <div className="inline-block p-4 bg-blue-500/10 rounded-full mb-4">
              <i className="fas fa-satellite-dish text-4xl text-blue-500 animate-bounce"></i>
            </div>
            <h3 className="text-xl font-semibold mb-2">Cross-referencing Global Databases</h3>
            <p className="text-slate-400 font-light">Analyzing tone, logical structure, and source credibility...</p>
          </div>
        )}

        {status === 'error' && errorDetails && (
          <div className={`glass border-${errorDetails.color}-500/30 bg-${errorDetails.color}-500/5 rounded-2xl p-8 text-center animate-shake max-w-2xl mx-auto shadow-2xl`}>
            <div className={`w-16 h-16 bg-${errorDetails.color}-500/10 rounded-full flex items-center justify-center mx-auto mb-6`}>
              <i className={`fas ${errorDetails.icon} text-${errorDetails.color}-500 text-2xl`}></i>
            </div>
            <h3 className={`text-2xl font-bold mb-3 text-${errorDetails.color}-400`}>{errorDetails.title}</h3>
            <p className="text-slate-200 mb-4 font-light leading-relaxed">{errorDetails.message}</p>
            <div className="bg-slate-900/40 p-4 rounded-xl mb-8 border border-slate-800">
              <p className="text-xs text-slate-400 font-mono italic">Hint: {errorDetails.hint}</p>
            </div>
            <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
              <button 
                onClick={handleAnalyze}
                className={`w-full sm:w-auto px-8 py-3 bg-${errorDetails.color}-600 hover:bg-${errorDetails.color}-500 text-white rounded-xl font-bold transition-all shadow-lg shadow-${errorDetails.color}-900/20`}
              >
                Retry Analysis
              </button>
              <button 
                onClick={reset}
                className="w-full sm:w-auto px-8 py-3 bg-slate-800 hover:bg-slate-700 rounded-xl text-slate-300 font-semibold transition-colors"
              >
                Try Different Claim
              </button>
            </div>
            {error.type !== 'UNKNOWN_ERROR' && (
              <div className="mt-8 text-[10px] text-slate-600 uppercase tracking-widest font-mono">
                Diagnostic Code: {error.type}
              </div>
            )}
          </div>
        )}

        {status === 'completed' && result && (
          <div id="results" className="scroll-mt-24 space-y-8 animate-fadeInUp">
            <AnalysisDisplay 
              analysis={result.text} 
              sources={result.sources} 
              keyClaims={result.keyClaims}
              logicalFallacies={result.logicalFallacies}
            />
            
            <div className="flex flex-col lg:flex-row items-center justify-between gap-8 py-12 border-t border-slate-900 mt-12">
              <div className="text-center lg:text-left">
                <h4 className="text-xl font-bold text-slate-100 mb-2">Preserve & Spread the Truth</h4>
                <p className="text-sm text-slate-500 max-w-md">Download or share this verified report to empower others with factual clarity.</p>
              </div>
              
              <div className="flex flex-wrap items-center justify-center gap-4">
                <div className="flex space-x-2">
                  <button 
                    onClick={shareOnTwitter}
                    className="flex items-center space-x-3 px-5 py-4 rounded-2xl font-bold transition-all bg-[#1DA1F2]/10 text-[#1DA1F2] border border-[#1DA1F2]/20 hover:bg-[#1DA1F2] hover:text-white group"
                    title="Share on X (Twitter)"
                  >
                    <i className="fab fa-x-twitter text-xl group-hover:scale-110 transition-transform"></i>
                  </button>

                  <button 
                    onClick={shareOnFacebook}
                    className="flex items-center space-x-3 px-5 py-4 rounded-2xl font-bold transition-all bg-[#4267B2]/10 text-[#4267B2] border border-[#4267B2]/20 hover:bg-[#4267B2] hover:text-white group"
                    title="Share on Facebook"
                  >
                    <i className="fab fa-facebook-f text-xl group-hover:scale-110 transition-transform"></i>
                  </button>
                </div>

                <button 
                  onClick={handleExportPDF}
                  disabled={isExporting}
                  className="flex items-center space-x-3 px-6 py-4 rounded-2xl font-bold transition-all bg-slate-800 text-slate-200 border border-slate-700 hover:bg-slate-700 hover:text-white group"
                >
                  <i className={`fas ${isExporting ? 'fa-spinner fa-spin' : 'fa-file-pdf'} text-lg`}></i>
                  <span>{isExporting ? 'Processing...' : 'Export Report (PDF)'}</span>
                </button>

                <button 
                  onClick={handleShare}
                  className={`flex items-center space-x-3 px-8 py-4 rounded-2xl font-bold transition-all shadow-xl group min-w-[180px] justify-center ${
                    isCopied 
                    ? 'bg-emerald-600 text-white scale-105' 
                    : 'bg-blue-600 hover:bg-blue-500 text-white shadow-blue-600/20 hover:scale-105 active:scale-95'
                  }`}
                >
                  <i className={`fas ${isCopied ? 'fa-check-double animate-bounce' : 'fa-share-nodes'} text-lg`}></i>
                  <span>{isCopied ? 'Report Copied' : 'Share Full Report'}</span>
                </button>

                <button 
                  onClick={reset}
                  className="flex items-center space-x-3 px-6 py-4 rounded-2xl font-bold text-slate-400 hover:text-white transition-all hover:bg-slate-900 border border-slate-800 hover:border-slate-700"
                >
                  <i className="fas fa-rotate-left"></i>
                  <span>New Check</span>
                </button>
              </div>
            </div>
          </div>
        )}

        {status === 'idle' && (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mt-20 opacity-80">
            <div className="p-6 rounded-2xl border border-slate-800 bg-slate-900/30 group hover:border-blue-500/30 transition-colors">
              <div className="text-blue-500 text-2xl mb-4 group-hover:scale-110 transition-transform"><i className="fas fa-brain"></i></div>
              <h4 className="font-bold mb-2">Cognitive Bias Detection</h4>
              <p className="text-sm text-slate-400 font-light">Identifies logical fallacies and inflammatory rhetoric commonly used to manipulate perception.</p>
            </div>
            <div className="p-6 rounded-2xl border border-slate-800 bg-slate-900/30 group hover:border-purple-500/30 transition-colors">
              <div className="text-purple-500 text-2xl mb-4 group-hover:scale-110 transition-transform"><i className="fas fa-globe"></i></div>
              <h4 className="font-bold mb-2">Real-time Grounding</h4>
              <p className="text-sm text-slate-400 font-light">Cross-references claims against thousands of verified news sources via Gemini's search integration.</p>
            </div>
            <div className="p-6 rounded-2xl border border-slate-800 bg-slate-900/30 group hover:border-emerald-500/30 transition-colors">
              <div className="text-emerald-500 text-2xl mb-4 group-hover:scale-110 transition-transform"><i className="fas fa-chart-line"></i></div>
              <h4 className="font-bold mb-2">Probabilistic Confidence</h4>
              <p className="text-sm text-slate-400 font-light">Calculates a statistical likelihood of truth based on evidence convergence and source reliability.</p>
            </div>
          </div>
        )}
      </main>

      <footer className="py-12 border-t border-slate-900 bg-slate-950 mt-20">
        <div className="container mx-auto px-4 text-center">
          <div className="flex justify-center space-x-6 mb-8 text-slate-500">
            <a href="#" className="hover:text-blue-400 transition-colors"><i className="fab fa-x-twitter text-xl"></i></a>
            <a href="#" className="hover:text-blue-400 transition-colors"><i className="fab fa-github text-xl"></i></a>
            <a href="#" className="hover:text-blue-400 transition-colors"><i className="fab fa-linkedin text-xl"></i></a>
          </div>
          <p className="text-slate-600 text-sm">
            &copy; 2024 VeriTruth AI. Powered by Gemini 3 Pro. Advanced Misinformation Detection Engine.
          </p>
        </div>
      </footer>
    </div>
  );
};

export default App;
