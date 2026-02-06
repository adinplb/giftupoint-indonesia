import { CheckCircle, Trophy } from 'lucide-react';

export default function SuccessView({ customer, reward, onDone }) {
  return (
    <div className="fixed inset-0 bg-black bg-opacity-75 flex items-center justify-center z-50 p-4">
      <div className="flex flex-col p-8 items-center justify-center text-center bg-gradient-to-br from-teal-500 to-green-500 rounded-xl shadow-2xl w-full max-w-sm transform transition-all duration-300 scale-95 opacity-0 animate-fade-in-scale">
        <CheckCircle className="w-16 h-16 text-white mb-4" />
        <h1 className="text-3xl font-extrabold text-white mb-2">SUCCESS!</h1>
        <div className="bg-white bg-opacity-20 rounded-lg p-4 w-full">
          <p className="text-md text-green-100">Reward:</p>
          <p className="text-xl font-bold text-white mb-3">{reward.name}</p>
          <p className="text-md text-green-100">Customer:</p>
          <p className="text-xl font-bold text-white flex items-center justify-center gap-1.5">
            {customer.name} (<Trophy className="w-4 h-4 inline" /> {customer.tier})
          </p>
        </div>
        <button
          onClick={onDone}
          className="mt-6 bg-white text-teal-700 font-bold text-lg py-3 px-10 rounded-lg shadow-lg w-full transition-transform active:scale-95"
        >
          Done
        </button>
      </div>
      <style>{`
        @keyframes fade-in-scale {
          0% { transform: scale(0.95); opacity: 0; }
          100% { transform: scale(1); opacity: 1; }
        }
        .animate-fade-in-scale {
          animation: fade-in-scale 0.3s forwards cubic-bezier(0.25, 0.46, 0.45, 0.94);
        }
      `}</style>
    </div>
  );
}
