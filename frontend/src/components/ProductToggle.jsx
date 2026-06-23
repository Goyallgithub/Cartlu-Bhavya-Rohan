export default function ProductToggle({ product, onChange }) {
  const available = product.is_available;

  return (
    <div className="bg-white rounded-lg border border-gray-100 p-3 flex flex-col gap-2">
      <div className="flex items-center justify-between">
        <span className="font-medium text-sm text-gray-900">{product.name}</span>
        <button
          onClick={() => onChange({ ...product, is_available: !available })}
          className={`relative w-12 h-6 rounded-full transition-colors ${available ? 'bg-green-500' : 'bg-gray-300'}`}
        >
          <span
            className={`absolute top-0.5 w-5 h-5 bg-white rounded-full shadow transition-transform ${available ? 'translate-x-6' : 'translate-x-0.5'}`}
          />
        </button>
      </div>
      {available && (
        <input
          type="number"
          placeholder="Price per unit"
          value={product.price_per_unit || ''}
          onChange={(e) => onChange({ ...product, price_per_unit: parseFloat(e.target.value) || null })}
          className="w-full text-sm border border-gray-200 rounded px-2 py-1"
        />
      )}
    </div>
  );
}
