'use client';

import React, { useState, useRef, useEffect } from 'react';

interface EnhancedMessageInputProps {
  onSend: (text: string) => void;
  disabled?: boolean;
  placeholder?: string;
  maxLength?: number;
  onTypingStart?: () => void;
  onTypingStop?: () => void;
}

export const EnhancedMessageInput: React.FC<EnhancedMessageInputProps> = ({
  onSend,
  disabled = false,
  placeholder = "Mesajınızı yazın...",
  maxLength = 1000,
  onTypingStart,
  onTypingStop,
}) => {
  const [text, setText] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const typingTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  // Auto-resize textarea
  useEffect(() => {
    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto';
      textareaRef.current.style.height = `${Math.min(textareaRef.current.scrollHeight, 120)}px`;
    }
  }, [text]);

  const handleInputChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    const newText = e.target.value;
    if (newText.length <= maxLength) {
      setText(newText);
    }
    
    // Handle typing indicators
    if (!isTyping && newText.length > 0 && onTypingStart) {
      setIsTyping(true);
      onTypingStart();
    }
    
    // Clear existing timeout
    if (typingTimeoutRef.current) {
      clearTimeout(typingTimeoutRef.current);
    }
    
    // Stop typing after 2 seconds of no input
    if (newText.length > 0 && onTypingStop) {
      typingTimeoutRef.current = setTimeout(() => {
        setIsTyping(false);
        onTypingStop();
      }, 2000);
    } else if (newText.length === 0 && onTypingStop) {
      setIsTyping(false);
      onTypingStop();
    }
  };

  const handleSubmit = (e?: React.FormEvent) => {
    e?.preventDefault();
    if (!text.trim() || disabled) return;
    
    // Stop typing immediately when sending
    if (isTyping && onTypingStop) {
      setIsTyping(false);
      onTypingStop();
      if (typingTimeoutRef.current) {
        clearTimeout(typingTimeoutRef.current);
      }
    }
    
    onSend(text.trim());
    setText('');
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSubmit();
    }
  };

  // Cleanup timeout on unmount
  useEffect(() => {
    return () => {
      if (typingTimeoutRef.current) {
        clearTimeout(typingTimeoutRef.current);
      }
    };
  }, []);

  const isNearLimit = text.length > maxLength * 0.8;
  const canSend = text.trim().length > 0 && !disabled;

  return (
    <form onSubmit={handleSubmit} className="w-full">
      <div className="bg-white border border-gray-200 rounded-2xl shadow-sm focus-within:ring-2 focus-within:ring-blue-500 focus-within:border-blue-500 transition-all duration-200">
        <div className="flex items-end gap-3 p-3">
          {/* Message input */}
          <div className="flex-1 min-w-0">
            <textarea
              ref={textareaRef}
              value={text}
              onChange={handleInputChange}
              onKeyDown={handleKeyDown}
              placeholder={placeholder}
              disabled={disabled}
              rows={1}
              className="w-full resize-none border-0 bg-transparent outline-none placeholder-gray-500 text-gray-900 text-sm leading-relaxed max-h-[120px] min-h-[24px]"
              style={{ maxHeight: '120px' }}
            />
            
            {/* Character counter */}
            {isNearLimit && (
              <div className="flex justify-end mt-1">
                <span className={`text-xs ${text.length >= maxLength ? 'text-red-500' : 'text-gray-400'}`}>
                  {text.length}/{maxLength}
                </span>
              </div>
            )}
          </div>

          {/* Send button */}
          <button
            type="submit"
            disabled={!canSend}
            className={`
              flex items-center justify-center w-10 h-10 rounded-full transition-all duration-200 flex-shrink-0
              ${canSend
                ? 'bg-blue-500 hover:bg-blue-600 text-white shadow-md hover:shadow-lg transform hover:scale-105'
                : 'bg-gray-200 text-gray-400 cursor-not-allowed'
              }
            `}
            aria-label="Mesaj gönder"
          >
            {disabled ? (
              <svg className="w-5 h-5 animate-spin" fill="none" viewBox="0 0 24 24">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"/>
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8z"/>
              </svg>
            ) : (
              <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 24 24">
                <path d="M2.01 21L23 12 2.01 3 2 10l15 2-15 2z"/>
              </svg>
            )}
          </button>
        </div>
      </div>
    </form>
  );
}; 