'use client';

import React, { useState } from 'react';
import toast from 'react-hot-toast';
import bookingApi from '@/lib/bookingapi';

interface EnhancedReviewModalProps {
  bookingId: string;
  hostName?: string;
  vehicleInfo?: string;
  onClose: () => void;
  onSuccess: () => void;
}

interface ReviewCategories {
  communication: number;
  cleanliness: number;
  vehicle_condition: number;
  experience: number;
}

export const EnhancedReviewModal: React.FC<EnhancedReviewModalProps> = ({
  bookingId,
  hostName = 'Araç Sahibi',
  vehicleInfo = 'Bu araç',
  onClose,
  onSuccess,
}) => {
  const [overall_rating, setOverallRating] = useState(0);
  const [categories, setCategories] = useState<ReviewCategories>({
    communication: 0,
    cleanliness: 0,
    vehicle_condition: 0,
    experience: 0,
  });
  const [comment, setComment] = useState('');
  const [loading, setLoading] = useState(false);
  const [hoveredStar, setHoveredStar] = useState<number | null>(null);
  const [hoveredCategory, setHoveredCategory] = useState<{category: keyof ReviewCategories, star: number} | null>(null);

  const categoryLabels = {
    communication: 'İletişim',
    cleanliness: 'Temizlik',
    vehicle_condition: 'Araç Durumu',
    experience: 'Genel Deneyim',
  };

  const categoryDescriptions = {
    communication: 'Ev sahibiyle iletişim kalitesi',
    cleanliness: 'Aracın temizlik durumu',
    vehicle_condition: 'Aracın genel durumu ve bakımı',
    experience: 'Genel kiralama deneyimi',
  };

  const handleSubmit = async () => {
    if (overall_rating === 0) {
      toast.error('Lütfen genel bir puan verin.');
      return;
    }

    const hasUnratedCategory = Object.values(categories).some(rating => rating === 0);
    if (hasUnratedCategory) {
      toast.error('Lütfen tüm kategorileri puanlayın.');
      return;
    }

    if (comment.trim().length < 10) {
      toast.error('Yorum en az 10 karakter olmalı.');
      return;
    }

    setLoading(true);
    try {
      await bookingApi.post('/review', {
        bookingId,
        rating: overall_rating,
        comment: comment.trim(),
        categories,
      });
      toast.success('Değerlendirme başarıyla gönderildi!');
      onSuccess();
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Değerlendirme gönderilirken hata oluştu.');
    } finally {
      setLoading(false);
    }
  };

  const renderStars = (
    rating: number,
    onRatingChange: (rating: number) => void,
    hovered: number | null = null,
    onHover?: (rating: number | null) => void
  ) => {
    return (
      <div className="flex gap-1">
        {[1, 2, 3, 4, 5].map((star) => (
          <button
            key={star}
            type="button"
            onClick={() => onRatingChange(star)}
            onMouseEnter={() => onHover?.(star)}
            onMouseLeave={() => onHover?.(null)}
            className="p-1 transition-transform hover:scale-110"
          >
            <svg
              className={`w-6 h-6 transition-colors ${
                star <= (hovered !== null ? hovered : rating)
                  ? 'text-yellow-400 fill-current'
                  : 'text-gray-300'
              }`}
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={1}
                d="M11.049 2.927c.3-.921 1.603-.921 1.902 0l1.519 4.674a1 1 0 00.95.69h4.915c.969 0 1.371 1.24.588 1.81l-3.976 2.888a1 1 0 00-.363 1.118l1.518 4.674c.3.922-.755 1.688-1.538 1.118l-3.976-2.888a1 1 0 00-1.176 0l-3.976 2.888c-.783.57-1.838-.197-1.538-1.118l1.518-4.674a1 1 0 00-.363-1.118l-3.976-2.888c-.784-.57-.38-1.81.588-1.81h4.914a1 1 0 00.951-.69l1.519-4.674z"
              />
            </svg>
          </button>
        ))}
      </div>
    );
  };

  const renderCategoryStars = (category: keyof ReviewCategories) => {
    return renderStars(
      categories[category],
      (rating) => setCategories(prev => ({ ...prev, [category]: rating })),
      hoveredCategory?.category === category ? hoveredCategory.star : null,
      (star) => setHoveredCategory(star ? { category, star } : null)
    );
  };

  const getRatingText = (rating: number) => {
    switch (rating) {
      case 1: return 'Çok Kötü';
      case 2: return 'Kötü';
      case 3: return 'Orta';
      case 4: return 'İyi';
      case 5: return 'Mükemmel';
      default: return '';
    }
  };

  const currentOverallRating = hoveredStar !== null ? hoveredStar : overall_rating;
  const averageRating = Object.values(categories).length > 0 
    ? Object.values(categories).reduce((sum, rating) => sum + rating, 0) / Object.values(categories).filter(r => r > 0).length
    : 0;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto">
        {/* Header */}
        <div className="sticky top-0 bg-white border-b border-gray-200 p-6 rounded-t-2xl">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-2xl font-bold text-gray-900">Deneyimini Değerlendir</h2>
              <p className="text-gray-600 mt-1">{hostName} ile olan deneyimini puanla</p>
            </div>
            <button
              onClick={onClose}
              className="text-gray-400 hover:text-gray-600 transition-colors"
            >
              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>
        </div>

        <div className="p-6 space-y-8">
          {/* Overall Rating */}
          <div className="text-center">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">Genel Puan</h3>
            <div className="flex justify-center mb-2">
              {renderStars(overall_rating, setOverallRating, hoveredStar, setHoveredStar)}
            </div>
            <p className="text-sm text-gray-600">
              {currentOverallRating > 0 && (
                <span className="font-medium text-gray-900">
                  {getRatingText(currentOverallRating)}
                </span>
              )}
            </p>
          </div>

          {/* Category Ratings */}
          <div>
            <h3 className="text-lg font-semibold text-gray-900 mb-4">Detaylı Değerlendirme</h3>
            <div className="space-y-4">
              {Object.entries(categoryLabels).map(([key, label]) => {
                const categoryKey = key as keyof ReviewCategories;
                const currentRating = hoveredCategory?.category === categoryKey ? hoveredCategory.star : categories[categoryKey];
                
                return (
                  <div key={key} className="bg-gray-50 rounded-lg p-4">
                    <div className="flex items-center justify-between mb-2">
                      <div>
                        <h4 className="font-medium text-gray-900">{label}</h4>
                        <p className="text-sm text-gray-600">{categoryDescriptions[categoryKey]}</p>
                      </div>
                      <div className="text-right">
                        {currentRating > 0 && (
                          <p className="text-sm font-medium text-gray-900">
                            {getRatingText(currentRating)}
                          </p>
                        )}
                      </div>
                    </div>
                    {renderCategoryStars(categoryKey)}
                  </div>
                );
              })}
            </div>
          </div>

          {/* Average Rating Display */}
          {averageRating > 0 && (
            <div className="bg-blue-50 rounded-lg p-4 text-center">
              <p className="text-sm text-blue-600 mb-1">Kategori Ortalaması</p>
              <div className="flex justify-center items-center gap-2">
                <span className="text-2xl font-bold text-blue-700">{averageRating.toFixed(1)}</span>
                <div className="flex">
                  {renderStars(Math.round(averageRating), () => {}, null)}
                </div>
              </div>
            </div>
          )}

          {/* Comment */}
          <div>
            <h3 className="text-lg font-semibold text-gray-900 mb-4">Yorumun</h3>
            <textarea
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              placeholder={`${hostName} hakkında deneyimini anlat... (En az 10 karakter)`}
              className="w-full border border-gray-300 rounded-lg p-4 text-sm resize-none h-32 focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-colors"
              maxLength={1000}
            />
            <div className="flex justify-between mt-2">
              <p className="text-xs text-gray-500">
                Yorumun diğer kullanıcılarla paylaşılacak
              </p>
              <p className="text-xs text-gray-500">
                {comment.length}/1000
              </p>
            </div>
          </div>

          {/* Action Buttons */}
          <div className="flex gap-3 pt-4 border-t border-gray-200">
            <button
              onClick={onClose}
              className="flex-1 bg-gray-200 hover:bg-gray-300 text-gray-800 font-medium py-3 px-4 rounded-lg transition-colors duration-200"
            >
              İptal
            </button>
            <button
              onClick={handleSubmit}
              disabled={loading || overall_rating === 0 || Object.values(categories).some(r => r === 0) || comment.trim().length < 10}
              className="flex-1 bg-blue-600 hover:bg-blue-700 text-white font-medium py-3 px-4 rounded-lg transition-colors duration-200 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
            >
              {loading ? (
                <>
                  <svg className="w-4 h-4 animate-spin" fill="none" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"/>
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8z"/>
                  </svg>
                  Gönderiliyor...
                </>
              ) : (
                'Değerlendirmeyi Gönder'
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}; 