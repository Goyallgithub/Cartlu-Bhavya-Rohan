export default function VendorCard({ vendor, onClick }) {
  return (
    <button
      onClick={onClick}
      className="w-full text-left bg-white rounded-xl shadow-sm border border-gray-100 p-4 hover:border-primary/30 transition-colors"
    >
      <div className="flex justify-between items-start mb-2">
        <div>
          <h3 className="font-semibold text-gray-900">{vendor.name}</h3>
          <p className="text-sm text-gray-500">{vendor.distance} km away</p>
        </div>
        {vendor.rating > 0 && (
          <span className="text-sm font-medium text-primary">★ {vendor.rating.toFixed(1)}</span>
        )}
      </div>

      {vendor.operating_hours_start && (
        <span className="inline-block text-xs bg-green-50 text-green-700 px-2 py-0.5 rounded mb-2">
          Open {vendor.operating_hours_start?.slice(0, 5)} – {vendor.operating_hours_end?.slice(0, 5)}
        </span>
      )}

      {vendor.top_products?.length > 0 && (
        <div className="flex flex-wrap gap-1 mt-2">
          {vendor.top_products.map((p) => (
            <span key={p.id} className="text-xs bg-gray-100 text-gray-600 px-2 py-0.5 rounded">
              {p.name} {p.price_per_unit ? `₹${p.price_per_unit}` : ''}
            </span>
          ))}
        </div>
      )}
    </button>
  );
}
