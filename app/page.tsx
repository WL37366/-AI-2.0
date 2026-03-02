'use client';

import { useState } from 'react';
import { usePhotoManager } from '@/hooks/use-photo-manager';
import { UploadZone } from '@/components/upload-zone';
import { PhotoGrid } from '@/components/photo-grid';
import { PhotoDetail } from '@/components/photo-detail';
import { Photo, AnalysisStatus } from '@/lib/types';
import { Filter, Trash2, CheckCircle, AlertOctagon, LayoutGrid, List, RefreshCw, Sun } from 'lucide-react';
import { cn } from '@/lib/utils';
import { motion } from 'motion/react';

export default function Dashboard() {
  const { photos, addPhotos, updatePhotoStatus, batchAction, isProcessing } = usePhotoManager();
  const [currentFilter, setCurrentFilter] = useState<AnalysisStatus | 'all' | 'exposure_issue'>('all');
  const [selectedPhoto, setSelectedPhoto] = useState<Photo | null>(null);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);

  const stats = {
    total: photos.length,
    available: photos.filter(p => p.status === 'available').length,
    suspected: photos.filter(p => p.status === 'suspected').length,
    waste: photos.filter(p => p.status === 'waste').length,
    pending: photos.filter(p => p.status === 'pending' || p.status === 'analyzing').length,
    exposure_issue: photos.filter(p => p.result?.exposure === 'over' || p.result?.exposure === 'under').length,
  };

  const handleToggleSelect = (id: string) => {
    setSelectedIds(prev => 
      prev.includes(id) ? prev.filter(i => i !== id) : [...prev, id]
    );
  };

  const handleBatchAction = (action: 'delete' | 'move_to_waste' | 'recover') => {
    batchAction(selectedIds, action);
    setSelectedIds([]);
  };

  // Custom filter logic for exposure issues
  const filteredPhotos = currentFilter === 'exposure_issue'
    ? photos.filter(p => p.result?.exposure === 'over' || p.result?.exposure === 'under')
    : photos; // PhotoGrid handles the standard filters

  return (
    <div className="min-h-screen bg-zinc-950 text-zinc-100 font-sans selection:bg-emerald-500/30">
      {/* Header */}
      <header className="sticky top-0 z-40 bg-zinc-950/80 backdrop-blur-md border-b border-zinc-800">
        <div className="max-w-7xl mx-auto px-4 h-16 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-emerald-500 to-teal-600 flex items-center justify-center shadow-lg shadow-emerald-900/20">
              <Filter className="w-5 h-5 text-white" />
            </div>
            <h1 className="text-xl font-bold tracking-tight text-white">
              PhotoCull <span className="text-emerald-500 font-light">AI</span>
            </h1>
          </div>
          
          <div className="flex items-center gap-4">
             <div className="hidden md:flex items-center gap-6 text-xs font-medium text-zinc-500">
               <div className="flex items-center gap-2">
                 <div className="w-2 h-2 rounded-full bg-emerald-500" />
                 <span>可用: <span className="text-zinc-300">{stats.available}</span></span>
               </div>
               <div className="flex items-center gap-2">
                 <div className="w-2 h-2 rounded-full bg-amber-500" />
                 <span>疑似: <span className="text-zinc-300">{stats.suspected}</span></span>
               </div>
               <div className="flex items-center gap-2">
                 <div className="w-2 h-2 rounded-full bg-red-500" />
                 <span>废片: <span className="text-zinc-300">{stats.waste}</span></span>
               </div>
             </div>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 py-8 space-y-8">
        {/* Upload Section */}
        <section>
          <UploadZone onUpload={addPhotos} isProcessing={isProcessing} />
        </section>

        {/* Controls Bar */}
        <section className="sticky top-20 z-30 bg-zinc-900/90 backdrop-blur border border-zinc-800 rounded-xl p-2 flex flex-col md:flex-row gap-4 items-center justify-between shadow-xl">
          {/* Filters */}
          <div className="flex items-center gap-1 p-1 bg-zinc-950 rounded-lg border border-zinc-800/50 overflow-x-auto max-w-full">
            {[
              { id: 'all', label: '全部', count: stats.total },
              { id: 'available', label: '可用片', count: stats.available },
              { id: 'suspected', label: '疑似废片', count: stats.suspected },
              { id: 'waste', label: '废片', count: stats.waste },
              { id: 'exposure_issue', label: '曝光问题', count: stats.exposure_issue, icon: <Sun className="w-3 h-3" /> },
            ].map((filter) => (
              <button
                key={filter.id}
                onClick={() => setCurrentFilter(filter.id as any)}
                className={cn(
                  "px-4 py-1.5 rounded-md text-sm font-medium transition-all whitespace-nowrap flex items-center gap-2",
                  currentFilter === filter.id 
                    ? "bg-zinc-800 text-white shadow-sm" 
                    : "text-zinc-500 hover:text-zinc-300"
                )}
              >
                {filter.icon}
                {filter.label}
                <span className="ml-1 text-xs opacity-50">
                  {filter.count}
                </span>
              </button>
            ))}
          </div>

          {/* Batch Actions */}
          {selectedIds.length > 0 && (
            <motion.div 
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              className="flex items-center gap-2"
            >
              <span className="text-xs text-zinc-500 mr-2">已选 {selectedIds.length} 张</span>
              
              <button 
                onClick={() => handleBatchAction('recover')}
                className="p-2 rounded-lg bg-emerald-500/10 text-emerald-500 hover:bg-emerald-500/20 border border-emerald-500/20 transition-colors"
                title="标记为可用"
              >
                <CheckCircle className="w-4 h-4" />
              </button>
              
              <button 
                onClick={() => handleBatchAction('move_to_waste')}
                className="p-2 rounded-lg bg-red-500/10 text-red-500 hover:bg-red-500/20 border border-red-500/20 transition-colors"
                title="移入废片库"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </motion.div>
          )}
        </section>

        {/* Grid */}
        <section className="min-h-[500px]">
          <PhotoGrid 
            photos={currentFilter === 'exposure_issue' ? filteredPhotos : photos} 
            filter={currentFilter === 'exposure_issue' ? 'all' : currentFilter as AnalysisStatus | 'all'} 
            onSelect={setSelectedPhoto}
            selectedIds={selectedIds}
            onToggleSelect={handleToggleSelect}
          />
        </section>
      </main>

      {/* Detail Modal */}
      <PhotoDetail 
        photo={selectedPhoto} 
        onClose={() => setSelectedPhoto(null)} 
        onUpdateStatus={updatePhotoStatus}
        onDelete={(id) => {
          batchAction([id], 'delete');
          setSelectedPhoto(null);
        }}
      />
    </div>
  );
}
