type AccordionItemProps = {
    title: string;
    locked: boolean;
    completed: boolean;
    pending?: boolean;
    open: boolean;
    onToggle: () => void;
    children: React.ReactNode;
  };
  
  export default function AccordionItem({
    title,
    locked,
    completed,
    pending = false,
    open,
    onToggle,
    children,
  }: AccordionItemProps) {
    return (
      <div className="border border-gray-200 rounded-md w-160 overflow-hidden">
        <button
          onClick={!locked ? onToggle : undefined}
          className={`w-full text-left px-4 py-3 flex justify-between items-center font-medium
          ${locked ? 'bg-gray-100 text-gray-400 cursor-not-allowed' : 'bg-gray-100 text-indigo-800 hover:bg-gray-200'}`}
        >
          {title}
          {completed ? (
            <span className="text-green-500">✔</span>
          ) : pending ? (
            <span className="text-blue-500 text-sm">Doğrulama bekleniyor...</span>
          ) : (
            <span>{open ? '−' : '+'}</span>
          )}
        </button>
  
        {open && !locked && (
          <div className="p-4 bg-white border-t border-gray-200">
            {children}
          </div>
        )}
      </div>
    );
  }