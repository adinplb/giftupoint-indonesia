export default function DeactivateConfirmationModal({ customer, onConfirm, onClose }) {
  if (!customer) return null;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-60 flex items-center justify-center z-50 p-4 animate-fade-in-scale">
      <div className="bg-white rounded-xl shadow-2xl w-full max-w-md">
        <div className="p-6 text-center">
          <div className="mx-auto flex items-center justify-center h-12 w-12 rounded-full bg-red-100 mb-4">
            <svg
              className="h-6 w-6 text-red-600"
              xmlns="http://www.w3.org/2000/svg"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
              aria-hidden="true"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth="2"
                d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z"
              />
            </svg>
          </div>
          <h3 className="text-lg font-bold text-slate-900">Deactivate Membership?</h3>
          <div className="mt-2 text-sm text-slate-600">
            <p>
              Anda akan menonaktifkan keanggotaan untuk{' '}
              <strong className="text-slate-800">{customer.name}</strong>. Semua data pelanggan
              (nama, WhatsApp, poin) akan dihapus secara permanen.
            </p>
            <p className="mt-3 bg-yellow-50 border-l-4 border-yellow-400 text-yellow-800 p-3 text-left">
              <strong>Important:</strong> Pastikan pelanggan telah menyelesaikan transaksi terakhirnya
              sebelum melanjutkan, sesuai dengan kebijakan privasi.
            </p>
            </p>
          </div>
        </div>
        <div className="bg-slate-50 px-6 py-4 grid grid-cols-2 gap-3 rounded-b-xl">
          <button
            type="button"
            className="w-full inline-flex justify-center rounded-md border border-gray-300 shadow-sm px-4 py-2 bg-white text-base font-medium text-gray-700 hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500"
            onClick={onClose}
          >
            Cancel
          </button>
          <button
            type="button"
            className="w-full inline-flex justify-center rounded-md border border-transparent shadow-sm px-4 py-2 bg-red-600 text-base font-medium text-white hover:bg-red-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-red-500"
            onClick={onConfirm}
          >
            Yes, Deactivate
          </button>
        </div>
      </div>
    </div>
  );
}
