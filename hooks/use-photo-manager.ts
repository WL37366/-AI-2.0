'use client';

import { useState, useCallback, useRef } from 'react';
import { Photo, AnalysisResult, AnalysisStatus } from '@/lib/types';
import { analyzeImage } from '@/lib/analyze';
import { computeImageHash, calculateSimilarity } from '@/lib/image-utils';
import ExifReader from 'exifreader';

export function usePhotoManager() {
  const [photos, setPhotos] = useState<Photo[]>([]);
  const [isProcessing, setIsProcessing] = useState(false);
  const processingQueue = useRef<string[]>([]);

  const processQueue = useCallback(async (newPhotos: Photo[]) => {
    if (isProcessing) return; 
    setIsProcessing(true);

    for (const photo of newPhotos) {
      if (photo.status !== 'pending') continue;

      // 1. Update status to analyzing
      setPhotos((prev) =>
        prev.map((p) => (p.id === photo.id ? { ...p, status: 'analyzing' } : p))
      );

      try {
        // 2. Compute Hash for Duplicate Detection
        const hash = await computeImageHash(photo.file);
        
        // We'll update the photo with the hash first.
        setPhotos(prev => prev.map(p => p.id === photo.id ? { ...p, imageHash: hash } : p));

        // 3. Extract EXIF
        let exifData = {};
        try {
          const tags = await ExifReader.load(photo.file);
          exifData = {
            camera: tags['Model']?.description,
            lens: tags['LensModel']?.description,
            iso: tags['ISOSpeedRatings']?.description,
            aperture: tags['FNumber']?.description,
            shutterSpeed: tags['ExposureTime']?.description,
          };
        } catch (e) {
          console.warn("Failed to load EXIF", e);
        }

        // 4. Analyze with Gemini
        const base64 = await fileToBase64(photo.file);
        const base64Data = base64.split(',')[1];
        
        const result = await analyzeImage(base64Data, photo.file.type);
        
        // 5. Finalize Status
        setPhotos((prev) => {
          // Check for duplicates within the accumulated state
          // We find any OTHER photo with >95% similarity
          const potentialDuplicate = prev.find(p => 
            p.id !== photo.id && 
            p.imageHash && 
            calculateSimilarity(p.imageHash, hash) >= 95
          );

          const isDup = !!potentialDuplicate;
          
          let finalStatus = result.category as AnalysisStatus;
          let finalReason = result.reason;

          if (isDup) {
            finalStatus = 'duplicate';
            finalReason = `与图片 ${potentialDuplicate?.file.name} 重复 (相似度 > 95%)`;
          } else if (result.aiDetection?.isAiGenerated && result.aiDetection.confidence > 0.8) {
             // If AI confidence is high, override status unless it's already waste
             if (finalStatus !== 'waste') {
                finalStatus = 'ai_generated';
                finalReason = `检测到 AI 生成内容 (置信度 ${Math.round(result.aiDetection.confidence * 100)}%)`;
             }
          }

          return prev.map((p) =>
            p.id === photo.id
              ? {
                  ...p,
                  status: finalStatus,
                  imageHash: hash,
                  result: {
                    ...result,
                    isDuplicate: isDup,
                    reason: finalReason,
                    exif: exifData,
                  },
                }
              : p
          );
        });
      } catch (error) {
        console.error(`Failed to analyze ${photo.id}`, error);
        setPhotos((prev) =>
          prev.map((p) => (p.id === photo.id ? { ...p, status: 'suspected', result: { reason: '分析失败', blurScore: 0, exposure: 'normal', subjectIntegrity: 'complete', compositionTilt: 0, isDuplicate: false } } : p))
        );
      }
    }

    setIsProcessing(false);
  }, [isProcessing]);

  const addPhotos = useCallback(async (newFiles: File[]) => {
    const newPhotos: Photo[] = newFiles.map((file) => ({
      id: crypto.randomUUID(),
      file,
      previewUrl: URL.createObjectURL(file),
      status: 'pending',
      uploadTime: Date.now(),
    }));

    setPhotos((prev) => [...prev, ...newPhotos]);
    
    // Start processing
    processQueue(newPhotos);
  }, [processQueue]);

  const updatePhotoStatus = (id: string, newStatus: AnalysisStatus) => {
    setPhotos((prev) =>
      prev.map((p) => (p.id === id ? { ...p, status: newStatus } : p))
    );
  };

  const deletePhoto = (id: string) => {
    setPhotos((prev) => prev.filter((p) => p.id !== id));
  };

  const batchAction = (ids: string[], action: 'delete' | 'move_to_waste' | 'recover') => {
    if (action === 'delete') {
      setPhotos((prev) => prev.filter((p) => !ids.includes(p.id)));
    } else if (action === 'move_to_waste') {
      setPhotos((prev) =>
        prev.map((p) => (ids.includes(p.id) ? { ...p, status: 'waste' } : p))
      );
    } else if (action === 'recover') {
      setPhotos((prev) =>
        prev.map((p) => (ids.includes(p.id) ? { ...p, status: 'available' } : p))
      );
    }
  };

  return {
    photos,
    addPhotos,
    updatePhotoStatus,
    deletePhoto,
    batchAction,
    isProcessing,
  };
}

function fileToBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.readAsDataURL(file);
    reader.onload = () => resolve(reader.result as string);
    reader.onerror = (error) => reject(error);
  });
}
