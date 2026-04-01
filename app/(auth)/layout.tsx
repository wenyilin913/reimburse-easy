// Auth Layout
// A centered card layout used for login and signup pages.
// No sidebar or navigation — just a clean, focused form.

export default function AuthLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <div className="flex min-h-screen items-center justify-center bg-gradient-to-br from-slate-50 to-blue-50 px-4">
      <div className="w-full max-w-md">
        {/* Logo / App Name */}
        <div className="mb-8 text-center">
          <h1 className="text-3xl font-extrabold text-slate-800">
            Reimburse<span className="text-blue-600">Easy</span>
          </h1>
          <p className="mt-2 text-sm text-slate-500">
            Startup expense reimbursement made simple
          </p>
        </div>

        {/* Card containing the form */}
        <div className="rounded-xl bg-white p-8 shadow-lg ring-1 ring-slate-200">
          {children}
        </div>
      </div>
    </div>
  )
}
