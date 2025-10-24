'use client';

import React from 'react';
import { formatDistanceToNow } from 'date-fns';
import { tr } from 'date-fns/locale';

type Message = {
  id: string;
  senderId: string;
  text: string;
  content?: string;
  createdAt: string;
  status?: 'sent' | 'delivered' | 'read';
};

interface EnhancedChatBubbleProps {
  message: Message;
  isOwn: boolean;
  avatar?: string;
  showAvatar?: boolean;
  showTimestamp?: boolean;
  isGrouped?: boolean; // If this message is grouped with the previous one
}

export const EnhancedChatBubble: React.FC<EnhancedChatBubbleProps> = ({
  message,
  isOwn,
  avatar,
  showAvatar = false,
  showTimestamp = true,
  isGrouped = false,
}) => {
  const getStatusIcon = () => {
    if (!isOwn) return null;
    
    switch (message.status) {
      case 'read':
        return (
          <svg className="w-4 h-4 text-blue-500" fill="currentColor" viewBox="0 0 24 24">
            <path d="M18 7l-1.41-1.41-6.34 6.34 1.41 1.41L18 7zm4.24-1.41L11.66 16.17 7.48 12l-1.41 1.41L11.66 19l12-12-1.42-1.41zM.41 13.41L6 19l1.41-1.41L1.83 12 .41 13.41z"/>
          </svg>
        );
      case 'delivered':
        return (
          <svg className="w-4 h-4 text-gray-400" fill="currentColor" viewBox="0 0 24 24">
            <path d="M18 7l-1.41-1.41-6.34 6.34 1.41 1.41L18 7zm4.24-1.41L11.66 16.17 7.48 12l-1.41 1.41L11.66 19l12-12-1.42-1.41zM.41 13.41L6 19l1.41-1.41L1.83 12 .41 13.41z"/>
          </svg>
        );
      case 'sent':
      default:
        return (
          <svg className="w-4 h-4 text-gray-400" fill="currentColor" viewBox="0 0 24 24">
            <path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z"/>
          </svg>
        );
    }
  };

  const formatTime = (dateString: string) => {
    const date = new Date(dateString);
    const now = new Date();
    const diffInHours = (now.getTime() - date.getTime()) / (1000 * 60 * 60);
    
    if (diffInHours < 24) {
      return date.toLocaleTimeString('tr-TR', { 
        hour: '2-digit', 
        minute: '2-digit' 
      });
    } else {
      return formatDistanceToNow(date, { addSuffix: true, locale: tr });
    }
  };

  return (
    <div className={`flex ${isOwn ? 'justify-end' : 'justify-start'} mb-1 group`}>
      <div className={`flex ${isOwn ? 'flex-row-reverse' : 'flex-row'} items-end max-w-[70%] gap-2`}>
        {/* Avatar */}
        {showAvatar && !isOwn && (
          <div className="w-8 h-8 rounded-full bg-gray-300 flex-shrink-0 overflow-hidden">
            {avatar ? (
              <img src={avatar} alt="Avatar" className="w-full h-full object-cover" />
            ) : (
              <div className="w-full h-full bg-gradient-to-br from-blue-400 to-blue-600 flex items-center justify-center text-white text-sm font-semibold">
                ?
              </div>
            )}
          </div>
        )}

        {/* Message bubble */}
        <div className="flex flex-col">
          <div
            className={`
              px-4 py-2 max-w-full break-words text-sm leading-relaxed
              ${isOwn 
                ? 'bg-blue-500 text-white rounded-2xl rounded-br-md' 
                : 'bg-gray-100 text-gray-900 rounded-2xl rounded-bl-md'
              }
              ${isGrouped ? 'mt-1' : 'mt-2'}
              shadow-sm hover:shadow-md transition-all duration-200
            `}
          >
            {message.text || message.content}
          </div>

          {/* Timestamp and status */}
          {showTimestamp && !isGrouped && (
            <div className={`flex items-center gap-1 mt-1 px-1 ${isOwn ? 'justify-end' : 'justify-start'}`}>
              <span className="text-xs text-gray-500">
                {formatTime(message.createdAt)}
              </span>
              {getStatusIcon()}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}; 