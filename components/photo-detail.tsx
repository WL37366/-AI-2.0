'use client';

import { useState, useRef, useEffect } from 'react';
import { Photo, AnalysisStatus } from '@/lib/types';
import { motion, AnimatePresence } from 'motion/react';
import { X, Check, AlertTriangle, Trash2, Info, Sparkles, Lightbulb, Palette, Crop, Zap, Bot, Download, Wand2 } from 'lucide-react';
import { cn } from '@/lib/utils';
import Image from 'next/image';

interface PhotoDetailProps {
  photo: Photo | null;
  onClose: () => void;
  onUpdateStatus: (id: string, status: AnalysisStatus) => void;
  onDelete: (id: string) => void;
}

export function PhotoDetail({ photo, onClose, onUpdateStatus, onDelete }: PhotoDetailProps) {
  const [activeFilter, setActiveFilter] = useState<'none' | 'grayscale' | 'sepia' | 'contrast' | 'brightness'>('none');
  const imageRef = useRef<HTMLImageElement>(null);

  if (!photo) return null;

  const statusText = {
    available: '可用片',
    suspected: '疑似废片',
    waste: '废片',
    pending: '等待中',
    analyzing: '分析中',
    ai_generated: 'AI 生成',
    duplicate: '重复图片',
  }[photo.status];

  const handleDownload = () => {
    const link = document.createElement('a');
    link.href = photo.previewUrl;
    link.download = photo.file.name;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const filterStyles = {
    none: {},
    grayscale: { filter: 'grayscale(100%)' },
    sepia: { filter: 'sepia(100%)' },
    contrast: { filter: 'contrast(150%)' },
    brightness: { filter: 'brightness(120%)' },
  };

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4"
        onClick={onClose}
      >
        <motion.div
          initial={{ scale: 0.95, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          exit={{ scale: 0.95, opacity: 0 }}
          className="relative w-full max-w-6xl h-[90vh] bg-zinc-900 rounded-2xl overflow-hidden shadow-2xl flex flex-col md:flex-row border border-zinc-800"
          onClick={(e) => e.stopPropagation()}
        >
          {/* Close Button */}
          <button 
            onClick={onClose}
            className="absolute top-4 right-4 z-10 p-2 rounded-full bg-black/50 text-white hover:bg-white/20 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>

          {/* Image Area */}
          <div className="flex-1 bg-black relative flex items-center justify-center overflow-hidden group">
            <div className="relative w-full h-full">
               <Image
                src={photo.previewUrl}
                alt="Detail"
                fill
                className="object-contain transition-all duration-300"
                style={filterStyles[activeFilter]}
                unoptimized
              />
            </div>
            
            {/* Image Controls Overlay */}
            <div className="absolute bottom-6 left-1/2 -translate-x-1/2 flex items-center gap-2 px-4 py-2 bg-black/60 backdrop-blur-md rounded-full border border-white/10 opacity-0 group-hover:opacity-100 transition-opacity duration-300">
               <button 
                onClick={handleDownload}
                className="p-2 rounded-full hover:bg-white/20 text-white transition-colors"
                title="下载原图"
              >
                <Download className="w-4 h-4" />
              </button>
              <div className="w-px h-4 bg-white/20 mx-1" />
              <button 
                onClick={() => setActiveFilter('none')}
                className={cn("px-3 py-1 rounded-full text-xs font-medium transition-colors", activeFilter === 'none' ? "bg-white text-black" : "text-white hover:bg-white/20")}
              >
                原图
              </button>
               <button 
                onClick={() => setActiveFilter('grayscale')}
                className={cn("px-3 py-1 rounded-full text-xs font-medium transition-colors", activeFilter === 'grayscale' ? "bg-white text-black" : "text-white hover:bg-white/20")}
              >
                黑白
              </button>
               <button 
                onClick={() => setActiveFilter('sepia')}
                className={cn("px-3 py-1 rounded-full text-xs font-medium transition-colors", activeFilter === 'sepia' ? "bg-white text-black" : "text-white hover:bg-white/20")}
              >
                复古
              </button>
            </div>
          </div>

          {/* Sidebar Info */}
          <div className="w-full md:w-96 bg-zinc-900 border-l border-zinc-800 flex flex-col">
            <div className="p-6 border-b border-zinc-800">
              <h2 className="text-xl font-semibold text-white mb-1 truncate" title={photo.file.name}>
                {photo.file.name}
              </h2>
              <div className="flex items-center gap-2 mt-2">
                <span className={cn(
                  "px-2 py-0.5 rounded text-xs font-bold uppercase tracking-wider",
                  photo.status === 'available' && "bg-emerald-500/20 text-emerald-400",
                  photo.status === 'suspected' && "bg-amber-500/20 text-amber-400",
                  photo.status === 'waste' && "bg-red-500/20 text-red-400",
                  photo.status === 'pending' && "bg-zinc-500/20 text-zinc-400",
                  photo.status === 'analyzing' && "bg-blue-500/20 text-blue-400",
                )}>
                  {statusText}
                </span>
                <span className="text-xs text-zinc-500">
                  {(photo.file.size / 1024 / 1024).toFixed(2)} MB
                </span>
              </div>
            </div>

            <div className="flex-1 overflow-y-auto p-6 space-y-8">
              {photo.result ? (
                <>
                  {/* Technical Analysis */}
                  <div className="space-y-4">
                    <h3 className="text-sm font-medium text-zinc-400 uppercase tracking-wider flex items-center gap-2">
                      <Info className="w-4 h-4" /> 技术分析
                    </h3>
                    
                    <MetricRow 
                      label="模糊度" 
                      value={photo.result.blurScore.toFixed(2)} 
                      status={photo.result.blurScore > 0.5 ? 'bad' : 'good'} 
                    />
                    <MetricRow 
                      label="曝光" 
                      value={photo.result.exposure === 'normal' ? '正常' : (photo.result.exposure === 'over' ? '过曝' : '欠曝')} 
                      status={photo.result.exposure === 'normal' ? 'good' : 'warning'} 
                    />
                    <MetricRow 
                      label="主体完整性" 
                      value={photo.result.subjectIntegrity === 'complete' ? '完整' : '不完整'} 
                      status={photo.result.subjectIntegrity === 'complete' ? 'good' : 'bad'} 
                    />
                    <MetricRow 
                      label="倾斜角度" 
                      value={`${photo.result.compositionTilt}°`} 
                      status={Math.abs(photo.result.compositionTilt) > 15 ? 'bad' : 'good'} 
                    />
                  </div>

                  {/* AI Reasoning */}
                  <div className="p-4 rounded-lg bg-zinc-800/50 border border-zinc-700/50">
                    <div className="flex items-start gap-2">
                      <Sparkles className="w-4 h-4 text-purple-400 mt-0.5" />
                      <div>
                        <p className="text-xs font-medium text-zinc-300 mb-1">AI 判定理由</p>
                        <p className="text-sm text-zinc-400 leading-relaxed">
                          {photo.result.reason || "无详细理由。"}
                        </p>
                      </div>
                    </div>
                  </div>

                  {/* Recommendations (Only for available photos or if present) */}
                  {photo.result.recommendations && (
                    <div className="space-y-4">
                      <h3 className="text-sm font-medium text-zinc-400 uppercase tracking-wider flex items-center gap-2">
                        <Lightbulb className="w-4 h-4 text-yellow-500" /> 改进建议
                      </h3>
                      <div className="space-y-3">
                        {photo.result.recommendations.crop && (
                          <RecommendationItem icon={<Crop className="w-4 h-4" />} title="裁剪" text={photo.result.recommendations.crop} />
                        )}
                        {photo.result.recommendations.color && (
                          <RecommendationItem icon={<Palette className="w-4 h-4" />} title="调色" text={photo.result.recommendations.color} />
                        )}
                        {photo.result.recommendations.lighting && (
                          <RecommendationItem icon={<Zap className="w-4 h-4" />} title="光线" text={photo.result.recommendations.lighting} />
                        )}
                      </div>
                    </div>
                  )}

                  {/* Aesthetic Analysis */}
                  {photo.result.aesthetic && (
                    <div className="space-y-4">
                      <h3 className="text-sm font-medium text-zinc-400 uppercase tracking-wider flex items-center gap-2">
                        <Palette className="w-4 h-4 text-pink-500" /> 美学分析
                      </h3>
                      <div className="grid grid-cols-2 gap-3">
                        <div className="p-3 bg-zinc-800/30 rounded-lg border border-zinc-800">
                          <p className="text-xs text-zinc-500 mb-1">风格</p>
                          <p className="text-sm text-zinc-200">{photo.result.aesthetic.style || '未识别'}</p>
                        </div>
                        <div className="p-3 bg-zinc-800/30 rounded-lg border border-zinc-800">
                          <p className="text-xs text-zinc-500 mb-1">评分</p>
                          <p className="text-sm font-mono text-emerald-400">{photo.result.aesthetic.score || '-'}/10</p>
                        </div>
                        <div className="col-span-2 p-3 bg-zinc-800/30 rounded-lg border border-zinc-800">
                          <p className="text-xs text-zinc-500 mb-1">主题</p>
                          <p className="text-sm text-zinc-200">{photo.result.aesthetic.theme || '未识别'}</p>
                        </div>
                      </div>
                    </div>
                  )}
                </>
              ) : (
                <div className="flex flex-col items-center justify-center h-40 text-zinc-500 text-sm">
                  {photo.status === 'analyzing' ? '正在分析...' : '等待分析'}
                </div>
              )}
            </div>

            {/* Actions */}
            <div className="p-6 border-t border-zinc-800 bg-zinc-900/50">
              <p className="text-xs text-zinc-500 mb-3 text-center">人工复核</p>
              <div className="grid grid-cols-5 gap-2">
                <ActionButton 
                  icon={<Check className="w-4 h-4" />} 
                  label="可用" 
                  active={photo.status === 'available'}
                  onClick={() => onUpdateStatus(photo.id, 'available')}
                  color="emerald"
                />
                <ActionButton 
                  icon={<AlertTriangle className="w-4 h-4" />} 
                  label="疑似" 
                  active={photo.status === 'suspected'}
                  onClick={() => onUpdateStatus(photo.id, 'suspected')}
                  color="amber"
                />
                <ActionButton 
                  icon={<Bot className="w-4 h-4" />} 
                  label="AI" 
                  active={photo.status === 'ai_generated'}
                  onClick={() => onUpdateStatus(photo.id, 'ai_generated')}
                  color="purple"
                />
                 <ActionButton 
                  icon={<div className="font-bold text-xs">2x</div>} 
                  label="重复" 
                  active={photo.status === 'duplicate'}
                  onClick={() => onUpdateStatus(photo.id, 'duplicate')}
                  color="blue"
                />
                <ActionButton 
                  icon={<Trash2 className="w-4 h-4" />} 
                  label="废片" 
                  active={photo.status === 'waste'}
                  onClick={() => onUpdateStatus(photo.id, 'waste')}
                  color="red"
                />
              </div>
            </div>
          </div>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
}

function MetricRow({ label, value, status }: { label: string, value: string, status: 'good' | 'bad' | 'warning' }) {
  return (
    <div className="flex justify-between items-center">
      <span className="text-sm text-zinc-500">{label}</span>
      <span className={cn(
        "text-sm font-mono font-medium",
        status === 'good' && "text-emerald-400",
        status === 'bad' && "text-red-400",
        status === 'warning' && "text-amber-400"
      )}>
        {value}
      </span>
    </div>
  );
}

function RecommendationItem({ icon, title, text }: { icon: React.ReactNode, title: string, text: string }) {
  return (
    <div className="flex gap-3 items-start p-3 bg-zinc-800/30 rounded-lg border border-zinc-800">
      <div className="mt-0.5 text-zinc-400">{icon}</div>
      <div>
        <p className="text-xs font-bold text-zinc-300 mb-0.5">{title}</p>
        <p className="text-xs text-zinc-400 leading-relaxed">{text}</p>
      </div>
    </div>
  );
}

function ActionButton({ icon, label, active, onClick, color }: any) {
  const colors = {
    emerald: "hover:bg-emerald-500/20 hover:text-emerald-400 hover:border-emerald-500/50",
    amber: "hover:bg-amber-500/20 hover:text-amber-400 hover:border-amber-500/50",
    red: "hover:bg-red-500/20 hover:text-red-400 hover:border-red-500/50",
    purple: "hover:bg-purple-500/20 hover:text-purple-400 hover:border-purple-500/50",
    blue: "hover:bg-blue-500/20 hover:text-blue-400 hover:border-blue-500/50",
  };
  
  const activeColors = {
    emerald: "bg-emerald-500 text-black border-emerald-500",
    amber: "bg-amber-500 text-black border-amber-500",
    red: "bg-red-500 text-white border-red-500",
    purple: "bg-purple-500 text-white border-purple-500",
    blue: "bg-blue-500 text-white border-blue-500",
  };

  return (
    <button
      onClick={onClick}
      className={cn(
        "flex flex-col items-center justify-center gap-1 p-2 rounded-lg border border-zinc-700 transition-all duration-200",
        active ? activeColors[color as keyof typeof activeColors] : "text-zinc-400 bg-zinc-800",
        !active && colors[color as keyof typeof colors]
      )}
    >
      {icon}
      <span className="text-[10px] font-medium uppercase tracking-wide">{label}</span>
    </button>
  );
}
