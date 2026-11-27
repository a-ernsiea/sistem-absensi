import { useEffect, useState } from 'react'
import { supabase } from './lib/supabase'
import Login from './pages/Login'
import DashboardKaryawan from './pages/DashboardKaryawan'
import DashboardSupervisor from './pages/DashboardSupervisor'
import DashboardAdmin from './pages/DashboardAdmin'
import { LogOut } from 'lucide-react'

export default function App() {
  const [session, setSession] = useState(null)
  const [profile, setProfile] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      setSession(session)
      if (session) fetchProfile(session.user.id)
      else setLoading(false)
    })

    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      setSession(session)
      if (session) fetchProfile(session.user.id)
      else {
        setProfile(null)
        setLoading(false)
      }
    })

    return () => subscription.unsubscribe()
  }, [])

  const fetchProfile = async (userId) => {
    const { data } = await supabase
      .from('users')
      .select('*')
      .eq('id', userId)
      .single()
    setProfile(data)
    setLoading(false)
  }

  const handleLogout = async () => {
    await supabase.auth.signOut()
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-zinc-950 text-zinc-400 flex items-center justify-center text-sm">
        Memuat sistem...
      </div>
    )
  }

  if (!session) {
    return <Login />
  }

  return (
    <div className="min-h-screen bg-zinc-950 text-zinc-100">
      <nav className="border-b border-zinc-800 bg-zinc-900/60 backdrop-blur-md px-6 py-4 flex items-center justify-between sticky top-0 z-10">
        <div>
          <span className="font-semibold text-sm">Sistem Informasi Kerja</span>
          <span className="ml-3 px-2.5 py-0.5 text-xs rounded-full bg-zinc-800 border border-zinc-700 text-zinc-300 uppercase">
            {profile?.role || 'User'}
          </span>
        </div>
        <div className="flex items-center gap-4">
          <span className="text-sm text-zinc-400">Halo, <strong className="text-zinc-200">{profile?.nama}</strong></span>
          <button
            onClick={handleLogout}
            className="flex items-center gap-1.5 px-3 py-1.5 text-xs bg-zinc-800 hover:bg-zinc-700 border border-zinc-700 rounded-lg transition cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" /> Keluar
          </button>
        </div>
      </nav>

      <main className="max-w-5xl mx-auto p-6">
        {profile?.role === 'karyawan' && <DashboardKaryawan profile={profile} />}
        {profile?.role === 'supervisor' && <DashboardSupervisor profile={profile} />}
        {profile?.role === 'admin' && <DashboardAdmin />}
      </main>
    </div>
  )
}