import React, { useState } from 'react';
import { Modal } from '../ui/Modal';
import { Button } from '../ui/Button';
import { MOOD_OPTIONS } from '../../constants';
import { Sparkles } from 'lucide-react';

interface DailyMoodModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSelect: (moodKey: string) => void;
}

export const DailyMoodModal: React.FC<DailyMoodModalProps> = ({ isOpen, onClose, onSelect }) => {
  const [selected, setSelected] = useState<string | null>(null);

  const handleConfirm = () => {
    if (selected) {
      onSelect(selected);
      onClose();
    }
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="How are you feeling today?">
      <div className="space-y-6">
        <p className="text-gray-500 text-sm text-center">Your daily vibrational baseline helps us sync your productivity with your energy.</p>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          {MOOD_OPTIONS.map((mood) => (
            <button
              key={mood.key}
              onClick={() => setSelected(mood.key)}
              className={`flex flex-col items-center justify-center p-4 rounded-2xl border-2 transition-all ${
                selected === mood.key 
                  ? 'bg-primary/10 border-primary shadow-lg scale-105' 
                  : 'bg-gray-50 dark:bg-slate-800 border-transparent hover:border-gray-200 dark:hover:border-gray-700'
              }`}
            >
              <span className="text-4xl mb-2">{mood.emoji}</span>
              <span className="text-xs font-bold uppercase tracking-wider">{mood.label}</span>
            </button>
          ))}
        </div>
        <Button 
          className="w-full py-4 text-lg font-black" 
          disabled={!selected}
          onClick={handleConfirm}
        >
          <Sparkles className="mr-2" size={20} /> Lock In My Vibe
        </Button>
      </div>
    </Modal>
  );
};