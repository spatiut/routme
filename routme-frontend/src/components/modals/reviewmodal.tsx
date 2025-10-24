"use client";

import { useState } from "react";
import toast from "react-hot-toast";
import bookingApi from "@/lib/bookingapi"; // veya reviewApi de olabilir

interface Props {
  bookingId: string;
  onClose: () => void;
  onSuccess: () => void;
}

export default function ReviewModal({ bookingId, onClose, onSuccess }: Props) {
  const [rating, setRating] = useState(0);
  const [comment, setComment] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async () => {
    if (rating === 0) {
      toast.error("Lütfen bir puan verin.");
      return;
    }
    if (comment.trim().length < 5) {
      toast.error("Yorum en az 5 karakter olmalı.");
      return;
    }

    setLoading(true);
    try {
      await bookingApi.post(`/review`, {
        bookingId: bookingId,
        rating,
        comment,
      });
      toast.success("Değerlendirme gönderildi.");
      onSuccess();
    } catch (err) {
      toast.error("Gönderme başarısız oldu.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center">
      <div className="bg-white w-full max-w-md p-6 rounded-xl shadow-xl relative">
        <button
          onClick={onClose}
          className="absolute top-3 right-4 text-gray-400 hover:text-gray-600 text-xl"
        >
          ×
        </button>

        <h2 className="text-lg font-semibold mb-2">Araç Sahibini Değerlendir</h2>

        {/* Yıldızlı puanlama */}
        <div className="flex gap-1 mb-4">
          {[1, 2, 3, 4, 5].map((i) => (
            <button
              key={i}
              onClick={() => setRating(i)}
              className={`text-2xl ${i <= rating ? "text-yellow-500" : "text-gray-300"}`}
            >
              ★
            </button>
          ))}
        </div>

        {/* Yorum alanı */}
        <textarea
          value={comment}
          onChange={(e) => setComment(e.target.value)}
          rows={4}
          placeholder="Yorumunuzu yazın..."
          className="w-full border rounded p-2 text-sm mb-4"
        />

        <button
          onClick={handleSubmit}
          disabled={loading}
          className="w-full bg-indigo-600 text-white py-2 rounded hover:bg-indigo-700 transition disabled:opacity-50"
        >
          Gönder
        </button>
      </div>
    </div>
  );
}