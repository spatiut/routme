export type Message = {
  id: string;
  senderId: string;
  text: string;
  content?: string;
  createdAt: string;
  status?: 'sent' | 'delivered' | 'read';
};

export default function ChatBubble({
  message,
  isOwn,
}: {
  message: Message;
  isOwn: boolean;
}) {
  const getStatusIcon = () => {
    if (!isOwn) return null;
    
    switch (message.status) {
      case 'read':
        return (
          <div className="flex items-center text-xs text-gray-400 mt-1">
            <span>✓✓</span>
          </div>
        );
      case 'delivered':
        return (
          <div className="flex items-center text-xs text-gray-400 mt-1">
            <span>✓✓</span>
          </div>
        );
      case 'sent':
      default:
        return (
          <div className="flex items-center text-xs text-gray-400 mt-1">
            <span>✓</span>
          </div>
        );
    }
  };

  return (
    <div className={`flex ${isOwn ? 'justify-end' : 'justify-start'} mb-3`}>
      <div className={`flex flex-col max-w-[70%] ${isOwn ? 'items-end' : 'items-start'}`}>
        <div
          className={`px-4 py-2 rounded-lg text-sm break-words ${
            isOwn
              ? 'bg-blue-600 text-white rounded-br-none'
              : 'bg-gray-200 text-gray-900 rounded-bl-none'
          }`}
        >
          {message.text}
        </div>
        <div className="flex items-center gap-2 mt-1">
          {getStatusIcon()}
          <span className="text-xs text-gray-400">
            {new Date(message.createdAt).toLocaleTimeString('tr-TR', { 
              hour: '2-digit', 
              minute: '2-digit' 
            })}
          </span>
        </div>
      </div>
    </div>
  );
}