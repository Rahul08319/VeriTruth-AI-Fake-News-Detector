
import React from 'react';
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip } from 'recharts';

interface AnalysisDisplayProps {
  analysis: string;
  sources: Array<{ title: string; uri: string }>;
  keyClaims?: string[];
  logicalFallacies?: string[];
}

const AnalysisDisplay: React.FC<AnalysisDisplayProps> = ({ 
  analysis, 
  sources, 
  keyClaims: propKeyClaims, 
  logicalFallacies: propLogicalFallacies 
}) => {
  // Extract confidence score
  const confidenceMatch = analysis.match(/Confidence Score:\s*(\d+)%/i);
  const confidence = confidenceMatch ? parseInt(confidenceMatch[1], 10) : 0;

  // Extract Verdict
  const verdictMatch = analysis.match(/\*\*Verdict\*\*:\s*(\w+)/i);
  const verdict = verdictMatch ? verdictMatch[1].toUpperCase() : 'UNKNOWN';

  // Extract Bias Level
  const biasMatch = analysis.match(/Bias Level:\s*(LOW|MEDIUM|HIGH)/i);
  const biasLevel = biasMatch ? biasMatch[1].toUpperCase() : 'UNKNOWN';

  // Helper for internal parsing if props aren't provided
  const extractSection = (text: string, sectionName: string) => {
    const regex = new RegExp(`${sectionName}:\\s*([\\s\\S]*?)(?=\\n\\s*\\*\\*|\\n\\n|$)`, 'i');
    const match = text.match(regex);
    if (!match) return [];
    return match[1]
      .split('\n')
      .map(line => line.replace(/^[-*•]\s*/, '').trim())
      .filter(line => line.length > 3 && !line.toLowerCase().includes('none identified'));
  };

  const keyClaims = propKeyClaims && propKeyClaims.length > 0 ? propKeyClaims : extractSection(analysis, 'Key Claims');
  const logicalFallacies = propLogicalFallacies && propLogicalFallacies.length > 0 ? propLogicalFallacies : extractSection(analysis, 'Logical Fallacies');

  // Extract Justification (Analysis Summary)
  const extractJustification = (text: string) => {
    const summaryMatch = text.match(/Analysis Summary:\s*([\s\S]*?)(?=\n\n|\n\s*\*\*|$)/i);
    return summaryMatch ? summaryMatch[1].trim() : "Analysis summary details below.";
  };

  // Extract Verdict Rationale
  const extractRationale = (text: string) => {
    const rationaleMatch = text.match(/Verdict Rationale:\s*([\s\S]*?)(?=\n\s*\*\*|\n\n|$)/i);
    return rationaleMatch ? rationaleMatch[1].trim() : null;
  };

  const justification = extractJustification(analysis);
  const rationale = extractRationale(analysis);

  const chartData = [
    { name: 'Confidence', value: confidence },
    { name: 'Uncertainty', value: 100 - confidence },
  ];

  const getVerdictStyles = (v: string) => {
    switch (v) {
      case 'REAL':
        return { color: 'text-green-400', bg: 'bg-green-500/10', border: 'border-green-500/30', icon: 'fa-check-circle', accent: 'border-green-500/20' };
      case 'FAKE':
        return { color: 'text-red-400', bg: 'bg-red-500/10', border: 'border-red-500/30', icon: 'fa-times-circle', accent: 'border-red-500/20' };
      case 'SUSPICIOUS':
        return { color: 'text-yellow-400', bg: 'bg-yellow-500/10', border: 'border-yellow-500/30', icon: 'fa-exclamation-triangle', accent: 'border-yellow-500/20' };
      default:
        return { color: 'text-blue-400', bg: 'bg-blue-500/10', border: 'border-blue-500/30', icon: 'fa-question-circle', accent: 'border-blue-500/20' };
    }
  };

  const styles = getVerdictStyles(verdict);
  const COLORS = ['#60a5fa', '#334155'];

  const renderBiasMeter = () => {
    const levels = [
      { id: 'LOW', label: 'LOW', text: 'text-green-400', color: 'bg-green-400', desc: 'Neutral reporting, mostly facts.' },
      { id: 'MEDIUM', label: 'MEDIUM', text: 'text-yellow-400', color: 'bg-yellow-400', desc: 'Noticeable tilt or selective framing.' },
      { id: 'HIGH', label: 'HIGH', text: 'text-red-400', color: 'bg-red-400', desc: 'Strongly directional or emotional rhetoric.' }
    ];
    
    const activeIndex = levels.findIndex(l => l.id === biasLevel);
    const markerPosition = activeIndex === 0 ? '16.6%' : activeIndex === 1 ? '50%' : activeIndex === 2 ? '83.3%' : '0%';

    return (
      <div className="w-full flex flex-col items-center">
        <div className="relative w-full h-4 mb-6 mt-4">
          <div className="absolute inset-0 bg-slate-800 rounded-full overflow-hidden border border-slate-700/50">
            <div className="h-full w-full opacity-80" 
                 style={{ background: 'linear-gradient(to right, #22c55e, #eab308, #ef4444)' }}>
            </div>
          </div>
          
          <div className="absolute -top-6 left-0 w-full flex justify-between px-1">
            {levels.map((level, idx) => (
              <span key={level.id} className={`text-[10px] font-bold tracking-widest ${idx === activeIndex ? level.text : 'text-slate-500'} transition-colors duration-500`}>
                {level.label}
              </span>
            ))}
          </div>

          {activeIndex !== -1 && (
            <div 
              className="absolute top-1/2 -translate-y-1/2 -translate-x-1/2 transition-all duration-1000 ease-out z-10"
              style={{ left: markerPosition }}
            >
              <div className="w-6 h-6 bg-white rounded-full shadow-[0_0_15px_rgba(255,255,255,0.8)] border-2 border-slate-900 flex items-center justify-center">
                <div className={`w-2 h-2 rounded-full ${levels[activeIndex].color || 'bg-slate-900'}`}></div>
              </div>
              <div className="absolute top-full left-1/2 -translate-x-1/2 w-0 h-0 border-l-[6px] border-l-transparent border-r-[6px] border-r-transparent border-t-[8px] border-t-white mt-1"></div>
            </div>
          )}
        </div>

        <div className="text-center mt-2 group cursor-default">
          <span className={`text-2xl font-black tracking-tight uppercase ${activeIndex !== -1 ? levels[activeIndex].text : 'text-slate-600'}`}>
            {biasLevel !== 'UNKNOWN' ? biasLevel : 'NOT DETECTED'}
          </span>
          <p className="text-[10px] text-slate-500 uppercase tracking-[0.2em] font-bold mt-1">
            Bias Intensity Profile
          </p>
          <div className="mt-2 text-[10px] text-slate-400 font-medium max-w-[180px] leading-snug">
            {activeIndex !== -1 ? levels[activeIndex].desc : "Bias information unavailable."}
          </div>
        </div>
      </div>
    );
  };

  return (
    <div className="space-y-6 animate-fadeIn">
      {/* High Level Verdict Header */}
      <div className={`glass rounded-2xl p-6 border-l-4 ${styles.border} flex flex-col md:flex-row items-start md:items-center gap-6 shadow-xl`}>
        <div className={`w-16 h-16 rounded-full ${styles.bg} flex items-center justify-center shrink-0 shadow-inner`}>
          <i className={`fas ${styles.icon} text-3xl ${styles.color}`}></i>
        </div>
        <div>
          <h2 className={`text-3xl font-black ${styles.color} tracking-tighter mb-1`}>
            {verdict}
          </h2>
          <p className="text-slate-300 font-medium leading-relaxed max-w-3xl">
            {justification}
          </p>
        </div>
      </div>

      {/* Metrics Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <div className="glass rounded-2xl p-6 flex flex-col items-center justify-center">
          <h3 className="text-slate-400 text-xs font-bold mb-2 uppercase tracking-widest">AI Confidence</h3>
          <div className="w-full h-40">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={chartData}
                  cx="50%"
                  cy="50%"
                  innerRadius={50}
                  outerRadius={65}
                  paddingAngle={5}
                  dataKey="value"
                  startAngle={180}
                  endAngle={0}
                >
                  {chartData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          </div>
          <div className="text-3xl font-bold mt-[-35px] tracking-tight">{confidence}%</div>
        </div>

        <div className="glass rounded-2xl p-6 flex flex-col items-center justify-center">
          <h3 className="text-slate-400 text-xs font-bold mb-6 uppercase tracking-widest">Bias Meter</h3>
          {renderBiasMeter()}
        </div>

        <div className="md:col-span-2 lg:col-span-2 glass rounded-2xl p-6">
          <h3 className="text-slate-400 text-xs font-bold mb-4 uppercase tracking-widest">Verification Sources</h3>
          <div className="max-h-40 overflow-y-auto space-y-2 pr-2 custom-scrollbar">
            {sources.length > 0 ? (
              sources.map((source, idx) => (
                <a
                  key={idx}
                  href={source.uri}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center p-2 rounded-xl bg-slate-800/50 border border-slate-700 hover:border-blue-500/50 hover:bg-slate-800 transition-all group"
                >
                  <i className="fas fa-external-link-alt text-blue-400 mr-3 text-xs"></i>
                  <span className="text-sm text-slate-200 group-hover:text-white truncate font-medium">{source.title}</span>
                </a>
              ))
            ) : (
              <div className="text-slate-500 italic text-sm py-4 h-full flex items-center justify-center border-2 border-dashed border-slate-800 rounded-xl">
                No verified sources linked.
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Main Analysis Text (Detailed Methodology Breakdown) */}
      <div className="glass rounded-2xl p-8 prose prose-invert max-w-none shadow-xl relative overflow-hidden">
        <div className="flex items-center justify-between border-b border-slate-700 pb-4 mb-6">
          <h3 className="text-slate-400 text-xs font-bold uppercase tracking-widest">Detailed Methodology Breakdown</h3>
          <span className="text-[10px] text-slate-500 font-mono">ENGINE: GEMINI-3-PRO-PREVIEW</span>
        </div>
        <div className="whitespace-pre-wrap text-slate-300 leading-relaxed font-light">
          {analysis.split('\n').map((line, i) => {
            const cleanLine = line.trim();
            // Skip headers already processed elsewhere
            if (
              cleanLine.startsWith('**Verdict**') || 
              cleanLine.toLowerCase().startsWith('confidence score:') || 
              cleanLine.toLowerCase().startsWith('bias level:') ||
              cleanLine.toLowerCase().startsWith('analysis summary:') ||
              cleanLine.toLowerCase().startsWith('key claims:') ||
              cleanLine.toLowerCase().startsWith('logical fallacies:') ||
              cleanLine.toLowerCase().startsWith('verdict rationale:')
            ) {
              return null;
            }
            
            if (line.startsWith('#') || (line.includes('**') && line.endsWith(':'))) {
              return (
                <h4 key={i} className="text-lg font-bold text-blue-400 mt-8 mb-4 flex items-center">
                  <span className="w-1.5 h-6 bg-blue-500 rounded-full mr-3"></span>
                  {line.replace(/#/g, '').replace(/\*\*/g, '').trim()}
                </h4>
              );
            }
            
            if (line.trim().startsWith('-')) {
              return (
                <li key={i} className="ml-6 mb-3 text-slate-300 list-none flex items-start group">
                  <span className="text-blue-500/50 group-hover:text-blue-500 mr-3 mt-1.5 transition-colors">•</span>
                  <span className="flex-1">{line.replace(/^-/, '').trim()}</span>
                </li>
              );
            }
            
            if (!line.trim()) return null;
            
            return <p key={i} className="mb-4 text-slate-300/90 font-light leading-relaxed">{line}</p>;
          })}
        </div>
      </div>

      {/* Key Claims - POST-METHODOLOGY SECTION */}
      {keyClaims.length > 0 && (
        <div className="glass rounded-2xl p-8 shadow-xl animate-fadeInUp">
          <div className="flex items-center space-x-3 mb-6">
            <div className="w-10 h-10 bg-blue-500/20 rounded-xl flex items-center justify-center">
              <i className="fas fa-list-check text-blue-400 text-lg"></i>
            </div>
            <div>
              <h3 className="text-slate-100 text-sm font-bold uppercase tracking-widest">Extracted Key Claims</h3>
              <p className="text-xs text-slate-500">A bulleted summary of factual assertions found in the content</p>
            </div>
          </div>
          <ul className="space-y-4">
            {keyClaims.map((claim, idx) => (
              <li 
                key={idx} 
                className="bg-slate-900/40 border border-slate-800/50 p-5 rounded-xl text-slate-200 text-sm font-light leading-relaxed flex items-start group hover:border-blue-500/30 transition-all shadow-sm"
              >
                <span className="text-blue-500/60 group-hover:text-blue-400 mr-5 mt-1 transition-colors">
                  <i className="fas fa-circle-dot text-[12px]"></i>
                </span>
                <span className="flex-1">
                  {claim}
                </span>
              </li>
            ))}
          </ul>
        </div>
      )}

      {/* Logical Fallacies - POST-CLAIMS SECTION */}
      <div className="glass rounded-2xl p-8 shadow-xl animate-fadeInUp delay-100">
        <div className="flex items-center space-x-3 mb-6">
          <div className="w-10 h-10 bg-purple-500/20 rounded-xl flex items-center justify-center">
            <i className="fas fa-brain-circuit text-purple-400 text-lg"></i>
          </div>
          <div>
            <h3 className="text-slate-100 text-sm font-bold uppercase tracking-widest">Logical Fallacies Identified</h3>
            <p className="text-xs text-slate-500">Structural reasoning errors and manipulative rhetoric</p>
          </div>
        </div>
        {logicalFallacies.length > 0 ? (
          <ul className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {logicalFallacies.map((fallacy, idx) => (
              <li 
                key={idx} 
                className="bg-slate-900/40 border border-slate-800/50 p-4 rounded-xl text-slate-200 text-sm font-light leading-relaxed flex items-start group hover:border-purple-500/30 transition-all"
              >
                <span className="text-purple-500/60 group-hover:text-purple-400 mr-4 mt-1 transition-colors">
                  <i className="fas fa-triangle-exclamation text-[10px]"></i>
                </span>
                {fallacy}
              </li>
            ))}
          </ul>
        ) : (
          <div className="bg-slate-900/40 border border-slate-800/50 p-6 rounded-xl text-center">
            <p className="text-slate-500 text-sm font-light italic">None identified in the provided text.</p>
          </div>
        )}
      </div>

      {/* Verdict Rationale Section */}
      {rationale && (
        <div className={`glass rounded-2xl p-8 shadow-2xl border-t-2 ${styles.accent} animate-fadeInUp`}>
          <div className="flex items-center space-x-4 mb-6">
            <div className={`w-12 h-12 ${styles.bg} rounded-2xl flex items-center justify-center shadow-lg`}>
              <i className="fas fa-lightbulb text-blue-400 text-xl"></i>
            </div>
            <div>
              <h3 className="text-slate-100 text-base font-bold tracking-tight">Verdict Rationale</h3>
              <p className="text-xs text-slate-500 uppercase tracking-widest">Synthesized AI Reasoning</p>
            </div>
          </div>
          <div className="bg-slate-900/60 rounded-2xl p-6 border border-slate-800/50">
            <p className="text-slate-200 leading-relaxed font-light italic text-lg">
              "{rationale}"
            </p>
          </div>
          <div className="mt-6 flex items-center text-[10px] text-slate-500 uppercase tracking-[0.2em]">
            <span className="w-8 h-[1px] bg-slate-800 mr-3"></span>
            Analysis Conclusion
          </div>
        </div>
      )}
    </div>
  );
};

export default AnalysisDisplay;
