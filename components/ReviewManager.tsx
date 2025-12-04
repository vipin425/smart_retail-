
import React, { useState } from 'react';
import { AppSettings } from '../types';
import { generateReviewReply } from '../services/geminiService';
import { Star, Copy, Loader2, MessageSquare, CheckCircle, ThumbsUp, ThumbsDown } from 'lucide-react';

interface Props {
  settings: AppSettings;
}

export const ReviewManager: React.FC<Props> = ({ settings }) => {
  const [reviewerName, setReviewerName] = useState('');
  const [rating, setRating] = useState<number>(5);
  const [reviewText, setReviewText] = useState('');
  const [generatedReply, setGeneratedReply] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  const handleGenerate = async () => {
    if (!reviewText) {
        setError("Please enter the review text.");
        return;
    }
    setIsLoading(true);
    setError(null);
    setGeneratedReply('');
    setCopied(false);

    try {
      const reply = await generateReviewReply(reviewerName || 'Customer', rating, reviewText, settings.shopName);
      setGeneratedReply(reply);
    } catch (err: any) {
      setError(err.message || "Failed to generate reply.");
    } finally {
      setIsLoading(false);
    }
  };

  const handleCopy = () => {
    navigator.clipboard.writeText(generatedReply);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const getRatingColor = (r: number) => {
      if (r >= 4) return 'text-green-500';
      if (r === 3) return 'text-yellow-500';
      return 'text-red-500';
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-gray-800 flex items-center gap-2">
            <Star className="text-yellow-500 fill-yellow-500" /> Google Review Assistant
        </h2>
        <p className="text-gray-500">Paste a customer review below, and AI will write a professional response for you.</p>
      </div>

      <div className="grid md:grid-cols-2 gap-6">
        
        {/* Input Section */}
        <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100 space-y-4">
            <h3 className="font-bold text-gray-700">Customer Review Details</h3>
            
            <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Reviewer Name (Optional)</label>
                <input 
                    type="text" 
                    value={reviewerName}
                    onChange={(e) => setReviewerName(e.target.value)}
                    placeholder="e.g. John Doe"
                    className="w-full p-3 border border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none"
                />
            </div>

            <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Star Rating</label>
                <div className="flex gap-2">
                    {[1, 2, 3, 4, 5].map((star) => (
                        <button 
                            key={star}
                            onClick={() => setRating(star)}
                            className={`p-2 rounded-lg transition-colors ${rating >= star ? 'text-yellow-400' : 'text-gray-300'}`}
                        >
                            <Star size={28} fill={rating >= star ? "currentColor" : "none"} />
                        </button>
                    ))}
                    <span className={`ml-2 font-bold mt-1 ${getRatingColor(rating)}`}>
                        {rating === 5 ? 'Excellent' : rating === 4 ? 'Good' : rating === 3 ? 'Average' : 'Poor'}
                    </span>
                </div>
            </div>

            <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Review Text</label>
                <textarea 
                    value={reviewText}
                    onChange={(e) => setReviewText(e.target.value)}
                    placeholder="Paste the review content here..."
                    className="w-full h-32 p-3 border border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none resize-none"
                />
            </div>

            {error && (
                <div className="text-red-500 text-sm bg-red-50 p-2 rounded-lg flex items-center gap-2">
                    <ThumbsDown size={14} /> {error}
                </div>
            )}

            <button 
                onClick={handleGenerate}
                disabled={isLoading || !reviewText}
                className="w-full bg-blue-600 text-white py-3 rounded-xl font-semibold hover:bg-blue-700 transition-colors disabled:opacity-50 flex items-center justify-center gap-2"
            >
                {isLoading ? <Loader2 className="animate-spin" /> : <MessageSquare size={18} />}
                Generate Response
            </button>
        </div>

        {/* Output Section */}
        <div className="bg-gray-50 p-6 rounded-2xl border border-gray-200 flex flex-col h-full">
            <h3 className="font-bold text-gray-700 mb-4 flex items-center gap-2">
                <ThumbsUp size={18} className="text-blue-600"/> AI Suggested Response
            </h3>

            {generatedReply ? (
                <div className="flex-1 flex flex-col">
                    <div className="bg-white p-5 rounded-xl border border-gray-200 shadow-sm flex-1 mb-4 whitespace-pre-wrap text-gray-700 leading-relaxed relative">
                        {generatedReply}
                    </div>
                    
                    <button 
                        onClick={handleCopy}
                        className={`w-full py-3 rounded-xl font-semibold flex items-center justify-center gap-2 transition-all ${
                            copied 
                            ? 'bg-green-500 text-white' 
                            : 'bg-white border border-gray-300 text-gray-700 hover:bg-gray-100'
                        }`}
                    >
                        {copied ? (
                            <>Copied <CheckCircle size={18} /></>
                        ) : (
                            <>Copy to Clipboard <Copy size={18} /></>
                        )}
                    </button>
                    <p className="text-xs text-center text-gray-400 mt-2">
                        Paste this directly into your Google Business Profile response.
                    </p>
                </div>
            ) : (
                <div className="flex-1 flex flex-col items-center justify-center text-gray-400 opacity-60">
                    <MessageSquare size={48} className="mb-2" />
                    <p className="text-center text-sm max-w-[200px]">
                        Review response will appear here after generation.
                    </p>
                </div>
            )}
        </div>
      </div>
    </div>
  );
};
