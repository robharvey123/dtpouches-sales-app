export default function Home() {
  return (
    <div className="flex min-h-[60vh] flex-col items-center justify-center text-center">
      <h1 className="text-4xl font-bold tracking-tight text-gray-900">
        Brand<span className="text-indigo-600">Ops</span>
      </h1>
      <p className="mt-3 max-w-md text-gray-500">
        Brand management, sales analytics &amp; workspace — all in one place.
      </p>
      <div className="mt-6 flex gap-3">
        <a
          href="/workspace"
          className="rounded-lg bg-indigo-600 px-5 py-2.5 text-sm font-medium text-white hover:bg-indigo-700"
        >
          Open Workspace
        </a>
        <a
          href="/dashboard"
          className="rounded-lg border border-gray-300 px-5 py-2.5 text-sm font-medium text-gray-700 hover:bg-gray-50"
        >
          Dashboard
        </a>
      </div>
    </div>
  )
}
