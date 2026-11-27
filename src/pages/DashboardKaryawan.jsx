import { useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'
import { Clock, MapPin, FileText, CheckCircle2, Send, MessageSquare } from 'lucide-react'

export default function DashboardKaryawan({ profile }) {
  const today = new Date().toISOString().split('T')[0]

  // State Absensi & Status Kerja
  const [absenHariIni, setAbsenHariIni] = useState(null)
  const [statusHariIni, setStatusHariIni] = useState(null)
  const [statusPilihan, setStatusPilihan] = useState('WFO')
  const [keteranganStatus, setKeteranganStatus] = useState('')

  // State Laporan Progress
  const [detailPekerjaan, setDetailPekerjaan] = useState('')
  const [persentase, setPersentase] = useState(50)
  const [kendala, setKendala] = useState('')
  const [riwayatLaporan, setRiwayatLaporan] = useState([])
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    if (profile?.id) {
      fetchDataHariIni()
      fetchRiwayatLaporan()
    }
  }, [profile])

  const fetchDataHariIni = async () => {
    // Cek absensi hari ini
    const { data: dataAbsen } = await supabase
      .from('absensi')
      .select('*')
      .eq('user_id', profile.id)
      .eq('tanggal', today)
      .maybeSingle()
    setAbsenHariIni(dataAbsen)

    // Cek status kerja hari ini
    const { data: dataStatus } = await supabase
      .from('status_kerja')
      .select('*')
      .eq('user_id', profile.id)
      .eq('tanggal', today)
      .maybeSingle()
    setStatusHariIni(dataStatus)
  }

  const fetchRiwayatLaporan = async () => {
    const { data } = await supabase
      .from('laporan_progress')
      .select('*, feedback(catatan_evaluasi, created_at)')
      .eq('user_id', profile.id)
      .order('created_at', { ascending: false })
    setRiwayatLaporan(data || [])
  }

  // Fungsi Check-In / Check-Out
  const handleAbsen = async (tipe) => {
    setLoading(true)
    const jamSekarang = new Date().toTimeString().split(' ')[0]

    if (tipe === 'masuk') {
      await supabase.from('absensi').insert({
        user_id: profile.id,
        tanggal: today,
        jam_masuk: jamSekarang
      })
    } else if (tipe === 'keluar' && absenHariIni) {
      await supabase
        .from('absensi')
        .update({ jam_keluar: jamSekarang })
        .eq('id', absenHariIni.id)
    }

    await fetchDataHariIni()
    setLoading(false)
  }

  // Fungsi Simpan Status Kerja
  const handleSimpanStatus = async (e) => {
    e.preventDefault()
    setLoading(true)
    await supabase.from('status_kerja').insert({
      user_id: profile.id,
      tanggal: today,
      status: statusPilihan,
      keterangan: keteranganStatus
    })
    setKeteranganStatus('')
    await fetchDataHariIni()
    setLoading(false)
  }

  // Fungsi Kirim Laporan Progress
  const handleKirimLaporan = async (e) => {
    e.preventDefault()
    setLoading(true)
    await supabase.from('laporan_progress').insert({
      user_id: profile.id,
      tanggal: today,
      detail_pekerjaan: detailPekerjaan,
      tingkat_penyelesaian: Number(persentase),
      kendala: kendala || '-'
    })
    setDetailPekerjaan('')
    setPersentase(50)
    setKendala('')
    await fetchRiwayatLaporan()
    setLoading(false)
  }

  return (
    <div className="space-y-6">
      {/* Bagian Atas: Absensi & Status Kerja */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Kartu 1: Modul Absensi Digital */}
        <div className="p-6 bg-zinc-900 border border-zinc-800 rounded-2xl flex flex-col justify-between">
          <div>
            <div className="flex items-center gap-2 text-zinc-200 font-semibold mb-1">
              <Clock className="w-4 h-4 text-zinc-400" />
              <h2>Absensi Harian ({today})</h2>
            </div>
            <p className="text-xs text-zinc-400 mb-5">Catat jam masuk dan jam pulang kerja Anda hari ini.</p>

            <div className="grid grid-cols-2 gap-3 mb-5">
              <div className="p-3.5 bg-zinc-950 border border-zinc-800/80 rounded-xl">
                <span className="text-xs text-zinc-500 block">Jam Masuk</span>
                <span className="text-lg font-mono font-semibold text-zinc-100">
                  {absenHariIni?.jam_masuk || '--:--:--'}
                </span>
              </div>
              <div className="p-3.5 bg-zinc-950 border border-zinc-800/80 rounded-xl">
                <span className="text-xs text-zinc-500 block">Jam Keluar</span>
                <span className="text-lg font-mono font-semibold text-zinc-100">
                  {absenHariIni?.jam_keluar || '--:--:--'}
                </span>
              </div>
            </div>
          </div>

          <div className="flex gap-3">
            <button
              onClick={() => handleAbsen('masuk')}
              disabled={loading || !!absenHariIni?.jam_masuk}
              className="flex-1 py-2.5 px-4 bg-zinc-100 hover:bg-white disabled:bg-zinc-800 disabled:text-zinc-500 text-zinc-950 font-medium rounded-xl text-sm transition cursor-pointer disabled:cursor-not-allowed"
            >
              {absenHariIni?.jam_masuk ? 'Sudah Check-In' : 'Check-In Masuk'}
            </button>
            <button
              onClick={() => handleAbsen('keluar')}
              disabled={loading || !absenHariIni?.jam_masuk || !!absenHariIni?.jam_keluar}
              className="flex-1 py-2.5 px-4 bg-zinc-800 hover:bg-zinc-700 disabled:bg-zinc-900 disabled:text-zinc-600 border border-zinc-700 text-zinc-100 font-medium rounded-xl text-sm transition cursor-pointer disabled:cursor-not-allowed"
            >
              {absenHariIni?.jam_keluar ? 'Sudah Check-Out' : 'Check-Out Pulang'}
            </button>
          </div>
        </div>

        {/* Kartu 2: Modul Status Kerja */}
        <div className="p-6 bg-zinc-900 border border-zinc-800 rounded-2xl flex flex-col justify-between">
          <div>
            <div className="flex items-center gap-2 text-zinc-200 font-semibold mb-1">
              <MapPin className="w-4 h-4 text-zinc-400" />
              <h2>Status Kerja Hari Ini</h2>
            </div>
            <p className="text-xs text-zinc-400 mb-4">Tentukan lokasi atau status pelaksanaan kerja Anda.</p>

            {statusHariIni ? (
              <div className="p-4 bg-zinc-950 border border-zinc-800 rounded-xl flex items-start gap-3">
                <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0 mt-0.5" />
                <div>
                  <span className="inline-block px-2.5 py-0.5 text-xs font-semibold bg-zinc-800 text-zinc-100 rounded-md mb-1">
                    {statusHariIni.status}
                  </span>
                  <p className="text-sm text-zinc-400">
                    {statusHariIni.keterangan || 'Tidak ada keterangan tambahan.'}
                  </p>
                </div>
              </div>
            ) : (
              <form onSubmit={handleSimpanStatus} className="space-y-3">
                <div className="grid grid-cols-2 gap-2">
                  {['WFO', 'WFH', 'Dinas', 'Izin/Sakit'].map((item) => (
                    <button
                      type="button"
                      key={item}
                      onClick={() => setStatusPilihan(item)}
                      className={`py-2 px-3 rounded-xl text-xs font-medium border transition cursor-pointer ${
                        statusPilihan === item
                          ? 'bg-zinc-100 text-zinc-950 border-zinc-100'
                          : 'bg-zinc-950 text-zinc-400 border-zinc-800 hover:border-zinc-700'
                      }`}
                    >
                      {item}
                    </button>
                  ))}
                </div>
                <input
                  type="text"
                  value={keteranganStatus}
                  onChange={(e) => setKeteranganStatus(e.target.value)}
                  placeholder="Keterangan opsional (misal: Kunjungan klien)"
                  className="w-full px-3.5 py-2 bg-zinc-950 border border-zinc-800 rounded-xl text-xs focus:outline-none focus:border-zinc-600"
                />
                <button
                  type="submit"
                  disabled={loading}
                  className="w-full py-2.5 px-4 bg-zinc-100 hover:bg-white text-zinc-950 font-medium rounded-xl text-sm transition cursor-pointer"
                >
                  Simpan Status Kerja
                </button>
              </form>
            )}
          </div>
        </div>
      </div>

      {/* Bagian Tengah: Form Laporan Progress */}
      <div className="p-6 bg-zinc-900 border border-zinc-800 rounded-2xl">
        <div className="flex items-center gap-2 text-zinc-200 font-semibold mb-1">
          <FileText className="w-4 h-4 text-zinc-400" />
          <h2>Buat Laporan Progress Pekerjaan</h2>
        </div>
        <p className="text-xs text-zinc-400 mb-5">Sampaikan capaian tugas dan kendala yang dihadapi hari ini.</p>

        <form onSubmit={handleKirimLaporan} className="space-y-4">
          <div>
            <label className="block text-xs font-medium text-zinc-400 mb-1.5">Detail Pekerjaan</label>
            <textarea
              required
              rows={3}
              value={detailPekerjaan}
              onChange={(e) => setDetailPekerjaan(e.target.value)}
              placeholder="Jelaskan tugas yang dikerjakan hari ini..."
              className="w-full px-3.5 py-2.5 bg-zinc-950 border border-zinc-800 rounded-xl text-sm focus:outline-none focus:border-zinc-600"
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-zinc-400 mb-1.5">
                Tingkat Penyelesaian: <span className="text-zinc-100 font-semibold">{persentase}%</span>
              </label>
              <input
                type="range"
                min="0"
                max="100"
                step="5"
                value={persentase}
                onChange={(e) => setPersentase(e.target.value)}
                className="w-full accent-zinc-100 cursor-pointer mt-2"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-zinc-400 mb-1.5">Kendala (Jika ada)</label>
              <input
                type="text"
                value={kendala}
                onChange={(e) => setKendala(e.target.value)}
                placeholder="Kosongkan jika tidak ada kendala"
                className="w-full px-3.5 py-2 bg-zinc-950 border border-zinc-800 rounded-xl text-sm focus:outline-none focus:border-zinc-600"
              />
            </div>
          </div>

          <div className="flex justify-end">
            <button
              type="submit"
              disabled={loading}
              className="py-2.5 px-5 bg-zinc-100 hover:bg-white text-zinc-950 font-medium rounded-xl text-sm transition flex items-center gap-2 cursor-pointer"
            >
              <Send className="w-4 h-4" /> Kirim Laporan
            </button>
          </div>
        </form>
      </div>

      {/* Bagian Bawah: Riwayat Laporan & Evaluasi Supervisor */}
      <div className="p-6 bg-zinc-900 border border-zinc-800 rounded-2xl">
        <h3 className="text-base font-semibold mb-4">Riwayat Aktivitas & Evaluasi</h3>
        {riwayatLaporan.length === 0 ? (
          <p className="text-sm text-zinc-500">Belum ada laporan pekerjaan yang dikirim.</p>
        ) : (
          <div className="space-y-3">
            {riwayatLaporan.map((lap) => (
              <div key={lap.id} className="p-4 bg-zinc-950 border border-zinc-800/80 rounded-xl space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs text-zinc-500">{lap.tanggal}</span>
                  <span className="px-2.5 py-0.5 text-xs font-medium bg-zinc-800 text-zinc-200 rounded-full">
                    Progress: {lap.tingkat_penyelesaian}%
                  </span>
                </div>
                <p className="text-sm text-zinc-200">{lap.detail_pekerjaan}</p>
                {lap.kendala && lap.kendala !== '-' && (
                  <p className="text-xs text-amber-400/90">Kendala: {lap.kendala}</p>
                )}

                {/* Tampilkan Feedback Supervisor jika sudah ada */}
                {lap.feedback && lap.feedback.length > 0 && (
                  <div className="mt-2 pt-2 border-t border-zinc-800/80 flex items-start gap-2 text-xs text-zinc-300">
                    <MessageSquare className="w-3.5 h-3.5 text-zinc-400 shrink-0 mt-0.5" />
                    <div>
                      <span className="font-semibold text-zinc-200">Evaluasi Supervisor: </span>
                      {lap.feedback[0].catatan_evaluasi}
                    </div>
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