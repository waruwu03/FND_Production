"use client"

import { useState, useEffect } from "react"
import { fetchAPI } from "@/lib/api"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { EventsChart } from "@/components/admin/events-chart"
import { StatusChart } from "@/components/admin/status-chart"
import {
  Download,
  TrendingUp,
  Calendar,
  DollarSign,
  FileText,
  ChevronDown,
  ShieldCheck,
  AlertTriangle,
  Play,
  RefreshCw,
  CheckCircle2,
  XCircle,
  Lock,
  Unlock,
  Activity,
  Ticket,
  Navigation,
  Clock,
  Building2,
} from "lucide-react"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { EventStatus } from "@/lib/types"
import { toast } from "sonner"

export default function AdminReportsPage() {
  const [data, setData] = useState<any>(null)
  const [loading, setLoading] = useState(true)
  const [equipmentList, setEquipmentList] = useState<any[]>([])

  // Audit Log Transaksi (booking_logs)
  const [bookingLogs, setBookingLogs] = useState<any[]>([])
  const [logSummary, setLogSummary] = useState<any>(null)
  const [logFilter, setLogFilter] = useState<"all" | "success" | "conflict">("all")
  const [loadingLogs, setLoadingLogs] = useState(false)

  // Simulator Konkurensi Pessimistic Locking
  const [simConfig, setSimConfig] = useState({
    equipmentId: "1",
    eventDate: "2026-12-22",
    concurrentRequests: 5,
    quantityPerRequest: 3,
    mode: "pessimistic" as "pessimistic" | "nolock",
  })
  const [simRunning, setSimRunning] = useState(false)
  const [simResult, setSimResult] = useState<any>(null)

  // Simulator Decision Engine Spatio-Temporal (S8 Estafet & S9 Pinjam Vendor)
  const [spatioConfig, setSpatioConfig] = useState({
    equipmentId: "12",
    eventDate: "2026-12-20",
    startTime: "15:00",
    endTime: "21:00",
    location: "Balai Kartini Kuningan, Jakarta Selatan",
    venueAreaM2: 250,
    quantity: 4,
  })
  const [spatioRunning, setSpatioRunning] = useState(false)
  const [spatioResult, setSpatioResult] = useState<any>(null)

  useEffect(() => {
    fetchReportData()
    fetchBookingLogs()
  }, [])

  async function fetchReportData() {
    setLoading(true)
    try {
      const [eventsRes, paymentsRes, eqRes] = await Promise.all([
        fetchAPI("/events"),
        fetchAPI("/payments"),
        fetchAPI("/equipment"),
      ])

      if (eqRes.success && Array.isArray(eqRes.data)) {
        setEquipmentList(eqRes.data)
        if (eqRes.data.length > 0) {
          const hazeItem = eqRes.data.find((item: any) =>
            String(item.name || "").toLowerCase().includes("haze")
          )
          const spatioDefaultId = String((hazeItem || eqRes.data[0]).id)
          setSimConfig((prev) => ({ ...prev, equipmentId: String(eqRes.data[0].id) }))
          setSpatioConfig((prev) => ({ ...prev, equipmentId: spatioDefaultId }))
        }
      }

      if (eventsRes.success && paymentsRes.success) {
        const events = eventsRes.data
        const payments = paymentsRes.data

        const currentYear = new Date().getFullYear()
        const monthlyData = Array.from({ length: 12 }, (_, i) => {
          const month = [
            "Jan",
            "Feb",
            "Mar",
            "Apr",
            "Mei",
            "Jun",
            "Jul",
            "Agu",
            "Sep",
            "Okt",
            "Nov",
            "Des",
          ][i]
          const count = events.filter((e: any) => {
            const date = new Date(e.event_date)
            return date.getFullYear() === currentYear && date.getMonth() === i
          }).length
          return { month, count }
        })

        const statusCounts: Record<string, number> = {}
        events.forEach((e: any) => {
          statusCounts[e.status] = (statusCounts[e.status] || 0) + 1
        })
        const eventsByStatus = Object.entries(statusCounts).map(([status, count]) => ({
          status: status as EventStatus,
          count,
          percentage: events.length > 0 ? Math.round((count / events.length) * 100) : 0,
        }))

        const totalRevenue = payments
          .filter((p: any) => p.status === "paid")
          .reduce((sum: number, p: any) => sum + Number(p.amount), 0)
        const pendingRevenue = payments
          .filter((p: any) => p.status === "unpaid")
          .reduce((sum: number, p: any) => sum + Number(p.amount), 0)

        setData({
          monthlyData,
          eventsByStatus,
          totalRevenue,
          pendingRevenue,
          totalEvents: events.length,
          abnormalEvents: events.filter((e: any) => Boolean(e.allocation_notes)),
        })
      }
    } catch (error: any) {
      console.warn("Gagal memuat data laporan:", error?.message || error)
      toast.error(error?.message || "Gagal memuat data laporan")
    } finally {
      setLoading(false)
    }
  }

  async function fetchBookingLogs() {
    setLoadingLogs(true)
    try {
      const res = await fetchAPI<any>("/events/booking-logs?limit=100")
      if (res.success) {
        setBookingLogs(res.data || [])
        setLogSummary(res.summary || null)
      }
    } catch (err) {
      console.error("Error fetching booking logs:", err)
    } finally {
      setLoadingLogs(false)
    }
  }

  async function runConcurrencySimulation() {
    setSimRunning(true)
    const toastId = toast.loading(
      `Menjalankan ${simConfig.concurrentRequests} request paralel (${
        simConfig.mode === "pessimistic" ? "SELECT ... FOR UPDATE" : "Tanpa Lock"
      })...`
    )
    try {
      const res = await fetchAPI<any>("/events/simulate-concurrency", {
        method: "POST",
        body: JSON.stringify({
          equipmentId: Number(simConfig.equipmentId),
          eventDate: simConfig.eventDate,
          concurrentRequests: Number(simConfig.concurrentRequests),
          quantityPerRequest: Number(simConfig.quantityPerRequest),
          mode: simConfig.mode,
          cleanupAfter: true,
        }),
      })

      if (res.success) {
        setSimResult(res.data)
        await fetchBookingLogs()
        if (res.data.overbookingOccurred) {
          toast.error(
            `Overbooking Terdeteksi pada Mode Tanpa Lock! (${res.data.totalAllocatedUnits}/${res.data.initialRemainingOnDate} unit dialokasikan)`,
            { id: toastId }
          )
        } else {
          toast.success(
            `Simulasi Selesai (${res.data.elapsedMs} ms): ${res.data.acceptedCount} COMMIT, ${res.data.rejectedCount} ROLLBACK — 0 Overbooking!`,
            { id: toastId }
          )
        }
      }
    } catch (err: any) {
      toast.error(err.message || "Gagal menjalankan simulasi konkurensi", { id: toastId })
    } finally {
      setSimRunning(false)
    }
  }

  async function runSpatioTemporalCheck(overrideConfig?: typeof spatioConfig) {
    const cfg = overrideConfig || spatioConfig
    setSpatioRunning(true)
    const toastId = toast.loading("Mengevaluasi Haversine, Interval Scheduling & fallback vendor...")
    try {
      const res = await fetchAPI<any>("/events/analyze-allocation", {
        method: "POST",
        body: JSON.stringify({
          eventDate: cfg.eventDate,
          startTime: cfg.startTime,
          endTime: cfg.endTime,
          location: cfg.location,
          venueAreaM2: Number(cfg.venueAreaM2) || 250,
          equipment: [{ equipmentId: Number(cfg.equipmentId), quantity: Number(cfg.quantity) || 1 }],
        }),
      })
      if (res.success) {
        setSpatioResult(res.data)
        toast.success("Evaluasi Spatio-Temporal selesai", { id: toastId })
      } else {
        toast.error(res.error || "Gagal mengevaluasi alokasi", { id: toastId })
      }
    } catch (err: any) {
      toast.error(err?.message || "Gagal mengevaluasi alokasi", { id: toastId })
    } finally {
      setSpatioRunning(false)
    }
  }

  function applySpatioPreset(preset: "S8" | "S9") {
    const hazeItem = equipmentList.find((item: any) =>
      String(item.name || "").toLowerCase().includes("haze")
    )
    const eqId = String((hazeItem || equipmentList[0])?.id || spatioConfig.equipmentId || "12")
    const nextCfg =
      preset === "S8"
        ? {
            equipmentId: eqId,
            eventDate: "2026-12-20",
            startTime: "15:00",
            endTime: "21:00",
            location: "Balai Kartini Kuningan, Jakarta Selatan",
            venueAreaM2: 250,
            quantity: 4,
          }
        : {
            equipmentId: eqId,
            eventDate: "2026-12-20",
            startTime: "12:30",
            endTime: "18:30",
            location: "Summarecon Mall Bekasi, Bekasi",
            venueAreaM2: 300,
            quantity: 3,
          }
    setSpatioConfig(nextCfg)
    runSpatioTemporalCheck(nextCfg)
  }

  async function exportToPDF() {
    try {
      window.open("/api/proxy/reports/export/pdf", "_blank", "noopener,noreferrer")
      toast.success("Mempersiapkan download PDF...")
    } catch (error) {
      console.error(error)
      toast.error("Gagal mengekspor PDF")
    }
  }

  async function exportToExcel() {
    try {
      window.open("/api/proxy/reports/export/excel", "_blank", "noopener,noreferrer")
      toast.success("Mempersiapkan download Excel...")
    } catch (error) {
      console.error(error)
      toast.error("Gagal mengekspor Excel")
    }
  }

  const filteredLogs = bookingLogs.filter((log) => {
    if (logFilter === "all") return true
    return log.result === logFilter
  })

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent" />
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold text-foreground">
            Reports &amp; Evaluasi Algoritma (Locking + Spatio-Temporal)
          </h1>
          <p className="text-muted-foreground">
            Analisa performa operasional, uji S1–S9 (Pessimistic Locking, Haversine &amp; Sub-Rental), serta audit log transaksi (
            <code className="text-xs font-mono">booking_logs</code>)
          </p>
        </div>
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="outline">
              <Download className="mr-2 h-4 w-4" />
              Export Laporan
              <ChevronDown className="ml-2 h-4 w-4" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            <DropdownMenuItem onClick={exportToPDF}>Export ke PDF (.pdf)</DropdownMenuItem>
            <DropdownMenuItem onClick={exportToExcel}>Export ke Excel (.xlsx)</DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>

      {/* KPI Summary Cards */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-3">
              <div className="h-10 w-10 rounded-lg bg-[#FEF8E7] flex items-center justify-center">
                <Ticket className="h-5 w-5 text-[#C8962E]" />
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Total Event</p>
                <p className="text-xl font-bold">{data?.totalEvents || 0}</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-3">
              <div className="h-10 w-10 rounded-lg bg-green-100 flex items-center justify-center">
                <DollarSign className="h-5 w-5 text-green-600" />
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Revenue Terbayar</p>
                <p className="text-xl font-bold">
                  Rp {((data?.totalRevenue || 0) / 1000000).toFixed(1)}M
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-3">
              <div className="h-10 w-10 rounded-lg bg-amber-100 flex items-center justify-center">
                <TrendingUp className="h-5 w-5 text-amber-600" />
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Tagihan Pending</p>
                <p className="text-xl font-bold">
                  Rp {((data?.pendingRevenue || 0) / 1000000).toFixed(1)}M
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-3">
              <div className="h-10 w-10 rounded-lg bg-emerald-100 flex items-center justify-center">
                <ShieldCheck className="h-5 w-5 text-emerald-600" />
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Overbooking Dicegah</p>
                <p className="text-xl font-bold text-emerald-700">
                  {logSummary?.conflictCount ?? 0} Konflik
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Charts */}
      <div className="grid gap-6 lg:grid-cols-2">
        <EventsChart data={data?.monthlyData || []} />
        <StatusChart data={data?.eventsByStatus || []} total={data?.totalEvents || 0} />
      </div>

      {/* Rekap Solusi Kondisi Abnormal (Estafet & Pinjam Vendor) */}
      <Card className="border-amber-200/80 shadow-sm">
        <CardHeader className="bg-amber-50/50 border-b">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-2">
            <div>
              <CardTitle className="text-lg text-amber-950">
                Rekap Solusi Kondisi Abnormal (Estafet Antar-Event &amp; Pinjam Vendor)
              </CardTitle>
              <p className="text-xs text-amber-800 mt-1">
                Daftar pesanan yang tetap diterima saat stok gudang tidak mencukupi melalui estafet jarak/waktu atau catatan sub-sewa vendor.
              </p>
            </div>
            <Badge variant="outline" className="w-fit bg-white text-amber-800 border-amber-300">
              {data?.abnormalEvents?.length || 0} Event dengan Solusi Khusus
            </Badge>
          </div>
        </CardHeader>
        <CardContent className="pt-4">
          {!data?.abnormalEvents?.length ? (
            <p className="text-xs text-muted-foreground py-4 text-center">
              Belum ada event dengan alokasi estafet atau pinjam vendor.
            </p>
          ) : (
            <div className="space-y-2.5">
              {data.abnormalEvents.map((ev: any) => (
                <div
                  key={ev.id}
                  className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 rounded-lg border bg-card p-3 text-xs"
                >
                  <div className="space-y-1">
                    <div className="flex items-center gap-2 font-semibold text-sm">
                      <span>{ev.name}</span>
                      <Badge variant="secondary" className="text-[10px]">
                        {String(ev.event_date).slice(0, 10)}
                      </Badge>
                    </div>
                    <p className="text-muted-foreground">{ev.location}</p>
                    <p className="text-amber-900 whitespace-pre-line">{ev.allocation_notes}</p>
                  </div>
                  <a
                    href={`/admin/events/${ev.id}`}
                    className="text-primary font-medium hover:underline shrink-0"
                  >
                    Lihat Detail →
                  </a>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Simulasi Decision Engine Spatio-Temporal (S8 Estafet & S9 Pinjam Vendor) */}
      <Card className="border-[#D4A017]/30 shadow-sm">
        <CardHeader className="bg-muted/30 border-b">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-2">
            <div>
              <CardTitle className="flex items-center gap-2 text-lg">
                <Navigation className="h-5 w-5 text-[#C8962E]" />
                Simulasi Uji Algoritma Spatio-Temporal &amp; Sub-Rental (S8 &amp; S9)
              </CardTitle>
              <p className="text-xs text-muted-foreground mt-1">
                Uji langsung Formula Haversine (batas &le; 15 km), Interval Scheduling (waktu bongkar + kirim + pasang), dan fallback pinjam vendor tanpa mengotori database.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <Button type="button" size="sm" variant="outline" onClick={() => applySpatioPreset("S8")} disabled={spatioRunning}>
                Preset S8: Estafet (&le; 15 km)
              </Button>
              <Button type="button" size="sm" variant="outline" onClick={() => applySpatioPreset("S9")} disabled={spatioRunning}>
                Preset S9: Sub-Rental Vendor
              </Button>
            </div>
          </div>
        </CardHeader>
        <CardContent className="pt-6 space-y-5">
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-12 items-end">
            <div className="space-y-1.5 min-w-0 sm:col-span-2 lg:col-span-3">
              <Label className="text-xs">Peralatan Uji</Label>
              <Select
                value={spatioConfig.equipmentId}
                onValueChange={(v) => setSpatioConfig({ ...spatioConfig, equipmentId: v })}
              >
                <SelectTrigger className="w-full min-w-0">
                  <SelectValue placeholder="Pilih peralatan..." />
                </SelectTrigger>
                <SelectContent>
                  {equipmentList.map((eq) => (
                    <SelectItem key={String(eq.id)} value={String(eq.id)}>
                      {eq.name} ({eq.total_stock} unit)
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-1.5 min-w-0 lg:col-span-2">
              <Label className="text-xs">Tanggal Target</Label>
              <Input
                type="date"
                value={spatioConfig.eventDate}
                onChange={(e) => setSpatioConfig({ ...spatioConfig, eventDate: e.target.value })}
              />
            </div>

            <div className="space-y-1.5 min-w-0 lg:col-span-2">
              <Label className="text-xs">Jam Mulai - Selesai</Label>
              <div className="flex items-center gap-1">
                <Input
                  type="time"
                  value={spatioConfig.startTime}
                  onChange={(e) => setSpatioConfig({ ...spatioConfig, startTime: e.target.value })}
                />
                <Input
                  type="time"
                  value={spatioConfig.endTime}
                  onChange={(e) => setSpatioConfig({ ...spatioConfig, endTime: e.target.value })}
                />
              </div>
            </div>

            <div className="space-y-1.5 min-w-0 lg:col-span-3">
              <Label className="text-xs">Lokasi Venue Target</Label>
              <Input
                value={spatioConfig.location}
                onChange={(e) => setSpatioConfig({ ...spatioConfig, location: e.target.value })}
                placeholder="Mis. Kuningan / Bekasi Barat"
              />
            </div>

            <div className="space-y-1.5 min-w-0 lg:col-span-1">
              <Label className="text-xs">Luas (m2)</Label>
              <Input
                type="number"
                min={50}
                value={spatioConfig.venueAreaM2}
                onChange={(e) => setSpatioConfig({ ...spatioConfig, venueAreaM2: Number(e.target.value || 250) })}
              />
            </div>

            <div className="space-y-1.5 min-w-0 lg:col-span-1">
              <Label className="text-xs">Qty</Label>
              <Input
                type="number"
                min={1}
                value={spatioConfig.quantity}
                onChange={(e) => setSpatioConfig({ ...spatioConfig, quantity: Number(e.target.value || 1) })}
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-4 pt-2 border-t">
            <p className="text-xs text-muted-foreground">
              Memanggil <code className="font-mono">POST /api/events/analyze-allocation</code> (<code className="font-mono">smartAllocation.js</code>) secara read-only.
            </p>
            <Button onClick={() => runSpatioTemporalCheck()} disabled={spatioRunning}>
              {spatioRunning ? (
                <>
                  <RefreshCw className="mr-2 h-4 w-4 animate-spin" />
                  Menganalisis Rute &amp; Jeda...
                </>
              ) : (
                <>
                  <Play className="mr-2 h-4 w-4" />
                  Uji Spatio-Temporal
                </>
              )}
            </Button>
          </div>

          {spatioResult && (
            <div className="space-y-3 pt-4 border-t">
              <div className="flex flex-wrap items-center gap-3 text-xs text-muted-foreground">
                <span>
                  Koordinat Venue:{" "}
                  <strong>
                    {spatioResult.coordinates
                      ? `${spatioResult.coordinates.lat}, ${spatioResult.coordinates.lng} (${spatioResult.coordinates.matchedArea || spatioResult.coordinates.source})`
                      : "Tidak terdeteksi"}
                  </strong>
                </span>
                <Badge variant={spatioResult.hasAbnormalCondition ? "secondary" : "outline"}>
                  {spatioResult.hasAbnormalCondition ? "Kondisi Abnormal Terdeteksi (Estafet / Vendor)" : "Stok Gudang Internal Cukup"}
                </Badge>
              </div>

              {(spatioResult.plans || []).map((plan: any) => (
                <div key={plan.equipmentId} className="rounded-lg border bg-card p-4 space-y-2 text-xs">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-semibold text-sm">{plan.equipmentName} (Diminta: {plan.requestedQty} unit)</span>
                    <div className="flex items-center gap-1.5">
                      {plan.sourceType === "internal" && (
                        <Badge className="bg-emerald-600 text-white">Gudang Internal ({plan.internalQty})</Badge>
                      )}
                      {plan.sourceType === "relay" && (
                        <Badge className="bg-blue-600 text-white">Estafet Event ({plan.relayQty})</Badge>
                      )}
                      {plan.sourceType === "vendor" && (
                        <Badge className="bg-amber-600 text-white">Sub-Rental Vendor ({plan.vendorQty})</Badge>
                      )}
                    </div>
                  </div>
                  <p className="text-amber-950 font-medium">{plan.note}</p>
                  {plan.relayDetails && (
                    <div className="grid gap-2 sm:grid-cols-3 pt-2 border-t text-muted-foreground">
                      <span className="flex items-center gap-1">
                        <Navigation className="h-3.5 w-3.5 text-blue-600" />
                        Jarak Haversine: <strong>{plan.relayDetails.distanceKm} km</strong>
                      </span>
                      <span className="flex items-center gap-1">
                        <Clock className="h-3.5 w-3.5 text-amber-600" />
                        Jeda: <strong>{plan.relayDetails.availableGapMinutes} mnt</strong> (butuh {plan.relayDetails.requiredGapMinutes} mnt)
                      </span>
                      <span className="flex items-center gap-1">
                        <Building2 className="h-3.5 w-3.5 text-slate-600" />
                        Bongkar {plan.relayDetails.teardownMinutes}m + Kirim {plan.relayDetails.travelMinutes}m + Pasang {plan.relayDetails.setupMinutes}m
                      </span>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Live Concurrency & Pessimistic Locking Simulator */}
      <Card className="border-primary/30 shadow-sm">
        <CardHeader className="bg-muted/30 border-b">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-2">
            <div>
              <CardTitle className="flex items-center gap-2 text-lg">
                <Activity className="h-5 w-5 text-primary" />
                Simulasi Konkurensi Pemesanan Paralel (Pessimistic Locking vs Tanpa Lock)
              </CardTitle>
              <p className="text-xs text-muted-foreground mt-1">
                Uji langsung kemampuan <code className="font-mono">SELECT ... FOR UPDATE</code>{" "}
                dengan pengurutan ID menaik (<em>sorted IDs ascending</em>) dalam mencegah{" "}
                <em>race condition</em> dan <em>overbooking</em> saat menerima permintaan bersamaan.
              </p>
            </div>
            <Badge
              variant="outline"
              className="w-fit bg-primary/10 text-primary border-primary/30 font-mono text-xs"
            >
              sisa(a, t) = S_total(a) - Σ q(a, e)
            </Badge>
          </div>
        </CardHeader>
        <CardContent className="pt-6 space-y-6">
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-12 items-end">
            <div className="space-y-1.5 min-w-0 sm:col-span-2 lg:col-span-4">
              <Label className="text-xs">Pilih Peralatan Uji</Label>
              <Select
                value={simConfig.equipmentId}
                onValueChange={(v) => setSimConfig({ ...simConfig, equipmentId: v })}
              >
                <SelectTrigger className="w-full min-w-0">
                  <SelectValue placeholder="Pilih peralatan..." />
                </SelectTrigger>
                <SelectContent>
                  {equipmentList.map((eq) => (
                    <SelectItem key={String(eq.id)} value={String(eq.id)}>
                      {eq.name} (Kapasitas Total: {eq.total_stock} unit)
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-1.5 min-w-0 lg:col-span-2">
              <Label className="text-xs">Tanggal Target Event</Label>
              <Input
                type="date"
                className="w-full"
                value={simConfig.eventDate}
                onChange={(e) => setSimConfig({ ...simConfig, eventDate: e.target.value })}
              />
            </div>

            <div className="space-y-1.5 min-w-0 lg:col-span-2">
              <Label className="text-xs truncate block">Request (N) &amp; Unit (q)</Label>
              <div className="flex items-center gap-1.5">
                <Input
                  type="number"
                  min={2}
                  max={20}
                  className="w-full min-w-0"
                  value={simConfig.concurrentRequests}
                  onChange={(e) =>
                    setSimConfig({
                      ...simConfig,
                      concurrentRequests: Math.max(2, parseInt(e.target.value || "5", 10)),
                    })
                  }
                  title="Jumlah request paralel (N)"
                />
                <span className="text-xs text-muted-foreground shrink-0">×</span>
                <Input
                  type="number"
                  min={1}
                  max={20}
                  className="w-full min-w-0"
                  value={simConfig.quantityPerRequest}
                  onChange={(e) =>
                    setSimConfig({
                      ...simConfig,
                      quantityPerRequest: Math.max(1, parseInt(e.target.value || "3", 10)),
                    })
                  }
                  title="Kuantitas unit per request (q)"
                />
              </div>
            </div>

            <div className="space-y-1.5 min-w-0 sm:col-span-2 lg:col-span-4">
              <Label className="text-xs">Mekanisme Transaksi</Label>
              <Select
                value={simConfig.mode}
                onValueChange={(v: "pessimistic" | "nolock") =>
                  setSimConfig({ ...simConfig, mode: v })
                }
              >
                <SelectTrigger className="w-full min-w-0">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="pessimistic">
                    🔒 Varian B: Pessimistic Lock (FOR UPDATE)
                  </SelectItem>
                  <SelectItem value="nolock">
                    🔓 Varian A: Baseline Tanpa Lock
                  </SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-4 pt-2 border-t">
            <p className="text-xs text-muted-foreground">
              Menjalankan <strong>{simConfig.concurrentRequests}</strong> transaksi paralel serentak
              menggunakan <code className="font-mono">Promise.all</code> (total permintaan:{" "}
              <strong>{simConfig.concurrentRequests * simConfig.quantityPerRequest} unit</strong>).
              Data simulasi dibersihkan otomatis setelah pengujian selesai.
            </p>
            <Button
              onClick={runConcurrencySimulation}
              disabled={simRunning}
              className="bg-primary"
            >
              {simRunning ? (
                <>
                  <RefreshCw className="mr-2 h-4 w-4 animate-spin" />
                  Mengeksekusi Transaksi Paralel...
                </>
              ) : (
                <>
                  <Play className="mr-2 h-4 w-4" />
                  Jalankan Simulasi Konkurensi
                </>
              )}
            </Button>
          </div>

          {simResult && (
            <div className="space-y-4 pt-4 border-t">
              <div
                className={`rounded-lg border p-4 ${
                  simResult.overbookingOccurred
                    ? "border-red-300 bg-red-50 text-red-950"
                    : "border-emerald-300 bg-emerald-50 text-emerald-950"
                }`}
              >
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
                  <div className="flex items-start gap-3">
                    {simResult.overbookingOccurred ? (
                      <Unlock className="h-5 w-5 text-red-600 mt-0.5 shrink-0" />
                    ) : (
                      <Lock className="h-5 w-5 text-emerald-600 mt-0.5 shrink-0" />
                    )}
                    <div>
                      <p className="font-semibold text-sm">
                        {simResult.overbookingOccurred
                          ? simResult.mode === "pessimistic"
                            ? "⚠️ OVERBOOKING TERJADI (Varian B — Pessimistic Locking)"
                            : "⚠️ OVERBOOKING TERJADI (Varian A — Tanpa Pessimistic Locking / Race Condition)"
                          : simResult.mode === "pessimistic"
                            ? "✅ KONSISTENSI TERJAGA: 0 OVERBOOKING (Varian B — Pessimistic Locking SELECT ... FOR UPDATE)"
                            : "✅ 0 OVERBOOKING (Varian A — Baseline Tanpa Lock)"}
                      </p>
                      <p className="text-xs mt-1">
                        Peralatan: <strong>{simResult.equipmentName}</strong> | Tanggal:{" "}
                        <strong>{simResult.eventDate}</strong> | Kapasitas Tersedia Awal:{" "}
                        <strong>{simResult.initialRemainingOnDate} unit</strong> | Total Dialokasikan:{" "}
                        <strong>{simResult.totalAllocatedUnits} unit</strong> | Sisa Akhir:{" "}
                        <strong>{simResult.finalRemainingOnDate} unit</strong> | Waktu Eksekusi:{" "}
                        <strong>{simResult.elapsedMs} ms</strong>
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <Badge className="bg-emerald-600 text-white">
                      {simResult.acceptedCount} COMMIT (201)
                    </Badge>
                    <Badge variant="destructive">
                      {simResult.rejectedCount} ROLLBACK (409)
                    </Badge>
                  </div>
                </div>
              </div>

              <div className="overflow-x-auto rounded-lg border">
                <table className="w-full text-xs text-left">
                  <thead className="bg-muted/60 text-muted-foreground border-b uppercase">
                    <tr>
                      <th className="px-3 py-2.5">Thread</th>
                      <th className="px-3 py-2.5">Keputusan</th>
                      <th className="px-3 py-2.5">HTTP Status</th>
                      <th className="px-3 py-2.5">Kode Konflik</th>
                      <th className="px-3 py-2.5">Durasi</th>
                      <th className="px-3 py-2.5">Rincian Respons Sistem</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y">
                    {simResult.results.map((r: any) => (
                      <tr key={r.requestIndex} className="hover:bg-muted/20">
                        <td className="px-3 py-2 font-mono font-semibold">
                          Request #{r.requestIndex}
                        </td>
                        <td className="px-3 py-2">
                          {r.decision === "COMMIT" ? (
                            <Badge
                              variant="outline"
                              className="bg-emerald-50 text-emerald-700 border-emerald-200 gap-1"
                            >
                              <CheckCircle2 className="h-3 w-3" /> COMMIT
                            </Badge>
                          ) : (
                            <Badge
                              variant="outline"
                              className="bg-red-50 text-red-700 border-red-200 gap-1"
                            >
                              <XCircle className="h-3 w-3" /> ROLLBACK
                            </Badge>
                          )}
                        </td>
                        <td className="px-3 py-2 font-mono">{r.status}</td>
                        <td className="px-3 py-2 font-mono text-[11px]">
                          {r.conflictType || "-"}
                        </td>
                        <td className="px-3 py-2 font-mono">{r.durationMs} ms</td>
                        <td className="px-3 py-2 text-muted-foreground">{r.message}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Audit Log Transaksi (booking_logs) */}
      <Card>
        <CardHeader className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b">
          <div>
            <CardTitle className="flex items-center gap-2 text-lg">
              <FileText className="h-5 w-5 text-primary" />
              Audit Log Transaksi Pemesanan (<code className="font-mono text-sm">booking_logs</code>)
            </CardTitle>
            <p className="text-xs text-muted-foreground mt-1">
              Pencatatan otomatis setiap keputusan transaksi (<code className="font-mono">COMMIT</code>{" "}
              maupun <code className="font-mono">ROLLBACK</code>) beserta klasifikasi konflik jadwal
              peralatan dan kru.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Button
              size="sm"
              variant={logFilter === "all" ? "default" : "outline"}
              onClick={() => setLogFilter("all")}
            >
              Semua ({bookingLogs.length})
            </Button>
            <Button
              size="sm"
              variant={logFilter === "success" ? "default" : "outline"}
              onClick={() => setLogFilter("success")}
            >
              COMMIT ({logSummary?.successCount ?? 0})
            </Button>
            <Button
              size="sm"
              variant={logFilter === "conflict" ? "default" : "outline"}
              onClick={() => setLogFilter("conflict")}
            >
              ROLLBACK Konflik ({logSummary?.conflictCount ?? 0})
            </Button>
            <Button size="sm" variant="ghost" onClick={fetchBookingLogs} disabled={loadingLogs}>
              <RefreshCw className={`h-4 w-4 ${loadingLogs ? "animate-spin" : ""}`} />
            </Button>
          </div>
        </CardHeader>
        <CardContent className="pt-4">
          {filteredLogs.length === 0 ? (
            <p className="text-center text-sm text-muted-foreground py-8">
              Belum ada catatan audit log transaksi untuk filter ini.
            </p>
          ) : (
            <div className="overflow-x-auto rounded-lg border">
              <table className="w-full text-xs text-left">
                <thead className="bg-muted/50 text-muted-foreground border-b uppercase">
                  <tr>
                    <th className="px-3 py-2.5">ID Log</th>
                    <th className="px-3 py-2.5">Waktu</th>
                    <th className="px-3 py-2.5">Pengguna</th>
                    <th className="px-3 py-2.5">Aksi</th>
                    <th className="px-3 py-2.5">Status Transaksi</th>
                    <th className="px-3 py-2.5">Klasifikasi Konflik</th>
                    <th className="px-3 py-2.5">Detail Pesan / Payload</th>
                  </tr>
                </thead>
                <tbody className="divide-y">
                  {filteredLogs.slice(0, 30).map((log) => (
                    <tr key={log.id} className="hover:bg-muted/20">
                      <td className="px-3 py-2.5 font-mono">#{log.id}</td>
                      <td className="px-3 py-2.5 whitespace-nowrap text-muted-foreground">
                        {log.created_at
                          ? new Date(log.created_at).toLocaleString("id-ID", {
                              day: "2-digit",
                              month: "short",
                              year: "numeric",
                              hour: "2-digit",
                              minute: "2-digit",
                              second: "2-digit",
                            })
                          : "-"}
                      </td>
                      <td className="px-3 py-2.5 font-medium">
                        {log.user_name || `User #${log.user_id}`}
                      </td>
                      <td className="px-3 py-2.5 uppercase font-mono">{log.action}</td>
                      <td className="px-3 py-2.5">
                        {log.result === "success" ? (
                          <Badge
                            variant="outline"
                            className="bg-emerald-50 text-emerald-700 border-emerald-200"
                          >
                            COMMIT (Sukses)
                          </Badge>
                        ) : log.result === "conflict" ? (
                          <Badge
                            variant="outline"
                            className="bg-amber-50 text-amber-800 border-amber-300"
                          >
                            ROLLBACK (Konflik)
                          </Badge>
                        ) : (
                          <Badge variant="destructive">ROLLBACK (Error)</Badge>
                        )}
                      </td>
                      <td className="px-3 py-2.5 font-mono text-[11px]">
                        {log.conflict_type ? (
                          <span className="inline-flex items-center gap-1 text-red-700 font-semibold">
                            <AlertTriangle className="h-3 w-3" />
                            {log.conflict_type}
                          </span>
                        ) : (
                          <span className="text-emerald-700">TIDAK ADA KONFLIK</span>
                        )}
                      </td>
                      <td className="px-3 py-2.5 max-w-md">
                        {log.error_message ? (
                          <p className="text-red-700">{log.error_message}</p>
                        ) : (
                          <p className="text-muted-foreground">
                            Event:{" "}
                            <strong>
                              {log.request_payload?.name || log.event_name || `#${log.event_id}`}
                            </strong>{" "}
                            {log.request_payload?.eventDate
                              ? `(${log.request_payload.eventDate})`
                              : ""}
                          </p>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
