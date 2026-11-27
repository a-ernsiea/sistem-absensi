import { useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'
import { Users, FileCheck2, Send, CheckCircle } from 'lucide-react'

export default function DashboardSupervisor({ profile }) {
  const today = new Date().toISOString().split('T')[0]
  const [monitoringHariIni, setMonitoringHariIni] = useState([])
  const [daftarLaporan, setDaftarLaporan] = useState([])
  const [inputFeedback, setInputFeedback] = useState({})
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    fetchMonitoringTim()
    fetchSemuaLaporan()
  }, [])

  const fetchMonitoringTim = async () => {
    // Ambil semua karyawan beserta absensi & status kerja hari ini
    const { data: users } = await supabase
      .from('users')
      .select('id, nama, email')
      .eq('role', 'karyawan')

    const { data: absensi } = await supabase
      .from('absensi')
      .select('*')
      .eq('tanggal', today)

    const { data: status } = await supabase
      .from('status_kerja')
      .select('*')
      .eq('tanggal', today)

    const gabungan = (users || []).map((u) => ({
      ...u,
      absen: absensi?.find((a) => a.user_id === u.id) || null,
      status: status?.find((s) => s.user_id === u.id) || null
    }))

    setMonitoringHariIni(gabungan)
  }

  const fetchSemuaLaporan = async () => {
    const { data } = await supabase
      .from('laporan_progress')
      .select('*, users(nama), feedback(id, catatan_evaluasi)')
      .order('created_at', { ascending: false })
    setDaftarLaporan(data || [])
  }

  const handleKirimFeedback = async (laporanId) => {
    const teks = inputFeedback[laporanId]
    if (!teks || !teks.trim()) return

    setLoading(true)
    await supabase.from('feedback').insert({
      laporan_id: laporanId,
      supervisor_id: profile.id,
      catatan_evaluasi: teks.trim()
    })

    setInputFeedback((prev) => ({ ...prev, [laporanId]: '' }))
    await fetchSemuaLaporan()
    setLoading(false)
  }

  return (
    <div className="space-y-6">
      {/* Bagian 1: Monitoring Kehadiran & Status Tim Hari Ini */}
      <div className="p-6 bg-zinc-900 border border-zinc-800 rounded-2xl">
        <div className="flex items-center gap-2 text-zinc-200 font-semibold mb-1">
          <Users className="w-4 h-4 text-zinc-400" />
          <h2>Monitoring Kehadiran Tim ({today})</h2>
        </div>
        <p className="text-xs text-zinc-400 mb-4">Pantau status kerja dan jam absensi karyawan secara real-time.</p>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-sm">
            <thead>
              <tr className="border-b border-zinc-800 text-zinc-400 text-xs">
                <th className="py-3 px-4 font-medium">Nama Karyawan</th>
                <th className="py-3 px-4 font-medium">Status Kerja</th>
                <th className="py-3 px-4 font-medium">Jam Masuk</th>
                <th className="py-3 px-4 font-medium">Jam Keluar</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-800/60">
              {monitoringHariIni.length === 0 ? (
                <tr>
                  <td colSpan={4} className="py-4 px-4 text-zinc-500 text-xs">Belum ada akun karyawan terdaftar.</td>
                </tr>
              ) : (
                monitoringHariIni.map((item) => (
                  <tr key={item.id} className="hover:bg-zinc-950/50">
                    <td className="py-3 px-4 font-medium text-zinc-200">{item.nama}</td>
                    <td className="py-3 px-4">
                      {item.status ? (
                        <span className="px-2.5 py-0.5 text-xs font-medium bg-zinc-800 border border-zinc-700 rounded-md text-zinc-200">
                          {item.status.status}
                        </span>
                      ) : (
                        <span className="text-xs text-zinc-500">Belum diisi</span>
                      )}
                    </td>
                    <td className="py-3 px-4 font-mono text-xs text-zinc-300">
                      {item.absen?.jam_masuk || '--:--:--'}
                    </td>
                    <td className="py-3 px-4 font-mono text-xs text-zinc-300">
                      {item.absen?.jam_keluar || '--:--:--'}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Bagian 2: Laporan Progress & Evaluasi Feedback */}
      <div className="p-6 bg-zinc-900 border border-zinc-800 rounded-2xl">
        <div className="flex items-center gap-2 text-zinc-200 font-semibold mb-1">
          <FileCheck2 className="w-4 h-4 text-zinc-400" />
          <h2>Laporan Progress & Evaluasi Karyawan</h2>
        </div>
        <p className="text-xs text-zinc-400 mb-5">Tinjau capaian pekerjaan anggota tim dan berikan catatan evaluasi.</p>

        {daftarLaporan.length === 0 ? (
          <p className="text-sm text-zinc-500">Belum ada laporan progress yang masuk.</p>
        ) : (
          <div className="space-y-4">
            {daftarLaporan.map((lap) => (
              <div key={lap.id} className="p-4 bg-zinc-950 border border-zinc-800 rounded-xl space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <span className="font-semibold text-sm text-zinc-100">{lap.users?.nama || 'Karyawan'}</span>
                    <span className="text-xs text-zinc-500 ml-2">• {lap.tanggal}</span>
                  </div>
                  <span className="px-2.5 py-0.5 text-xs font-medium bg-zinc-800 text-zinc-200 rounded-full">
                    Penyelesaian: {lap.tingkat_penyelesaian}%
                  </span>
                </div>

                <p className="text-sm text-zinc-300">{lap.detail_pekerjaan}</p>
                {lap.kendala && lap.kendala !== '-' && (
                  <p className="text-xs text-amber-400/90">Kendala: {lap.kendala}</p>
                )}

                {/* Form / Tampilan Evaluasi */}
                {lap.feedback && lap.feedback.length > 0 ? (
                  <div className="p-3 bg-zinc-900/90 border border-zinc-800 rounded-lg flex items-start gap-2 text-xs text-zinc-300">
                    <CheckCircle className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                    <div>
                      <span className="font-semibold text-zinc-200">Evaluasi Terkirim: </span>
                      {lap.feedback[0].catatan_evaluasi}
                    </div>
                  </div>
                ) : (
                  <div className="flex gap-2 pt-1">
                    <input
                      type="text"
                      value={inputFeedback[lap.id] || ''}
                      onChange={(e) =>
                        setInputFeedback((prev) => ({ ...prev, [lap.id]: e.target.value }))
                      }
                      placeholder="Tulis catatan evaluasi / feedback..."
                      className="flex-1 px-3 py-2 bg-zinc-900 border border-zinc-800 rounded-lg text-xs focus:outline-none focus:border-zinc-600"
                    />
                    <button
                      onClick={() => handleKirimFeedback(lap.id)}
                      disabled={loading}
                      className="px-4 py-2 bg-zinc-100 hover:bg-white text-zinc-950 font-medium rounded-lg text-xs transition flex items-center gap-1.5 cursor-pointer"
                    >
                      <Send className="w-3.5 h-3.5" /> Kirim
                    </button>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}