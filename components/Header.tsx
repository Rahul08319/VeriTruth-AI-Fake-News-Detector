
import React from 'react';
import { APP_NAME } from '../constants';

const Header: React.FC = () => {
  return (
    <header className="py-6 px-4 md:px-8 flex items-center justify-between border-b border-slate-800 sticky top-0 bg-slate-900/80 backdrop-blur-md z-50">
      <div className="flex items-center space-x-3">
        <div className="w-10 h-10 bg-gradient-to-br from-blue-500 to-purple-600 rounded-lg flex items-center justify-center shadow-lg shadow-blue-500/20">
          <i className="fas fa-shield-halved text-white text-xl"></i>
        </div>
        <h1 className="text-xl font-bold tracking-tight">
          <span className="gradient-text">{APP_NAME}</span>
        </h1>
      </div>
      <div className="hidden md:flex items-center space-x-6">
        <nav className="flex space-x-4 text-sm font-medium text-slate-400">
          <a href="#" className="hover:text-blue-400 transition-colors">Analyzer</a>
          <a href="#" className="hover:text-blue-400 transition-colors">Methodology</a>
          <a href="#" className="hover:text-blue-400 transition-colors">API</a>
        </nav>
        <button className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-sm font-semibold transition-all shadow-lg shadow-blue-900/20">
          Try Premium
        </button>
      </div>
    </header>
  );
};

export default Header;
