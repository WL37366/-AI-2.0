'use client';

import { useState, useRef } from 'react';
import { Upload, FolderUp, Loader2 } from 'lucide-react';
import { cn } from '@/lib/utils';

interface UploadZoneProps {
  onUpload: (files: File[]) => void;
  isProcessing: boolean;
}

export function UploadZone({ onUpload, isProcessing }: UploadZoneProps) {
  const [isDragging, setIsDragging] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const folderInputRef = useRef<HTMLInputElement>(null);

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
  };

  const handleDrop = async (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    
    const items = Array.from(e.dataTransfer.items);
    const files: File[] = [];

    const traverseFileTree = async (item: any, path = '') => {
      if (item.isFile) {
        const file = await new Promise<File>((resolve) => item.file(resolve));
        files.push(file);
      } else if (item.isDirectory) {
        const dirReader = item.createReader();
        const entries = await new Promise<any[]>((resolve) => {
          dirReader.readEntries(resolve);
        });
        for (const entry of entries) {
          await traverseFileTree(entry, path + item.name + "/");
        }
      }
    };

    const promises = items.map(item => {
      const entry = item.webkitGetAsEntry?.();
      if (entry) {
        return traverseFileTree(entry);
      }
      // Fallback for browsers without webkitGetAsEntry
      const file = item.getAsFile();
      if (file) files.push(file);
      return Promise.resolve();
    });

    await Promise.all(promises);
    handleFiles(files);
  };

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      handleFiles(Array.from(e.target.files));
    }
  };

  const handleFiles = (files: File[]) => {
    const imageFiles = files.filter(file => file.type.startsWith('image/'));
    if (imageFiles.length > 0) {
      onUpload(imageFiles);
    }
  };

  return (
    <div
      className={cn(
        "relative group cursor-pointer overflow-hidden rounded-2xl border-2 border-dashed transition-all duration-300 ease-out",
        isDragging
          ? "border-emerald-500 bg-emerald-500/10 scale-[1.01]"
          : "border-zinc-700 bg-zinc-900/50 hover:border-zinc-500 hover:bg-zinc-800/50"
      )}
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
    >
      <input
        type="file"
        ref={fileInputRef}
        className="hidden"
        multiple
        accept="image/*"
        onChange={handleFileSelect}
      />
      <input
        type="file"
        ref={folderInputRef}
        className="hidden"
        multiple
        {...{ webkitdirectory: "", directory: "" } as any}
        onChange={handleFileSelect}
      />
      
      <div className="flex flex-col items-center justify-center py-12 px-4 text-center">
        <div className="mb-4 p-4 rounded-full bg-zinc-800 group-hover:bg-zinc-700 transition-colors">
          {isProcessing ? (
            <Loader2 className="w-8 h-8 text-emerald-500 animate-spin" />
          ) : (
            <Upload className="w-8 h-8 text-zinc-400 group-hover:text-emerald-400 transition-colors" />
          )}
        </div>
        <h3 className="text-lg font-medium text-zinc-200 mb-1">
          {isProcessing ? "正在处理图片..." : "拖拽照片或文件夹到这里"}
        </h3>
        <p className="text-sm text-zinc-500 max-w-xs mx-auto mb-6">
          支持批量上传 (单次最大 1000 张)。
          <br />
          自动检测模糊、曝光、构图及重复照片。
        </p>

        <div className="flex gap-3">
          <button
            onClick={(e) => {
              e.stopPropagation();
              fileInputRef.current?.click();
            }}
            className="px-4 py-2 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-sm font-medium text-zinc-200 transition-colors flex items-center gap-2"
          >
            <Upload className="w-4 h-4" />
            选择文件
          </button>
          <button
            onClick={(e) => {
              e.stopPropagation();
              folderInputRef.current?.click();
            }}
            className="px-4 py-2 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-sm font-medium text-zinc-200 transition-colors flex items-center gap-2"
          >
            <FolderUp className="w-4 h-4" />
            选择文件夹
          </button>
        </div>
      </div>
    </div>
  );
}
