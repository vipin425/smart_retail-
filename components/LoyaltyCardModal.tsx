import React, { useEffect, useRef } from 'react';
import { Customer } from '../types';
import { X, Download, Share2 } from 'lucide-react';

interface Props {
  customer: Customer;
  onClose: () => void;
}

export const LoyaltyCardModal: React.FC<Props> = ({ customer, onClose }) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    drawCard();
  }, [customer]);

  const drawCard = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Card Dimensions
    const width = 600;
    const height = 350;
    canvas.width = width;
    canvas.height = height;

    // 1. Background Gradient
    const gradient = ctx.createLinearGradient(0, 0, width, height);
    gradient.addColorStop(0, '#111827'); // dark gray
    gradient.addColorStop(1, '#374151'); // lighter gray
    ctx.fillStyle = gradient;
    ctx.roundRect(0, 0, width, height, 20);
    ctx.fill();

    // 2. Gold Accent / Decoration
    const accentGradient = ctx.createLinearGradient(0, 0, width, 0);
    accentGradient.addColorStop(0, '#FCD34D'); // yellow-300
    accentGradient.addColorStop(1, '#F59E0B'); // amber-500
    ctx.fillStyle = accentGradient;
    ctx.beginPath();
    ctx.arc(width - 50, 50, 100, 0, Math.PI * 2);
    ctx.fill();
    
    // Reset clip for main content
    ctx.fillStyle = '#FFFFFF';

    // 3. Header
    ctx.font = 'bold 30px sans-serif';
    ctx.fillStyle = '#FCD34D'; // Gold text
    ctx.fillText('VIP MEMBER', 40, 60);

    // 4. Customer Name
    ctx.font = 'bold 40px sans-serif';
    ctx.fillStyle = '#FFFFFF';
    ctx.fillText(customer.name, 40, 140);
    
    // 5. Points Label
    ctx.font = '20px sans-serif';
    ctx.fillStyle = '#D1D5DB'; // gray-300
    ctx.fillText('LOYALTY POINTS', 40, 220);

    // 6. Points Value (Big)
    ctx.font = 'bold 80px sans-serif';
    ctx.fillStyle = '#10B981'; // Green
    ctx.fillText(`${customer.loyaltyPoints || 0}`, 40, 300);

    // 7. Store Branding (Bottom Right)
    ctx.font = 'italic 20px sans-serif';
    ctx.fillStyle = 'rgba(255,255,255,0.5)';
    ctx.textAlign = 'right';
    ctx.fillText('Retail Companion', width - 40, height - 30);
  };

  const handleDownload = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    
    const link = document.createElement('a');
    link.download = `${customer.name.replace(/\s+/g, '_')}_LoyaltyCard.png`;
    link.href = canvas.toDataURL('image/png');
    link.click();
  };

  return (
    <div className="fixed inset-0 bg-black/70 z-50 flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl w-full max-w-2xl p-6 relative animate-in fade-in zoom-in duration-200">
        <button 
          onClick={onClose}
          className="absolute top-4 right-4 text-gray-400 hover:text-gray-600"
        >
          <X size={24} />
        </button>

        <h3 className="text-2xl font-bold mb-6 text-gray-800">Digital Loyalty Card</h3>
        
        <div className="flex justify-center mb-6">
            <canvas 
                ref={canvasRef} 
                className="w-full h-auto max-w-[500px] shadow-2xl rounded-xl"
            />
        </div>

        <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <button 
                onClick={handleDownload}
                className="flex items-center justify-center gap-2 bg-gray-900 text-white px-6 py-3 rounded-xl hover:bg-black transition-colors font-medium"
            >
                <Download size={20} /> Download PNG
            </button>
            <div className="text-center sm:text-left text-sm text-gray-500 max-w-xs flex items-center">
                Download this image and send it to the customer on WhatsApp.
            </div>
        </div>
      </div>
    </div>
  );
};