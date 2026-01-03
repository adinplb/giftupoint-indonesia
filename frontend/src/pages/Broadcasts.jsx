import { MessageCircle } from 'lucide-react';

export default function Broadcasts() {
  return (
    <div>
      <div className="mb-4 sm:mb-6">
        <h1 className="text-2xl sm:text-3xl font-bold text-gray-900">Broadcast</h1>
        <p className="text-gray-600 mt-1 sm:mt-2 text-sm sm:text-base">Kirim pesan massal ke pelanggan via WhatsApp</p>
      </div>
      
      <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-8 sm:p-12 text-center">
        <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-4">
          <MessageCircle className="w-8 h-8 text-green-500" />
        </div>
        <h3 className="text-lg font-semibold text-gray-900 mb-2">Segera Hadir</h3>
        <p className="text-gray-500 text-sm sm:text-base">Fitur broadcast WhatsApp akan segera tersedia.</p>
      </div>
    </div>
  );
}
