'use client';

import { useState, useRef, useEffect } from 'react';

interface MessageInputProps {
  onSend: (text: string) => void;
  disabled?: boolean;
  onTypingStart?: () => void;
  onTypingStop?: () => void;
}

export default function MessageInput({ 
  onSend, 
  disabled = false, 
  onTypingStart, 
  onTypingStop 
}: MessageInputProps) {
  const [text, setText] = useState('');
  const typingTimeoutRef = useRef<NodeJS.Timeout | null>(null);

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const newText = e.target.value;
    setText(newText);
    
    // Clear existing timeout
    if (typingTimeoutRef.current) {
      clearTimeout(typingTimeoutRef.current);
    }
    
    // Start typing if not already typing and there's text
    if (newText.length > 0 && onTypingStart) {
      onTypingStart();
    }
    
    // Stop typing after 2 seconds of no input
    if (newText.length > 0 && onTypingStop) {
      typingTimeoutRef.current = setTimeout(() => {
        onTypingStop();
      }, 2000);
    } else if (newText.length === 0 && onTypingStop) {
      onTypingStop();
    }
  };

  const handleSubmit = () => {
    if (!text.trim() || disabled) return;
    
    // Stop typing immediately when sending
    if (onTypingStop) {
      onTypingStop();
    }
    
    onSend(text.trim());
    setText('');
  };

  // Cleanup timeout on unmount
  useEffect(() => {
    return () => {
      if (typingTimeoutRef.current) {
        clearTimeout(typingTimeoutRef.current);
      }
    };
  }, []);

  return (
    <div className="flex gap-2 bg-white">
      <input
        value={text}
        onChange={handleInputChange}
        className="flex-1 border rounded px-3 py-2"
        placeholder="Mesajınızı yazın..."
        disabled={disabled}
      />
      <button
        onClick={handleSubmit}
        className={`px-4 py-2 rounded ${
          disabled || !text.trim() 
            ? 'bg-gray-400 text-gray-600 cursor-not-allowed' 
            : 'bg-blue-600 text-white hover:bg-blue-700'
        }`}
        disabled={disabled || !text.trim()}
      >
        {disabled ? 'Gönderiliyor...' : 'Gönder'}
      </button>
    </div>
  );
}