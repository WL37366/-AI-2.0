'use client';

import { Photo, AnalysisStatus } from '@/lib/types';
import { motion } from 'motion/react';
import { CheckCircle2, Copy } from 'lucide-react';
import { cn } from '@/lib/utils';
import Image from 'next/image';

interface PhotoGridProps {
  photos: Photo[];
  filter: AnalysisStatus | 'all';
  onSelect: (photo: Photo) => void;
  selectedIds: string[];
  onToggleSelect: (id: string) => void;
}

export function PhotoGrid({ photos, filter, onSelect, selectedIds, onToggleSelect }: PhotoGridProps) {
  const filteredPhotos = photos.filter(p => filter === 'all' || p.status === filter);

  if (filteredPhotos.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center h-64 text-zinc-500">
        <p>此分类下暂无照片。</p>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4 p-4">
      {filteredPhotos.map((photo) => (
        <PhotoCard 
          key={photo.id} 
          photo={photo} 
          isSelected={selectedIds.includes(photo.id)}
          onSelect={() => onToggleSelect(photo.id)}
          onClick={() => onSelect(photo)}
        />
      ))}
    </div>
  );
}

function PhotoCard({ photo, isSelected, onSelect, onClick }: { photo: Photo, isSelected: boolean, onSelect: () => void, onClick: () => void }) {
  const statusColor = {
    available: 'bg-emerald-500/20 border-emerald-500/50 text-emerald-400',
    suspected: 'bg-amber-500/20 border-amber-500/50 text-amber-400',
    waste: 'bg-red-500/20 border-red-500/50 text-red-400',
    pending: 'bg-zinc-500/20 border-zinc-500/50 text-zinc-400',
    analyzing: 'bg-blue-500/20 border-blue-500/50 text-blue-400',
    ai_generated: 'bg-purple-500/20 border-purple-500/50 text-purple-400',
    duplicate: 'bg-blue-500/20 border-blue-500/50 text-blue-400',
  }[photo.status];

  const statusText = {
    available: '可用片',
    suspected: '疑似废片',
    waste: '废片',
    pending: '等待中',
    analyzing: '分析中',
    ai_generated: 'AI 生成',
    duplicate: '重复图片',
  }[photo.status];

  return (
    <motion.div
      layout
      initial={{ opacity: 0, scale: 0.9 }}
      animate={{ opacity: 1, scale: 1 }}
      className={cn(
        "group relative aspect-square rounded-xl overflow-hidden border transition-all cursor-pointer",
        isSelected ? "border-emerald-500 ring-2 ring-emerald-500/30" : "border-zinc-800 hover:border-zinc-600"
      )}
      onClick={() => onClick()}
    >
      <Image
        src={photo.previewUrl}
        alt="Preview"
        fill
        className="object-cover transition-transform duration-500 group-hover:scale-110"
        unoptimized
      />
      
      {/* Overlay Gradient */}
      <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />

      {/* Selection Checkbox */}
      <div 
        className="absolute top-2 left-2 z-10"
        onClick={(e) => {
          e.stopPropagation();
          onSelect();
        }}
      >
        <div className={cn(
          "w-6 h-6 rounded-full border-2 flex items-center justify-center transition-colors",
          isSelected ? "bg-emerald-500 border-emerald-500" : "bg-black/40 border-white/50 hover:border-white"
        )}>
          {isSelected && <CheckCircle2 className="w-4 h-4 text-black" />}
        </div>
      </div>

      {/* Status Badge */}
      <div className={cn(
        "absolute top-2 right-2 px-2 py-1 rounded-md text-[10px] font-bold uppercase tracking-wider backdrop-blur-md border",
        statusColor
      )}>
        {statusText}
      </div>

      {/* Duplicate Badge */}
      {photo.result?.isDuplicate && (
        <div className="absolute top-10 right-2 px-2 py-1 rounded-md text-[10px] font-bold uppercase tracking-wider backdrop-blur-md border bg-purple-500/20 border-purple-500/50 text-purple-400 flex items-center gap-1">
          <Copy className="w-3 h-3" />
          重复
        </div>
      )}

      {/* Info Overlay (Hover) */}
      <div className="absolute bottom-0 left-0 right-0 p-3 translate-y-full group-hover:translate-y-0 transition-transform duration-300">
        <div className="flex justify-between items-end">
          <div className="text-xs text-zinc-300">
            {photo.result?.reason ? (
              <p className="truncate max-w-[120px]">{photo.result.reason}</p>
            ) : (
              <p>{photo.file.name}</p>
            )}
          </div>
        </div>
      </div>
    </motion.div>
  );
}
