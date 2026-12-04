"use client"

import { use, useEffect, useState } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { fetchAPI } from "@/lib/api"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Badge } from "@/components/ui/badge"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Textarea } from "@/components/ui/textarea"
import {
  ArrowLeft,
  Save,
  Image as ImageIcon,
  Package,
  Users,
  AlertTriangle,
  ShieldCheck,
} from "lucide-react"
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

const eventStatuses = ["pending", "survey", "deal", "running", "selesai", "cancel"]

export default function EditEventPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params)
  const router = useRouter()
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)

  const [existingImages, setExistingImages] = useState<string[]>([])
  const [newFiles, setNewFiles] = useState<File[]>([])
  const [newPreviews, setNewPreviews] = useState<string[]>([])

  const [equipmentCatalog, setEquipmentCatalog] = useState<any[]>([])
  const [crewCatalog, setCrewCatalog] = useState<any[]>([])
  const [selectedEquipment, setSelectedEquipment] = useState<{ id: string; quantity: number }[]>([])
  const [selectedCrew, setSelectedCrew] = useState<{ id: string; task: string }[]>([])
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
    type: "",
    eventDate: "",
    startTime: "08:00",
    endTime: "20:00",
    location: "",
    venueAreaM2: "250",
    latitude: "",
    longitude: "",
    notes: "",
    status: "pending",
    totalAmount: "",
    dpAmount: "",
    discountPrice: "",
    logisticsPrice: "",
  })

  useEffect(() => {
    async function loadEvent() {
      setLoading(true)
      try {
        const res = await fetchAPI<any>(`/events/${id}`)
        const event = res.data
        const dateStr = String(event.event_date || "").slice(0, 10)
        setFormData({
          name: event.name || "",
          type: event.type || "",
          eventDate: dateStr,
          startTime: event.start_time || "08:00",
          endTime: event.end_time || "20:00",
          location: event.location || "",
          venueAreaM2: event.venue_area_m2 ? String(event.venue_area_m2) : "250",
          latitude: event.latitude !== null && event.latitude !== undefined ? String(event.latitude) : "",
          longitude: event.longitude !== null && event.longitude !== undefined ? String(event.longitude) : "",
          notes: event.notes || "",
          status: event.status || "pending",
          totalAmount: String(event.total_amount ?? 0),
          dpAmount: String(event.dp_amount ?? 0),
          discountPrice: String(event.discount_price ?? 0),
          logisticsPrice: String(event.logistics_price ?? 0),
        })

        // Pertahankan alokasi equipment & crew yang sudah ada pada event!
        if (Array.isArray(event.equipment)) {
          setSelectedEquipment(
            event.equipment.map((eq: any) => ({
              id: String(eq.equipment_id ?? eq.id),
              quantity: Number(eq.quantity || 1),
            }))
          )
        }
        if (Array.isArray(event.crew)) {
          setSelectedCrew(
            event.crew.map((c: any) => ({
              id: String(c.crew_id ?? c.id),
              task: c.task || c.role || "Support",
            }))
          )
        }

        let parsedImages = []
        try {
          parsedImages =
            typeof event.reference_images === "string"
              ? JSON.parse(event.reference_images)
              : Array.isArray(event.reference_images)
              ? event.reference_images
              : []
        } catch {
          parsedImages = []
        }
        setExistingImages(parsedImages)

        await fetchResourcesForDate(dateStr)
      } catch (err: any) {
        toast.error(err.message || "Gagal memuat event")
      } finally {
        setLoading(false)
      }
    }

    loadEvent()
  }, [id])

  useEffect(() => {
    if (formData.eventDate) {
      fetchResourcesForDate(formData.eventDate)
      setConflictBanner(null)
    }
  }, [formData.eventDate])

  useEffect(() => {
    if (!formData.eventDate || selectedEquipment.length === 0) {
      setAllocationPreview(null)
      return
    }
    const timer = setTimeout(async () => {
      setAnalyzingAllocation(true)
      try {
        const res = await fetchAPI<any>("/events/analyze-allocation", {
          method: "POST",
          body: JSON.stringify({
            eventDate: formData.eventDate,
            startTime: formData.startTime,
            endTime: formData.endTime,
            location: formData.location,
            latitude: formData.latitude ? Number(formData.latitude) : null,
            longitude: formData.longitude ? Number(formData.longitude) : null,
            venueAreaM2: formData.venueAreaM2 ? Number(formData.venueAreaM2) : 250,
            excludeEventId: Number(id),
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
    id,
    formData.eventDate,
    formData.startTime,
    formData.endTime,
    formData.location,
    formData.venueAreaM2,
    formData.latitude,
    formData.longitude,
    selectedEquipment,
  ])

  async function fetchResourcesForDate(dateStr: string) {
    try {
      const q = dateStr
        ? `?date=${encodeURIComponent(dateStr)}&excludeEventId=${encodeURIComponent(id)}`
        : ""
      const [eqRes, crewRes] = await Promise.all([
        fetchAPI<any>(`/equipment${q}`),
        fetchAPI<any>(`/crew${q}`),
      ])

      if (eqRes.success && Array.isArray(eqRes.data)) {
        setEquipmentCatalog(
          eqRes.data.map((eq: any) => ({
            ...eq,
            total_quantity: Number(eq.total_stock ?? eq.available_stock ?? 0),
            available_quantity: Number(eq.remaining_on_date ?? eq.available_stock ?? 0),
            booked_on_date: Number(eq.booked_on_date ?? 0),
            conflict_events: eq.conflict_events || null,
          }))
        )
      }
      if (crewRes.success && Array.isArray(crewRes.data)) {
        setCrewCatalog(
          crewRes.data.map((c: any) => ({
            ...c,
            busy_on_date: Boolean(c.busy_on_date),
            conflict_event_name: c.conflict_event_name || null,
          }))
        )
      }
    } catch (err) {
      console.error("Failed to load resources for edit:", err)
    }
  }

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) {
      const filesArray = Array.from(e.target.files)
      setNewFiles((prev) => [...prev, ...filesArray])
      const previews = filesArray.map((file) => URL.createObjectURL(file))
      setNewPreviews((prev) => [...prev, ...previews])
    }
  }

  const removeNewFile = (index: number) => {
    setNewFiles((prev) => prev.filter((_, i) => i !== index))
    setNewPreviews((prev) => {
      URL.revokeObjectURL(prev[index])
      return prev.filter((_, i) => i !== index)
    })
  }

  const removeExistingImage = (index: number) => {
    setExistingImages((prev) => prev.filter((_, i) => i !== index))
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
      const member = crewCatalog.find((c) => String(c.id) === String(crewId))
      setSelectedCrew([...selectedCrew, { id: String(crewId), task: member?.role || "Support" }])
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

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault()
    setSaving(true)
    setConflictBanner(null)
    const toastId = toast.loading("Menyimpan perubahan event (Pessimistic Locking)...")
    try {
      let uploadedImageUrls: string[] = []
      if (newFiles.length > 0) {
        const uploadData = new FormData()
        newFiles.forEach((file) => {
          uploadData.append("images", file)
        })
        const uploadRes = await fetchAPI<any>("/uploads/images", {
          method: "POST",
          body: uploadData,
        })
        if (uploadRes.success && Array.isArray(uploadRes.data)) {
          uploadedImageUrls = uploadRes.data.map((img: any) => img.url)
        }
      }

      const referenceImages = [...existingImages, ...uploadedImageUrls]

      const equipmentPayload = selectedEquipment
        .map((eq) => ({
          equipmentId: Number.parseInt(eq.id, 10),
          quantity: Number.isFinite(eq.quantity) ? eq.quantity : 1,
        }))
        .filter((item) => item.equipmentId > 0 && item.quantity > 0)

      const crewPayload = selectedCrew
        .map((c) => ({
          crewId: Number.parseInt(c.id, 10),
          task: c.task?.trim() || "Support",
        }))
        .filter((item) => item.crewId > 0)

      await fetchAPI(`/events/${id}`, {
        method: "PUT",
        body: JSON.stringify({
          name: formData.name,
          type: formData.type,
          eventDate: formData.eventDate,
          startTime: formData.startTime || null,
          endTime: formData.endTime || null,
          location: formData.location,
          latitude: formData.latitude ? Number(formData.latitude) : null,
          longitude: formData.longitude ? Number(formData.longitude) : null,
          venueAreaM2: formData.venueAreaM2 ? Number(formData.venueAreaM2) : null,
          allowSmartFallback,
          notes: formData.notes,
          status: formData.status,
          totalAmount: Number(formData.totalAmount || 0),
          dpAmount: Number(formData.dpAmount || 0),
          discountPrice: Number(formData.discountPrice || 0),
          logisticsPrice: Number(formData.logisticsPrice || 0),
          referenceImages,
          equipment: equipmentPayload,
          crew: crewPayload,
        }),
      })
      toast.success("Transaksi COMMIT: Event berhasil diperbarui", { id: toastId })
      router.push(`/admin/events/${id}`)
    } catch (err: any) {
      const errType = err?.data?.type || "UPDATE_CONFLICT"
      const errMsg = err?.data?.error || err.message || "Gagal menyimpan event"
      setConflictBanner({ type: errType, message: errMsg })
      toast.error(errMsg, { id: toastId })
    } finally {
      setSaving(false)
    }
  }

  if (loading) {
    return (
      <div className="flex h-64 items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent" />
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <Link href={`/admin/events/${id}`}>
            <Button variant="ghost" size="icon">
              <ArrowLeft className="h-5 w-5" />
            </Button>
          </Link>
          <div>
            <h1 className="text-2xl font-semibold text-foreground">Edit Event #{id}</h1>
            <p className="text-muted-foreground">
              Perbarui jadwal, alokasi peralatan, kru, dan status dengan proteksi Pessimistic Locking
            </p>
          </div>
        </div>
        <Badge variant="outline" className="w-fit gap-1.5 px-3 py-1.5 bg-emerald-50 text-emerald-700 border-emerald-200">
          <ShieldCheck className="h-4 w-4" />
          Transaksi Atomik SELECT ... FOR UPDATE
        </Badge>
      </div>

      {conflictBanner && (
        <div className="rounded-lg border border-red-300 bg-red-50 p-4 text-red-900 shadow-sm">
          <div className="flex items-start gap-3">
            <AlertTriangle className="h-5 w-5 text-red-600 mt-0.5 shrink-0" />
            <div className="space-y-1">
              <p className="font-semibold text-sm">
                Pembaruan Dibatalkan (ROLLBACK — {conflictBanner.type})
              </p>
              <p className="text-sm text-red-800">{conflictBanner.message}</p>
            </div>
          </div>
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-6">
        <Card>
          <CardHeader>
            <CardTitle>Detail Utama Event</CardTitle>
          </CardHeader>
          <CardContent className="grid gap-4 md:grid-cols-2">
            <div className="grid gap-2">
              <Label htmlFor="name">Nama Event</Label>
              <Input
                id="name"
                value={formData.name}
                onChange={(event) => setFormData({ ...formData, name: event.target.value })}
                required
              />
            </div>
            <div className="grid gap-2">
              <Label>Jenis Event</Label>
              <Select
                value={formData.type}
                onValueChange={(value) => setFormData({ ...formData, type: value })}
              >
                <SelectTrigger>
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
            <div className="grid gap-2">
              <Label htmlFor="date">Tanggal Pelaksanaan</Label>
              <Input
                id="date"
                type="date"
                value={formData.eventDate}
                onChange={(event) => setFormData({ ...formData, eventDate: event.target.value })}
                required
              />
            </div>
            <div className="grid gap-2">
              <Label>Status Event</Label>
              <Select
                value={formData.status}
                onValueChange={(value) => setFormData({ ...formData, status: value })}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {eventStatuses.map((status) => (
                    <SelectItem key={status} value={status}>
                      {status}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="grid gap-2">
              <Label htmlFor="location">Lokasi</Label>
              <Input
                id="location"
                value={formData.location}
                onChange={(event) => setFormData({ ...formData, location: event.target.value })}
                required
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="grid gap-2">
                <Label htmlFor="startTime">Waktu Mulai</Label>
                <Input
                  id="startTime"
                  type="time"
                  value={formData.startTime}
                  onChange={(event) => setFormData({ ...formData, startTime: event.target.value })}
                />
              </div>
              <div className="grid gap-2">
                <Label htmlFor="endTime">Waktu Selesai</Label>
                <Input
                  id="endTime"
                  type="time"
                  value={formData.endTime}
                  onChange={(event) => setFormData({ ...formData, endTime: event.target.value })}
                />
              </div>
            </div>
            <div className="grid grid-cols-3 gap-3 md:col-span-2">
              <div className="grid gap-1.5">
                <Label htmlFor="venueAreaM2" className="text-xs">Luas Venue (m²)</Label>
                <Input
                  id="venueAreaM2"
                  type="number"
                  min={10}
                  value={formData.venueAreaM2}
                  onChange={(event) => setFormData({ ...formData, venueAreaM2: event.target.value })}
                />
              </div>
              <div className="grid gap-1.5">
                <Label htmlFor="latitude" className="text-xs">Latitude (Opsional)</Label>
                <Input
                  id="latitude"
                  placeholder="Otomatis dari alamat"
                  value={formData.latitude}
                  onChange={(event) => setFormData({ ...formData, latitude: event.target.value })}
                />
              </div>
              <div className="grid gap-1.5">
                <Label htmlFor="longitude" className="text-xs">Longitude (Opsional)</Label>
                <Input
                  id="longitude"
                  placeholder="Otomatis dari alamat"
                  value={formData.longitude}
                  onChange={(event) => setFormData({ ...formData, longitude: event.target.value })}
                />
              </div>
            </div>
            <div className="grid gap-2">
              <Label htmlFor="total">Total Harga (Rp)</Label>
              <Input
                id="total"
                type="number"
                value={formData.totalAmount}
                onChange={(event) => setFormData({ ...formData, totalAmount: event.target.value })}
                min={0}
              />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="dp">DP (Rp)</Label>
              <Input
                id="dp"
                type="number"
                value={formData.dpAmount}
                onChange={(event) => setFormData({ ...formData, dpAmount: event.target.value })}
                min={0}
              />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="discount">Diskon / Potongan Harga (Rp)</Label>
              <Input
                id="discount"
                type="number"
                value={formData.discountPrice}
                onChange={(event) =>
                  setFormData({ ...formData, discountPrice: event.target.value })
                }
                min={0}
              />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="logistics">Biaya Logistik &amp; Transport (Rp)</Label>
              <Input
                id="logistics"
                type="number"
                value={formData.logisticsPrice}
                onChange={(event) =>
                  setFormData({ ...formData, logisticsPrice: event.target.value })
                }
                min={0}
              />
            </div>
            <div className="grid gap-2 md:col-span-2">
              <Label htmlFor="notes">Catatan</Label>
              <Textarea
                id="notes"
                value={formData.notes}
                onChange={(event) => setFormData({ ...formData, notes: event.target.value })}
                rows={3}
              />
            </div>
          </CardContent>
        </Card>

        {/* Equipment & Crew Allocation Edit Section */}
        <div className="grid gap-6 lg:grid-cols-2">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center justify-between">
                <span className="flex items-center gap-2 text-base">
                  <Package className="h-5 w-5 text-primary" />
                  Alokasi Peralatan ({selectedEquipment.length})
                </span>
                {formData.eventDate && (
                  <Badge variant="secondary" className="text-xs">
                    Tanggal: {formData.eventDate}
                  </Badge>
                )}
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <Select
                key={`edit-eq-${selectedEquipment.length}-${formData.eventDate}`}
                onValueChange={addEquipment}
              >
                <SelectTrigger>
                  <SelectValue placeholder="+ Tambah peralatan..." />
                </SelectTrigger>
                <SelectContent>
                  {equipmentCatalog.filter(
                    (eq) => !selectedEquipment.find((sel) => String(sel.id) === String(eq.id))
                  ).length === 0 ? (
                    <SelectItem value="_empty" disabled>
                      Semua peralatan sudah dipilih
                    </SelectItem>
                  ) : (
                    equipmentCatalog
                      .filter(
                        (eq) => !selectedEquipment.find((sel) => String(sel.id) === String(eq.id))
                      )
                      .map((eq) => (
                        <SelectItem key={String(eq.id)} value={String(eq.id)}>
                          {eq.name} (Tersedia pada tanggal ini: {eq.available_quantity}/
                          {eq.total_quantity} unit)
                        </SelectItem>
                      ))
                  )}
                </SelectContent>
              </Select>

              {selectedEquipment.length === 0 ? (
                <p className="text-xs text-muted-foreground py-4 text-center border rounded-lg border-dashed">
                  Tidak ada peralatan yang dialokasikan pada event ini.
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
                        Jika perubahan jadwal/jumlah membuat stok gudang kurang, event tetap tersimpan dengan solusi estafet atau pinjam vendor.
                      </p>
                    </div>
                  </label>
                  {selectedEquipment.map((sel) => {
                    const eq = equipmentCatalog.find((e) => String(e.id) === String(sel.id))
                    return (
                      <div
                        key={sel.id}
                        className="flex items-center justify-between rounded-lg border p-3 gap-2"
                      >
                        <div>
                          <p className="font-medium text-sm">{eq?.name || `Peralatan #${sel.id}`}</p>
                          {eq && (
                            <p className="text-xs text-muted-foreground">
                              Sisa kuota pada {formData.eventDate}:{" "}
                              <strong>{eq.available_quantity}</strong> / {eq.total_quantity} unit
                            </p>
                          )}
                        </div>
                        <div className="flex items-center gap-2">
                          <Input
                            type="number"
                            value={sel.quantity}
                            onChange={(e) =>
                              updateEquipmentQuantity(sel.id, parseInt(e.target.value, 10))
                            }
                            className="w-20 h-9"
                            min={1}
                          />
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

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center justify-between">
                <span className="flex items-center gap-2 text-base">
                  <Users className="h-5 w-5 text-primary" />
                  Penugasan Kru ({selectedCrew.length})
                </span>
                <Badge variant="secondary" className="text-xs">
                  Cek Jadwal Otomatis
                </Badge>
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <Select
                key={`edit-crew-${selectedCrew.length}-${formData.eventDate}`}
                onValueChange={addCrew}
              >
                <SelectTrigger>
                  <SelectValue placeholder="+ Tambah personel kru..." />
                </SelectTrigger>
                <SelectContent>
                  {crewCatalog.filter(
                    (c) => !selectedCrew.find((sel) => String(sel.id) === String(c.id))
                  ).length === 0 ? (
                    <SelectItem value="_empty" disabled>
                      Semua kru sudah dipilih
                    </SelectItem>
                  ) : (
                    crewCatalog
                      .filter((c) => !selectedCrew.find((sel) => String(sel.id) === String(c.id)))
                      .map((c) => (
                        <SelectItem key={String(c.id)} value={String(c.id)}>
                          {c.name} ({c.role}) —{" "}
                          {c.busy_on_date
                            ? `⚠️ Bertugas di "${c.conflict_event_name}"`
                            : "✅ Tersedia"}
                        </SelectItem>
                      ))
                  )}
                </SelectContent>
              </Select>

              {selectedCrew.length === 0 ? (
                <p className="text-xs text-muted-foreground py-4 text-center border rounded-lg border-dashed">
                  Tidak ada kru yang ditugaskan pada event ini.
                </p>
              ) : (
                <div className="space-y-2">
                  {selectedCrew.map((sel) => {
                    const member = crewCatalog.find((c) => String(c.id) === String(sel.id))
                    return (
                      <div
                        key={sel.id}
                        className="flex flex-col sm:flex-row sm:items-center justify-between rounded-lg border p-3 gap-2"
                      >
                        <div>
                          <p className="font-medium text-sm">
                            {member?.name || `Kru #${sel.id}`}{" "}
                            <span className="text-xs font-normal text-muted-foreground">
                              ({member?.role || "Crew"})
                            </span>
                          </p>
                          {member?.busy_on_date && (
                            <p className="text-xs text-amber-700">
                              ⚠️ Bertugas di &quot;{member.conflict_event_name}&quot; pada tanggal ini
                            </p>
                          )}
                        </div>
                        <div className="flex items-center gap-2">
                          <Input
                            value={sel.task}
                            onChange={(e) => updateCrewTask(sel.id, e.target.value)}
                            placeholder="Tugas kru..."
                            className="w-40 h-9 text-xs"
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
        </div>

        {/* Images Edit Section */}
        <Card>
          <CardHeader>
            <CardTitle className="text-base font-semibold flex items-center gap-2">
              <ImageIcon className="h-5 w-5 text-primary" />
              Gambar Referensi &amp; Dokumentasi
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {existingImages.length > 0 && (
              <div className="space-y-2">
                <span className="text-sm font-medium text-muted-foreground">Gambar Saat Ini:</span>
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4">
                  {existingImages.map((url, index) => (
                    <div
                      key={index}
                      className="relative group aspect-video rounded-lg overflow-hidden border bg-muted shadow-sm"
                    >
                      <img src={url} alt="Existing Reference" className="w-full h-full object-cover" />
                      <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                        <button
                          type="button"
                          onClick={() => removeExistingImage(index)}
                          className="bg-red-600 hover:bg-red-700 text-white rounded-full p-2"
                          title="Hapus gambar"
                        >
                          ✕
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            <div className="space-y-2">
              <span className="text-sm font-medium text-muted-foreground">Tambah Gambar Baru:</span>
              <div className="relative border-2 border-dashed border-muted-foreground/25 hover:border-primary/50 transition-colors rounded-lg p-6 flex flex-col items-center justify-center gap-2 bg-muted/20 cursor-pointer group">
                <Input
                  id="reference_images"
                  type="file"
                  multiple
                  accept="image/*"
                  onChange={handleFileChange}
                  className="absolute inset-0 opacity-0 cursor-pointer z-10"
                />
                <div className="p-3 rounded-full bg-primary/10 text-primary">
                  <ImageIcon className="h-6 w-6" />
                </div>
                <div className="text-center">
                  <p className="text-sm font-semibold text-foreground">Pilih file gambar</p>
                  <p className="text-xs text-muted-foreground mt-1">
                    atau seret dan lepas di sini (Maks. 8MB)
                  </p>
                </div>
              </div>

              {newPreviews.length > 0 && (
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 mt-2">
                  {newPreviews.map((url, index) => (
                    <div
                      key={index}
                      className="relative group aspect-video rounded-lg overflow-hidden border bg-muted shadow-sm"
                    >
                      <img src={url} alt="New Preview" className="w-full h-full object-cover" />
                      <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                        <button
                          type="button"
                          onClick={() => removeNewFile(index)}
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

            <div className="flex justify-end gap-2 border-t pt-4">
              <Link href={`/admin/events/${id}`}>
                <Button type="button" variant="outline">
                  Batal
                </Button>
              </Link>
              <Button type="submit" disabled={saving} className="bg-primary">
                <Save className="mr-2 h-4 w-4" />
                {saving ? "Menyimpan..." : "Simpan Perubahan"}
              </Button>
            </div>
          </CardContent>
        </Card>
      </form>
    </div>
  )
}
