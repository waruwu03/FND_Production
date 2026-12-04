"use client"

import { useState, useEffect } from "react"
import { useRouter } from "next/navigation"
import { fetchAPI } from "@/lib/api"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Badge } from "@/components/ui/badge"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import {
  ArrowLeft,
  Save,
  Calendar,
  MapPin,
  Image as ImageIcon,
  Package,
  Users,
  AlertTriangle,
  ShieldCheck,
} from "lucide-react"
import Link from "next/link"
import { toast } from "sonner"

const eventTypes = [
  "Wedding",
  "Concert",
  "Corporate Event",
  "Awarding Night",
  "Private Party",
  "Gala Dinner",
  "Festival",
  "Exhibition",
  "Conference",
  "Other",
]

export default function NewEventPage() {
  const router = useRouter()
  const [loading, setLoading] = useState(false)
  const [clients, setClients] = useState<any[]>([])
  const [equipment, setEquipment] = useState<any[]>([])
  const [crewList, setCrewList] = useState<any[]>([])
  const [selectedEquipment, setSelectedEquipment] = useState<{ id: string; quantity: number }[]>([])
  const [selectedCrew, setSelectedCrew] = useState<{ id: string; task: string }[]>([])
  const [referenceFiles, setReferenceFiles] = useState<File[]>([])
  const [previewUrls, setPreviewUrls] = useState<string[]>([])
  const [conflictBanner, setConflictBanner] = useState<{ type: string; message: string } | null>(null)
  const [allowSmartFallback, setAllowSmartFallback] = useState(true)
  const [allocationPreview, setAllocationPreview] = useState<{
    coordinates: { lat: number; lng: number; source: string; matchedArea?: string } | null
    plans: any[]
    hasAbnormalCondition: boolean
  } | null>(null)
  const [analyzingAllocation, setAnalyzingAllocation] = useState(false)

  const [formData, setFormData] = useState({
    name: "",
    event_type: "",
    event_date: "",
    start_time: "08:00",
    end_time: "20:00",
    location: "",
    venue_name: "",
    venue_area_m2: "250",
    latitude: "",
    longitude: "",
    requirements: "",
    client_id: "",
    total_price: "",
    dp_amount: "",
    notes: "",
  })

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) {
      const filesArray = Array.from(e.target.files)
      setReferenceFiles((prev) => [...prev, ...filesArray])
      const newPreviews = filesArray.map((file) => URL.createObjectURL(file))
      setPreviewUrls((prev) => [...prev, ...newPreviews])
    }
  }

  const removeFile = (index: number) => {
    setReferenceFiles((prev) => prev.filter((_, i) => i !== index))
    setPreviewUrls((prev) => {
      URL.revokeObjectURL(prev[index])
      return prev.filter((_, i) => i !== index)
    })
  }

  useEffect(() => {
    fetchClients()
    fetchResourcesByDate("")
  }, [])

  useEffect(() => {
    fetchResourcesByDate(formData.event_date)
    setConflictBanner(null)
  }, [formData.event_date])

  useEffect(() => {
    if (!formData.event_date || selectedEquipment.length === 0) {
      setAllocationPreview(null)
      return
    }
    const timer = setTimeout(async () => {
      setAnalyzingAllocation(true)
      try {
        const res = await fetchAPI("/events/analyze-allocation", {
          method: "POST",
          body: JSON.stringify({
            eventDate: formData.event_date,
            startTime: formData.start_time,
            endTime: formData.end_time,
            location: formData.venue_name ? `${formData.venue_name}, ${formData.location}` : formData.location,
            latitude: formData.latitude ? Number(formData.latitude) : null,
            longitude: formData.longitude ? Number(formData.longitude) : null,
            venueAreaM2: formData.venue_area_m2 ? Number(formData.venue_area_m2) : 250,
            equipment: selectedEquipment.map((eq) => ({
              equipmentId: Number(eq.id),
              quantity: Number(eq.quantity) || 1,
            })),
          }),
        })
        if (res.success) {
          setAllocationPreview(res.data)
        }
      } catch {
        // Abaikan error preview sementara
      } finally {
        setAnalyzingAllocation(false)
      }
    }, 350)
    return () => clearTimeout(timer)
  }, [
    formData.event_date,
    formData.start_time,
    formData.end_time,
    formData.location,
    formData.venue_name,
    formData.venue_area_m2,
    formData.latitude,
    formData.longitude,
    selectedEquipment,
  ])

  async function fetchClients() {
    try {
      const res = await fetchAPI("/auth/users?role=client")
      if (res.success && Array.isArray(res.data)) {
        setClients(res.data)
      }
    } catch (err) {
      console.error("Error fetching clients:", err)
    }
  }

  async function fetchResourcesByDate(dateStr: string) {
    try {
      const query = dateStr ? `?date=${encodeURIComponent(dateStr)}` : ""
      const [eqRes, crewRes] = await Promise.all([
        fetchAPI(`/equipment${query}`),
        fetchAPI(`/crew${query}`),
      ])

      if (eqRes.success && Array.isArray(eqRes.data)) {
        const mapped = eqRes.data.map((eq: any) => {
          const totalCap = Number(eq.total_stock ?? eq.available_stock ?? 0)
          const remOnDate = Number(eq.remaining_on_date ?? eq.available_stock ?? 0)
          return {
            ...eq,
            idStr: String(eq.id),
            total_quantity: totalCap,
            available_quantity: remOnDate,
            booked_on_date: Number(eq.booked_on_date ?? 0),
            conflict_events: eq.conflict_events || null,
          }
        })
        setEquipment(mapped)
      }

      if (crewRes.success && Array.isArray(crewRes.data)) {
        setCrewList(
          crewRes.data.map((c: any) => ({
            ...c,
            idStr: String(c.id),
            busy_on_date: Boolean(c.busy_on_date),
            conflict_event_name: c.conflict_event_name || null,
          }))
        )
      }
    } catch (err) {
      console.error("Error fetching date-based resources:", err)
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setLoading(true)
    setConflictBanner(null)

    const toastId = toast.loading("Memproses transaksi pembuatan event (Pessimistic Locking)...")

    try {
      if (!formData.name || formData.name.length < 3) {
        toast.error("Nama event minimal 3 karakter", { id: toastId })
        setLoading(false)
        return
      }
      if (!formData.event_type) {
        toast.error("Jenis event harus dipilih", { id: toastId })
        setLoading(false)
        return
      }
      if (!formData.event_date) {
        toast.error("Tanggal event harus diisi", { id: toastId })
        setLoading(false)
        return
      }
      if (!formData.location) {
        toast.error("Lokasi event harus diisi", { id: toastId })
        setLoading(false)
        return
      }

      let uploadedImageUrls: string[] = []
      if (referenceFiles.length > 0) {
        toast.loading("Mengunggah gambar referensi...", { id: toastId })
        const uploadData = new FormData()
        referenceFiles.forEach((file) => {
          uploadData.append("images", file)
        })

        const uploadRes = await fetchAPI("/uploads/images", {
          method: "POST",
          body: uploadData,
        })

        if (uploadRes.success && Array.isArray(uploadRes.data)) {
          uploadedImageUrls = uploadRes.data.map((img: any) => img.url)
        }
      }

      const equipmentPayload = selectedEquipment
        .map((eq) => ({
          equipmentId: Number.parseInt(eq.id, 10),
          quantity: Number.isFinite(eq.quantity) ? eq.quantity : 0,
        }))
        .filter((item) => item.equipmentId > 0 && item.quantity > 0)

      const crewPayload = selectedCrew
        .map((c) => ({
          crewId: Number.parseInt(c.id, 10),
          task: c.task?.trim() || "Support",
        }))
        .filter((item) => item.crewId > 0)

      const combinedLocation = formData.venue_name
        ? `${formData.venue_name}, ${formData.location}`
        : formData.location

      const combinedNotes = [formData.requirements, formData.notes]
        .map((s) => s.trim())
        .filter(Boolean)
        .join(" | ")

      const payload: any = {
        name: formData.name.trim(),
        type: formData.event_type,
        eventDate: formData.event_date,
        startTime: formData.start_time || null,
        endTime: formData.end_time || null,
        location: combinedLocation,
        latitude: formData.latitude ? Number(formData.latitude) : null,
        longitude: formData.longitude ? Number(formData.longitude) : null,
        venueAreaM2: formData.venue_area_m2 ? Number(formData.venue_area_m2) : null,
        allowSmartFallback,
        notes: combinedNotes,
        totalAmount: parseFloat(formData.total_price) || 0,
        dpAmount: parseFloat(formData.dp_amount) || 0,
        equipment: equipmentPayload,
        crew: crewPayload,
        referenceImages: uploadedImageUrls,
      }

      if (formData.client_id) {
        const parsedClientId = Number.parseInt(formData.client_id, 10)
        if (!Number.isNaN(parsedClientId)) {
          payload.clientId = parsedClientId
        }
      }

      const res = await fetchAPI("/events", {
        method: "POST",
        body: JSON.stringify(payload),
      })

      if (res.success) {
        toast.success(
          res.data?.allocationNotes
            ? "Transaksi COMMIT: Event diterima dengan catatan solusi alokasi!"
            : "Transaksi COMMIT: Event berhasil dibuat!",
          { id: toastId }
        )
        router.push("/admin/events")
      } else {
        toast.error(res.error || "Gagal membuat event", { id: toastId })
      }
    } catch (error: any) {
      console.error("Error creating event:", error)
      const errType = error?.data?.type || "BOOKING_CONFLICT"
      const errMsg =
        error?.data?.error ||
        (error?.data?.details && Array.isArray(error.data.details)
          ? error.data.details.map((d: any) => d.message).join("; ")
          : error.message || "Terjadi kesalahan sistem")

      setConflictBanner({ type: errType, message: errMsg })
      toast.error(errMsg, { id: toastId })
      if (formData.event_date) {
        fetchResourcesByDate(formData.event_date)
      }
    } finally {
      setLoading(false)
    }
  }

  const addEquipment = (equipmentId: string) => {
    if (!equipmentId || equipmentId === "_empty") return
    if (!selectedEquipment.find((eq) => String(eq.id) === String(equipmentId))) {
      setSelectedEquipment([...selectedEquipment, { id: String(equipmentId), quantity: 1 }])
    }
  }

  const removeEquipment = (equipmentId: string) => {
    setSelectedEquipment(selectedEquipment.filter((eq) => String(eq.id) !== String(equipmentId)))
  }

  const updateEquipmentQuantity = (equipmentId: string, quantity: number) => {
    const safeQuantity = Number.isFinite(quantity) ? Math.max(1, quantity) : 1
    setSelectedEquipment(
      selectedEquipment.map((eq) =>
        String(eq.id) === String(equipmentId) ? { ...eq, quantity: safeQuantity } : eq
      )
    )
  }

  const addCrew = (crewId: string) => {
    if (!crewId || crewId === "_empty") return
    if (!selectedCrew.find((c) => String(c.id) === String(crewId))) {
      const crewObj = crewList.find((c) => String(c.id) === String(crewId))
      setSelectedCrew([
        ...selectedCrew,
        { id: String(crewId), task: crewObj?.role || "Technical Support" },
      ])
    }
  }

  const removeCrew = (crewId: string) => {
    setSelectedCrew(selectedCrew.filter((c) => String(c.id) !== String(crewId)))
  }

  const updateCrewTask = (crewId: string, task: string) => {
    setSelectedCrew(
      selectedCrew.map((c) => (String(c.id) === String(crewId) ? { ...c, task } : c))
    )
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <Link href="/admin/events">
            <Button variant="ghost" size="icon">
              <ArrowLeft className="h-5 w-5" />
            </Button>
          </Link>
          <div>
            <h1 className="text-2xl font-semibold text-foreground">Tambah Event Baru</h1>
            <p className="text-muted-foreground">
              Buat pemesanan event dengan validasi ketersediaan tanggal &amp; Pessimistic Locking
            </p>
          </div>
        </div>
        <Badge variant="outline" className="w-fit gap-1.5 px-3 py-1.5 bg-emerald-50 text-emerald-700 border-emerald-200">
          <ShieldCheck className="h-4 w-4" />
          Proteksi Transaksi SELECT ... FOR UPDATE Aktif
        </Badge>
      </div>

      {conflictBanner && (
        <div className="rounded-lg border border-red-300 bg-red-50 p-4 text-red-900 shadow-sm">
          <div className="flex items-start gap-3">
            <AlertTriangle className="h-5 w-5 text-red-600 mt-0.5 shrink-0" />
            <div className="space-y-1">
              <p className="font-semibold text-sm">
                Transaksi Dibatalkan Otomatis (ROLLBACK — {conflictBanner.type})
              </p>
              <p className="text-sm text-red-800">{conflictBanner.message}</p>
            </div>
          </div>
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-6">
        <div className="grid gap-6 lg:grid-cols-2">
          {/* Event Details */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Calendar className="h-5 w-5 text-primary" />
                Detail Event
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="name">Nama Event *</Label>
                <Input
                  id="name"
                  placeholder="Contoh: Wedding Andi & Sinta"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  required
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="event_type">Jenis Event *</Label>
                <Select
                  value={formData.event_type}
                  onValueChange={(value) => setFormData({ ...formData, event_type: value })}
                  required
                >
                  <SelectTrigger id="event_type">
                    <SelectValue placeholder="Pilih jenis event" />
                  </SelectTrigger>
                  <SelectContent>
                    {eventTypes.map((type) => (
                      <SelectItem key={type} value={type}>
                        {type}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label htmlFor="event_date">Tanggal Pelaksanaan Event *</Label>
                <Input
                  id="event_date"
                  type="date"
                  value={formData.event_date}
                  onChange={(e) => setFormData({ ...formData, event_date: e.target.value })}
                  required
                />
                <p className="text-xs text-muted-foreground">
                  {formData.event_date
                    ? `Kuota peralatan & jadwal kru dihitung otomatis untuk tanggal ${formData.event_date}.`
                    : "Pilih tanggal pelaksanaan untuk memeriksa sisa kuota peralatan & ketersediaan kru pada tanggal tersebut."}
                </p>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="start_time">Waktu Mulai</Label>
                  <Input
                    id="start_time"
                    type="time"
                    value={formData.start_time}
                    onChange={(e) => setFormData({ ...formData, start_time: e.target.value })}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="end_time">Waktu Selesai</Label>
                  <Input
                    id="end_time"
                    type="time"
                    value={formData.end_time}
                    onChange={(e) => setFormData({ ...formData, end_time: e.target.value })}
                  />
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Location & Client */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <MapPin className="h-5 w-5 text-primary" />
                Lokasi, Klien &amp; Nilai Kontrak
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="location">Kota / Alamat Lokasi *</Label>
                <Input
                  id="location"
                  placeholder="Contoh: Senayan, Jakarta Pusat"
                  value={formData.location}
                  onChange={(e) => setFormData({ ...formData, location: e.target.value })}
                  required
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="venue_name">Nama Gedung / Venue</Label>
                <Input
                  id="venue_name"
                  placeholder="Contoh: Ballroom Hotel Mulia"
                  value={formData.venue_name}
                  onChange={(e) => setFormData({ ...formData, venue_name: e.target.value })}
                />
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div className="space-y-1.5">
                  <Label htmlFor="venue_area_m2" className="text-xs">Luas Venue (m²)</Label>
                  <Input
                    id="venue_area_m2"
                    type="number"
                    min={10}
                    placeholder="250"
                    value={formData.venue_area_m2}
                    onChange={(e) => setFormData({ ...formData, venue_area_m2: e.target.value })}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="latitude" className="text-xs">Latitude (Opsional)</Label>
                  <Input
                    id="latitude"
                    placeholder="Otomatis dari alamat"
                    value={formData.latitude}
                    onChange={(e) => setFormData({ ...formData, latitude: e.target.value })}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="longitude" className="text-xs">Longitude (Opsional)</Label>
                  <Input
                    id="longitude"
                    placeholder="Otomatis dari alamat"
                    value={formData.longitude}
                    onChange={(e) => setFormData({ ...formData, longitude: e.target.value })}
                  />
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="client_id">Klien Pemesan</Label>
                <Select
                  value={formData.client_id}
                  onValueChange={(value) => setFormData({ ...formData, client_id: value })}
                >
                  <SelectTrigger id="client_id">
                    <SelectValue placeholder="Pilih klien pemesan" />
                  </SelectTrigger>
                  <SelectContent>
                    {clients.map((client) => (
                      <SelectItem key={String(client.id)} value={String(client.id)}>
                        {client.full_name || client.name} ({client.email})
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="total_price">Total Harga (Rp)</Label>
                  <Input
                    id="total_price"
                    type="number"
                    placeholder="15000000"
                    value={formData.total_price}
                    onChange={(e) => setFormData({ ...formData, total_price: e.target.value })}
                    min={0}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="dp_amount">Down Payment / DP (Rp)</Label>
                  <Input
                    id="dp_amount"
                    type="number"
                    placeholder="7500000"
                    value={formData.dp_amount}
                    onChange={(e) => setFormData({ ...formData, dp_amount: e.target.value })}
                    min={0}
                  />
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Equipment Selection */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center justify-between">
                <span className="flex items-center gap-2">
                  <Package className="h-5 w-5 text-primary" />
                  Alokasi Peralatan Event ({selectedEquipment.length})
                </span>
                {formData.event_date && (
                  <Badge variant="secondary" className="text-xs">
                    Tanggal: {formData.event_date}
                  </Badge>
                )}
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <Select key={`eq-select-${selectedEquipment.length}-${formData.event_date}`} onValueChange={addEquipment}>
                <SelectTrigger>
                  <SelectValue placeholder="+ Pilih peralatan untuk dialokasikan..." />
                </SelectTrigger>
                <SelectContent>
                  {equipment.filter((eq) => !selectedEquipment.find((sel) => String(sel.id) === String(eq.id)))
                    .length === 0 ? (
                    <SelectItem value="_empty" disabled>
                      Semua peralatan telah dipilih
                    </SelectItem>
                  ) : (
                    equipment
                      .filter((eq) => !selectedEquipment.find((sel) => String(sel.id) === String(eq.id)))
                      .map((eq) => (
                        <SelectItem
                          key={String(eq.id)}
                          value={String(eq.id)}
                          disabled={eq.available_quantity <= 0}
                        >
                          {eq.name} — Sisa: {eq.available_quantity}/{eq.total_quantity} unit
                          {eq.booked_on_date > 0 ? ` (Terpakai ${eq.booked_on_date} unit)` : ""}
                        </SelectItem>
                      ))
                  )}
                </SelectContent>
              </Select>

              {selectedEquipment.length === 0 ? (
                <p className="text-xs text-muted-foreground py-3 text-center border rounded-lg border-dashed">
                  Belum ada peralatan dipilih. Pilih dari daftar di atas untuk mengalokasikan unit.
                </p>
              ) : (
                <div className="space-y-2.5">
                  <label className="flex items-start gap-2.5 rounded-lg border bg-amber-50/70 border-amber-200 p-3 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={allowSmartFallback}
                      onChange={(e) => setAllowSmartFallback(e.target.checked)}
                      className="mt-0.5 h-4 w-4 accent-primary"
                    />
                    <div className="text-xs">
                      <p className="font-semibold text-amber-950">
                        Mode Solusi Cerdas (Estafet Jarak/Waktu &amp; Catatan Pinjam Vendor)
                      </p>
                      <p className="text-amber-800 mt-0.5">
                        Jika stok gudang kurang, pesanan tetap diterima dengan catatan estafet dari event berdekatan atau pinjam vendor lain (tidak langsung ditolak).
                      </p>
                    </div>
                  </label>
                  {selectedEquipment.map((sel) => {
                    const eq = equipment.find((e) => String(e.id) === String(sel.id))
                    if (!eq) return null
                    const isOverQuota = sel.quantity > eq.available_quantity
                    return (
                      <div
                        key={sel.id}
                        className={`flex flex-col sm:flex-row sm:items-center justify-between gap-2 rounded-lg border p-3 ${
                          isOverQuota ? "border-red-300 bg-red-50/50" : "bg-card"
                        }`}
                      >
                        <div className="space-y-0.5">
                          <p className="font-medium text-sm">{eq.name}</p>
                          <p className="text-xs text-muted-foreground">
                            Kapasitas Total: <strong>{eq.total_quantity}</strong> | Terpakai Tanggal Ini:{" "}
                            <strong>{eq.booked_on_date}</strong> | Sisa Tersedia:{" "}
                            <strong className={eq.available_quantity > 0 ? "text-emerald-600" : "text-red-600"}>
                              {eq.available_quantity} unit
                            </strong>
                          </p>
                          {eq.conflict_events && (
                            <p className="text-[11px] text-amber-700">
                              Digunakan juga pada: {eq.conflict_events}
                            </p>
                          )}
                        </div>
                        <div className="flex items-center gap-2 shrink-0">
                          <Input
                            type="number"
                            value={sel.quantity}
                            onChange={(e) =>
                              updateEquipmentQuantity(sel.id, parseInt(e.target.value, 10))
                            }
                            className="w-20 h-9"
                            min={1}
                          />
                          <span className="text-xs text-muted-foreground">unit</span>
                          <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            onClick={() => removeEquipment(sel.id)}
                            className="text-destructive h-8 px-2"
                          >
                            Hapus
                          </Button>
                        </div>
                      </div>
                    )
                  })}

                  {(analyzingAllocation || allocationPreview) && (
                    <div className="rounded-lg border border-blue-200 bg-blue-50/70 p-3 space-y-2 text-xs">
                      <div className="flex items-center justify-between">
                        <p className="font-semibold text-blue-950">
                          Prediksi Alamat, Jarak, Waktu &amp; Solusi Alokasi
                        </p>
                        {allocationPreview?.coordinates && (
                          <Badge variant="outline" className="bg-white text-blue-800 border-blue-200">
                            {allocationPreview.coordinates.matchedArea || "Koordinat"} (
                            {allocationPreview.coordinates.lat.toFixed(3)}, {allocationPreview.coordinates.lng.toFixed(3)})
                          </Badge>
                        )}
                      </div>
                      {analyzingAllocation ? (
                        <p className="text-blue-700">Menghitung jarak (Haversine) &amp; jeda waktu antar-event...</p>
                      ) : (
                        allocationPreview?.plans.map((p) => (
                          <div
                            key={p.equipmentId}
                            className={`rounded border p-2 ${
                              p.sourceType === "internal"
                                ? "bg-emerald-50 border-emerald-200 text-emerald-950"
                                : p.sourceType === "relay"
                                  ? "bg-blue-100/70 border-blue-300 text-blue-950"
                                  : "bg-amber-50 border-amber-300 text-amber-950"
                            }`}
                          >
                            <div className="flex items-center justify-between font-medium">
                              <span>{p.equipmentName} ({p.requestedQty} unit)</span>
                              <Badge variant="secondary" className="text-[10px]">
                                {p.sourceType === "internal"
                                  ? "Gudang Internal"
                                  : p.sourceType === "relay"
                                    ? "Estafet Antar-Event"
                                    : "Perlu Pinjam Vendor"}
                              </Badge>
                            </div>
                            <p className="mt-1 opacity-90">{p.note}</p>
                          </div>
                        ))
                      )}
                    </div>
                  )}
                </div>
              )}
            </CardContent>
          </Card>

          {/* Crew Assignment Selection */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center justify-between">
                <span className="flex items-center gap-2">
                  <Users className="h-5 w-5 text-primary" />
                  Penugasan Kru Produksi ({selectedCrew.length})
                </span>
                {formData.event_date && (
                  <Badge variant="secondary" className="text-xs">
                    Validasi Konflik Kru Aktif
                  </Badge>
                )}
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <Select key={`crew-select-${selectedCrew.length}-${formData.event_date}`} onValueChange={addCrew}>
                <SelectTrigger>
                  <SelectValue placeholder="+ Pilih personel kru untuk ditugaskan..." />
                </SelectTrigger>
                <SelectContent>
                  {crewList.filter((c) => !selectedCrew.find((sel) => String(sel.id) === String(c.id)))
                    .length === 0 ? (
                    <SelectItem value="_empty" disabled>
                      Semua kru telah dipilih
                    </SelectItem>
                  ) : (
                    crewList
                      .filter((c) => !selectedCrew.find((sel) => String(sel.id) === String(c.id)))
                      .map((c) => (
                        <SelectItem key={String(c.id)} value={String(c.id)}>
                          {c.name} ({c.role}) —{" "}
                          {c.busy_on_date
                            ? `⚠️ Bertugas di "${c.conflict_event_name}"`
                            : "✅ Tersedia pada tanggal ini"}
                        </SelectItem>
                      ))
                  )}
                </SelectContent>
              </Select>

              {selectedCrew.length === 0 ? (
                <p className="text-xs text-muted-foreground py-3 text-center border rounded-lg border-dashed">
                  Belum ada kru dipilih. Pilih personel kru untuk ditugaskan pada event ini.
                </p>
              ) : (
                <div className="space-y-2.5">
                  {selectedCrew.map((sel) => {
                    const member = crewList.find((c) => String(c.id) === String(sel.id))
                    if (!member) return null
                    return (
                      <div
                        key={sel.id}
                        className={`flex flex-col sm:flex-row sm:items-center justify-between gap-2 rounded-lg border p-3 ${
                          member.busy_on_date ? "border-amber-300 bg-amber-50/60" : "bg-card"
                        }`}
                      >
                        <div className="space-y-0.5">
                          <p className="font-medium text-sm">
                            {member.name}{" "}
                            <span className="text-xs font-normal text-muted-foreground">
                              ({member.role})
                            </span>
                          </p>
                          {member.busy_on_date ? (
                            <p className="text-xs text-amber-700 font-medium">
                              ⚠️ Sudah bertugas di event &quot;{member.conflict_event_name}&quot; pada{" "}
                              {formData.event_date}
                            </p>
                          ) : (
                            <p className="text-xs text-emerald-600">
                              ✅ Jadwal tersedia pada tanggal ini
                            </p>
                          )}
                        </div>
                        <div className="flex items-center gap-2">
                          <Input
                            placeholder="Tugas (mis. Operator DMX)"
                            value={sel.task}
                            onChange={(e) => updateCrewTask(sel.id, e.target.value)}
                            className="w-44 h-9 text-xs"
                          />
                          <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            onClick={() => removeCrew(sel.id)}
                            className="text-destructive h-8 px-2"
                          >
                            Hapus
                          </Button>
                        </div>
                      </div>
                    )
                  })}

                  {(analyzingAllocation || allocationPreview) && (
                    <div className="rounded-lg border border-blue-200 bg-blue-50/70 p-3 space-y-2 text-xs">
                      <div className="flex items-center justify-between">
                        <p className="font-semibold text-blue-950">
                          Prediksi Alamat, Jarak, Waktu &amp; Solusi Alokasi
                        </p>
                        {allocationPreview?.coordinates && (
                          <Badge variant="outline" className="bg-white text-blue-800 border-blue-200">
                            {allocationPreview.coordinates.matchedArea || "Koordinat"} (
                            {allocationPreview.coordinates.lat.toFixed(3)}, {allocationPreview.coordinates.lng.toFixed(3)})
                          </Badge>
                        )}
                      </div>
                      {analyzingAllocation ? (
                        <p className="text-blue-700">Menghitung jarak (Haversine) &amp; jeda waktu antar-event...</p>
                      ) : (
                        allocationPreview?.plans.map((p) => (
                          <div
                            key={p.equipmentId}
                            className={`rounded border p-2 ${
                              p.sourceType === "internal"
                                ? "bg-emerald-50 border-emerald-200 text-emerald-950"
                                : p.sourceType === "relay"
                                  ? "bg-blue-100/70 border-blue-300 text-blue-950"
                                  : "bg-amber-50 border-amber-300 text-amber-950"
                            }`}
                          >
                            <div className="flex items-center justify-between font-medium">
                              <span>{p.equipmentName} ({p.requestedQty} unit)</span>
                              <Badge variant="secondary" className="text-[10px]">
                                {p.sourceType === "internal"
                                  ? "Gudang Internal"
                                  : p.sourceType === "relay"
                                    ? "Estafet Antar-Event"
                                    : "Perlu Pinjam Vendor"}
                              </Badge>
                            </div>
                            <p className="mt-1 opacity-90">{p.note}</p>
                          </div>
                        ))
                      )}
                    </div>
                  )}
                </div>
              )}
            </CardContent>
          </Card>

          {/* Requirements & Reference Images */}
          <Card className="lg:col-span-2">
            <CardHeader>
              <CardTitle>Kebutuhan Teknis &amp; Gambar Referensi</CardTitle>
            </CardHeader>
            <CardContent className="grid gap-6 md:grid-cols-2">
              <div className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="requirements">Spesifikasi Teknis Kebutuhan</Label>
                  <Textarea
                    id="requirements"
                    placeholder="Lighting panggung, efek smoke, laser, konfigurasi rigging..."
                    value={formData.requirements}
                    onChange={(e) => setFormData({ ...formData, requirements: e.target.value })}
                    rows={3}
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="notes">Catatan Tambahan Operasional</Label>
                  <Textarea
                    id="notes"
                    placeholder="Catatan loading dock, jadwal gladi resik, PIC lokasi..."
                    value={formData.notes}
                    onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                    rows={3}
                  />
                </div>
              </div>

              <div className="space-y-2">
                <Label className="text-base font-semibold flex items-center gap-2">
                  <ImageIcon className="h-5 w-5 text-primary" />
                  Gambar Referensi Panggung / Venue
                </Label>
                <div className="relative border-2 border-dashed border-muted-foreground/25 hover:border-primary/50 transition-colors rounded-lg p-6 flex flex-col items-center justify-center gap-2 bg-muted/20 cursor-pointer group">
                  <Input
                    id="reference_images"
                    type="file"
                    multiple
                    accept="image/*"
                    onChange={handleFileChange}
                    className="absolute inset-0 opacity-0 cursor-pointer z-10"
                  />
                  <div className="p-3 rounded-full bg-primary/10 text-primary group-hover:scale-110 transition-transform duration-300">
                    <ImageIcon className="h-6 w-6" />
                  </div>
                  <div className="text-center">
                    <p className="text-sm font-semibold text-foreground">Pilih file gambar</p>
                    <p className="text-xs text-muted-foreground mt-1">
                      atau seret dan lepas di sini (Maks. 8MB)
                    </p>
                  </div>
                </div>
                {previewUrls.length > 0 && (
                  <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 mt-2">
                    {previewUrls.map((url, index) => (
                      <div
                        key={index}
                        className="relative group aspect-video rounded-lg overflow-hidden border bg-muted shadow-sm"
                      >
                        <img src={url} alt="Preview" className="w-full h-full object-cover" />
                        <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                          <button
                            type="button"
                            onClick={() => removeFile(index)}
                            className="bg-red-600 hover:bg-red-700 text-white rounded-full p-2"
                            title="Hapus gambar"
                          >
                            ✕
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </CardContent>
          </Card>
        </div>

        <div className="flex justify-end gap-4">
          <Link href="/admin/events">
            <Button type="button" variant="outline">
              Batal
            </Button>
          </Link>
          <Button type="submit" disabled={loading} className="bg-primary">
            {loading ? (
              <>
                <div className="mr-2 h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent" />
                Menyimpan Transaksi...
              </>
            ) : (
              <>
                <Save className="mr-2 h-4 w-4" />
                Simpan Event (Transaksi Atomik)
              </>
            )}
          </Button>
        </div>
      </form>
    </div>
  )
}
