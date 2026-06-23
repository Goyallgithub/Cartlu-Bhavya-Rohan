export default function Layout({ children, role }) {
  return (
    <div className="min-h-screen bg-gray-50 pb-20">
      <header className="bg-white border-b border-gray-100 sticky top-0 z-40">
        <div className="max-w-md mx-auto px-4 py-3 flex items-center justify-between">
          <h1 className="text-xl font-bold text-primary">CartLu</h1>
        </div>
      </header>
      <main className="max-w-md mx-auto">{children}</main>
    </div>
  );
}
