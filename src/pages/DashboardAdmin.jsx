import { useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'
import { UserCog, Download, FileSpreadsheet } from 'lucide-react'

export default function DashboardAdmin() {
  const [users, setUsers] = useState([])
  const [rekapData, setRekapData] = useState([])

  useEffect(() => {
    fetchUsers()
    fetchRekapLaporan()
  }, [])

  const fetchUsers = async () => {
    const { data } = await supabase
      .from('users')
      .select('*')
      .order('created_at', { ascending: true })
    setUsers(data || [])
  }

  const fetchRekapLaporan = async () => {
    const { data: laporan } = await supabase
      .from('laporan_progress')
      .select('*, users(nama, email), feedback(catatan_evaluasi)')
      .order('tanggal', { ascending: false })

    const { data: absensi } = await supabase.from('absensi').select('*')
    const { data: status } = await supabase.from('status_kerja').select('*')

    const gabungan = (laporan || []).map((lap) => {
      const absenCocok = absensi?.find(
        (a) => a.user_id === lap.user_id && a.tanggal === lap.tanggal
      )
      const statusCocok = status?.find(
        (s) => s.user_id === lap.user_id && s.tanggal === lap.tanggal
      )
      return {
        tanggal: lap.tanggal,
        nama: lap.users?.nama || '-',
        status_kerja: statusCocok?.status || '-',
        jam_masuk: absenCocok?.jam_masuk || '-',
        jam_keluar: absenCocok?.jam_keluar || '-',
        pekerjaan: lap.detail_pekerjaan,
        progress: `${lap.tingkat_penyelesaian}%`,
        kendala: lap.kendala || '-',
        evaluasi: lap.feedback?.[0]?.catatan_evaluasi || 'Belum dievaluasi'
      }
    })

    setRekapData(gabungan)
  }

  const handleUbahRole = async (userId, roleBaru) => {
    await supabase.from('users').update({ role: roleBaru }).eq('id', userId)
    fetchUsers()
  }

  // Ekspor Rekapitulasi ke File CSV (Bisa langsung dibuka di Excel)
  const handleDownloadCSV = () => {
    if (rekapData.length === 0) return

    const headers = [
      'Tanggal',
      'Nama Karyawan',
      'Status Kerja',
      'Jam Masuk',
      'Jam Keluar',
      'Detail Pekerjaan',
      'Progress',
      'Kendala',
      'Evaluasi Supervisor'
    ]

    const rows = rekapData.map((r) => [
      r.tanggal,
      `"${r.nama}"`,
      r.status_kerja,
      r.jam_masuk,
      r.jam_keluar,
      `"${r.pekerjaan.replace(/"/g, '""')}"`,
      r.progress,
      `"${r.kendala.replace(/"/g, '""')}"`,
      `"${r.evaluasi.replace(/"/g, '""')}"`
    ])

    const csvContent =
      'data:text/csv;charset=utf-8,' +
      [headers.join(','), ...rows.map((e) => e.join(','))].join('\n')

    const encodedUri = encodeURI(csvContent)
    const link = document.createElement('a')
    link.setAttribute('href', encodedUri)
    link.setAttribute('download', `Rekap_Aktivitas_Kerja_${new Date().toISOString().split('T')[0]}.csv`)
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
  }

  return (
    <div className="space-y-6">
      {/* Bagian 1: Rekapitulasi Administrasi Terintegrasi */}
      <div className="p-6 bg-zinc-900 border border-zinc-800 rounded-2xl">
        <div className="flex flex-wrap items-center justify-between gap-4 mb-5">
          <div>
            <div className="flex items-center gap-2 text-zinc-200 font-semibold mb-1">
              <FileSpreadsheet className="w-4 h-4 text-zinc-400" />
              <h2>Rekapitulasi Data Terintegrasi</h2>
            </div>
            <p className="text-xs text-zinc-400">
              Gabungan otomatis data absensi, status WFH/WFO, laporan progress, dan evaluasi.
            </p>
          </div>

          <button
            onClick={handleDownloadCSV}
            disabled={rekapData.length === 0}
            className="px-4 py-2.5 bg-zinc-100 hover:bg-white disabled:bg-zinc-800 disabled:text-zinc-500 text-zinc-950 font-medium rounded-xl text-xs transition flex items-center gap-2 cursor-pointer"
          >
            <Download className="w-4 h-4" /> Unduh Rekap (.CSV / Excel)
          </button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-zinc-800 text-zinc-400">
                <th className="py-3 px-3 font-medium">Tanggal</th>
                <th className="py-3 px-3 font-medium">Nama</th>
                <th className="py-3 px-3 font-medium">Status</th>
                <th className="py-3 px-3 font-medium">Masuk / Keluar</th>
                <th className="py-3 px-3 font-medium">Pekerjaan</th>
                <th className="py-3 px-3 font-medium">Progress</th>
                <th className="py-3 px-3 font-medium">Evaluasi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-800/60">
              {rekapData.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-4 px-3 text-zinc-500">Belum ada data aktivitas yang terekam.</td>
                </tr>
              ) : (
                rekapData.map((row, idx) => (
                  <tr key={idx} className="hover:bg-zinc-950/50">
                    <td className="py-3 px-3 text-zinc-400 whitespace-nowrap">{row.tanggal}</td>
                    <td className="py-3 px-3 font-medium text-zinc-200 whitespace-nowrap">{row.nama}</td>
                    <td className="py-3 px-3">
                      <span className="px-2 py-0.5 bg-zinc-800 rounded text-zinc-300">{row.status_kerja}</span>
                    </td>
                    <td className="py-3 px-3 font-mono text-zinc-400 whitespace-nowrap">
                      {row.jam_masuk} - {row.jam_keluar}
                    </td>
                    <td className="py-3 px-3 text-zinc-300 max-w-xs truncate">{row.pekerjaan}</td>
                    <td className="py-3 px-3 font-semibold text-zinc-200">{row.progress}</td>
                    <td className="py-3 px-3 text-zinc-400">{row.evaluasi}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Bagian 2: Manajemen Pengguna & Hak Akses */}
      <div className="p-6 bg-zinc-900 border border-zinc-800 rounded-2xl">
        <div className="flex items-center gap-2 text-zinc-200 font-semibold mb-1">
          <UserCog className="w-4 h-4 text-zinc-400" />
          <h2>Manajemen Pengguna & Hak Akses</h2>
        </div>
        <p className="text-xs text-zinc-400 mb-4">Kelola daftar akun pengguna dan atur peran masing-masing.</p>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-sm">
            <thead>
              <tr className="border-b border-zinc-800 text-zinc-400 text-xs">
                <th className="py-3 px-4 font-medium">Nama</th>
                <th className="py-3 px-4 font-medium">Email</th>
                <th className="py-3 px-4 font-medium">Role Saat Ini</th>
                <th className="py-3 px-4 font-medium">Ubah Role</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-800/60">
              {users.map((u) => (
                <tr key={u.id} className="hover:bg-zinc-950/50">
                  <td className="py-3 px-4 font-medium text-zinc-200">{u.nama}</td>
                  <td className="py-3 px-4 text-zinc-400 text-xs">{u.email}</td>
                  <td className="py-3 px-4">
                    <span className="px-2.5 py-0.5 text-xs uppercase bg-zinc-800 border border-zinc-700 rounded-full text-zinc-300">
                      {u.role}
                    </span>
                  </td>
                  <td className="py-3 px-4">
                    <select
                      value={u.role}
                      onChange={(e) => handleUbahRole(u.id, e.target.value)}
                      className="px-3 py-1.5 bg-zinc-950 border border-zinc-800 rounded-lg text-xs text-zinc-200 focus:outline-none"
                    >
                      <option value="karyawan">Karyawan</option>
                      <option value="supervisor">Supervisor</option>
                      <option value="admin">Admin</option>
                    </select>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}