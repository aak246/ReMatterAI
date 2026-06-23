export default function AuthLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="min-h-screen bg-gradient-to-br from-rematter-green to-rematter-green/80 flex items-center justify-center p-4">
      {children}
    </div>
  );
}
